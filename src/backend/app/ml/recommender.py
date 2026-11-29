import json
from collections import defaultdict
import numpy as np
from sqlalchemy.orm import Session
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.models.models import (
    LearningProfile, LearningItem, Recommendation, Topic, 
    LearningSession, Quiz, QuizResult
)

DIFFICULTY_LEVELS = ['beginner', 'intermediate', 'advanced']
DIFF_PRIORS = {
    'beginner': np.array([0.80, 0.20, 0.00]),
    'intermediate': np.array([0.20, 0.70, 0.10]),
    'advanced': np.array([0.05, 0.35, 0.60])
}

# Trọng số kết hợp đa đặc trưng (Tổng = 1.0)
WEIGHT_TOPIC = 0.50     # Chủ đề: định hướng môn học cốt lõi
WEIGHT_TFIDF = 0.30     # Từ khóa TF-IDF: phân hóa chiều sâu nội dung & ngữ nghĩa
WEIGHT_DIFF = 0.20      # Cấp độ khó: cá nhân hóa theo năng lực người học


def build_and_persist_tfidf_features(db: Session, items):
    """
    Tính ma trận TF-IDF cho tất cả bài học dựa trên keywords.
    Đồng thời cập nhật trường tfidf_vector trong CSDL cho các bài học nếu chưa có.
    """
    corpus = [" ".join(item.keywords) if item.keywords else "" for item in items]
    vectorizer = TfidfVectorizer(token_pattern=r"(?u)\b[\w-]+\b")
    tfidf_matrix = vectorizer.fit_transform(corpus).toarray()
    vocab = vectorizer.get_feature_names_out()
    
    # Cập nhật tfidf_vector vào DB cho bài học nếu thiếu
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
    """
    Tính toán ma trận đa đặc trưng (Multi-Feature Item Matrix) cho bài học:
    1. Topic One-Hot (9 chiều)
    2. Difficulty One-Hot (3 chiều: beginner, intermediate, advanced)
    3. Keyword TF-IDF Matrix (191 chiều)
    """
    items = db.query(LearningItem).filter(LearningItem.is_active == True).order_by(LearningItem.id).all()
    all_topics = db.query(Topic).order_by(Topic.id).all()
    topic_ids = [t.id for t in all_topics]
    
    if not items:
        return None, None, None, [], topic_ids, []

    # 1. Topic One-Hot Matrix
    topic_matrix = np.array([[1.0 if item.topic_id == tid else 0.0 for tid in topic_ids] for item in items])
    
    # 2. Difficulty One-Hot Matrix
    diff_matrix = np.array([[1.0 if item.difficulty == d else 0.0 for d in DIFFICULTY_LEVELS] for item in items])
    
    # 3. Keyword TF-IDF Matrix
    tfidf_matrix, vocab = build_and_persist_tfidf_features(db, items)
    
    return topic_matrix, diff_matrix, tfidf_matrix, items, topic_ids, vocab


