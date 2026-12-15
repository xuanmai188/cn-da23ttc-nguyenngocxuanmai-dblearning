import math
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api import deps
from app.models.models import User, StudyPlan, Notification
from app.schemas.study_plan import (
    StudyPlanOverviewResponse,
    StudyPlanUpdateRequest,
    StudentNotificationListResponse,
)
from app.services.study_planner import (
    build_study_plan_overview,
    rebalance_study_plan,
)

router = APIRouter()


@router.get("", response_model=StudyPlanOverviewResponse)
def get_study_plan(
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Lấy tổng quan thời lượng khóa học, kế hoạch học cá nhân và phân tích tiến độ (Mục 9-15)."""
    return build_study_plan_overview(db, current_user.id, trigger_notifications=True)


@router.put("", response_model=StudyPlanOverviewResponse)
def update_study_plan(
    payload: StudyPlanUpdateRequest,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Cập nhật quỹ thời gian học, chế độ phân bổ (ngày/tuần/tháng) và ngày mục tiêu."""
    # Đảm bảo đã có bản ghi plan
    overview = build_study_plan_overview(db, current_user.id, trigger_notifications=False)
    plan = db.query(StudyPlan).filter(StudyPlan.user_id == current_user.id).first()

    plan.hours_per_week = payload.hours_per_week
    plan.study_days_per_week = payload.study_days_per_week
    plan.plan_mode = payload.plan_mode

    if payload.target_end_date:
        plan.target_end_date = payload.target_end_date
    else:
        weeks_needed = max(1, math.ceil(overview["remaining_hours"] / max(payload.hours_per_week, 0.5)))
        plan.target_end_date = datetime.utcnow() + timedelta(weeks=weeks_needed)

    plan.last_adjusted_at = datetime.utcnow()
    db.commit()
    db.refresh(plan)

    return build_study_plan_overview(db, current_user.id, trigger_notifications=False)


@router.post("/rebalance", response_model=StudyPlanOverviewResponse)
def rebalance_plan(
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Tự động điều chỉnh và phân bổ lại lịch học khi học chậm hoặc có nguy cơ trễ tiến độ (Mục 14)."""
    return rebalance_study_plan(db, current_user.id)


@router.get("/notifications", response_model=StudentNotificationListResponse)
def get_student_notifications(
    limit: int = 20,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Lấy danh sách thông báo dành cho sinh viên (Mục 39)."""
    notifs = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
        .all()
    )
    unread_count = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id, Notification.is_read == False)
        .count()
    )
    return {
        "notifications": notifs,
        "unread_count": unread_count,
    }


@router.post("/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Đánh dấu đã đọc 1 thông báo của sinh viên."""
    notif = (
        db.query(Notification)
        .filter(Notification.id == notif_id, Notification.user_id == current_user.id)
        .first()
    )
    if not notif:
        raise HTTPException(status_code=404, detail="Thông báo không tồn tại")
    if not notif.is_read:
        notif.is_read = True
        db.commit()
    return {"ok": True, "id": notif.id}


@router.post("/notifications/read-all")
def mark_all_notifications_read(
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Đánh dấu đã đọc toàn bộ thông báo của sinh viên."""
    db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read == False,
    ).update({"is_read": True})
    db.commit()
    return {"ok": True}
