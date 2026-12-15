from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api import deps
from app.models.models import User, PointRule, PointTransaction, Badge
from app.schemas.gamification import (
    GamificationOverviewResponse,
    PointHistoryResponse,
    LeaderboardResponse,
    AdminGamificationConfigResponse,
    PointRuleUpdate,
    PointRuleItem,
    BadgeUpdate,
    BadgeItem,
)
from app.services.gamification_service import (
    get_gamification_overview,
    get_leaderboard,
)

router = APIRouter()


@router.get("/me", response_model=GamificationOverviewResponse)
def get_my_gamification(
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Tổng quan điểm thưởng, cấp độ, danh hiệu, tiến bộ và mục tiêu nhỏ (Mục 16-20)."""
    return get_gamification_overview(db, current_user.id)


@router.get("/history", response_model=PointHistoryResponse)
def get_point_history(
    limit: int = Query(default=40, ge=1, le=200),
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Lịch sử cộng điểm thưởng chi tiết (Mục 21)."""
    txs = (
        db.query(PointTransaction)
        .filter(PointTransaction.user_id == current_user.id)
        .order_by(PointTransaction.created_at.desc(), PointTransaction.id.desc())
        .limit(limit)
        .all()
    )
    total = int(
        db.query(func.coalesce(func.sum(PointTransaction.points), 0))
        .filter(PointTransaction.user_id == current_user.id)
        .scalar()
        or 0
    )
    return {"total_points": total, "transactions": txs}


@router.get("/leaderboard", response_model=LeaderboardResponse)
def get_student_leaderboard(
    period: str = Query(default="all_time", pattern="^(weekly|monthly|all_time)$"),
    limit: int = Query(default=20, ge=5, le=100),
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Bảng xếp hạng theo tuần, tháng hoặc toàn khóa (Mục 22)."""
    return get_leaderboard(db, current_user.id, period=period, limit=limit)


# --- Admin Configuration Endpoints (Mục 40) ---

@router.get("/admin/config", response_model=AdminGamificationConfigResponse)
def get_admin_gamification_config(
    current_admin: User = Depends(deps.get_current_active_admin),
    db: Session = Depends(deps.get_db),
):
    """Quản trị viên xem toàn bộ quy tắc cộng điểm và danh hiệu."""
    rules = db.query(PointRule).order_by(PointRule.id.asc()).all()
    badges = db.query(Badge).order_by(Badge.id.asc()).all()
    badges_out = [
        {
            "id": b.id,
            "code": b.code,
            "name": b.name,
            "description": b.description,
            "category": b.category,
            "icon": b.icon,
            "color": b.color,
            "criteria_type": b.criteria_type,
            "criteria_value": b.criteria_value,
            "points_reward": b.points_reward,
            "is_active": b.is_active,
            "earned": False,
            "awarded_at": None,
        }
        for b in badges
    ]
    return {"rules": rules, "badges": badges_out}


@router.put("/admin/rules/{rule_id}", response_model=PointRuleItem)
def update_point_rule(
    rule_id: int,
    payload: PointRuleUpdate,
    current_admin: User = Depends(deps.get_current_active_admin),
    db: Session = Depends(deps.get_db),
):
    """Quản trị viên cập nhật quy tắc cộng điểm."""
    rule = db.query(PointRule).filter(PointRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Quy tắc điểm thưởng không tồn tại")

    rule.points = payload.points
    if payload.is_active is not None:
        rule.is_active = payload.is_active
    if payload.title is not None:
        rule.title = payload.title
    if payload.description is not None:
        rule.description = payload.description
    db.commit()
    db.refresh(rule)
    return rule


@router.put("/admin/badges/{badge_id}", response_model=BadgeItem)
def update_badge_config(
    badge_id: int,
    payload: BadgeUpdate,
    current_admin: User = Depends(deps.get_current_active_admin),
    db: Session = Depends(deps.get_db),
):
    """Quản trị viên cập nhật ngưỡng / điểm thưởng / trạng thái danh hiệu."""
    badge = db.query(Badge).filter(Badge.id == badge_id).first()
    if not badge:
        raise HTTPException(status_code=404, detail="Danh hiệu không tồn tại")

    if payload.name is not None:
        badge.name = payload.name
    if payload.description is not None:
        badge.description = payload.description
    if payload.criteria_value is not None:
        badge.criteria_value = payload.criteria_value
    if payload.points_reward is not None:
        badge.points_reward = payload.points_reward
    if payload.is_active is not None:
        badge.is_active = payload.is_active
    db.commit()
    db.refresh(badge)
    return {
        "id": badge.id,
        "code": badge.code,
        "name": badge.name,
        "description": badge.description,
        "category": badge.category,
        "icon": badge.icon,
        "color": badge.color,
        "criteria_type": badge.criteria_type,
        "criteria_value": badge.criteria_value,
        "points_reward": badge.points_reward,
        "is_active": badge.is_active,
        "earned": False,
        "awarded_at": None,
    }
