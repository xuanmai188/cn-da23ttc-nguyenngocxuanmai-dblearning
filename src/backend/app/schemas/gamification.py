from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class LevelInfo(BaseModel):
    level: int
    title: str
    current_points: int
    current_level_min: int
    next_level_min: Optional[int] = None
    points_to_next: int = 0
    progress_percent: float = 0.0


class BadgeItem(BaseModel):
    id: int
    code: str
    name: str
    description: str
    category: str
    icon: str
    color: str
    criteria_type: str
    criteria_value: int
    points_reward: int
    is_active: bool = True
    earned: bool = False
    awarded_at: Optional[datetime] = None


class MicroGoalItem(BaseModel):
    id: str
    title: str
    description: str
    target_route: str
    reward_points: int
    progress_percent: int
    completed: bool
    tag: str


class ImprovementHighlight(BaseModel):
    topic_name: str
    first_score: float
    latest_score: float
    improvement_delta: float


class PointRuleItem(BaseModel):
    id: int
    rule_key: str
    title: str
    description: Optional[str] = None
    points: int
    is_active: bool

    class Config:
        from_attributes = True


class PointTransactionItem(BaseModel):
    id: int
    rule_key: str
    points: int
    reason: str
    created_at: datetime

    class Config:
        from_attributes = True


class GamificationOverviewResponse(BaseModel):
    total_points: int
    weekly_points: int
    monthly_points: int
    rank_all_time: int
    total_students: int
    level: LevelInfo
    earned_badges_count: int
    total_badges_count: int
    badges: List[BadgeItem]
    improvements: List[ImprovementHighlight]
    micro_goals: List[MicroGoalItem]
    point_rules: List[PointRuleItem]


class PointHistoryResponse(BaseModel):
    total_points: int
    transactions: List[PointTransactionItem]


class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int
    full_name: str
    avatar_url: Optional[str] = None
    points: int
    level: int
    level_title: str
    badges_count: int
    is_most_improved: bool = False
    is_current_user: bool = False


class LeaderboardResponse(BaseModel):
    period: str
    entries: List[LeaderboardEntry]
    current_user_entry: Optional[LeaderboardEntry] = None


# --- Admin Config Schemas (Mục 40) ---
class PointRuleUpdate(BaseModel):
    points: int = Field(..., ge=0, le=1000)
    is_active: Optional[bool] = None
    title: Optional[str] = None
    description: Optional[str] = None


class BadgeUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    criteria_value: Optional[int] = Field(default=None, ge=1, le=100000)
    points_reward: Optional[int] = Field(default=None, ge=0, le=2000)
    is_active: Optional[bool] = None


class AdminGamificationConfigResponse(BaseModel):
    rules: List[PointRuleItem]
    badges: List[BadgeItem]
