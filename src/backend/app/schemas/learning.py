from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime


# --- Topics ---
class TopicBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    icon: Optional[str] = "book"
    color: Optional[str] = "#6366f1"
    order_index: Optional[int] = 0
    prerequisite_topic_ids: Optional[List[int]] = None

class Topic(TopicBase):
    id: int
    is_active: bool
    total_items: Optional[int] = 0
    completed_items: Optional[int] = 0
    progress_percent: Optional[int] = 0

    class Config:
        from_attributes = True

class TopicDetail(Topic):
    items: List['LearningItem'] = []

    class Config:
        from_attributes = True


# --- Learning Items ---
class LearningItemBase(BaseModel):
    topic_id: int
    title: str
    description: Optional[str] = None
    content_type: str  # document, video, flashcard_set, quiz
    difficulty: str    # beginner, intermediate, advanced
    content_url: Optional[str] = None
    video_url: Optional[str] = None
    content_body: Optional[str] = None
    keywords: Optional[List[str]] = None
    estimated_minutes: Optional[int] = 15

class LearningItemCreate(LearningItemBase):
    pass

class LearningItemUpdate(BaseModel):
    topic_id: Optional[int] = None
    title: Optional[str] = None
    description: Optional[str] = None
    content_type: Optional[str] = None
    difficulty: Optional[str] = None
    content_url: Optional[str] = None
    video_url: Optional[str] = None
    content_body: Optional[str] = None
    keywords: Optional[List[str]] = None
    estimated_minutes: Optional[int] = None
    is_active: Optional[bool] = None

class LearningItem(LearningItemBase):
    id: int
    view_count: int
    is_active: bool
    created_at: datetime
    
    # We might include basic topic details when listing items
    topic: Optional[TopicBase] = None

    class Config:
        from_attributes = True


# --- Learning Sessions ---
class LearningSessionCreate(BaseModel):
    item_id: int
    
class LearningSessionUpdate(BaseModel):
    duration_seconds: Optional[int] = None
    completion_rate: Optional[float] = None
    interaction_score: Optional[float] = None
    status: Optional[str] = None  # in_progress, completed, abandoned

class LearningSession(BaseModel):
    id: int
    user_id: int
    item_id: int
    started_at: datetime
    ended_at: Optional[datetime] = None
    duration_seconds: int
    completion_rate: float
    status: str
    
    item: Optional[LearningItemBase] = None

    class Config:
        from_attributes = True


# --- Recommendations ---
class RecommendationBase(BaseModel):
    item_id: int
    score: float
    rank_position: Optional[int] = 1
    reason: Optional[str] = None
    score_breakdown: Optional[Dict[str, Any]] = None
    rec_type: str

class Recommendation(RecommendationBase):
    id: int
    user_id: int
    is_clicked: bool
    generated_at: datetime
    clicked_at: Optional[datetime] = None
    
    item: Optional[LearningItem] = None

    class Config:
        from_attributes = True


class RecommendationResponse(BaseModel):
    recommendations: List[Recommendation]
    generated_at: datetime


# --- Profiles ---
class LearningProfile(BaseModel):
    user_id: int
    topic_scores: Optional[Dict[str, float]] = None
    difficulty_distribution: Optional[Dict[str, float]] = None
    preferred_difficulty: str
    total_study_hours: float
    total_items_completed: int
    total_quizzes_taken: int
    avg_quiz_score: float
    learning_streak: int = 0
    active_dates: Optional[List[str]] = None
    is_onboarded: bool = False
    last_updated: datetime

    class Config:
        from_attributes = True

# --- Onboarding ---
class OnboardingRequest(BaseModel):
    preferred_difficulty: str
    interested_topic_ids: List[int]


# --- Detailed Learning Profile & Topic Mastery (Mục 1 & 2) ---
class PrerequisiteTopicRef(BaseModel):
    topic_id: int
    topic_name: str
    mastery_percent: int = 0
    completed_items: int = 0
    total_items: int = 0
    status: str = "not_started"
    requirement_hint: str = ""


class TopicMasteryItem(BaseModel):
    topic_id: int
    topic_name: str
    slug: str
    order_index: int = 0
    mastery_score: float = 0.0
    mastery_percent: int = 0
    status: str  # mastered, in_progress, weak, not_started
    status_label: str
    total_items: int = 0
    completed_items: int = 0
    in_progress_items: int = 0
    quiz_avg_score: Optional[float] = None
    quiz_attempts: int = 0
    flashcard_accuracy: Optional[float] = None
    prerequisite_topic_ids: List[int] = []
    prerequisites_met: bool = True
    missing_prerequisites: List[str] = []
    missing_prerequisite_details: List[PrerequisiteTopicRef] = []


class RecentActivityItem(BaseModel):
    activity_type: str  # lesson, quiz, flashcard
    item_id: int
    title: str
    topic_name: str
    status: str
    score: Optional[float] = None
    timestamp: Optional[datetime] = None


class ProfileDetailResponse(BaseModel):
    profile: LearningProfile
    topic_masteries: List[TopicMasteryItem]
    summary: Dict[str, Any]
    recent_activities: List[RecentActivityItem]


# --- Learning Path Management (Mục 7) ---
class LearningPathStep(BaseModel):
    item_id: int
    title: str
    description: Optional[str] = None
    content_type: str
    difficulty: str
    estimated_minutes: int = 15
    topic_id: int
    topic_name: str
    status: str  # completed, in_progress, next, locked
    completion_rate: float = 0.0
    quiz_score: Optional[float] = None
    reason: Optional[str] = None
    score_breakdown: Optional[Dict[str, Any]] = None
    rec_id: Optional[int] = None
    rec_type: Optional[str] = None
    missing_prerequisites: List[str] = []
    missing_prerequisite_details: List[PrerequisiteTopicRef] = []


class LearningPathResponse(BaseModel):
    path_id: Optional[int] = None
    title: str
    progress_percent: float
    total_items: int
    completed_count: int
    in_progress_count: int
    next_count: int
    locked_count: int
    completed_items: List[LearningPathStep]
    in_progress_items: List[LearningPathStep]
    next_items: List[LearningPathStep]
    locked_items: List[LearningPathStep]
    updated_at: Optional[datetime] = None


# --- Recommendation Effectiveness Evaluation (Mục 8) ---
class RecommendationEvaluationResponse(BaseModel):
    total_recommendations: int
    clicked_count: int
    ctr_percent: float
    completed_after_rec_count: int
    completion_rate_percent: float
    reviewed_topics_improved: int
    avg_quiz_improvement: Optional[float] = None
    by_type: Dict[str, Dict[str, Any]]