def generate_cold_start_recommendations(db: Session, user_id: int):
    """
    Cold Start Strategy (Giải quyết triệt để H7 & H8):
    - Dành cho học viên mới chưa có lịch sử học tập.
    - Sắp xếp lộ trình khởi đầu sư phạm: bài tài liệu/flashcard cơ bản theo thứ tự chủ đề.
    - Tính điểm giảm dần phản ánh lộ trình học tập nền tảng (0.95 -> 0.60), KHÔNG gán 0.0.
    - Gán thứ hạng rank_position xác định tuyệt đối (deterministic tie-break).
    - Tạo lý do sư phạm minh bạch theo từng bài học cụ thể.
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

    candidate_items = db.query(LearningItem).filter(
        LearningItem.is_active == True,
        LearningItem.content_type.in_(['document', 'flashcard_set'])
    ).all()

    # Sắp xếp ưu tiên:
    # 1. Thuộc chủ đề đã chọn lúc onboarding (nếu có)
    # 2. Cấp độ khó ưu tiên (ưu tiên beginner trước)
    # 3. Loại bài học (document trước flashcard)
    # 4. Thứ tự chủ đề (Topic order_index tăng dần)
    # 5. ID bài học tăng dần
    def cold_sort_key(item):
        is_interested = 1 if item.topic_id in interested_topic_ids else 0
        diff_score = 2 if item.difficulty == preferred_diff else (1 if item.difficulty == 'beginner' else 0)
        type_score = 2 if item.content_type == 'document' else 1
        t_order = topic_order_map.get(item.topic_id, 999)
        return (is_interested, diff_score, type_score, -t_order, -item.id)

    candidate_items.sort(key=cold_sort_key, reverse=True)
    cold_items = candidate_items[:8]

    # M8: Bảo toàn trạng thái is_clicked và clicked_at khi làm mới gợi ý Cold Start
    existing_recs = {r.item_id: r for r in db.query(Recommendation).filter(Recommendation.user_id == user_id).all()}
    target_ids = {it.id for it in cold_items}

    # Xóa những gợi ý cũ không còn được đề xuất
    for old_id, old_rec in list(existing_recs.items()):
        if old_id not in target_ids:
            db.delete(old_rec)

    seen_topics = set()
    for idx, item in enumerate(cold_items):
        prog_score = round(max(0.60, 0.95 - (idx * 0.05)), 4)
        tname = topic_name_map.get(item.topic_id, f"Chủ đề {item.topic_id}")

        if item.topic_id in interested_topic_ids:
            if item.topic_id not in seen_topics and item.content_type == 'document':
                reason = f"Bài học nền tảng thuộc chủ đề bạn quan tâm khởi đầu ({tname})"
            elif item.content_type == 'flashcard_set':
                reason = f"Bộ thẻ ghi nhớ củng cố nhanh kiến thức ({tname})"
            else:
                reason = f"Bài học tiếp theo trong chủ đề bạn đã chọn ({tname})"
        else:
            if item.topic_id not in seen_topics and item.content_type == 'document':
                reason = f"Bài học nền tảng mở đầu chương trình môn học ({tname})"
            elif item.content_type == 'flashcard_set':
                reason = f"Bộ thẻ ghi nhớ củng cố kiến thức cơ bản ({tname})"
            else:
                reason = f"Bài học lý thuyết trọng tâm theo lộ trình cơ bản ({tname})"

        seen_topics.add(item.topic_id)

        if item.id in existing_recs:
            rec = existing_recs[item.id]
            rec.score = prog_score
            rec.rank_position = idx + 1
            rec.reason = reason
            rec.rec_type = "cold_start"
            # Giữ nguyên is_clicked và clicked_at!
        else:
            rec = Recommendation(
                user_id=user_id,
                item_id=item.id,
                score=prog_score,
                rank_position=idx + 1,
                reason=reason,
                rec_type="cold_start",
                is_clicked=False
            )
            db.add(rec)

    db.commit()
    return db.query(Recommendation).filter(
        Recommendation.user_id == user_id
    ).order_by(
        Recommendation.score.desc(),
        Recommendation.rank_position.asc(),
        Recommendation.id.asc()
    ).all()

    return []


def build_user_vectors(db: Session, user_id: int, profile: LearningProfile, 
                       topic_ids: list, items: list, item_tfidf_matrix: np.ndarray, vocab: list):
    """
    Xây dựng vector đa đặc trưng cho người học:
    1. Topic Preference Vector (u_topic)
    2. Difficulty Preference Vector (u_diff)
    3. Keyword Interest Vector (u_tfidf)
    """
    # 1. Topic Vector
    u_topic = np.array(profile.profile_vector, dtype=float).reshape(1, -1)
    
    # 2. Difficulty Vector
    pref = profile.preferred_difficulty or 'beginner'
    u_diff = DIFF_PRIORS.get(pref, DIFF_PRIORS['beginner']).copy()
    u_diff = u_diff.reshape(1, -1)
    
    # 3. Lấy lịch sử học tập & làm quiz
    completed_sessions = db.query(LearningSession).filter(
        LearningSession.user_id == user_id,
        LearningSession.status == "completed"
    ).all()
    completed_item_ids = {s.item_id for s in completed_sessions}

    passed_quizzes = db.query(Quiz.item_id).join(QuizResult).filter(
        QuizResult.user_id == user_id,
        QuizResult.is_passed == True
    ).all()
    completed_item_ids.update({q[0] for q in passed_quizzes})
    
    # Thống kê số bài lý thuyết đã hoàn thành theo từng topic (để kiểm tra quy tắc prerequisite)
    completed_theory_counts = defaultdict(int)
    for s in completed_sessions:
        if s.item and s.item.content_type in ['document', 'flashcard_set']:
            completed_theory_counts[s.item.topic_id] += 1
            
    # Xây dựng User Keyword Vector (u_tfidf) từ các bài đã học
    studied_indices = [idx for idx, it in enumerate(items) if it.id in completed_item_ids]
    if studied_indices:
        u_tfidf = np.mean(item_tfidf_matrix[studied_indices], axis=0).reshape(1, -1)
    else:
        # Nếu chưa học bài nào nhưng đã chọn chủ đề quan tâm lúc onboarding
        int_topic_indices = [
            idx for idx, it in enumerate(items) 
            if profile.profile_vector and topic_ids.index(it.topic_id) < len(profile.profile_vector) 
            and profile.profile_vector[topic_ids.index(it.topic_id)] > 0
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

    return u_topic, u_diff, u_tfidf, completed_item_ids, completed_theory_counts


def generate_recommendations(db: Session, user_id: int):
    """
    Thuật toán Content-Based Filtering Đa Đặc Trưng (Multi-Feature CBF):
    - Kết hợp trọng số: Chủ đề (50%), Từ khóa TF-IDF (30%), Độ khó (20%)
    - Ràng buộc sư phạm: Chưa học lý thuyết chủ đề thì chưa gợi ý Quiz của chủ đề đó
    - Ưu tiên củng cố: Cộng điểm ưu tiên (+0.35) cho chủ đề có kết quả kiểm tra chưa đạt
    - Sắp xếp và Tie-Break tuyệt đối (H7): Điểm giảm dần -> Loại bài sư phạm -> Thứ tự chủ đề -> Item ID
    - Gán rank_position cố định và truy vấn có tie-break đảm bảo thứ tự luôn ổn định (idempotent)
    - Lý do gợi ý minh bạch, phản ánh đúng đặc trưng và trạng thái học viên
    """
    # 1. Lấy Learning Profile của người dùng
    profile = db.query(LearningProfile).filter(LearningProfile.user_id == user_id).first()
    if not profile or not profile.profile_vector:
        return generate_cold_start_recommendations(db, user_id)
    
    # Kiểm tra nếu profile vector toàn 0 -> Cold Start
    if np.sum(np.abs(np.array(profile.profile_vector))) < 0.01:
        return generate_cold_start_recommendations(db, user_id)
        
    # 2. Tính toán ma trận đặc trưng các bài học
    item_topic_matrix, item_diff_matrix, item_tfidf_matrix, items, topic_ids, vocab = compute_item_features(db)
    if not items:
        return []
        
    all_topics = db.query(Topic).all()
    topic_map = {t.id: t.name for t in all_topics}
    topic_order_map = {t.id: (t.order_index if t.order_index is not None else t.id) for t in all_topics}
    
    # Thống kê tổng số bài lý thuyết theo từng chủ đề
    total_theory_counts = defaultdict(int)
    for it in items:
        if it.content_type in ['document', 'flashcard_set']:
            total_theory_counts[it.topic_id] += 1

    # 3. Xây dựng User Feature Vectors
    u_topic, u_diff, u_tfidf, completed_item_ids, completed_theory_counts = build_user_vectors(
        db, user_id, profile, topic_ids, items, item_tfidf_matrix, vocab
    )
    
    # 4. Tính toán độ tương đồng Cosine cho từng thành phần đặc trưng
    sim_topic = cosine_similarity(u_topic, item_topic_matrix)[0]
    sim_diff = cosine_similarity(u_diff, item_diff_matrix)[0]
    
    if np.sum(np.abs(u_tfidf)) > 1e-6:
        sim_tfidf = cosine_similarity(u_tfidf, item_tfidf_matrix)[0]
    else:
        sim_tfidf = np.zeros(len(items))

    # 5. Xác định các chủ đề học viên kiểm tra chưa đạt (Cần ôn tập)
    weak_topic_ids = set()
    failed_quiz_item_ids = set()
    recent_quiz_results = db.query(QuizResult).filter(
        QuizResult.user_id == user_id
    ).order_by(QuizResult.taken_at.desc()).limit(10).all()

    for qr in recent_quiz_results:
        if not qr.is_passed or qr.score < 60:
            if qr.quiz and qr.quiz.item:
                weak_topic_ids.add(qr.quiz.item.topic_id)
                failed_quiz_item_ids.add(qr.quiz.item_id)

    # 6. Đánh giá, chấm điểm và áp dụng quy tắc sư phạm
    candidate_recommendations = []
    for idx, item in enumerate(items):
        is_weak = item.topic_id in weak_topic_ids

        # Xử lý bài đã học / làm xong:
        if item.id in completed_item_ids:
            # Nếu KHÔNG thuộc chủ đề yếu -> loại bỏ để tránh học lặp lại
            if not is_weak:
                continue
            # Nếu thuộc chủ đề yếu:
            # - Quiz: Chỉ gợi ý lại nếu quiz này thực sự chưa đạt (failed)
            if item.content_type == 'quiz' and item.id not in failed_quiz_item_ids:
                continue
            # - Document: Khi ôn tập, chỉ ưu tiên bài cơ bản hoặc flashcard, tránh bài quá sâu
            if item.content_type == 'document' and item.difficulty == 'advanced':
                continue

        # Quy tắc sư phạm 1: Nếu là bài Quiz, chỉ gợi ý khi học viên đã học ít nhất 1 bài lý thuyết của chủ đề đó
        if item.content_type == 'quiz' and not is_weak:
            theory_done = completed_theory_counts.get(item.topic_id, 0)
            if theory_done == 0:
                continue  # Bỏ qua quiz nếu chưa học lý thuyết

        # Tính điểm kết hợp đa đặc trưng: Topic (0.5) + TF-IDF (0.3) + Difficulty (0.2)
        st = float(sim_topic[idx])
        sk = float(sim_tfidf[idx])
        sd = float(sim_diff[idx])
        base_score = WEIGHT_TOPIC * st + WEIGHT_TFIDF * sk + WEIGHT_DIFF * sd

        # Quy tắc sư phạm 2: Điều chỉnh theo tiến độ lý thuyết của chủ đề
        if item.content_type == 'quiz' and not is_weak:
            total_theory = total_theory_counts.get(item.topic_id, 1)
            theory_done = completed_theory_counts.get(item.topic_id, 0)
            if theory_done < total_theory:
                base_score *= 0.90  # Ưu tiên học tiếp tài liệu/flashcard trước

        # Thưởng điểm ưu tiên cho chủ đề yếu (cần ôn tập củng cố lỗ hổng)
        final_score = base_score + (0.40 if is_weak else 0.0)

        # Thưởng điểm ưu tiên theo năng lực thực tế của học viên:
        # Nếu học viên giỏi (preferred_diff = advanced) -> ưu tiên bài advanced / intermediate
        if profile.preferred_difficulty == 'advanced' and not is_weak:
            if item.difficulty == 'advanced':
                final_score += 0.25
            elif item.difficulty == 'intermediate':
                final_score += 0.12

        # Tạo lý do gợi ý minh bạch (Dynamic Transparent Reason)
        topic_name = topic_map.get(item.topic_id, f"Chủ đề {item.topic_id}")
        if is_weak:
            if item.content_type == 'quiz':
                reason = f"Làm lại bài kiểm tra chủ đề '{topic_name}' để củng cố điểm số"
            elif item.content_type == 'flashcard_set':
                reason = f"Ôn tập nhanh Flashcard kiến thức cốt lõi chủ đề '{topic_name}'"
            else:
                reason = f"Cần ôn tập lại lý thuyết chủ đề '{topic_name}' do kết quả kiểm tra chưa đạt"
            rec_type = "review"
        elif profile.preferred_difficulty == 'advanced' and item.difficulty in ['advanced', 'intermediate']:
            reason = f"Đã nắm vững nền tảng, đề xuất thử thách nâng cao ({item.difficulty})"
            rec_type = "content"
        elif profile.preferred_difficulty == 'intermediate' and item.difficulty == 'intermediate':
            reason = f"Đề xuất bài học cấp độ trung cấp ({item.difficulty}) theo tiến độ"
            rec_type = "content"
        elif len(completed_item_ids) == 0:
            # Học viên mới onboarding (chưa có session học nào hoàn thành)
            if st > 0.4:
                reason = f"Phù hợp với chủ đề '{topic_name}' bạn đã chọn quan tâm khi bắt đầu"
            elif sd >= 0.8 and item.difficulty == profile.preferred_difficulty:
                reason = f"Phù hợp với cấp độ học tập khởi đầu của bạn ({item.difficulty})"
            else:
                reason = "Bài học đề xuất dựa trên chủ đề khởi đầu được quan tâm"
            rec_type = "content"
        elif sk >= 0.25 and sk >= st * 0.4:
            reason = "Nội dung có từ khóa liên quan trực tiếp đến các bài học bạn đã hoàn thành"
            rec_type = "content"
        elif sd >= 0.8 and item.difficulty == profile.preferred_difficulty:
            reason = f"Phù hợp với cấp độ học tập hiện tại của bạn ({item.difficulty})"
            rec_type = "content"
        elif st > 0.4:
            reason = f"Phù hợp với chủ đề '{topic_name}' bạn đang tập trung học tập"
            rec_type = "content"
        else:
            reason = "Bài học tiếp theo được gợi ý theo lộ trình cá nhân hóa của bạn"
            rec_type = "content"

        candidate_recommendations.append({
            'item': item,
            'score': round(final_score, 4),
            'reason': reason,
            'rec_type': rec_type,
            'topic_sim': round(st, 4),
            'tfidf_sim': round(sk, 4),
            'diff_sim': round(sd, 4)
        })

    # 7. Sắp xếp danh sách gợi ý theo chuỗi Tie-Break sư phạm chặt chẽ (Giải quyết H7)
    # Thứ tự ưu tiên:
    # 1. Điểm tổng hợp (score giảm dần)
    # 2. Loại bài học: document (3) > flashcard_set (2) > quiz (1)
    # 3. Thứ tự chủ đề (Topic order_index tăng dần: học các chủ đề nền tảng trước)
    # 4. Item ID tăng dần (tính ổn định tuyệt đối - deterministic tie-breaker)
    type_priority = {'document': 3, 'flashcard_set': 2, 'quiz': 1, 'video': 2}
    candidate_recommendations.sort(
        key=lambda x: (
            x['score'],
            type_priority.get(x['item'].content_type, 0),
            -topic_order_map.get(x['item'].topic_id, 999),
            -x['item'].id
        ),
        reverse=True
    )

    # M8: Bảo toàn trạng thái is_clicked và clicked_at khi làm mới gợi ý
    existing_recs = {r.item_id: r for r in db.query(Recommendation).filter(Recommendation.user_id == user_id).all()}
    top_candidates = candidate_recommendations[:15]
    target_ids = {cand['item'].id for cand in top_candidates}

    # Xóa các gợi ý cũ không còn trong danh sách hoặc đã học xong
    for old_id, old_rec in list(existing_recs.items()):
        if old_id not in target_ids:
            db.delete(old_rec)

    for idx, cand in enumerate(top_candidates):
        item_id = cand['item'].id
        if item_id in existing_recs:
            rec = existing_recs[item_id]
            rec.score = cand['score']
            rec.rank_position = idx + 1
            rec.reason = cand['reason']
            rec.rec_type = cand['rec_type']
            # Giữ nguyên is_clicked và clicked_at cũ!
        else:
            rec = Recommendation(
                user_id=user_id,
                item_id=item_id,
                score=cand['score'],
                rank_position=idx + 1,
                reason=cand['reason'],
                rec_type=cand['rec_type'],
                is_clicked=False
            )
            db.add(rec)

    db.commit()
    return db.query(Recommendation).filter(
        Recommendation.user_id == user_id
    ).order_by(
        Recommendation.score.desc(),
        Recommendation.rank_position.asc(),
        Recommendation.id.asc()
    ).all()

    return []
