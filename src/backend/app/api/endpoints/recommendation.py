from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, BackgroundTasks, HTTPException
from sqlalchemy.orm import Session

from app.api import deps
from app.models.models import (
    User,
    Recommendation,
    LearningProfile,
    Topic,
    LearningSession,
    QuizResult,
)
from app.schemas.learning import (
    RecommendationResponse,
    LearningProfile as LearningProfileSchema,
    OnboardingRequest,
    ProfileDetailResponse,
    LearningPathResponse,
    RecommendationEvaluationResponse,
)
from app.ml.recommender import (
    generate_recommendations,
    sync_and_get_learning_path,
    evaluate_recommendation_effectiveness,
    get_popular_learning_items,
)
from app.core.cache import cache_get_json, cache_set_json
from app.ml.profile_builder import update_user_profile, get_topic_mastery_breakdown

router = APIRouter()


@router.get("", response_model=RecommendationResponse)
def get_recommendations(
    background_tasks: BackgroundTasks,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
    force_refresh: bool = False,
):
    """
    Lấy danh sách học liệu gợi ý cho người dùng.
    Mục 33: Mặc định đọc từ cache DB (bảng recommendations), tránh tính toán lại ML không cần thiết.
    Chỉ tính lại khi chưa có bản ghi, thiếu score_breakdown, hoặc force_refresh = True.
    """
    recs = (
        db.query(Recommendation)
        .filter(Recommendation.user_id == current_user.id)
        .order_by(
            Recommendation.score.desc(),
            Recommendation.rank_position.asc(),
            Recommendation.id.asc(),
        )
        .limit(12)
        .all()
    )

    needs_compute = (
        force_refresh
        or len(recs) == 0
        or any(r.score_breakdown is None or "cbf_score" not in r.score_breakdown for r in recs)
    )

    if needs_compute:
        update_user_profile(db, current_user.id)
        generate_recommendations(db, current_user.id)
        recs = (
            db.query(Recommendation)
            .filter(Recommendation.user_id == current_user.id)
            .order_by(
                Recommendation.score.desc(),
                Recommendation.rank_position.asc(),
                Recommendation.id.asc(),
            )
            .limit(12)
            .all()
        )

    return {
        "recommendations": recs,
        "generated_at": recs[0].generated_at if recs else datetime.utcnow(),
    }


