import threading
from collections import defaultdict
from datetime import datetime
import numpy as np
from sqlalchemy import func
from sqlalchemy.orm import Session
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.models.models import (
    LearningProfile,
    LearningItem,
    LearningPath,
    Recommendation,
    Topic,
    LearningSession,
    Quiz,
    QuizResult,
    Flashcard,
    FlashcardLog,
)
from app.ml.profile_builder import get_topic_mastery_breakdown

DIFFICULTY_LEVELS = ["beginner", "intermediate", "advanced"]
DIFF_PRIORS = {
    "beginner": np.array([0.80, 0.20, 0.00]),
    "intermediate": np.array([0.20, 0.70, 0.10]),
    "advanced": np.array([0.05, 0.35, 0.60]),
}

# Trọng số thành phần trong Content-Based Filtering (Tổng = 1.0)
WEIGHT_TOPIC = 0.50  # Chủ đề: định hướng môn học cốt lõi
WEIGHT_TFIDF = 0.30  # Từ khóa TF-IDF: phân hóa chiều sâu nội dung & ngữ nghĩa
WEIGHT_DIFF = 0.20   # Cấp độ khó: cá nhân hóa theo năng lực người học

# Trọng số Mô hình Lai (Hybrid Recommender: CBF + User-Based CF + Popularity)
HYBRID_W_CBF = 0.60
HYBRID_W_CF = 0.25
HYBRID_W_POP = 0.15

# --- Cache ma trận đặc trưng bài học trong bộ nhớ (Mục 33) ---
_CACHE_LOCK = threading.Lock()
_FEATURE_CACHE = {
    "signature": None,
    "topic_matrix": None,
    "diff_matrix": None,
    "tfidf_matrix": None,
    "item_ids": None,
    "topic_ids": None,
    "vocab": None,
}


def invalidate_feature_cache():
    """Xóa bộ nhớ đệm đặc trưng khi Admin cập nhật chủ đề hoặc bài học."""
    with _CACHE_LOCK:
        _FEATURE_CACHE["signature"] = None


def _get_catalog_signature(db: Session):
    item_stats = db.query(
        func.count(LearningItem.id),
        func.max(LearningItem.updated_at),
    ).filter(LearningItem.is_active == True).first()
    topic_count = db.query(func.count(Topic.id)).filter(Topic.is_active == True).scalar() or 0
    return (item_stats[0] or 0, str(item_stats[1] or ""), topic_count)


def build_and_persist_tfidf_features(db: Session, items):
    """Tính ma trận TF-IDF cho tất cả bài học dựa trên keywords."""
    corpus = [" ".join(item.keywords) if item.keywords else (item.title or "") for item in items]
    vectorizer = TfidfVectorizer(token_pattern=r"(?u)\b[\w-]+\b")
    tfidf_matrix = vectorizer.fit_transform(corpus).toarray()
    vocab = vectorizer.get_feature_names_out()

    updated = False
    for idx, item in enumerate(items):
        if not item.tfidf_vector:
            dense = tfidf_matrix[idx]
            non_zero_indices = dense.nonzero()[0]
            vector_dict = {vocab[i]: round(float(dense[i]), 4) for i in non_zero_indices}
            item.tfidf_vector = vector_dict
            updated = True

    if updated:
        db.commit()

    return tfidf_matrix, vocab


def compute_item_features(db: Session):
    """Tính toán (hoặc lấy từ cache) ma trận đa đặc trưng bài học (Topic, Difficulty, TF-IDF)."""
    signature = _get_catalog_signature(db)
    items = db.query(LearningItem).filter(LearningItem.is_active == True).order_by(LearningItem.id).all()
    if not items:
        return None, None, None, [], [], []

    with _CACHE_LOCK:
        if _FEATURE_CACHE["signature"] == signature and _FEATURE_CACHE["item_ids"] == [it.id for it in items]:
            return (
                _FEATURE_CACHE["topic_matrix"],
                _FEATURE_CACHE["diff_matrix"],
                _FEATURE_CACHE["tfidf_matrix"],
                items,
                _FEATURE_CACHE["topic_ids"],
                _FEATURE_CACHE["vocab"],
            )

    all_topics = db.query(Topic).order_by(Topic.id).all()
    topic_ids = [t.id for t in all_topics]

    topic_matrix = np.array([[1.0 if item.topic_id == tid else 0.0 for tid in topic_ids] for item in items])
    diff_matrix = np.array([[1.0 if item.difficulty == d else 0.0 for d in DIFFICULTY_LEVELS] for item in items])
    tfidf_matrix, vocab = build_and_persist_tfidf_features(db, items)

    with _CACHE_LOCK:
        _FEATURE_CACHE["signature"] = signature
        _FEATURE_CACHE["topic_matrix"] = topic_matrix
        _FEATURE_CACHE["diff_matrix"] = diff_matrix
        _FEATURE_CACHE["tfidf_matrix"] = tfidf_matrix
        _FEATURE_CACHE["item_ids"] = [it.id for it in items]
        _FEATURE_CACHE["topic_ids"] = topic_ids
        _FEATURE_CACHE["vocab"] = vocab

    return topic_matrix, diff_matrix, tfidf_matrix, items, topic_ids, vocab


