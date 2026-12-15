from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from app.api import deps
from app.models.models import Topic, LearningItem, LearningSession, User, Recommendation, Quiz, QuizResult
from app.ml.profile_builder import update_user_profile
from app.ml.recommender import generate_recommendations
from app.services.gamification_service import sync_user_gamification
from app.schemas.learning import Topic as TopicSchema, TopicDetail as TopicDetailSchema, LearningItem as LearningItemSchema, LearningSession as LearningSessionSchema, LearningSessionCreate, LearningSessionUpdate


def run_profile_update(user_id: int):
    db = next(deps.get_db())
    try:
        update_user_profile(db, user_id)
        generate_recommendations(db, user_id)
        sync_user_gamification(db, user_id)
    except Exception as e:
        import logging
        logging.getLogger(__name__).error(f"Error in run_profile_update for user {user_id}: {e}")
    finally:
        db.close()

router = APIRouter()

@router.get("/topics", response_model=List[TopicSchema])
def get_topics(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    """Lấy danh sách các chủ đề kèm tiến trình bài học của user hiện tại."""
    topics = db.query(Topic).filter(Topic.is_active == True).order_by(Topic.order_index).all()

    # Lấy danh sách item đã hoàn thành của user
    completed_session_items = set(
        row[0] for row in db.query(LearningSession.item_id).filter(
            LearningSession.user_id == current_user.id,
            LearningSession.status == "completed"
        ).all()
    )
    passed_quiz_items = set(
        row[0] for row in db.query(Quiz.item_id).join(QuizResult).filter(
            QuizResult.user_id == current_user.id,
            QuizResult.is_passed == True
        ).all()
    )
    all_completed_item_ids = completed_session_items.union(passed_quiz_items)

    result = []
    for topic in topics:
        items = db.query(LearningItem).filter(
            LearningItem.topic_id == topic.id,
            LearningItem.is_active == True
        ).all()
        total = len(items)
        completed = sum(1 for item in items if item.id in all_completed_item_ids)
        percent = round((completed / total * 100)) if total > 0 else 0

        t_data = TopicSchema(
            id=topic.id,
            name=topic.name,
            slug=topic.slug,
            description=topic.description,
            icon=topic.icon,
            color=topic.color,
            order_index=topic.order_index,
            is_active=topic.is_active,
            total_items=total,
            completed_items=completed,
            progress_percent=percent
        )
        result.append(t_data)

    return result


@router.get("/topics/{topic_id}", response_model=TopicDetailSchema)
def get_topic_detail(
    topic_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    """Lấy chi tiết 1 chủ đề kèm danh sách bài học."""
    topic = db.query(Topic).filter(Topic.id == topic_id, Topic.is_active == True).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Không tìm thấy chủ đề")
    
    # Lấy danh sách learning items của topic này
    items = db.query(LearningItem).filter(
        LearningItem.topic_id == topic_id, 
        LearningItem.is_active == True
    ).order_by(LearningItem.id).all()
    
    # Trả về kèm items
    setattr(topic, 'items', items)
    return topic

@router.get("/items", response_model=List[LearningItemSchema])
def get_learning_items(
    topic_id: Optional[int] = None,
    content_type: Optional[str] = None,
    difficulty: Optional[str] = None,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    """Lấy danh sách học liệu có lọc."""
    query = db.query(LearningItem).filter(LearningItem.is_active == True)
    
    if topic_id:
        query = query.filter(LearningItem.topic_id == topic_id)
    if content_type:
        query = query.filter(LearningItem.content_type == content_type)
    if difficulty:
        query = query.filter(LearningItem.difficulty == difficulty)
        
    return query.all()


@router.get("/items/{item_id}", response_model=LearningItemSchema)
def get_learning_item(
    item_id: int, 
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    """Lấy chi tiết 1 học liệu."""
    item = db.query(LearningItem).filter(LearningItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Không tìm thấy học liệu")
    
    # Tăng view_count
    item.view_count += 1
    db.commit()
    
    return item


@router.post("/sessions", response_model=LearningSessionSchema)
def start_learning_session(
    session_in: LearningSessionCreate,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db)
):
    """Bắt đầu một phiên học mới (Mở tài liệu/video)."""
    item = db.query(LearningItem).filter(LearningItem.id == session_in.item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Không tìm thấy học liệu")

    # Nếu đã có session in_progress thì trả lại ngay (tránh tạo nhiều session)
    existing_inprogress = db.query(LearningSession).filter(
        LearningSession.user_id == current_user.id,
        LearningSession.item_id == session_in.item_id,
        LearningSession.status == "in_progress"
    ).first()

    if existing_inprogress:
        # M7: Đánh dấu click nếu mở lại session
        rec = db.query(Recommendation).filter(
            Recommendation.user_id == current_user.id,
            Recommendation.item_id == session_in.item_id,
            Recommendation.is_clicked == False
        ).first()
        if rec:
            from datetime import datetime
            rec.is_clicked = True
            rec.clicked_at = datetime.utcnow()
            db.commit()
        return existing_inprogress

    # Nếu đã có session completed, trả về session đó (không tạo mới)
    existing_completed = db.query(LearningSession).filter(
        LearningSession.user_id == current_user.id,
        LearningSession.item_id == session_in.item_id,
        LearningSession.status == "completed"
    ).order_by(LearningSession.id.desc()).first()

    if existing_completed:
        return existing_completed

    # M7: Đánh dấu is_clicked khi học viên click mở học liệu (Impression -> Click)
    rec = db.query(Recommendation).filter(
        Recommendation.user_id == current_user.id,
        Recommendation.item_id == session_in.item_id,
        Recommendation.is_clicked == False
    ).first()
    if rec:
        from datetime import datetime
        rec.is_clicked = True
        rec.clicked_at = datetime.utcnow()

    session = LearningSession(
        user_id=current_user.id,
        item_id=session_in.item_id,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.put("/sessions/{session_id}", response_model=LearningSessionSchema)
def update_learning_session(
    session_id: int,
    session_in: LearningSessionUpdate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db)
):
    """Cập nhật tiến độ học tập (Hoàn thành tài liệu, thời gian học)."""
    session = db.query(LearningSession).filter(
        LearningSession.id == session_id,
        LearningSession.user_id == current_user.id
    ).first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Không tìm thấy phiên học")

    # Giới hạn thời lượng hợp lệ tối đa cho 1 phiên học (tối đa 2 giờ = 7200 giây)
    # để tránh trường hợp mở bài rồi bỏ quên nhiều ngày làm lệch tổng giờ học.
    MAX_SESSION_SECONDS = 7200
    item_obj = db.query(LearningItem).filter(LearningItem.id == session.item_id).first()
    max_allowed_dur = min(MAX_SESSION_SECONDS, max(3600, (item_obj.estimated_minutes or 20) * 60 * 3)) if item_obj else MAX_SESSION_SECONDS

    if session_in.duration_seconds is not None:
        session.duration_seconds = min(max(0, int(session_in.duration_seconds)), max_allowed_dur)
    if session_in.completion_rate is not None:
        session.completion_rate = session_in.completion_rate
    if session_in.interaction_score is not None:
        session.interaction_score = session_in.interaction_score
    if session_in.status is not None:
        session.status = session_in.status
        if session_in.status == "completed":
            from datetime import datetime
            if not session.ended_at:
                session.ended_at = datetime.utcnow()
            if session.started_at:
                calc_dur = int((session.ended_at - session.started_at).total_seconds())
                if session.duration_seconds is None or session.duration_seconds == 0:
                    # Nếu người dùng mở bài từ nhiều ngày trước (idle quá lâu), lấy thời lượng ước tính hợp lý
                    if calc_dur > max_allowed_dur:
                        est_sec = (item_obj.estimated_minutes or 15) * 60 if item_obj else 900
                        session.duration_seconds = min(est_sec, max_allowed_dur)
                    else:
                        session.duration_seconds = max(1, calc_dur)
            
            # M7: Hoàn thành bài học - không ghi đè is_clicked vì is_clicked đã ghi nhận lúc mở bài
            pass

    db.commit()
    db.refresh(session)
    
    # Cập nhật profile sau khi hoàn thành
    background_tasks.add_task(run_profile_update, user_id=current_user.id)
    
    return session

@router.get("/completed-items", response_model=List[int])
def get_completed_items(
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db)
):
    """Lấy danh sách ID các bài học đã hoàn thành của user hiện tại."""
    completed_sessions = db.query(LearningSession.item_id).filter(
        LearningSession.user_id == current_user.id,
        LearningSession.status == "completed"
    ).all()
    
    # Also add quizzes passed if they are considered "completed" (or maybe session covers it? 
    # Usually quiz creates a session too, but let's check QuizResult to be sure)
    passed_quizzes = db.query(Quiz.item_id).join(QuizResult).filter(
        QuizResult.user_id == current_user.id,
        QuizResult.is_passed == True
    ).all()
    
    item_ids = set([item[0] for item in completed_sessions])
    item_ids.update([item[0] for item in passed_quizzes])
    
    return list(item_ids)
