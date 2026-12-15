from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class StudyPlanUpdateRequest(BaseModel):
    hours_per_week: float = Field(default=4.0, ge=0.5, le=40.0)
    study_days_per_week: int = Field(default=4, ge=1, le=7)
    plan_mode: str = Field(default="weekly", pattern="^(daily|weekly|monthly)$")
    target_end_date: Optional[datetime] = None


class TopicDurationItem(BaseModel):
    topic_id: int
    topic_name: str
    slug: str
    order_index: int
    total_items: int
    completed_items: int
    document_count: int
    flashcard_count: int
    quiz_count: int
    estimated_minutes: int
    completed_minutes: int
    remaining_minutes: int
    progress_percent: float


class ScheduledItem(BaseModel):
    item_id: int
    title: str
    topic_name: str
    content_type: str
    difficulty: str
    estimated_minutes: int
    status: str  # in_progress, next


class ScheduleBucket(BaseModel):
    bucket_index: int
    label: str
    date_range: str
    total_minutes: int
    item_count: int
    items: List[ScheduledItem]


class PaceAnalysis(BaseModel):
    status: str  # ahead, on_track, behind, at_risk, completed
    status_label: str
    actual_progress_percent: float
    expected_progress_percent: float
    delta_percent: float
    days_since_last_activity: Optional[int] = None
    remaining_days: int
    required_hours_per_week: float
    message: str
    action_type: str  # none, accelerate, rebalance, alert
    advanced_suggestions: List[ScheduledItem] = []


class StudyPlanOverviewResponse(BaseModel):
    plan_id: int
    hours_per_week: float
    study_days_per_week: int
    plan_mode: str
    start_date: datetime
    target_end_date: datetime
    last_adjusted_at: Optional[datetime] = None
    # Mục 9: Thời lượng toàn khóa học
    total_course_minutes: int
    total_course_hours: float
    completed_minutes: int
    remaining_minutes: int
    remaining_hours: float
    estimated_weeks_to_finish: float
    # Mục 10: Thời lượng từng chủ đề
    topic_durations: List[TopicDurationItem]
    # Mục 12-15: Theo dõi tiến độ & xử lý học sớm / học chậm / cảnh báo
    pace: PaceAnalysis
    # Mục 11: Kế hoạch phân bổ theo ngày / tuần / tháng
    schedule: List[ScheduleBucket]


class StudentNotificationItem(BaseModel):
    id: int
    title: str
    message: str
    type: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True


class StudentNotificationListResponse(BaseModel):
    notifications: List[StudentNotificationItem]
    unread_count: int
