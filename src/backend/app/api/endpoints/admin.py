from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Any, List, Optional
from sqlalchemy import func, desc, case
from datetime import datetime, timedelta

from app.api import deps
from app.models.models import User, LearningSession, QuizResult, Topic, LearningProfile, LearningItem, Quiz, Question
from app.schemas.admin import (
    DashboardStats, UserList, UserItem, ChartDataPoint, TopicAdminResponse, TopicCreateUpdate,
    TopicLearningStat, PerformanceStat, ActiveStudent, PopularLesson, RecentActivity,
    UserStats, UserDetailResponse, UserHistoryResponse
)
from typing import List
from app.schemas.user import UserCreate, UserUpdate

router = APIRouter()

@router.get("/dashboard", response_model=DashboardStats)
def get_dashboard_stats(
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    # Card 1: Users
    total_users = db.query(User).count()
    total_students = db.query(User).filter(User.role == "student").count()
    total_admins = db.query(User).filter(User.role == "admin").count()
    
    now = datetime.utcnow()
    start_of_current_month = datetime(now.year, now.month, 1)
    
    users_this_month = db.query(User).filter(User.created_at >= start_of_current_month).count()
    user_growth_rate = users_this_month
    
    # Card 2: Content
    total_learning_items = db.query(LearningItem).count()
    total_topics = db.query(Topic).count()
    
    items_this_month = db.query(LearningItem).filter(LearningItem.created_at >= start_of_current_month).count()
    item_growth_rate = items_this_month
    
    # Card 3: Quizzes
    total_quizzes = db.query(Quiz).count()
    total_questions = db.query(Question).count()
    
    quizzes_this_month = db.query(Quiz).filter(Quiz.created_at >= start_of_current_month).count()
    quiz_growth_rate = quizzes_this_month
    
    # Card 4: Sessions Today vs Yesterday
    today = datetime.utcnow().date()
    yesterday = today - timedelta(days=1)
    
    today_sessions = db.query(LearningSession).filter(
        func.date(LearningSession.started_at) == today
    ).count()
    
    yesterday_sessions = db.query(LearningSession).filter(
        func.date(LearningSession.started_at) == yesterday
    ).count()
    
    session_growth_rate = today_sessions - yesterday_sessions

    return {
        "total_users": total_users,
        "total_students": total_students,
        "total_admins": total_admins,
        "user_growth_rate": round(user_growth_rate, 1),
        "total_learning_items": total_learning_items,
        "total_topics": total_topics,
        "item_growth_rate": round(item_growth_rate, 1),
        "total_quizzes": total_quizzes,
        "total_questions": total_questions,
        "quiz_growth_rate": round(quiz_growth_rate, 1),
        "today_sessions": today_sessions,
        "yesterday_sessions": yesterday_sessions,
        "session_growth_rate": round(session_growth_rate, 1)
    }

@router.get("/charts/topic-learning", response_model=List[TopicLearningStat])
def get_topic_learning_stats(
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    results = db.query(
        Topic.name,
        Topic.color,
        func.count(LearningSession.id).label('sessions')
    ).join(LearningItem, LearningItem.topic_id == Topic.id) \
     .join(LearningSession, LearningSession.item_id == LearningItem.id) \
     .group_by(Topic.id) \
     .order_by(desc('sessions')) \
     .all()
    
    return [{"name": r.name, "color": r.color, "sessions": r.sessions} for r in results]

@router.get("/performance", response_model=PerformanceStat)
def get_performance_stats(
    user_id: Optional[int] = None,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    def get_base_sess_query():
        q = db.query(LearningSession)
        if user_id:
            q = q.filter(LearningSession.user_id == user_id)
        return q

    total_sessions = get_base_sess_query().count()
    completed_sessions = get_base_sess_query().filter(LearningSession.status == "completed").count()
    completion_rate = (completed_sessions / total_sessions * 100) if total_sessions > 0 else 0
    
    quiz_res_query = db.query(func.avg(QuizResult.score))
    if user_id:
        quiz_res_query = quiz_res_query.filter(QuizResult.user_id == user_id)
    avg_quiz_score = quiz_res_query.scalar() or 0.0
    
    quiz_sessions = get_base_sess_query().join(LearningItem, LearningSession.item_id == LearningItem.id).filter(LearningItem.content_type == 'quiz').count()
    doc_sessions = get_base_sess_query().join(LearningItem, LearningSession.item_id == LearningItem.id).filter(LearningItem.content_type == 'document').count()
    
    quiz_attempt_rate = (quiz_sessions / total_sessions * 100) if total_sessions > 0 else 0
    document_view_rate = (doc_sessions / total_sessions * 100) if total_sessions > 0 else 0
    
    student_name = None
    if user_id:
        u = db.query(User).filter(User.id == user_id).first()
        student_name = u.full_name if u else None
    
    return {
        "scope": "student" if user_id else "global",
        "student_name": student_name,
        "total_sessions": total_sessions,
        "completion_rate": round(completion_rate, 1),
        "avg_quiz_score": round(avg_quiz_score, 1),
        "quiz_attempt_rate": round(quiz_attempt_rate, 1),
        "document_view_rate": round(document_view_rate, 1)
    }

@router.get("/active-students", response_model=List[ActiveStudent])
def get_active_students(
    limit: int = 6,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    """
    Bảng xếp hạng sinh viên tích cực — đồng bộ 100% tiêu chí xếp hạng
    với Bảng xếp hạng Toàn khóa ở phía Sinh viên (/api/gamification/leaderboard):
    total_points DESC -> badges_count DESC -> total_items_completed DESC -> avg_quiz_score DESC -> u.id ASC
    """
    from sqlalchemy import text

    sql = text(
        """
        SELECT
            u.id,
            u.full_name,
            u.avatar_url,
            COALESCE(lp.total_items_completed, 0) AS completed_items,
            COALESCE(lp.total_quizzes_taken, 0) AS quizzes_taken,
            COALESCE(lp.avg_quiz_score, 0) AS avg_score,
            COALESCE(lp.total_study_hours, 0) AS total_hours,
            COALESCE(p.pts, 0) AS total_points,
            COALESCE(b.cnt, 0) AS badges_count
        FROM users u
        LEFT JOIN learning_profiles lp ON lp.user_id = u.id
        LEFT JOIN (
            SELECT user_id, SUM(points) AS pts
            FROM point_transactions
            GROUP BY user_id
        ) p ON p.user_id = u.id
        LEFT JOIN (
            SELECT user_id, COUNT(*) AS cnt
            FROM user_badges
            GROUP BY user_id
        ) b ON b.user_id = u.id
        WHERE u.role = 'student' AND u.is_active = 1
        ORDER BY total_points DESC, badges_count DESC, completed_items DESC, avg_score DESC, u.id ASC
        LIMIT :lim
        """
    )
    rows = db.execute(sql, {"lim": limit}).mappings().all()

    return [
        {
            "id": int(r["id"]),
            "full_name": r["full_name"],
            "avatar_url": r["avatar_url"],
            "completed_items": int(r["completed_items"]),
            "quizzes_taken": int(r["quizzes_taken"]),
            "avg_score": round(float(r["avg_score"]), 1),
            "total_hours": round(float(r["total_hours"]), 1),
            "total_points": int(r["total_points"]),
            "badges_count": int(r["badges_count"]),
        }
        for r in rows
    ]

@router.get("/popular-lessons", response_model=List[PopularLesson])
def get_popular_lessons(
    limit: int = 5,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    lessons = db.query(
        LearningItem.id,
        LearningItem.title,
        LearningItem.content_type,
        Topic.name.label('topic_name'),
        LearningItem.view_count,
        func.avg(LearningSession.completion_rate).label('avg_completion')
    ).join(Topic, LearningItem.topic_id == Topic.id) \
     .outerjoin(LearningSession, LearningSession.item_id == LearningItem.id) \
     .group_by(LearningItem.id, Topic.name) \
     .order_by(desc(LearningItem.view_count)) \
     .limit(limit).all()
     
    return [
        {
            "id": l.id,
            "title": l.title,
            "content_type": l.content_type,
            "topic_name": l.topic_name,
            "view_count": l.view_count,
            "completion_rate": round((l.avg_completion or 0) * 100, 1)
        } for l in lessons
    ]

@router.get("/recent-activities", response_model=List[RecentActivity])
def get_recent_activities(
    limit: int = 5,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    # Since we don't have a dedicated activities table, we mock this for now based on recent sessions
    recent_sessions = db.query(
        LearningSession.id,
        User.full_name,
        LearningItem.title,
        LearningItem.content_type,
        LearningSession.started_at
    ).join(User, LearningSession.user_id == User.id) \
     .join(LearningItem, LearningSession.item_id == LearningItem.id) \
     .filter(User.is_active == True) \
     .order_by(desc(LearningSession.started_at)) \
     .limit(limit).all()
     
    activities = []
    for s in recent_sessions:
        action = "đang xem"
        if s.content_type == "quiz": action = "đang làm"
        
        # Simple time ago string (mocked to minutes for UI demo)
        delta = datetime.utcnow() - s.started_at
        mins_ago = int(delta.total_seconds() / 60)
        time_str = f"{mins_ago} phút trước" if mins_ago < 60 else (f"{mins_ago // 60} giờ trước" if mins_ago < 1440 else f"{mins_ago // 1440} ngày trước")
        
        activities.append({
            "id": s.id,
            "user_name": s.full_name,
            "action": action,
            "target": s.title,
            "time_ago": time_str,
            "type": s.content_type
        })
    return activities

@router.get("/users/stats")
def get_user_stats(
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    total = db.query(User).count()
    students = db.query(User).filter(User.role == "student").count()
    admins = db.query(User).filter(User.role == "admin").count()
    blocked = db.query(User).filter(User.is_active == False).count()
    
    now = datetime.utcnow()
    start_of_current_month = datetime(now.year, now.month, 1)
    users_this_month = db.query(User).filter(User.created_at >= start_of_current_month).count()
    growth_rate = users_this_month
    
    return {
        "total": total,
        "students": students,
        "admins": admins,
        "blocked": blocked,
        "growth_rate": round(growth_rate, 1),
        "student_rate": round((students / total * 100) if total > 0 else 0, 1),
        "admin_rate": round((admins / total * 100) if total > 0 else 0, 1),
        "blocked_rate": round((blocked / total * 100) if total > 0 else 0, 1)
    }

from typing import Optional

@router.get("/users", response_model=UserList)
def get_users(
    page: int = 1,
    limit: int = 10,
    search: Optional[str] = None,
    role: Optional[str] = None,
    status: Optional[str] = None,
    date: Optional[str] = None,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    query = db.query(User)
    
    if search:
        search = f"%{search}%"
        query = query.filter(
            (User.full_name.ilike(search)) | (User.email.ilike(search))
        )
    
    if role and role != "all":
        query = query.filter(User.role == role)
        
    if status and status != "all":
        is_active = True if status == "active" else False
        query = query.filter(User.is_active == is_active)
        
    if date and date != "all":
        now = datetime.utcnow()
        if date == "7days":
            query = query.filter(User.created_at >= now - timedelta(days=7))
        elif date == "30days":
            query = query.filter(User.created_at >= now - timedelta(days=30))
        elif date == "3months":
            query = query.filter(User.created_at >= now - timedelta(days=90))
            
    total = query.count()
    users = query.order_by(User.id.desc()).offset((page - 1) * limit).limit(limit).all()
    
    # Enrich with last_activity_at
    enriched_users = []
    for u in users:
        # Get latest session
        latest_session = db.query(LearningSession.started_at).filter(LearningSession.user_id == u.id).order_by(desc(LearningSession.started_at)).first()
        last_activity = None
        if latest_session:
            # Format time ago
            delta = datetime.utcnow() - latest_session[0]
            mins = int(delta.total_seconds() / 60)
            if mins < 60:
                last_activity = f"{mins} phút trước"
            elif mins < 1440:
                last_activity = f"{mins // 60} giờ trước"
            else:
                last_activity = f"{mins // 1440} ngày trước"
        
        user_dict = {
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "phone_number": u.phone_number,
            "contact_email": u.contact_email,
            "avatar_url": u.avatar_url,
            "role": u.role,
            "is_active": u.is_active,
            "lock_reason": u.lock_reason,
            "locked_at": u.locked_at,
            "created_at": u.created_at,
            "last_activity_at": last_activity
        }
        enriched_users.append(user_dict)

    return {
        "users": enriched_users,
        "total": total
    }

@router.put("/users/{user_id}/status")
def toggle_user_status(
    user_id: int,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.id == current_admin.id:
        raise HTTPException(status_code=400, detail="Cannot block yourself")
        
    user.is_active = not user.is_active
    if not user.is_active:
        user.locked_at = datetime.utcnow()
        if not user.lock_reason:
            user.lock_reason = "Tài khoản bị tạm khóa do vi phạm tiêu chuẩn học vụ"
    else:
        user.locked_at = None
        user.lock_reason = None
    db.commit()
    
    status_str = "unblocked" if user.is_active else "blocked"
    return {"message": f"User {user_id} {status_str} successfully"}

@router.put("/users/{user_id}/role")
def toggle_user_role(
    user_id: int,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    if user.id == current_admin.id:
        raise HTTPException(status_code=400, detail="Cannot change your own role")
        
    user.role = "admin" if user.role == "student" else "student"
    db.commit()
    
    return {"message": f"User {user_id} role changed to {user.role}"}

@router.get("/charts/user-growth", response_model=List[ChartDataPoint])
def get_user_growth(
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    results = db.query(
        func.date(User.created_at).label('date'),
        func.count(User.id).label('count')
    ).filter(User.created_at >= thirty_days_ago).group_by(func.date(User.created_at)).all()
    return [{"date": str(r.date), "count": r.count} for r in results]

@router.get("/charts/activity", response_model=List[ChartDataPoint])
def get_activity_chart(
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    results = db.query(
        func.date(QuizResult.taken_at).label('date'),
        func.count(QuizResult.id).label('count')
    ).filter(QuizResult.taken_at >= thirty_days_ago).group_by(func.date(QuizResult.taken_at)).all()
    return [{"date": str(r.date), "count": r.count} for r in results]

@router.get("/topics", response_model=List[TopicAdminResponse])
def get_admin_topics(
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    topics = db.query(Topic).order_by(Topic.order_index).all()
    res = []
    for t in topics:
        res.append({
            "id": t.id,
            "name": t.name,
            "slug": t.slug,
            "description": t.description,
            "item_count": len(t.learning_items),
            "is_active": t.is_active
        })
    return res

@router.post("/topics", response_model=TopicAdminResponse)
def create_topic(
    topic_in: TopicCreateUpdate,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    db_topic = Topic(
        name=topic_in.name,
        slug=topic_in.slug,
        description=topic_in.description,
        is_active=topic_in.is_active,
        order_index=0
    )
    db.add(db_topic)
    db.commit()
    db.refresh(db_topic)
    return {
        "id": db_topic.id,
        "name": db_topic.name,
        "slug": db_topic.slug,
        "description": db_topic.description,
        "item_count": 0,
        "is_active": db_topic.is_active
    }

@router.put("/topics/{topic_id}", response_model=TopicAdminResponse)
def update_topic(
    topic_id: int,
    topic_in: TopicCreateUpdate,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    db_topic = db.query(Topic).filter(Topic.id == topic_id).first()
    if not db_topic:
        raise HTTPException(status_code=404, detail="Topic not found")
        
    db_topic.name = topic_in.name
    db_topic.slug = topic_in.slug
    db_topic.description = topic_in.description
    db_topic.is_active = topic_in.is_active
    db.commit()
    db.refresh(db_topic)
    
    return {
        "id": db_topic.id,
        "name": db_topic.name,
        "slug": db_topic.slug,
        "description": db_topic.description,
        "item_count": len(db_topic.learning_items),
        "is_active": db_topic.is_active
    }

@router.delete("/topics/{topic_id}")
def delete_topic(
    topic_id: int,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    db_topic = db.query(Topic).filter(Topic.id == topic_id).first()
    if not db_topic:
        raise HTTPException(status_code=404, detail="Topic not found")
        
    if len(db_topic.learning_items) > 0:
        raise HTTPException(status_code=400, detail="Cannot delete topic with existing items")
        
    db.delete(db_topic)
    db.commit()
    return {"message": "Topic deleted successfully"}

@router.get("/users/{user_id}/details", response_model=UserDetailResponse)
def get_user_details(
    user_id: int,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    latest_session = db.query(LearningSession.started_at).filter(LearningSession.user_id == user.id).order_by(desc(LearningSession.started_at)).first()
    last_activity = None
    if latest_session:
        delta = datetime.utcnow() - latest_session[0]
        mins = int(delta.total_seconds() / 60)
        if mins < 60:
            last_activity = f"{mins} phút trước"
        elif mins < 1440:
            last_activity = f"{mins // 60} giờ trước"
        else:
            last_activity = f"{mins // 1440} ngày trước"
            
    profile = db.query(LearningProfile).filter(LearningProfile.user_id == user_id).first()
    
    stats = {
        "completed_lessons": profile.total_items_completed if profile else 0,
        "taken_quizzes": profile.total_quizzes_taken if profile else 0,
        "avg_score": round(profile.avg_quiz_score, 1) if profile else 0.0,
        "total_hours": round(profile.total_study_hours, 1) if profile else 0.0
    }
    
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "phone_number": user.phone_number,
        "contact_email": user.contact_email,
        "avatar_url": user.avatar_url,
        "role": user.role,
        "is_active": user.is_active,
        "lock_reason": user.lock_reason,
        "locked_at": user.locked_at,
        "created_at": user.created_at,
        "last_activity_at": last_activity,
        "stats": stats
    }

@router.get("/users/{user_id}/history", response_model=UserHistoryResponse)
def get_user_history(
    user_id: int,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    sessions = db.query(
        LearningSession.id,
        LearningSession.started_at,
        LearningSession.status,
        LearningItem.title,
        LearningItem.content_type
    ).join(LearningItem, LearningSession.item_id == LearningItem.id) \
     .filter(LearningSession.user_id == user_id) \
     .order_by(desc(LearningSession.started_at)) \
     .limit(20).all()
     
    history = []
    for s in sessions:
        action = "Hoàn thành" if s.status == "completed" else "Đang học"
        if s.content_type == "quiz":
            action = "Hoàn thành bài Test" if s.status == "completed" else "Đang làm bài Test"
        elif s.content_type == "document":
            action = "Đã xem tài liệu" if s.status == "completed" else "Đang đọc tài liệu"
            
        delta = datetime.utcnow() - s.started_at
        mins = int(delta.total_seconds() / 60)
        time_ago = f"{mins} phút trước" if mins < 60 else (f"{mins // 60} giờ trước" if mins < 1440 else f"{mins // 1440} ngày trước")
        
        history.append({
            "id": s.id,
            "action": action,
            "target": s.title,
            "target_type": s.content_type,
            "created_at": s.started_at,
            "time_ago": time_ago
        })
        
    return {"history": history}

from pydantic import BaseModel
from typing import Optional
from app.core.security import get_password_hash

@router.post("/users")
def create_user(
    user_in: UserCreate,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    user = db.query(User).filter(User.email == user_in.email).first()
    if user:
        raise HTTPException(status_code=400, detail="Email đã tồn tại")
    
    new_user = User(
        email=user_in.email,
        password_hash=get_password_hash(user_in.password),
        full_name=user_in.full_name,
        phone_number=user_in.phone_number,
        contact_email=user_in.contact_email,
        role=user_in.role,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    return {"message": "Tạo thành công"}

@router.put("/users/{user_id}")
def update_user(
    user_id: int,
    user_in: UserUpdate,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Không tìm thấy người dùng")
        
    update_data = user_in.dict(exclude_unset=True)
    
    # Xử lý tự động ngày và lý do khóa/mở khóa
    if "is_active" in update_data:
        if update_data["is_active"] is False:
            user.locked_at = datetime.utcnow()
            user.lock_reason = update_data.get("lock_reason") or "Tài khoản bị tạm khóa do vi phạm tiêu chuẩn học vụ"
        elif update_data["is_active"] is True:
            user.locked_at = None
            user.lock_reason = None
            try:
                from app.api.endpoints.auth import _failed_login_attempts, _login_lock
                with _login_lock:
                    _failed_login_attempts.pop(user.id, None)
            except Exception:
                pass
            
    for field, value in update_data.items():
        setattr(user, field, value)
        
    db.commit()
    db.refresh(user)
    return {"message": "Cập nhật thành công", "user": {"id": user.id, "is_active": user.is_active, "lock_reason": user.lock_reason}}

@router.put("/users/{user_id}/reset-password")
def reset_user_password(
    user_id: int,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Không tìm thấy")
        
    user.password_hash = get_password_hash("123456")
    try:
        from app.api.endpoints.auth import _failed_login_attempts, _login_lock
        with _login_lock:
            _failed_login_attempts.pop(user.id, None)
    except Exception:
        pass
    db.commit()
    return {"message": "Mật khẩu đã được đặt lại thành 123456"}

@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Không tìm thấy người dùng")
        
    if user.id == current_admin.id:
        raise HTTPException(status_code=400, detail="Không thể xóa tài khoản của chính bạn")
        
    from app.models.models import (
        LearningProfile, LearningSession, QuizResult, 
        FlashcardLog, Recommendation, LearningPath, 
        Notification, SurveyAttempt, SurveyAnswer
    )
    attempts = db.query(SurveyAttempt).filter(SurveyAttempt.user_id == user_id).all()
    for att in attempts:
        db.query(SurveyAnswer).filter(SurveyAnswer.attempt_id == att.id).delete()
        db.delete(att)
        
    db.query(Notification).filter(Notification.user_id == user_id).delete()
    db.query(LearningPath).filter(LearningPath.user_id == user_id).delete()
    db.query(Recommendation).filter(Recommendation.user_id == user_id).delete()
    db.query(FlashcardLog).filter(FlashcardLog.user_id == user_id).delete()
    db.query(QuizResult).filter(QuizResult.user_id == user_id).delete()
    db.query(LearningSession).filter(LearningSession.user_id == user_id).delete()
    db.query(LearningProfile).filter(LearningProfile.user_id == user_id).delete()

    db.delete(user)
    db.commit()
    return {"message": "Đã xóa người dùng thành công"}

from app.models.models import Notification

@router.get("/notifications")
def get_notifications(
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    notifications = db.query(Notification).filter(
        Notification.user_id == current_admin.id
    ).order_by(desc(Notification.created_at)).limit(20).all()
    
    unread_count = db.query(Notification).filter(
        Notification.user_id == current_admin.id,
        Notification.is_read == False
    ).count()
    
    return {
        "notifications": notifications,
        "unread_count": unread_count
    }

@router.put("/notifications/read-all")
def mark_all_notifications_read(
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    db.query(Notification).filter(
        Notification.user_id == current_admin.id,
        Notification.is_read == False
    ).update({"is_read": True})
    db.commit()
    return {"message": "Đã đánh dấu đọc tất cả"}

@router.put("/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: int,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    notif = db.query(Notification).filter(
        Notification.id == notif_id,
        Notification.user_id == current_admin.id
    ).first()
    if notif:
        notif.is_read = True
        db.commit()
    return {"message": "OK"}

# ==========================================
# LESSONS (ITEMS) MANAGEMENT
# ==========================================
from app.schemas.learning import LearningItem as LearningItemSchema, LearningItemCreate, LearningItemUpdate
from app.models.models import LearningItem as LearningItemModel

@router.get("/items", response_model=List[LearningItemSchema])
def get_items(
    db: Session = Depends(deps.get_db),
    skip: int = 0,
    limit: int = 100,
    topic_id: Optional[int] = None,
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    query = db.query(LearningItemModel)
    if topic_id:
        query = query.filter(LearningItemModel.topic_id == topic_id)
    return query.offset(skip).limit(limit).all()

@router.post("/items", response_model=LearningItemSchema)
def create_item(
    *,
    db: Session = Depends(deps.get_db),
    item_in: LearningItemCreate,
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    item = LearningItemModel(**item_in.dict())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item

@router.put("/items/{item_id}", response_model=LearningItemSchema)
def update_item(
    *,
    db: Session = Depends(deps.get_db),
    item_id: int,
    item_in: LearningItemUpdate,
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    item = db.query(LearningItemModel).filter(LearningItemModel.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Bài học không tồn tại")
    
    update_data = item_in.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)
        
    db.commit()
    db.refresh(item)
    return item

@router.delete("/items/{item_id}")
def delete_item(
    *,
    db: Session = Depends(deps.get_db),
    item_id: int,
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    item = db.query(LearningItemModel).filter(LearningItemModel.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Bài học không tồn tại")
    
    db.delete(item)
    db.commit()
    return {"message": "Đã xóa bài học"}

# ==========================================
# QUIZ MANAGEMENT
# ==========================================
from app.schemas.quiz import Quiz as QuizSchema, QuizCreate, QuizUpdate
from app.models.models import Quiz as QuizModel

@router.get("/quizzes", response_model=List[QuizSchema])
def get_quizzes(
    db: Session = Depends(deps.get_db),
    skip: int = 0,
    limit: int = 100,
    item_id: Optional[int] = None,
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    query = db.query(QuizModel)
    if item_id:
        query = query.filter(QuizModel.item_id == item_id)
    return query.offset(skip).limit(limit).all()

@router.post("/quizzes", response_model=QuizSchema)
def create_quiz(
    *,
    db: Session = Depends(deps.get_db),
    quiz_in: QuizCreate,
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    quiz = QuizModel(**quiz_in.dict())
    db.add(quiz)
    db.commit()
    db.refresh(quiz)
    return quiz

@router.put("/quizzes/{quiz_id}", response_model=QuizSchema)
def update_quiz(
    *,
    db: Session = Depends(deps.get_db),
    quiz_id: int,
    quiz_in: QuizUpdate,
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    quiz = db.query(QuizModel).filter(QuizModel.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz không tồn tại")
    
    update_data = quiz_in.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(quiz, field, value)
        
    db.commit()
    db.refresh(quiz)
    return quiz

@router.delete("/quizzes/{quiz_id}")
def delete_quiz(
    *,
    db: Session = Depends(deps.get_db),
    quiz_id: int,
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    quiz = db.query(QuizModel).filter(QuizModel.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz không tồn tại")
    
    db.delete(quiz)
    db.commit()
    return {"message": "Đã xóa quiz"}

# --- Questions Management ---
from app.models.models import Question as QuestionModel
from app.schemas.quiz import Question as QuestionSchema, QuestionCreate, QuestionUpdate

@router.get("/quizzes/{quiz_id}/questions", response_model=List[QuestionSchema])
def get_questions_by_quiz(
    quiz_id: int,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    questions = db.query(QuestionModel).filter(QuestionModel.quiz_id == quiz_id).order_by(QuestionModel.order_index).all()
    return questions

@router.post("/quizzes/{quiz_id}/questions", response_model=QuestionSchema)
def create_question(
    quiz_id: int,
    question_in: QuestionCreate,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    quiz = db.query(QuizModel).filter(QuizModel.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    question_data = question_in.dict()
    question_data["quiz_id"] = quiz_id
    question_data["topic_id"] = quiz.item.topic_id
    
    question = QuestionModel(**question_data)
    db.add(question)
    quiz.total_questions += 1
    db.commit()
    db.refresh(question)
    return question

@router.put("/questions/{question_id}", response_model=QuestionSchema)
def update_question(
    question_id: int,
    question_in: QuestionUpdate,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    question = db.query(QuestionModel).filter(QuestionModel.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
        
    update_data = question_in.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(question, field, value)
        
    db.commit()
    db.refresh(question)
    return question

@router.delete("/questions/{question_id}")
def delete_question(
    question_id: int,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    question = db.query(QuestionModel).filter(QuestionModel.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
        
    quiz = db.query(QuizModel).filter(QuizModel.id == question.quiz_id).first()
    if quiz:
        quiz.total_questions = max(0, quiz.total_questions - 1)
        
    db.delete(question)
    db.commit()
    return {"message": "Question deleted successfully"}

# --- Flashcards Management ---
from app.models.models import Flashcard as FlashcardModel
from app.schemas.quiz import Flashcard as FlashcardSchema, FlashcardCreate, FlashcardUpdate

@router.get("/items/{item_id}/flashcards", response_model=List[FlashcardSchema])
def get_flashcards_by_item(
    item_id: int,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    flashcards = db.query(FlashcardModel).filter(FlashcardModel.item_id == item_id).order_by(FlashcardModel.order_index).all()
    return flashcards

@router.post("/items/{item_id}/flashcards", response_model=FlashcardSchema)
def create_flashcard(
    item_id: int,
    flashcard_in: FlashcardCreate,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    item = db.query(LearningItemModel).filter(LearningItemModel.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Learning Item not found")
    
    flashcard_data = flashcard_in.dict()
    flashcard_data["item_id"] = item_id
    
    flashcard = FlashcardModel(**flashcard_data)
    db.add(flashcard)
    db.commit()
    db.refresh(flashcard)
    return flashcard

@router.put("/flashcards/{flashcard_id}", response_model=FlashcardSchema)
def update_flashcard(
    flashcard_id: int,
    flashcard_in: FlashcardUpdate,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    flashcard = db.query(FlashcardModel).filter(FlashcardModel.id == flashcard_id).first()
    if not flashcard:
        raise HTTPException(status_code=404, detail="Flashcard not found")
        
    update_data = flashcard_in.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(flashcard, field, value)
        
    db.commit()
    db.refresh(flashcard)
    return flashcard

@router.delete("/flashcards/{flashcard_id}")
def delete_flashcard(
    flashcard_id: int,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    flashcard = db.query(FlashcardModel).filter(FlashcardModel.id == flashcard_id).first()
    if not flashcard:
        raise HTTPException(status_code=404, detail="Flashcard not found")
        
    db.delete(flashcard)
    db.commit()
    return {"message": "Flashcard deleted successfully"}

# --- Full Statistics ---
@router.get("/statistics/full")
def get_full_statistics(
    range_type: str = "30d",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
) -> Any:
    now = datetime.utcnow()
    
    # 0. Time Range Parsing and Validation
    if range_type == "7d":
        start_dt = (now - timedelta(days=7)).replace(hour=0, minute=0, second=0, microsecond=0)
        end_dt = now
    elif range_type == "30d":
        start_dt = (now - timedelta(days=30)).replace(hour=0, minute=0, second=0, microsecond=0)
        end_dt = now
    elif range_type == "this_month":
        start_dt = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        end_dt = now
    elif range_type == "custom":
        if not start_date or not end_date:
            raise HTTPException(status_code=400, detail="Vui lòng cung cấp đầy đủ ngày bắt đầu và ngày kết thúc cho khoảng tùy chọn")
        try:
            start_dt = datetime.strptime(start_date.strip(), "%Y-%m-%d").replace(hour=0, minute=0, second=0, microsecond=0)
            end_dt = datetime.strptime(end_date.strip(), "%Y-%m-%d").replace(hour=23, minute=59, second=59, microsecond=999999)
            if start_dt > end_dt:
                raise HTTPException(status_code=400, detail="Ngày bắt đầu không được lớn hơn ngày kết thúc")
        except ValueError:
            raise HTTPException(status_code=400, detail="Định dạng ngày không hợp lệ. Vui lòng sử dụng YYYY-MM-DD")
    else:
        # Fallback to 30d
        range_type = "30d"
        start_dt = (now - timedelta(days=30)).replace(hour=0, minute=0, second=0, microsecond=0)
        end_dt = now

    filter_info = {
        "range_type": range_type,
        "start_date": start_dt.strftime("%Y-%m-%d"),
        "end_date": end_dt.strftime("%Y-%m-%d"),
        "display_range": f"{start_dt.strftime('%d/%m/%Y')} - {end_dt.strftime('%d/%m/%Y')}"
    }

    # 1. Overview KPIs
    total_users = db.query(User).count()
    total_items = db.query(LearningItemModel).filter(LearningItemModel.is_active == True).count()
    
    # Active users in period (chỉ tính tài khoản sinh viên có phiên học, làm quiz hoặc nhấp gợi ý)
    session_uids = [r[0] for r in db.query(LearningSession.user_id).join(
        User, User.id == LearningSession.user_id
    ).filter(
        User.role == "student",
        LearningSession.started_at >= start_dt, LearningSession.started_at <= end_dt
    ).distinct().all()]
    quiz_uids = [r[0] for r in db.query(QuizResult.user_id).join(
        User, User.id == QuizResult.user_id
    ).filter(
        User.role == "student",
        QuizResult.taken_at >= start_dt, QuizResult.taken_at <= end_dt
    ).distinct().all()]
    from app.models.models import Recommendation
    rec_uids = [r[0] for r in db.query(Recommendation.user_id).join(
        User, User.id == Recommendation.user_id
    ).filter(
        User.role == "student",
        Recommendation.is_clicked == True,
        Recommendation.clicked_at >= start_dt,
        Recommendation.clicked_at <= end_dt
    ).distinct().all()]
    
    active_users = len(set(session_uids + quiz_uids + rec_uids))
    
    # Avg quiz score in period
    avg_score_raw = db.query(func.avg(QuizResult.score)).filter(
        QuizResult.taken_at >= start_dt, QuizResult.taken_at <= end_dt
    ).scalar()
    avg_quiz_score = round(float(avg_score_raw), 1) if avg_score_raw is not None else None

    # 2. User Structure
    students = db.query(User).filter(User.role == "student").count()
    admins = db.query(User).filter(User.role == "admin").count()
    blocked = db.query(User).filter(User.is_active == False).count()
    active_students = db.query(User).filter(User.role == "student", User.is_active == True).count()

    # 3. Learning Performance (Period based)
    total_sessions = db.query(LearningSession).filter(
        LearningSession.started_at >= start_dt, LearningSession.started_at <= end_dt
    ).count()
    completed_sessions = db.query(LearningSession).filter(
        LearningSession.started_at >= start_dt, LearningSession.started_at <= end_dt,
        LearningSession.status == "completed"
    ).count()
    completion_rate = round(completed_sessions / total_sessions * 100, 1) if total_sessions > 0 else None

    quiz_sessions = db.query(LearningSession).join(
        LearningItemModel, LearningItemModel.id == LearningSession.item_id
    ).filter(
        LearningSession.started_at >= start_dt, LearningSession.started_at <= end_dt,
        LearningItemModel.content_type == 'quiz'
    ).count()
    doc_sessions = db.query(LearningSession).join(
        LearningItemModel, LearningItemModel.id == LearningSession.item_id
    ).filter(
        LearningSession.started_at >= start_dt, LearningSession.started_at <= end_dt,
        LearningItemModel.content_type == 'document'
    ).count()

    quiz_attempt_rate = round(quiz_sessions / total_sessions * 100, 1) if total_sessions > 0 else None
    document_view_rate = round(doc_sessions / total_sessions * 100, 1) if total_sessions > 0 else None

    # 4. Content Distribution (All active items in DB)
    docs = db.query(LearningItemModel).filter(LearningItemModel.content_type == 'document', LearningItemModel.is_active == True).count()
    videos = db.query(LearningItemModel).filter(LearningItemModel.content_type == 'video', LearningItemModel.is_active == True).count()
    quizzes = db.query(LearningItemModel).filter(LearningItemModel.content_type == 'quiz', LearningItemModel.is_active == True).count()
    flashcards = db.query(LearningItemModel).filter(LearningItemModel.content_type == 'flashcard_set', LearningItemModel.is_active == True).count()

    # 5. Recommendation Effectiveness (Period based - chỉ tính sinh viên)
    total_recs = db.query(Recommendation).join(
        User, User.id == Recommendation.user_id
    ).filter(
        User.role == "student",
        Recommendation.generated_at >= start_dt, Recommendation.generated_at <= end_dt
    ).count()
    clicked_recs = db.query(Recommendation).join(
        User, User.id == Recommendation.user_id
    ).filter(
        User.role == "student",
        Recommendation.is_clicked == True,
        Recommendation.clicked_at >= start_dt, Recommendation.clicked_at <= end_dt
    ).count()
    click_rate = round(clicked_recs / total_recs * 100, 1) if total_recs > 0 else None

    completed_recs = db.query(Recommendation).join(
        User, User.id == Recommendation.user_id
    ).join(
        LearningSession,
        (Recommendation.user_id == LearningSession.user_id) & (Recommendation.item_id == LearningSession.item_id)
    ).filter(
        User.role == "student",
        Recommendation.is_clicked == True,
        Recommendation.clicked_at >= start_dt,
        Recommendation.clicked_at <= end_dt,
        LearningSession.status == "completed"
    ).distinct().count()
    completion_rate_recs = round(completed_recs / clicked_recs * 100, 1) if clicked_recs > 0 else None

    # 6. Activity Timeline (Daily Trend)
    days_count = min((end_dt.date() - start_dt.date()).days + 1, 90)
    timeline_map = {}
    for i in range(days_count):
        d = start_dt.date() + timedelta(days=i)
        d_str = d.strftime("%Y-%m-%d")
        timeline_map[d_str] = {
            "date": d_str,
            "display_date": d.strftime("%d/%m"),
            "sessions": 0,
            "quizzes": 0,
            "rec_clicks": 0
        }

    daily_sess = db.query(
        func.date(LearningSession.started_at).label('d'),
        func.count(LearningSession.id).label('c')
    ).filter(
        LearningSession.started_at >= start_dt, LearningSession.started_at <= end_dt
    ).group_by(func.date(LearningSession.started_at)).all()
    for r in daily_sess:
        k = str(r[0])
        if k in timeline_map:
            timeline_map[k]["sessions"] = r[1]

    daily_q = db.query(
        func.date(QuizResult.taken_at).label('d'),
        func.count(QuizResult.id).label('c')
    ).filter(
        QuizResult.taken_at >= start_dt, QuizResult.taken_at <= end_dt
    ).group_by(func.date(QuizResult.taken_at)).all()
    for r in daily_q:
        k = str(r[0])
        if k in timeline_map:
            timeline_map[k]["quizzes"] = r[1]

    daily_c = db.query(
        func.date(Recommendation.clicked_at).label('d'),
        func.count(Recommendation.id).label('c')
    ).filter(
        Recommendation.is_clicked == True,
        Recommendation.clicked_at >= start_dt,
        Recommendation.clicked_at <= end_dt
    ).group_by(func.date(Recommendation.clicked_at)).all()
    for r in daily_c:
        k = str(r[0])
        if k in timeline_map:
            timeline_map[k]["rec_clicks"] = r[1]

    timeline = list(timeline_map.values())

    # 7. Topic Activities
    topics = db.query(Topic).filter(Topic.is_active == True).order_by(Topic.order_index).all()
    topic_activities = []
    for t in topics:
        item_count = db.query(LearningItemModel).filter(
            LearningItemModel.topic_id == t.id, LearningItemModel.is_active == True
        ).count()

        sess_row = db.query(
            func.count(LearningSession.id),
            func.sum(case((LearningSession.status == 'completed', 1), else_=0))
        ).join(
            LearningItemModel, LearningItemModel.id == LearningSession.item_id
        ).filter(
            LearningItemModel.topic_id == t.id,
            LearningSession.started_at >= start_dt,
            LearningSession.started_at <= end_dt
        ).first()

        t_sess = sess_row[0] or 0
        t_comp = int(sess_row[1] or 0)
        t_comp_rate = round(t_comp / t_sess * 100, 1) if t_sess > 0 else None

        quiz_row = db.query(
            func.count(QuizResult.id),
            func.avg(QuizResult.score)
        ).join(
            Quiz, Quiz.id == QuizResult.quiz_id
        ).join(
            LearningItemModel, LearningItemModel.id == Quiz.item_id
        ).filter(
            LearningItemModel.topic_id == t.id,
            QuizResult.taken_at >= start_dt,
            QuizResult.taken_at <= end_dt
        ).first()

        t_quiz_count = quiz_row[0] or 0
        t_quiz_avg = round(float(quiz_row[1]), 1) if quiz_row[1] is not None else None

        topic_activities.append({
            "id": t.id,
            "name": t.name,
            "item_count": item_count,
            "sessions": t_sess,
            "completed_sessions": t_comp,
            "completion_rate": t_comp_rate,
            "quiz_count": t_quiz_count,
            "avg_quiz_score": t_quiz_avg
        })

    # 8. Top Recommended Items
    top_rec_query = db.query(
        LearningItemModel.id,
        LearningItemModel.title,
        LearningItemModel.content_type,
        Topic.name.label('topic_name'),
        func.count(Recommendation.id).label('times_recommended'),
        func.sum(case((Recommendation.is_clicked == True, 1), else_=0)).label('times_clicked')
    ).join(
        LearningItemModel, LearningItemModel.id == Recommendation.item_id
    ).outerjoin(
        Topic, Topic.id == LearningItemModel.topic_id
    ).filter(
        Recommendation.generated_at >= start_dt,
        Recommendation.generated_at <= end_dt
    ).group_by(
        LearningItemModel.id, LearningItemModel.title, LearningItemModel.content_type, Topic.name
    ).order_by(
        desc(func.count(Recommendation.id)),
        desc(func.sum(case((Recommendation.is_clicked == True, 1), else_=0)))
    ).all()

    top_recommendations = []
    for r in top_rec_query:
        item_id = r[0]
        rec_count = int(r[4] or 0)
        clicked_count = int(r[5] or 0)
        ctr = round(clicked_count / rec_count * 100, 1) if rec_count > 0 else 0.0

        comp_count = db.query(LearningSession).join(
            Recommendation,
            (Recommendation.user_id == LearningSession.user_id) & (Recommendation.item_id == LearningSession.item_id)
        ).filter(
            Recommendation.item_id == item_id,
            Recommendation.is_clicked == True,
            Recommendation.clicked_at >= start_dt,
            Recommendation.clicked_at <= end_dt,
            LearningSession.status == 'completed'
        ).distinct().count()

        comp_rate = round(comp_count / clicked_count * 100, 1) if clicked_count > 0 else None

        top_recommendations.append({
            "item_id": item_id,
            "title": r[1],
            "content_type": r[2],
            "topic_name": r[3] or "Chưa phân loại",
            "times_recommended": rec_count,
            "times_clicked": clicked_count,
            "ctr": ctr,
            "completed_count": comp_count,
            "completion_rate": comp_rate
        })

    return {
        "filter_info": filter_info,
        "overview": {
            "total_users": total_users,
            "active_users": active_users,
            "total_items": total_items,
            "avg_quiz_score": avg_quiz_score
        },
        "users": {
            "students": students,
            "admins": admins,
            "blocked": blocked,
            "active_students": active_students
        },
        "performance": {
            "completion_rate": completion_rate,
            "avg_quiz_score": avg_quiz_score,
            "quiz_attempt_rate": quiz_attempt_rate,
            "document_view_rate": document_view_rate,
            "total_sessions": total_sessions,
            "completed_sessions": completed_sessions
        },
        "content_distribution": {
            "document": docs,
            "video": videos,
            "quiz": quizzes,
            "flashcard_set": flashcards
        },
        "recommendations": {
            "total": total_recs,
            "clicked": clicked_recs,
            "click_rate": click_rate,
            "completed": completed_recs,
            "completion_rate": completion_rate_recs,
            "tracking_note": "Ghi nhận từ các đề xuất cá nhân hóa được tạo cho sinh viên và các lượt nhấp học thực tế."
        },
        "timeline": timeline,
        "topic_activities": topic_activities,
        "top_recommendations": top_recommendations
    }


# --- SURVEY MANAGEMENT ---

from app.models.models import Survey, SurveyQuestion, SurveyOption
from app.schemas.survey import SurveyCreate, SurveyUpdate, SurveyResponse, SurveyQuestionCreate, SurveyQuestionUpdate, SurveyQuestionResponse


@router.get("/surveys/stats/overview")
def get_survey_stats(
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
):
    from app.models.models import SurveyAttempt, User
    completed = db.query(SurveyAttempt).filter(SurveyAttempt.status == "completed").count()
    total_users = db.query(User).filter(User.role == "student").count()
    return {"total_completed": completed, "total_users": total_users}

@router.get("/surveys", response_model=List[SurveyResponse])
def get_surveys(
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
):
    return db.query(Survey).order_by(Survey.id.desc()).all()

@router.post("/surveys", response_model=SurveyResponse)
def create_survey(
    *,
    db: Session = Depends(deps.get_db),
    survey_in: SurveyCreate,
    current_admin: User = Depends(deps.get_current_active_admin)
):
    survey = Survey(**survey_in.dict())
    db.add(survey)
    db.commit()
    db.refresh(survey)
    return survey

@router.put("/surveys/{survey_id}", response_model=SurveyResponse)
def update_survey(
    *,
    db: Session = Depends(deps.get_db),
    survey_id: int,
    survey_in: SurveyUpdate,
    current_admin: User = Depends(deps.get_current_active_admin)
):
    survey = db.query(Survey).filter(Survey.id == survey_id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")
    
    update_data = survey_in.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(survey, field, value)
        
    db.commit()
    db.refresh(survey)
    return survey

@router.delete("/surveys/{survey_id}")
def delete_survey(
    *,
    db: Session = Depends(deps.get_db),
    survey_id: int,
    current_admin: User = Depends(deps.get_current_active_admin)
):
    survey = db.query(Survey).filter(Survey.id == survey_id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")
    db.delete(survey)
    db.commit()
    return {"ok": True}

@router.post("/surveys/{survey_id}/activate")
def activate_survey(
    *,
    db: Session = Depends(deps.get_db),
    survey_id: int,
    current_admin: User = Depends(deps.get_current_active_admin)
):
    # Deactivate all other surveys
    db.query(Survey).update({"is_active": False})
    
    # Activate the target one
    survey = db.query(Survey).filter(Survey.id == survey_id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")
    survey.is_active = True
    survey.status = "published"
    db.commit()
    return {"ok": True}

# --- SURVEY QUESTIONS ---

@router.get("/surveys/{survey_id}/questions", response_model=List[SurveyQuestionResponse])
def get_survey_questions(
    *,
    db: Session = Depends(deps.get_db),
    survey_id: int,
    current_admin: User = Depends(deps.get_current_active_admin)
):
    return db.query(SurveyQuestion).filter(SurveyQuestion.survey_id == survey_id).order_by(SurveyQuestion.order_index.asc()).all()

@router.post("/surveys/{survey_id}/questions", response_model=SurveyQuestionResponse)
def create_survey_question(
    *,
    db: Session = Depends(deps.get_db),
    survey_id: int,
    question_in: SurveyQuestionCreate,
    current_admin: User = Depends(deps.get_current_active_admin)
):
    survey = db.query(Survey).filter(Survey.id == survey_id).first()
    if not survey:
        raise HTTPException(status_code=404, detail="Survey not found")
        
    question_data = question_in.dict(exclude={"options"})
    question = SurveyQuestion(**question_data, survey_id=survey_id)
    db.add(question)
    db.commit()
    db.refresh(question)
    
    # Add options
    for opt_data in question_in.options:
        opt = SurveyOption(**opt_data.dict(), question_id=question.id)
        db.add(opt)
    
    db.commit()
    db.refresh(question)
    return question

@router.put("/surveys/questions/{question_id}", response_model=SurveyQuestionResponse)
def update_survey_question(
    *,
    db: Session = Depends(deps.get_db),
    question_id: int,
    question_in: SurveyQuestionUpdate,
    current_admin: User = Depends(deps.get_current_active_admin)
):
    question = db.query(SurveyQuestion).filter(SurveyQuestion.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Survey question not found")

    update_data = question_in.dict(exclude_unset=True, exclude={"options"})
    for field, value in update_data.items():
        setattr(question, field, value)

    if question_in.options is not None:
        db.query(SurveyOption).filter(SurveyOption.question_id == question.id).delete(synchronize_session=False)
        for idx, opt_data in enumerate(question_in.options):
            opt_dict = opt_data.dict()
            opt_dict["order_index"] = opt_dict.get("order_index", idx)
            db.add(SurveyOption(**opt_dict, question_id=question.id))

    db.commit()
    db.refresh(question)
    return question

@router.delete("/surveys/questions/{question_id}")
def delete_survey_question(
    *,
    db: Session = Depends(deps.get_db),
    question_id: int,
    current_admin: User = Depends(deps.get_current_active_admin)
):
    from app.models.models import SurveyAnswer
    question = db.query(SurveyQuestion).filter(SurveyQuestion.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Survey question not found")
    db.query(SurveyAnswer).filter(SurveyAnswer.question_id == question_id).delete(synchronize_session=False)
    db.delete(question)
    db.commit()
    return {"ok": True, "message": "Đã xóa câu hỏi khảo sát thành công"}



@router.get("/surveys/active/results")
def get_survey_results(
    db: Session = Depends(deps.get_db),
    current_admin: User = Depends(deps.get_current_active_admin)
):
    from app.models.models import Survey, SurveyAttempt, SurveyAnswer, SurveyQuestion, SurveyOption
    
    survey = db.query(Survey).filter(Survey.is_active == True).first()
    if not survey:
        return []
        
    attempts = db.query(SurveyAttempt).filter(SurveyAttempt.survey_id == survey.id, SurveyAttempt.status == "completed").all()
    
    results = []
    for att in attempts:
        user = db.query(User).filter(User.id == att.user_id).first()
        answers = db.query(SurveyAnswer).filter(SurveyAnswer.attempt_id == att.id).all()
        
        ans_details = []
        for a in answers:
            q = db.query(SurveyQuestion).filter(SurveyQuestion.id == a.question_id).first()
            if not q: continue
            
            val = a.text_value
            opt = None
            if a.option_id:
                opt = db.query(SurveyOption).filter(SurveyOption.id == a.option_id).first()
                if opt:
                    val = opt.content
                    
            ans_details.append({
                "question": q.content,
                "answer": val,
                "category": q.category,
                "score": a.score if a.score is not None else (opt.score if opt else 0.0),
                "is_correct": opt.is_correct if opt else False,
                "topic": q.topic.name if q.topic else None,
                "difficulty": q.difficulty
            })
            
        # Đánh giá cấp độ khởi tạo chuẩn xác từ điểm khảo sát đầu vào (thang 3.0 điểm):
        # - >= 3.0 điểm (100%): Nâng cao (advanced)
        # - >= 2.0 điểm (66.7%): Trung cấp (intermediate)
        # - < 2.0 điểm (0 - 33.3%): Cơ bản (beginner)
        score = att.total_score or 0.0
        if score >= 3.0:
            survey_difficulty = "advanced"
        elif score >= 2.0:
            survey_difficulty = "intermediate"
        else:
            survey_difficulty = "beginner"

        results.append({
            "id": att.id,
            "user_id": user.id if user else None,
            "user_name": user.full_name if user else "Unknown",
            "email": user.email if user else "Unknown",
            "avatar_url": user.avatar_url if user else None,
            "completed_at": att.completed_at,
            "started_at": att.started_at,
            "total_score": score,
            "max_score": 3.0,
            "survey_difficulty": survey_difficulty,
            "preferred_difficulty": survey_difficulty,
            "current_difficulty": user.profile.preferred_difficulty if (user and user.profile) else "beginner",
            "avg_quiz_score": user.profile.avg_quiz_score if (user and user.profile) else 0.0,
            "quiz_count": len(user.quiz_results) if user else 0,
            "answers": ans_details
        })
        
    return results


# --- RECOMMENDATION MANAGEMENT ENDPOINTS ---

@router.get("/recommendations/overview")
def get_recommendations_overview(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_admin)
):
    """Admin: Thống kê tổng quan và danh sách gợi ý học tập."""
    from app.models.models import Recommendation
    from sqlalchemy import func
    
    total_recs = db.query(Recommendation).count()
    clicked_recs = db.query(Recommendation).filter(Recommendation.is_clicked == True).count()
    ctr = (clicked_recs / total_recs * 100) if total_recs > 0 else 0
    
    type_counts = db.query(
        Recommendation.rec_type, func.count(Recommendation.id)
    ).group_by(Recommendation.rec_type).all()
    
    recent_recs = db.query(Recommendation).order_by(Recommendation.generated_at.desc()).limit(20).all()
    
    return {
        "total_recommendations": total_recs,
        "clicked_recommendations": clicked_recs,
        "ctr": round(ctr, 1),
        "by_type": {str(t): c for t, c in type_counts},
        "recent": [
            {
                "id": r.id,
                "user_id": r.user_id,
                "user_name": r.user.full_name if r.user else "N/A",
                "item_id": r.item_id,
                "item_title": r.item.title if r.item else "N/A",
                "score": round(r.score, 3),
                "reason": r.reason,
                "rec_type": r.rec_type,
                "is_clicked": r.is_clicked,
                "generated_at": r.generated_at.strftime("%Y-%m-%d %H:%M:%S") if r.generated_at else None
            }
            for r in recent_recs
        ]
    }


@router.post("/recommendations/recalculate")
def recalculate_all_recommendations(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_admin)
):
    """Admin: Tái tính toán profile và sinh lại gợi ý cho toàn bộ học viên."""
    from app.ml.profile_builder import update_user_profile
    from app.ml.recommender import generate_recommendations
    
    students = db.query(User).filter(User.role == "student", User.is_active == True).all()
    count = 0
    for s in students:
        try:
            update_user_profile(db, s.id)
            generate_recommendations(db, s.id)
            count += 1
        except Exception as e:
            logger.error(f"Error recalculating for user {s.id}: {e}")
            
    return {
        "status": "success",
        "message": f"Đã cập nhật hồ sơ và sinh lại gợi ý cho {count} học viên thành công!",
        "updated_count": count
    }


@router.get("/recommendations/students")
def get_recommendation_filter_students(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_admin),
):
    """Admin: Danh sách học viên và các tài khoản mẫu tiêu biểu để kiểm thử Lọc cộng tác & Lọc nội dung."""
    from app.models.models import Recommendation, FlashcardLog

    students = (
        db.query(User)
        .filter(User.role == "student")
        .order_by(User.is_active.desc(), User.id.asc())
        .all()
    )
    profiles = {p.user_id: p for p in db.query(LearningProfile).all()}
    sess_counts = dict(
        db.query(LearningSession.user_id, func.count(func.distinct(LearningSession.item_id)))
        .group_by(LearningSession.user_id)
        .all()
    )
    quiz_counts = dict(
        db.query(QuizResult.user_id, func.count(QuizResult.id))
        .group_by(QuizResult.user_id)
        .all()
    )
    fc_counts = dict(
        db.query(FlashcardLog.user_id, func.count(FlashcardLog.id))
        .group_by(FlashcardLog.user_id)
        .all()
    )
    rec_counts = dict(
        db.query(Recommendation.user_id, func.count(Recommendation.id))
        .group_by(Recommendation.user_id)
        .all()
    )

    student_list = []
    for s in students:
        p = profiles.get(s.id)
        inter_cnt = int(sess_counts.get(s.id, 0))
        q_cnt = int(quiz_counts.get(s.id, 0))
        f_cnt = int(fc_counts.get(s.id, 0))
        student_list.append(
            {
                "user_id": s.id,
                "full_name": s.full_name,
                "email": s.email,
                "is_active": bool(s.is_active),
                "preferred_difficulty": p.preferred_difficulty if p else "beginner",
                "avg_quiz_score": round(float(p.avg_quiz_score or 0.0), 1) if p else 0.0,
                "total_items_completed": int(p.total_items_completed or 0) if p else 0,
                "is_onboarded": bool(p.is_onboarded) if p else False,
                "sessions_count": inter_cnt,
                "quiz_count": q_cnt,
                "flashcard_count": f_cnt,
                "has_interactions": (inter_cnt > 0 or q_cnt > 0 or f_cnt > 0),
                "recommendations_count": int(rec_counts.get(s.id, 0)),
            }
        )

    active_students = [s for s in student_list if s["is_active"]]
    by_id = {s["user_id"]: s for s in active_students}

    def make_preset(s_obj, badge, description):
        return {
            "user_id": s_obj["user_id"],
            "full_name": s_obj["full_name"],
            "badge": badge,
            "description": description,
            "preferred_difficulty": s_obj["preferred_difficulty"],
            "avg_quiz_score": s_obj["avg_quiz_score"],
            "total_items_completed": s_obj["total_items_completed"],
        }

    # 1. Học viên cần củng cố (điểm Quiz thấp < 60, có lịch sử)
    weak_pick = by_id.get(135) or next(
        (
            s
            for s in sorted(active_students, key=lambda x: x["avg_quiz_score"])
            if s["quiz_count"] > 0 and s["avg_quiz_score"] < 60
        ),
        None,
    )

    # 2. Học viên hoạt động tiêu biểu (nhiều tương tác đa dạng)
    used_base = {weak_pick["user_id"]} if weak_pick else set()
    mid_pick = by_id.get(107) if (107 in by_id and 107 not in used_base) else next(
        (
            s
            for s in sorted(active_students, key=lambda x: x["sessions_count"], reverse=True)
            if s["user_id"] not in used_base and s["sessions_count"] >= 5
        ),
        None,
    )
    if mid_pick:
        used_base.add(mid_pick["user_id"])

    # 3. Học viên năng lực cao (advanced, điểm Quiz >= 80)
    adv_pick = by_id.get(134) if (134 in by_id and 134 not in used_base) else next(
        (
            s
            for s in sorted(active_students, key=lambda x: x["avg_quiz_score"], reverse=True)
            if s["user_id"] not in used_base and s["avg_quiz_score"] >= 80
        ),
        None,
    )
    if adv_pick:
        used_base.add(adv_pick["user_id"])

    # 4a. Học viên trung cấp có dữ liệu tương tác thực tế (dành cho Lọc Cộng tác — CF)
    inter_pick = next(
        (
            s
            for s in sorted(active_students, key=lambda x: x["sessions_count"], reverse=True)
            if s["user_id"] not in used_base
            and s["has_interactions"]
            and s["sessions_count"] >= 5
            and 60 <= s["avg_quiz_score"] < 85
        ),
        None,
    ) or next(
        (
            s
            for s in sorted(active_students, key=lambda x: x["sessions_count"], reverse=True)
            if s["user_id"] not in used_base and s["has_interactions"]
        ),
        None,
    )

    # 4b. Học viên mới (chưa có lịch sử học -> chỉ dùng cho Lọc nội dung dựa trên khảo sát)
    new_pick = by_id.get(181) if (181 in by_id and 181 not in used_base) else next(
        (
            s
            for s in active_students
            if s["user_id"] not in used_base and not s["has_interactions"]
        ),
        None,
    )

    base_presets = []
    if weak_pick:
        base_presets.append(make_preset(weak_pick, "Cần củng cố", "Có chủ đề yếu (<60đ)"))
    if mid_pick:
        base_presets.append(make_preset(mid_pick, "Tương tác mạnh", "Nhiều phiên học & Quiz"))
    if adv_pick:
        base_presets.append(make_preset(adv_pick, "Nâng cao", "Điểm Quiz cao"))

    # Presets cho Lọc nội dung (CBF): gồm cả học viên mới (dựa trên khảo sát đầu vào)
    presets = list(base_presets)
    if new_pick:
        presets.append(make_preset(new_pick, "Học viên mới", "Dựa trên khảo sát đầu vào"))

    # Presets cho Lọc cộng tác (CF): chỉ gồm học viên ĐÃ CÓ lịch sử tương tác trong ma trận User x Item
    cf_presets = list(base_presets)
    if inter_pick:
        cf_presets.append(make_preset(inter_pick, "Khá / Ổn định", "Tương tác đều các chủ đề"))

    return {
        "total_students": len(student_list),
        "active_students": len(active_students),
        "cf_eligible_students": sum(1 for s in student_list if s["has_interactions"]),
        "presets": presets,
        "cf_presets": cf_presets,
        "students": student_list,
    }


@router.get("/recommendations/popularity")
def get_admin_popularity_filter(
    topic_id: Optional[int] = None,
    content_type: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_admin),
):
    """Admin: Minh họa chi tiết Lọc theo Độ phổ biến (Popularity-Based Filtering)."""
    from app.ml.recommender import inspect_popularity_for_admin

    return inspect_popularity_for_admin(
        db,
        topic_id=topic_id,
        content_type=content_type,
        search=search,
    )


@router.get("/recommendations/collaborative")
def get_admin_collaborative_filter(
    user_id: Optional[int] = None,
    top_k: int = 10,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_admin),
):
    """Admin: Minh họa chi tiết Lọc Cộng tác theo Người dùng (User-Based Collaborative Filtering)."""
    from app.ml.recommender import inspect_collaborative_for_admin

    target_id = user_id
    if target_id is None:
        preferred = db.query(User).filter(User.id == 107, User.role == "student").first()
        if preferred:
            target_id = preferred.id
        else:
            first_with_sess = (
                db.query(LearningSession.user_id)
                .join(User, User.id == LearningSession.user_id)
                .filter(User.role == "student", User.is_active == True)
                .first()
            )
            if first_with_sess:
                target_id = first_with_sess[0]
            else:
                first_student = db.query(User).filter(User.role == "student").first()
                if not first_student:
                    raise HTTPException(status_code=404, detail="Chưa có học viên nào trong hệ thống")
                target_id = first_student.id

    try:
        return inspect_collaborative_for_admin(db, target_user_id=target_id, top_k=max(1, min(top_k, 20)))
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/recommendations/content-based")
def get_admin_content_based_filter(
    user_id: Optional[int] = None,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_admin),
):
    """Admin: Minh họa chi tiết Lọc dựa trên Nội dung đa đặc trưng (Content-Based Filtering)."""
    from app.ml.recommender import inspect_content_based_for_admin

    target_id = user_id
    if target_id is None:
        preferred = db.query(User).filter(User.id == 135, User.role == "student").first()
        if preferred:
            target_id = preferred.id
        else:
            first_with_prof = (
                db.query(LearningProfile.user_id)
                .join(User, User.id == LearningProfile.user_id)
                .filter(User.role == "student", User.is_active == True)
                .first()
            )
            if first_with_prof:
                target_id = first_with_prof[0]
            else:
                first_student = db.query(User).filter(User.role == "student").first()
                if not first_student:
                    raise HTTPException(status_code=404, detail="Chưa có học viên nào trong hệ thống")
                target_id = first_student.id

    try:
        return inspect_content_based_for_admin(db, target_user_id=target_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