def compute_popularity_scores(db: Session, items):
    """
    Lọc theo Độ phổ biến (Popularity-Based Filtering):
    Đánh giá bài học nào được nhiều học viên học, xem và ôn luyện (Quiz/Flashcard) nhất.
    Trả về:
      - pop_scores: dict {item_id: score chuẩn hóa [0.0, 1.0]}
      - pop_counts: dict {item_id: tổng lượt học/ôn luyện thực tế}
    """
    completed_counts = dict(
        db.query(LearningSession.item_id, func.count(LearningSession.id))
        .filter(LearningSession.status == "completed")
        .group_by(LearningSession.item_id)
        .all()
    )
    quiz_counts = dict(
        db.query(Quiz.item_id, func.count(QuizResult.id))
        .join(QuizResult, QuizResult.quiz_id == Quiz.id)
        .group_by(Quiz.item_id)
        .all()
    )
    fc_counts = dict(
        db.query(Flashcard.item_id, func.count(FlashcardLog.id))
        .join(FlashcardLog, FlashcardLog.flashcard_id == Flashcard.id)
        .group_by(Flashcard.item_id)
        .all()
    )

    raw_scores = {}
    pop_counts = {}
    for it in items:
        c_done = int(completed_counts.get(it.id, 0))
        c_quiz = int(quiz_counts.get(it.id, 0))
        c_fc = int(fc_counts.get(it.id, 0))
        c_views = int(it.view_count or 0)

        # Tổng số lượt học & ôn luyện thực tế hiển thị cho người học
        practice_total = c_done + c_quiz + (c_fc // 3 if c_fc > 0 else 0)
        pop_counts[it.id] = practice_total
        # Công thức điểm phổ biến tổng hợp
        raw_scores[it.id] = (1.0 * c_done) + (0.8 * c_quiz) + (0.25 * min(c_fc, 40)) + (0.15 * min(c_views, 100))

    max_raw = max(raw_scores.values()) if raw_scores else 0.0
    if max_raw > 0:
        pop_scores = {iid: round(val / max_raw, 4) for iid, val in raw_scores.items()}
    else:
        pop_scores = {it.id: 0.0 for it in items}

    return pop_scores, pop_counts


def compute_user_based_cf_scores(db: Session, target_user_id: int, items, top_k: int = 10):
    """
    Lọc Cộng tác theo Người dùng (User-Based Collaborative Filtering):
    - Xây dựng Ma trận Tương tác User × Item từ LearningSession, QuizResult và FlashcardLog.
    - Tính độ tương đồng Cosine giữa tài khoản target_user_id và các tài khoản học viên khác.
    - Dự đoán điểm cộng tác S_cf(u, i) từ Top-K tài khoản có hành vi học tập tương đồng nhất.
    Trả về:
      - cf_scores: dict {item_id: score [0.0, 1.0]}
      - cf_meta: dict {similar_users_count, top_neighbor_sim, item_supporters: {item_id: count}}
    """
    item_id_to_col = {it.id: idx for idx, it in enumerate(items)}
    num_items = len(items)
    if num_items == 0:
        return {}, {"similar_users_count": 0, "top_neighbor_sim": 0.0, "item_supporters": {}}

    # Thu thập ma trận tương tác thưa user_id -> {col_idx: rating [0..1]}
    user_interactions = defaultdict(dict)

    for uid, iid, status, comp_rate in db.query(
        LearningSession.user_id,
        LearningSession.item_id,
        LearningSession.status,
        LearningSession.completion_rate,
    ).all():
        col = item_id_to_col.get(iid)
        if col is None:
            continue
        val = 1.0 if status == "completed" else max(0.2, 0.5 * float(comp_rate or 0.0))
        if val > user_interactions[uid].get(col, 0.0):
            user_interactions[uid][col] = val

    for uid, iid, score in (
        db.query(QuizResult.user_id, Quiz.item_id, QuizResult.score)
        .join(Quiz, Quiz.id == QuizResult.quiz_id)
        .all()
    ):
        col = item_id_to_col.get(iid)
        if col is None:
            continue
        val = max(0.15, min(1.0, float(score or 0.0) / 100.0))
        if val > user_interactions[uid].get(col, 0.0):
            user_interactions[uid][col] = val

    fc_stats = defaultdict(lambda: [0, 0])
    for uid, iid, res in (
        db.query(FlashcardLog.user_id, Flashcard.item_id, FlashcardLog.result)
        .join(Flashcard, Flashcard.id == FlashcardLog.flashcard_id)
        .all()
    ):
        col = item_id_to_col.get(iid)
        if col is None:
            continue
        fc_stats[(uid, col)][0] += 1
        if res == "correct":
            fc_stats[(uid, col)][1] += 1

    for (uid, col), (tot, corr) in fc_stats.items():
        if tot > 0:
            val = max(0.2, corr / tot)
            if val > user_interactions[uid].get(col, 0.0):
                user_interactions[uid][col] = val

    # Nếu target_user chưa có dữ liệu tương tác -> chưa đủ dữ liệu cộng tác
    if target_user_id not in user_interactions or len(user_interactions[target_user_id]) == 0:
        return {it.id: 0.0 for it in items}, {
            "similar_users_count": 0,
            "top_neighbor_sim": 0.0,
            "item_supporters": {},
        }

    all_uids = list(user_interactions.keys())
    if len(all_uids) < 2:
        return {it.id: 0.0 for it in items}, {
            "similar_users_count": 0,
            "top_neighbor_sim": 0.0,
            "item_supporters": {},
        }

    # Tạo ma trận R (num_users x num_items)
    R = np.zeros((len(all_uids), num_items), dtype=float)
    target_row = -1
    for r_idx, uid in enumerate(all_uids):
        if uid == target_user_id:
            target_row = r_idx
        for col, val in user_interactions[uid].items():
            R[r_idx, col] = val

    target_vec = R[target_row : target_row + 1]
    sims = cosine_similarity(target_vec, R)[0]

    # Tìm Top-K láng giềng có độ tương đồng > 0.10 (loại trừ chính mình)
    neighbors = []
    for r_idx, sim_val in enumerate(sims):
        if r_idx == target_row:
            continue
        if sim_val > 0.10:
            neighbors.append((r_idx, float(sim_val)))

    neighbors.sort(key=lambda x: x[1], reverse=True)
    top_neighbors = neighbors[:top_k]

    if not top_neighbors:
        return {it.id: 0.0 for it in items}, {
            "similar_users_count": 0,
            "top_neighbor_sim": 0.0,
            "item_supporters": {},
        }

    cf_scores = {}
    item_supporters = {}
    for it in items:
        col = item_id_to_col[it.id]
        num = 0.0
        den = 0.0
        supporters = 0
        for r_idx, sim_val in top_neighbors:
            rating = R[r_idx, col]
            if rating > 0.0:
                num += sim_val * rating
                supporters += 1
            den += abs(sim_val)
        cf_scores[it.id] = round(num / den, 4) if den > 1e-6 else 0.0
        item_supporters[it.id] = supporters

    return cf_scores, {
        "similar_users_count": len(top_neighbors),
        "top_neighbor_sim": round(top_neighbors[0][1], 4),
        "item_supporters": item_supporters,
    }


def get_popular_learning_items(db: Session, limit: int = 6):
    """Trả về danh sách học liệu phổ biến được học và ôn luyện nhiều nhất (Lọc phổ biến)."""
    items = db.query(LearningItem).filter(LearningItem.is_active == True).all()
    if not items:
        return []

    topics = {t.id: t.name for t in db.query(Topic).all()}
    pop_scores, pop_counts = compute_popularity_scores(db, items)

    ranked = sorted(
        items,
        key=lambda it: (pop_scores.get(it.id, 0.0), pop_counts.get(it.id, 0), it.view_count or 0, -it.id),
        reverse=True,
    )

    out = []
    for it in ranked[:limit]:
        out.append(
            {
                "item_id": it.id,
                "title": it.title,
                "description": it.description,
                "content_type": it.content_type,
                "difficulty": it.difficulty,
                "estimated_minutes": it.estimated_minutes or 15,
                "topic_id": it.topic_id,
                "topic_name": topics.get(it.topic_id, "Cơ sở dữ liệu"),
                "practice_count": pop_counts.get(it.id, 0),
                "view_count": it.view_count or 0,
                "popularity_percent": int(round(pop_scores.get(it.id, 0.0) * 100)),
            }
        )
    return out


def _build_prerequisite_context(db: Session, user_id: int, profile: LearningProfile = None):
    """Lấy bản đồ trạng thái kiến thức tiên quyết của từng chủ đề."""
    mastery_list = get_topic_mastery_breakdown(db, user_id, profile)
    return {m["topic_id"]: m for m in mastery_list}


def generate_cold_start_recommendations(db: Session, user_id: int):
    """
    Cold Start Strategy kết hợp Lọc Phổ biến (0.65 Khảo sát/Nền tảng + 0.35 Phổ biến):
    - Dành cho học viên mới chưa có lịch sử học tập.
    - Tôn trọng kiến thức tiên quyết và ưu tiên các bài nền tảng được học/ôn luyện nhiều nhất.
    """
    profile = db.query(LearningProfile).filter(LearningProfile.user_id == user_id).first()
    interested_topic_ids = set()
    preferred_diff = "beginner"
    if profile:
        if profile.preferred_difficulty:
            preferred_diff = profile.preferred_difficulty
        if profile.topic_scores:
            for tid, sc in profile.topic_scores.items():
                if float(sc) > 0 and str(tid).isdigit():
                    interested_topic_ids.add(int(tid))

    all_topics = db.query(Topic).order_by(Topic.order_index, Topic.id).all()
    topic_order_map = {t.id: (t.order_index if t.order_index is not None else t.id) for t in all_topics}
    topic_name_map = {t.id: t.name for t in all_topics}
    mastery_map = _build_prerequisite_context(db, user_id, profile)

    candidate_items = db.query(LearningItem).filter(
        LearningItem.is_active == True,
        LearningItem.content_type.in_(["document", "flashcard_set"]),
    ).all()

    pop_scores, pop_counts = compute_popularity_scores(db, candidate_items)

    filtered_candidates = []
    for item in candidate_items:
        t_info = mastery_map.get(item.topic_id)
        prereq_met = t_info["prerequisites_met"] if t_info else True
        if item.difficulty == "advanced" and not prereq_met:
            continue
        filtered_candidates.append(item)

    if not filtered_candidates:
        filtered_candidates = candidate_items

    def cold_sort_key(item):
        t_info = mastery_map.get(item.topic_id)
        prereq_met = 1 if (not t_info or t_info["prerequisites_met"]) else 0
        is_interested = 1 if item.topic_id in interested_topic_ids else 0
        diff_score = 2 if item.difficulty == preferred_diff else (1 if item.difficulty == "beginner" else 0)
        pop_val = pop_scores.get(item.id, 0.0)
        type_score = 2 if item.content_type == "document" else 1
        t_order = topic_order_map.get(item.topic_id, 999)
        return (prereq_met, is_interested, diff_score, round(pop_val, 2), type_score, -t_order, -item.id)

    filtered_candidates.sort(key=cold_sort_key, reverse=True)
    cold_items = filtered_candidates[:8]

    existing_recs = {r.item_id: r for r in db.query(Recommendation).filter(Recommendation.user_id == user_id).all()}
    target_ids = {it.id for it in cold_items}

    for old_id, old_rec in list(existing_recs.items()):
        if old_id not in target_ids:
            db.delete(old_rec)

    seen_topics = set()
    for idx, item in enumerate(cold_items):
        cbf_part = round(max(0.60, 0.95 - (idx * 0.04)), 4)
        pop_part = pop_scores.get(item.id, 0.0)
        prog_score = round(0.65 * cbf_part + 0.35 * max(0.45, pop_part), 4)
        tname = topic_name_map.get(item.topic_id, f"Chủ đề {item.topic_id}")
        p_cnt = pop_counts.get(item.id, 0)
        t_info = mastery_map.get(item.topic_id)
        prereq_met = t_info["prerequisites_met"] if t_info else True

        factors = ["Lộ trình khởi đầu"]
        if p_cnt > 0:
            factors.append(f"Phổ biến ({p_cnt} lượt học)")
        if item.topic_id in interested_topic_ids:
            factors.append("Thuộc chủ đề quan tâm")
            if item.topic_id not in seen_topics and item.content_type == "document":
                reason = f"Bài học nền tảng thuộc chủ đề bạn quan tâm ({tname}) và được nhiều sinh viên học khởi đầu"
            elif item.content_type == "flashcard_set":
                reason = f"Bộ thẻ ghi nhớ phổ biến giúp củng cố nhanh kiến thức ({tname})"
            else:
                reason = f"Bài học trọng tâm trong chủ đề bạn đã chọn ({tname})"
        else:
            factors.append("Kiến thức nền tảng mở đầu")
            reason = f"Bài học nền tảng phổ biến mở đầu chương trình Cơ sở dữ liệu ({tname})"

        breakdown = {
            "model": "cold_start_popularity",
            "match_percent": int(min(98, max(60, round(prog_score * 100)))),
            "cbf_score": cbf_part,
            "cf_score": 0.0,
            "pop_score": pop_part,
            "topic_sim": 1.0 if item.topic_id in interested_topic_ids else 0.7,
            "tfidf_sim": 0.0,
            "diff_sim": 1.0 if item.difficulty == preferred_diff else 0.6,
            "similar_users_count": 0,
            "popularity_learners": p_cnt,
            "is_weak": False,
            "prerequisites_met": prereq_met,
            "factors": factors[:3],
        }

        seen_topics.add(item.topic_id)

        if item.id in existing_recs:
            rec = existing_recs[item.id]
            rec.score = prog_score
            rec.rank_position = idx + 1
            rec.reason = reason
            rec.score_breakdown = breakdown
            rec.rec_type = "cold_start"
        else:
            rec = Recommendation(
                user_id=user_id,
                item_id=item.id,
                score=prog_score,
                rank_position=idx + 1,
                reason=reason,
                score_breakdown=breakdown,
                rec_type="cold_start",
                is_clicked=False,
            )
            db.add(rec)

    db.commit()
    return (
        db.query(Recommendation)
        .filter(Recommendation.user_id == user_id)
        .order_by(
            Recommendation.score.desc(),
            Recommendation.rank_position.asc(),
            Recommendation.id.asc(),
        )
        .all()
    )


def build_user_vectors(
    db: Session,
    user_id: int,
    profile: LearningProfile,
    topic_ids: list,
    items: list,
    item_tfidf_matrix: np.ndarray,
    vocab: list,
):
    """Xây dựng vector đa đặc trưng cho người học (Topic, Difficulty, TF-IDF)."""
    raw_vec = list(profile.profile_vector or [])
    if len(raw_vec) < len(topic_ids):
        raw_vec.extend([0.50] * (len(topic_ids) - len(raw_vec)))
    elif len(raw_vec) > len(topic_ids):
        raw_vec = raw_vec[: len(topic_ids)]

    u_topic = np.array(raw_vec, dtype=float).reshape(1, -1)

    pref = profile.preferred_difficulty or "beginner"
    u_diff = DIFF_PRIORS.get(pref, DIFF_PRIORS["beginner"]).copy().reshape(1, -1)

    completed_sessions = (
        db.query(LearningSession)
        .filter(LearningSession.user_id == user_id, LearningSession.status == "completed")
        .all()
    )
    completed_item_ids = {s.item_id for s in completed_sessions}

    passed_quizzes = (
        db.query(Quiz.item_id)
        .join(QuizResult)
        .filter(QuizResult.user_id == user_id, QuizResult.is_passed == True)
        .all()
    )
    completed_item_ids.update({q[0] for q in passed_quizzes})

    completed_theory_counts = defaultdict(int)
    completed_basic_counts = defaultdict(int)
    for s in completed_sessions:
        if s.item:
            if s.item.content_type in ["document", "flashcard_set"]:
                completed_theory_counts[s.item.topic_id] += 1
            if s.item.difficulty in ["beginner", "intermediate"]:
                completed_basic_counts[s.item.topic_id] += 1

    studied_indices = [idx for idx, it in enumerate(items) if it.id in completed_item_ids]
    if studied_indices:
        u_tfidf = np.mean(item_tfidf_matrix[studied_indices], axis=0).reshape(1, -1)
    else:
        int_topic_indices = [
            idx
            for idx, it in enumerate(items)
            if it.topic_id in topic_ids
            and topic_ids.index(it.topic_id) < len(raw_vec)
            and raw_vec[topic_ids.index(it.topic_id)] > 0
        ]
        if int_topic_indices:
            u_tfidf = np.mean(item_tfidf_matrix[int_topic_indices], axis=0).reshape(1, -1)
        else:
            u_tfidf = np.zeros((1, len(vocab)))

    norm = np.linalg.norm(u_tfidf)
    if norm > 1e-6:
        u_tfidf = u_tfidf / norm
    else:
        u_tfidf = np.zeros((1, len(vocab)))

    return u_topic, u_diff, u_tfidf, completed_item_ids, completed_theory_counts, completed_basic_counts


def generate_recommendations(db: Session, user_id: int):
    """
    Mô hình Khuyến nghị Lai (Hybrid Recommender System):
    1. Lọc dựa trên Nội dung đa đặc trưng (CBF - 60%): Chủ đề (50%) + TF-IDF (30%) + Độ khó (20%)
    2. Lọc Cộng tác theo Người dùng (User-Based CF - 25%): Cosine Similarity giữa 2 tài khoản học viên
    3. Lọc theo Độ phổ biến (Popularity-Based - 15%): Lượt hoàn thành, ôn Flashcard, làm Quiz & lượt xem
    4. Lớp Ràng buộc Sư phạm & Kiến thức tiên quyết (Prerequisite): Không gợi ý bài nâng cao khi chưa vững nền tảng
    """
    profile = db.query(LearningProfile).filter(LearningProfile.user_id == user_id).first()
    if not profile or not profile.profile_vector:
        return generate_cold_start_recommendations(db, user_id)

    if np.sum(np.abs(np.array(profile.profile_vector))) < 0.01:
        return generate_cold_start_recommendations(db, user_id)

    item_topic_matrix, item_diff_matrix, item_tfidf_matrix, items, topic_ids, vocab = compute_item_features(db)
    if not items:
        return []

    all_topics = db.query(Topic).all()
    topic_map = {t.id: t.name for t in all_topics}
    topic_order_map = {t.id: (t.order_index if t.order_index is not None else t.id) for t in all_topics}
    mastery_map = _build_prerequisite_context(db, user_id, profile)

    total_theory_counts = defaultdict(int)
    for it in items:
        if it.content_type in ["document", "flashcard_set"]:
            total_theory_counts[it.topic_id] += 1

    (
        u_topic,
        u_diff,
        u_tfidf,
        completed_item_ids,
        completed_theory_counts,
        completed_basic_counts,
    ) = build_user_vectors(db, user_id, profile, topic_ids, items, item_tfidf_matrix, vocab)

    # Thành phần 1: Content-Based Filtering (CBF)
    sim_topic = cosine_similarity(u_topic, item_topic_matrix)[0]
    sim_diff = cosine_similarity(u_diff, item_diff_matrix)[0]
    sim_tfidf = (
        cosine_similarity(u_tfidf, item_tfidf_matrix)[0]
        if np.sum(np.abs(u_tfidf)) > 1e-6
        else np.zeros(len(items))
    )

    # Thành phần 2: Lọc Phổ biến (Popularity-Based)
    pop_scores, pop_counts = compute_popularity_scores(db, items)

    # Thành phần 3: Lọc Cộng tác theo Người dùng (User-Based CF)
    cf_scores, cf_meta = compute_user_based_cf_scores(db, user_id, items, top_k=10)
    has_cf = cf_meta["similar_users_count"] > 0

    # Xác định chủ đề yếu theo kết quả Quiz MỚI NHẤT của từng chủ đề
    # (khi sinh viên thi lại đạt >= 60đ sẽ thoát khỏi nhóm chủ đề yếu ngay lập tức)
    weak_topic_ids = set()
    failed_quiz_item_ids = set()
    all_user_quizzes = (
        db.query(QuizResult)
        .filter(QuizResult.user_id == user_id)
        .order_by(QuizResult.taken_at.asc(), QuizResult.id.asc())
        .all()
    )
    latest_quiz_per_topic = {}
    for qr in all_user_quizzes:
        if qr.quiz and qr.quiz.item:
            latest_quiz_per_topic[qr.quiz.item.topic_id] = qr
    for tid, latest_qr in latest_quiz_per_topic.items():
        if not latest_qr.is_passed or latest_qr.score < 60:
            weak_topic_ids.add(tid)
            failed_quiz_item_ids.add(latest_qr.quiz.item_id)

    needed_prereq_topic_ids = set()
    for t in all_topics:
        t_info = mastery_map.get(t.id)
        if t_info and not t_info["prerequisites_met"]:
            for pid in t_info["prerequisite_topic_ids"]:
                p_info = mastery_map.get(pid)
                if p_info and p_info["status"] in ("not_started", "weak"):
                    needed_prereq_topic_ids.add(pid)

    candidate_recommendations = []
    for idx, item in enumerate(items):
        is_weak = item.topic_id in weak_topic_ids
        t_info = mastery_map.get(item.topic_id)
        prereq_met = t_info["prerequisites_met"] if t_info else True
        topic_mastery_pct = t_info["mastery_percent"] if t_info else 0

        # 1. Lọc bài đã học
        if item.id in completed_item_ids:
            if not is_weak:
                continue
            if item.content_type == "quiz" and item.id not in failed_quiz_item_ids:
                continue
            if item.content_type == "document" and item.difficulty == "advanced":
                continue

        # 2. Ràng buộc kiến thức tiên quyết (Prerequisite)
        if not prereq_met and item.difficulty == "advanced":
            continue
        if not prereq_met and item.content_type == "quiz" and not is_weak:
            continue
        if (
            item.difficulty == "advanced"
            and completed_basic_counts.get(item.topic_id, 0) == 0
            and topic_mastery_pct < 70
            and profile.preferred_difficulty != "advanced"
        ):
            continue
        if item.content_type == "quiz" and not is_weak:
            if completed_theory_counts.get(item.topic_id, 0) == 0:
                continue

        # 3. Tính điểm Lai (Hybrid: CBF + User-Based CF + Popularity)
        st = float(sim_topic[idx])
        sk = float(sim_tfidf[idx])
        sd = float(sim_diff[idx])
        s_cbf = WEIGHT_TOPIC * st + WEIGHT_TFIDF * sk + WEIGHT_DIFF * sd
        s_cf = float(cf_scores.get(item.id, 0.0))
        s_pop = float(pop_scores.get(item.id, 0.0))

        if has_cf:
            base_score = (HYBRID_W_CBF * s_cbf) + (HYBRID_W_CF * s_cf) + (HYBRID_W_POP * s_pop)
        else:
            base_score = (0.80 * s_cbf) + (0.20 * s_pop)

        if not prereq_met:
            base_score *= 0.35

        is_prereq_foundation = (
            item.topic_id in needed_prereq_topic_ids
            and item.content_type in ["document", "flashcard_set"]
            and item.difficulty != "advanced"
        )
        if is_prereq_foundation:
            base_score += 0.15

        if item.content_type == "quiz" and not is_weak:
            total_theory = total_theory_counts.get(item.topic_id, 1)
            theory_done = completed_theory_counts.get(item.topic_id, 0)
            if theory_done < total_theory:
                base_score *= 0.90

        final_score = base_score + (0.40 if is_weak else 0.0)

        if profile.preferred_difficulty == "advanced" and not is_weak and prereq_met:
            if item.difficulty == "advanced":
                final_score += 0.25
            elif item.difficulty == "intermediate":
                final_score += 0.12

        # 4. Giải thích lý do minh bạch (phản ánh đủ CBF, CF & Popularity)
        topic_name = topic_map.get(item.topic_id, f"Chủ đề {item.topic_id}")
        supporters = cf_meta["item_supporters"].get(item.id, 0)
        p_cnt = pop_counts.get(item.id, 0)
        factors = []

        if is_weak:
            factors.append("Củng cố chủ đề còn yếu")
            if item.content_type == "quiz":
                reason = f"Làm lại bài kiểm tra chủ đề '{topic_name}' để cải thiện điểm số"
            elif item.content_type == "flashcard_set":
                reason = f"Ôn tập nhanh Flashcard kiến thức cốt lõi chủ đề '{topic_name}'"
            else:
                reason = f"Cần ôn tập lại lý thuyết chủ đề '{topic_name}' do kết quả kiểm tra chưa đạt"
            rec_type = "review"
        elif is_prereq_foundation:
            factors.append("Kiến thức tiên quyết cần học trước")
            reason = f"Nắm vững nền tảng '{topic_name}' để mở khóa các chủ đề nâng cao tiếp theo"
            rec_type = "path"
        elif has_cf and s_cf >= 0.35 and supporters >= 1:
            factors.append(f"Cộng tác: {supporters} bạn học tương đồng")
            reason = f"Được {supporters} học viên có lộ trình tương đồng với bạn học hiệu quả ({topic_name})"
            rec_type = "content"
        elif s_pop >= 0.50 and p_cnt >= 3:
            factors.append(f"Phổ biến ({p_cnt} lượt học)")
            reason = f"Học liệu trọng tâm chủ đề '{topic_name}' được đông đảo sinh viên ôn luyện ({p_cnt} lượt)"
            rec_type = "content"
        elif profile.preferred_difficulty == "advanced" and item.difficulty in ["advanced", "intermediate"]:
            factors.append("Thử thách phù hợp năng lực cao")
            reason = f"Bạn đã nắm vững nền tảng, đề xuất mở rộng kiến thức ({topic_name})"
            rec_type = "content"
        elif sk >= 0.25 and sk >= st * 0.4:
            factors.append("Từ khóa TF-IDF liên kết bài đã học")
            reason = f"Nội dung có từ khóa liên quan trực tiếp đến các bài bạn đã hoàn thành ({topic_name})"
            rec_type = "content"
        else:
            factors.append("Khớp hồ sơ & chủ đề trọng tâm")
            reason = f"Bài học tiếp theo được đề xuất theo mô hình lai cá nhân hóa ({topic_name})"
            rec_type = "content"

        if has_cf and supporters > 0 and not any("Cộng tác" in f for f in factors):
            factors.append(f"Cộng tác: {supporters} SV tương đồng")
        if p_cnt > 0 and not any("Phổ biến" in f for f in factors):
            factors.append(f"Phổ biến: {p_cnt} lượt học")
        if prereq_met:
            factors.append("Đủ điều kiện tiên quyết")

        match_percent = int(min(99, max(55, round(min(1.0, final_score) * 100))))
        breakdown = {
            "model": "hybrid_cbf_cf_pop" if has_cf else "hybrid_cbf_pop",
            "match_percent": match_percent,
            "cbf_score": round(s_cbf, 4),
            "cf_score": round(s_cf, 4),
            "pop_score": round(s_pop, 4),
            "topic_sim": round(st, 4),
            "tfidf_sim": round(sk, 4),
            "diff_sim": round(sd, 4),
            "similar_users_count": cf_meta["similar_users_count"],
            "top_neighbor_sim": cf_meta["top_neighbor_sim"],
            "item_cf_supporters": supporters,
            "popularity_learners": p_cnt,
            "is_weak": is_weak,
            "prerequisites_met": prereq_met,
            "factors": factors[:3],
        }

        candidate_recommendations.append(
            {
                "item": item,
                "score": round(final_score, 4),
                "reason": reason,
                "score_breakdown": breakdown,
                "rec_type": rec_type,
            }
        )

    type_priority = {"document": 3, "flashcard_set": 2, "quiz": 1, "video": 2}
    candidate_recommendations.sort(
        key=lambda x: (
            x["score"],
            type_priority.get(x["item"].content_type, 0),
            -topic_order_map.get(x["item"].topic_id, 999),
            -x["item"].id,
        ),
        reverse=True,
    )

    existing_recs = {r.item_id: r for r in db.query(Recommendation).filter(Recommendation.user_id == user_id).all()}
    top_candidates = candidate_recommendations[:15]
    target_ids = {cand["item"].id for cand in top_candidates}

    for old_id, old_rec in list(existing_recs.items()):
        if old_id not in target_ids:
            db.delete(old_rec)

    for idx, cand in enumerate(top_candidates):
        item_id = cand["item"].id
        if item_id in existing_recs:
            rec = existing_recs[item_id]
            rec.score = cand["score"]
            rec.rank_position = idx + 1
            rec.reason = cand["reason"]
            rec.score_breakdown = cand["score_breakdown"]
            rec.rec_type = cand["rec_type"]
            rec.generated_at = datetime.utcnow()
        else:
            rec = Recommendation(
                user_id=user_id,
                item_id=item_id,
                score=cand["score"],
                rank_position=idx + 1,
                reason=cand["reason"],
                score_breakdown=cand["score_breakdown"],
                rec_type=cand["rec_type"],
                is_clicked=False,
            )
            db.add(rec)

    db.commit()
    return (
        db.query(Recommendation)
        .filter(Recommendation.user_id == user_id)
        .order_by(
            Recommendation.score.desc(),
            Recommendation.rank_position.asc(),
            Recommendation.id.asc(),
        )
        .all()
    )


def sync_and_get_learning_path(db: Session, user_id: int):
    """Quản lý lộ trình học cá nhân (Mục 7): Đã học, Đang học, Tiếp theo, Chưa mở khóa."""
    profile = db.query(LearningProfile).filter(LearningProfile.user_id == user_id).first()
    topics = db.query(Topic).filter(Topic.is_active == True).order_by(Topic.order_index, Topic.id).all()
    items = db.query(LearningItem).filter(LearningItem.is_active == True).all()
    sessions = db.query(LearningSession).filter(LearningSession.user_id == user_id).all()
    quiz_results = db.query(QuizResult).filter(QuizResult.user_id == user_id).all()
    recs = db.query(Recommendation).filter(Recommendation.user_id == user_id).all()

    mastery_map = _build_prerequisite_context(db, user_id, profile)
    topic_map = {t.id: t for t in topics}
    topic_order = {t.id: (t.order_index if t.order_index is not None else t.id) for t in topics}
    rec_by_item = {r.item_id: r for r in recs}

    session_by_item = {}
    for s in sessions:
        if s.item_id not in session_by_item or s.id > session_by_item[s.item_id].id:
            session_by_item[s.item_id] = s

    best_quiz_by_item = {}
    passed_quiz_items = set()
    for qr in quiz_results:
        if qr.quiz:
            iid = qr.quiz.item_id
            if iid not in best_quiz_by_item or qr.score > best_quiz_by_item[iid]:
                best_quiz_by_item[iid] = qr.score
            if qr.is_passed:
                passed_quiz_items.add(iid)

    diff_rank = {"beginner": 1, "intermediate": 2, "advanced": 3}
    type_rank = {"document": 1, "video": 2, "flashcard_set": 3, "quiz": 4}
    ordered_items = sorted(
        items,
        key=lambda it: (
            topic_order.get(it.topic_id, 999),
            diff_rank.get(it.difficulty, 2),
            type_rank.get(it.content_type, 2),
            it.id,
        ),
    )

    completed_items = []
    in_progress_items = []
    next_items = []
    locked_items = []
    sequence_ids = []

    for it in ordered_items:
        sequence_ids.append(it.id)
        topic = topic_map.get(it.topic_id)
        t_name = topic.name if topic else f"Chủ đề {it.topic_id}"
        t_info = mastery_map.get(it.topic_id)
        prereq_met = t_info["prerequisites_met"] if t_info else True
        missing_prereqs = t_info["missing_prerequisites"] if t_info else []
        missing_prereq_details = t_info.get("missing_prerequisite_details", []) if t_info else []

        sess = session_by_item.get(it.id)
        rec = rec_by_item.get(it.id)
        q_score = best_quiz_by_item.get(it.id)

        is_completed = (sess and sess.status == "completed") or (it.id in passed_quiz_items)
        is_in_progress = (not is_completed) and (sess is not None and sess.status == "in_progress")
        is_locked = (not is_completed) and (not is_in_progress) and (not prereq_met) and (
            it.difficulty == "advanced" or it.content_type == "quiz"
        )

        step = {
            "item_id": it.id,
            "title": it.title,
            "description": it.description,
            "content_type": it.content_type,
            "difficulty": it.difficulty,
            "estimated_minutes": it.estimated_minutes or 15,
            "topic_id": it.topic_id,
            "topic_name": t_name,
            "status": "completed" if is_completed else ("in_progress" if is_in_progress else ("locked" if is_locked else "next")),
            "completion_rate": 1.0 if is_completed else round(sess.completion_rate, 2) if sess else 0.0,
            "quiz_score": q_score,
            "reason": rec.reason if rec else None,
            "score_breakdown": rec.score_breakdown if rec else None,
            "rec_id": rec.id if rec else None,
            "rec_type": rec.rec_type if rec else None,
            "missing_prerequisites": missing_prereqs if is_locked else [],
            "missing_prerequisite_details": missing_prereq_details if is_locked else [],
        }

        if is_completed:
            completed_items.append(step)
        elif is_in_progress:
            in_progress_items.append(step)
        elif is_locked:
            locked_items.append(step)
        else:
            next_items.append(step)

    next_items.sort(
        key=lambda s: (
            1 if s["rec_id"] is not None else 0,
            (s["score_breakdown"] or {}).get("match_percent", 0),
        ),
        reverse=True,
    )

    total_items = len(ordered_items)
    progress_percent = round((len(completed_items) / total_items) * 100.0, 1) if total_items > 0 else 0.0

    lp = (
        db.query(LearningPath)
        .filter(LearningPath.user_id == user_id, LearningPath.is_active == True)
        .first()
    )
    if not lp:
        lp = LearningPath(
            user_id=user_id,
            title="Lộ trình học Cơ sở dữ liệu cá nhân hóa",
            item_sequence=sequence_ids,
            progress_percent=progress_percent,
            is_active=True,
        )
        db.add(lp)
    else:
        lp.item_sequence = sequence_ids
        lp.progress_percent = progress_percent

    db.commit()
    db.refresh(lp)

    return {
        "path_id": lp.id,
        "title": lp.title,
        "progress_percent": progress_percent,
        "total_items": total_items,
        "completed_count": len(completed_items),
        "in_progress_count": len(in_progress_items),
        "next_count": len(next_items),
        "locked_count": len(locked_items),
        "completed_items": completed_items,
        "in_progress_items": in_progress_items,
        "next_items": next_items,
        "locked_items": locked_items,
        "updated_at": lp.updated_at or datetime.utcnow(),
    }


def evaluate_recommendation_effectiveness(db: Session, user_id: int = None):
    """Đánh giá hiệu quả đề xuất dựa trên dữ liệu học tập thực tế (Mục 8)."""
    rec_query = db.query(Recommendation)
    sess_query = db.query(LearningSession).filter(LearningSession.status == "completed")
    quiz_query = db.query(QuizResult).order_by(QuizResult.taken_at.asc())

    if user_id is not None:
        rec_query = rec_query.filter(Recommendation.user_id == user_id)
        sess_query = sess_query.filter(LearningSession.user_id == user_id)
        quiz_query = quiz_query.filter(QuizResult.user_id == user_id)

    recs = rec_query.all()
    completed_pairs = {(s.user_id, s.item_id) for s in sess_query.all()}

    total_recs = len(recs)
    clicked_count = sum(1 for r in recs if r.is_clicked)
    completed_after_rec = sum(1 for r in recs if (r.user_id, r.item_id) in completed_pairs)

    by_type = {}
    for r in recs:
        rtype = r.rec_type or "content"
        if rtype not in by_type:
            by_type[rtype] = {"total": 0, "clicked": 0, "completed": 0, "ctr_percent": 0.0}
        by_type[rtype]["total"] += 1
        if r.is_clicked:
            by_type[rtype]["clicked"] += 1
        if (r.user_id, r.item_id) in completed_pairs:
            by_type[rtype]["completed"] += 1

    for stats in by_type.values():
        stats["ctr_percent"] = round((stats["clicked"] / stats["total"]) * 100.0, 1) if stats["total"] > 0 else 0.0

    quiz_history = defaultdict(list)
    for qr in quiz_query.all():
        if qr.quiz and qr.quiz.item:
            quiz_history[(qr.user_id, qr.quiz.item.topic_id)].append(qr.score)

    improvements = []
    for scores in quiz_history.values():
        if len(scores) >= 2 and scores[0] < 60:
            diff = scores[-1] - scores[0]
            if diff > 0:
                improvements.append(diff)

    return {
        "total_recommendations": total_recs,
        "clicked_count": clicked_count,
        "ctr_percent": round((clicked_count / total_recs) * 100.0, 1) if total_recs > 0 else 0.0,
        "completed_after_rec_count": completed_after_rec,
        "completion_rate_percent": round((completed_after_rec / total_recs) * 100.0, 1) if total_recs > 0 else 0.0,
        "reviewed_topics_improved": len(improvements),
        "avg_quiz_improvement": round(sum(improvements) / len(improvements), 1) if improvements else None,
        "by_type": by_type,
    }