@router.get("/profile", response_model=LearningProfileSchema)
def get_learning_profile(
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Lấy hồ sơ học tập (Learning Profile) của người dùng."""
    profile = db.query(LearningProfile).filter(LearningProfile.user_id == current_user.id).first()
    has_history = (
        db.query(LearningSession).filter(LearningSession.user_id == current_user.id).count() > 0
        or db.query(QuizResult).filter(QuizResult.user_id == current_user.id).count() > 0
    )
    if profile and has_history:
        VN_OFFSET = timedelta(hours=7)
        today_str = str((datetime.utcnow() + VN_OFFSET).date())
        current_dates = set(profile.active_dates or [])
        if today_str not in current_dates:
            current_dates.add(today_str)
            profile.active_dates = sorted(list(current_dates), reverse=True)[:60]
            db.commit()

    profile = update_user_profile(db, current_user.id)
    return profile


@router.get("/profile/detail", response_model=ProfileDetailResponse)
def get_learning_profile_detail(
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """
    Hồ sơ học tập chi tiết (Mục 1 & Mục 2):
    - Tổng hợp năng lực theo từng chủ đề (Đã nắm vững / Đang học / Cần ôn tập / Chưa học)
    - Điều kiện kiến thức tiên quyết từng chủ đề
    - Lịch sử hoạt động học tập & kiểm tra gần đây
    """
    profile = db.query(LearningProfile).filter(LearningProfile.user_id == current_user.id).first()
    if not profile:
        profile = update_user_profile(db, current_user.id)

    topic_masteries = get_topic_mastery_breakdown(db, current_user.id, profile)

    summary = {
        "total_topics": len(topic_masteries),
        "mastered_count": sum(1 for t in topic_masteries if t["status"] == "mastered"),
        "in_progress_count": sum(1 for t in topic_masteries if t["status"] == "in_progress"),
        "weak_count": sum(1 for t in topic_masteries if t["status"] == "weak"),
        "not_started_count": sum(1 for t in topic_masteries if t["status"] == "not_started"),
    }

    # Thu thập 10 hoạt động học tập gần nhất (Bài học + Quiz)
    activities = []
    recent_sessions = (
        db.query(LearningSession)
        .filter(LearningSession.user_id == current_user.id)
        .order_by(LearningSession.started_at.desc())
        .limit(8)
        .all()
    )
    for s in recent_sessions:
        if s.item:
            activities.append(
                {
                    "activity_type": "flashcard" if s.item.content_type == "flashcard_set" else "lesson",
                    "item_id": s.item_id,
                    "title": s.item.title,
                    "topic_name": s.item.topic.name if s.item.topic else "Cơ sở dữ liệu",
                    "status": s.status,
                    "score": round((s.completion_rate or 0) * 100, 0),
                    "timestamp": s.ended_at or s.started_at,
                }
            )

    recent_quizzes = (
        db.query(QuizResult)
        .filter(QuizResult.user_id == current_user.id)
        .order_by(QuizResult.taken_at.desc())
        .limit(8)
        .all()
    )
    for qr in recent_quizzes:
        if qr.quiz and qr.quiz.item:
            activities.append(
                {
                    "activity_type": "quiz",
                    "item_id": qr.quiz.item_id,
                    "title": qr.quiz.title or qr.quiz.item.title,
                    "topic_name": qr.quiz.item.topic.name if qr.quiz.item.topic else "Cơ sở dữ liệu",
                    "status": "passed" if qr.is_passed else "failed",
                    "score": round(qr.score, 1),
                    "timestamp": qr.taken_at,
                }
            )

    activities.sort(key=lambda a: a["timestamp"] or datetime.min, reverse=True)

    return {
        "profile": profile,
        "topic_masteries": topic_masteries,
        "summary": summary,
        "recent_activities": activities[:10],
    }


@router.get("/learning-path", response_model=LearningPathResponse)
def get_learning_path(
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """
    Quản lý lộ trình học tập cá nhân (Mục 7):
    Trả về 4 danh sách: Đã học, Đang học, Tiếp theo và Chưa mở khóa (thiếu tiên quyết).
    """
    # Đảm bảo đã có gợi ý để ưu tiên hóa mục "Tiếp theo"
    has_recs = db.query(Recommendation).filter(Recommendation.user_id == current_user.id).count() > 0
    if not has_recs:
        update_user_profile(db, current_user.id)
        generate_recommendations(db, current_user.id)

    return sync_and_get_learning_path(db, current_user.id)


@router.get("/evaluation", response_model=RecommendationEvaluationResponse)
def get_recommendation_evaluation(
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """
    Đánh giá hiệu quả đề xuất dựa trên dữ liệu học tập thực tế (Mục 8).
    """
    return evaluate_recommendation_effectiveness(db, user_id=current_user.id)


@router.get("/popular")
def get_popular_items(
    limit: int = 6,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """
    Lọc theo độ phổ biến (Popularity-Based Filtering):
    Trả về các học liệu được học và ôn luyện nhiều nhất toàn hệ thống (cache Redis 60s).
    """
    cache_key = f"popular_items:{limit}"
    cached = cache_get_json(cache_key)
    if cached is not None:
        return {"items": cached}

    items = get_popular_learning_items(db, limit=limit)
    cache_set_json(cache_key, items, ttl_seconds=60)
    return {"items": items}


@router.post("/onboarding", response_model=LearningProfileSchema)
def submit_onboarding(
    request: OnboardingRequest,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Lưu kết quả khảo sát đầu vào và tạo profile cá nhân hóa ngay lập tức."""
    profile = db.query(LearningProfile).filter(LearningProfile.user_id == current_user.id).first()
    if not profile:
        profile = LearningProfile(user_id=current_user.id)
        db.add(profile)

    topic_scores = {}
    for tid in request.interested_topic_ids:
        topic_scores[str(tid)] = 1.0

    profile.topic_scores = topic_scores
    profile.preferred_difficulty = request.preferred_difficulty
    profile.is_onboarded = True
    profile.learning_streak = 0

    all_topics = db.query(Topic).order_by(Topic.id).all()
    profile_vector = [topic_scores.get(str(t.id), 0.0) for t in all_topics]

    profile.profile_vector = profile_vector
    db.commit()
    db.refresh(profile)

    generate_recommendations(db, current_user.id)
    return profile


@router.post("/{rec_id}/click")
def track_recommendation_click(
    rec_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Ghi nhận lượt nhấp chuột vào học liệu gợi ý để tính toán CTR."""
    rec = (
        db.query(Recommendation)
        .filter(
            Recommendation.id == rec_id,
            Recommendation.user_id == current_user.id,
        )
        .first()
    )
    if not rec:
        raise HTTPException(status_code=404, detail="Gợi ý không tồn tại")

    if not rec.is_clicked:
        rec.is_clicked = True
        rec.clicked_at = datetime.utcnow()
        db.commit()
    return {"ok": True, "rec_id": rec.id, "is_clicked": rec.is_clicked}


@router.post("/item/{item_id}/click")
def track_item_click(
    item_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Khi học viên bắt đầu học một item, nếu item đó nằm trong gợi ý gần nhất thì tự động ghi nhận is_clicked = True."""
    rec = (
        db.query(Recommendation)
        .filter(
            Recommendation.item_id == item_id,
            Recommendation.user_id == current_user.id,
        )
        .order_by(Recommendation.generated_at.desc())
        .first()
    )

    if rec and not rec.is_clicked:
        rec.is_clicked = True
        rec.clicked_at = datetime.utcnow()
        db.commit()
        return {"ok": True, "tracked": True}
    return {"ok": True, "tracked": False}
