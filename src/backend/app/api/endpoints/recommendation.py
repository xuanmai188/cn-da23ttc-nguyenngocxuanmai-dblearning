from fastapi import APIRouter, Depends, BackgroundTasks, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime

from app.api import deps
from app.models.models import User, Recommendation, LearningProfile, Topic, LearningSession
from app.schemas.learning import RecommendationResponse, LearningProfile as LearningProfileSchema, OnboardingRequest
from app.ml.recommender import generate_recommendations
from app.ml.profile_builder import update_user_profile

router = APIRouter()

@router.get("", response_model=RecommendationResponse)
def get_recommendations(
    background_tasks: BackgroundTasks,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
    force_refresh: bool = False
):
    """
    Lấy danh sách học liệu gợi ý cho người dùng.
    Mặc định lấy từ database cache (bảng recommendations).
    Nếu force_refresh = True, sẽ chạy lại thuật toán ML.
    """
    # Luôn tự động cập nhật hồ sơ năng lực và tính toán lại gợi ý phù hợp nhất
    update_user_profile(db, current_user.id)
    generate_recommendations(db, current_user.id)

    recs = db.query(Recommendation).filter(
        Recommendation.user_id == current_user.id
    ).order_by(
        Recommendation.score.desc(),
        Recommendation.rank_position.asc(),
        Recommendation.id.asc()
    ).limit(12).all()
    
    return {
        "recommendations": recs,
        "generated_at": recs[0].generated_at if recs else datetime.utcnow()
    }


@router.get("/profile", response_model=LearningProfileSchema)
def get_learning_profile(
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db)
):
    """Lấy hồ sơ học tập (Learning Profile) của người dùng."""
    # Ghi nhận ngày truy cập Dashboard cho học viên đã có lịch sử học tập
    profile = db.query(LearningProfile).filter(LearningProfile.user_id == current_user.id).first()
    has_history = db.query(LearningSession).filter(LearningSession.user_id == current_user.id).count() > 0 or \
                  db.query(QuizResult).filter(QuizResult.user_id == current_user.id).count() > 0
    if profile and has_history:
        from datetime import datetime, timedelta
        VN_OFFSET = timedelta(hours=7)
        today_str = str((datetime.utcnow() + VN_OFFSET).date())
        current_dates = set(profile.active_dates or [])
        current_dates.add(today_str)
        profile.active_dates = sorted(list(current_dates), reverse=True)[:60]
        db.commit()

    # Cập nhật profile để đảm bảo chuỗi học tập (streak) và thống kê luôn chính xác nhất khi load dashboard
    profile = update_user_profile(db, current_user.id)
    return profile

@router.post("/onboarding", response_model=LearningProfileSchema)
def submit_onboarding(
    request: OnboardingRequest,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db)
):
    """Lưu kết quả khảo sát đầu vào và tạo profile cá nhân hóa ngay lập tức."""
    profile = db.query(LearningProfile).filter(LearningProfile.user_id == current_user.id).first()
    if not profile:
        profile = LearningProfile(user_id=current_user.id)
        db.add(profile)
    
    # 1. Khởi tạo topic_scores với mức điểm 1.0 cho các chủ đề được chọn
    topic_scores = {}
    for tid in request.interested_topic_ids:
        topic_scores[str(tid)] = 1.0
        
    profile.topic_scores = topic_scores
    profile.preferred_difficulty = request.preferred_difficulty
    profile.is_onboarded = True
    profile.learning_streak = 0
    
    # 2. Tạo profile_vector
    all_topics = db.query(Topic).order_by(Topic.id).all()
    profile_vector = []
    for t in all_topics:
        tid = str(t.id)
        profile_vector.append(topic_scores.get(tid, 0.0))
        
    profile.profile_vector = profile_vector
    db.commit()
    db.refresh(profile)
    
    # 3. Kích hoạt thuật toán cập nhật Gợi ý ngay lập tức
    generate_recommendations(db, current_user.id)
    
    return profile


@router.post("/{rec_id}/click")
def track_recommendation_click(
    rec_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db)
):
    """Ghi nhận lượt nhấp chuột vào học liệu gợi ý để tính toán CTR."""
    rec = db.query(Recommendation).filter(
        Recommendation.id == rec_id,
        Recommendation.user_id == current_user.id
    ).first()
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
    db: Session = Depends(deps.get_db)
):
    """Khi học viên bắt đầu học một item, nếu item đó nằm trong gợi ý gần nhất thì tự động ghi nhận is_clicked = True."""
    rec = db.query(Recommendation).filter(
        Recommendation.item_id == item_id,
        Recommendation.user_id == current_user.id
    ).order_by(Recommendation.generated_at.desc()).first()
    
    if rec and not rec.is_clicked:
        rec.is_clicked = True
        rec.clicked_at = datetime.utcnow()
        db.commit()
        return {"ok": True, "tracked": True}
    return {"ok": True, "tracked": False}
