from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Enum, Text, Float, JSON, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    contact_email = Column(String(255), nullable=True)
    phone_number = Column(String(20), nullable=True)
    avatar_url = Column(Text, nullable=True)
    role = Column(Enum("student", "admin"), default="student")
    is_active = Column(Boolean, default=True)
    lock_reason = Column(String(500), nullable=True)
    locked_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    # Relationships
    sessions = relationship("LearningSession", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)
    quiz_results = relationship("QuizResult", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)
    flashcard_logs = relationship("FlashcardLog", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)
    profile = relationship("LearningProfile", back_populates="user", uselist=False, cascade="all, delete-orphan", passive_deletes=True)
    recommendations = relationship("Recommendation", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)
    learning_paths = relationship("LearningPath", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)
    survey_attempts = relationship("SurveyAttempt", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)
    study_plan = relationship("StudyPlan", back_populates="user", uselist=False, cascade="all, delete-orphan", passive_deletes=True)
    point_transactions = relationship("PointTransaction", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)
    user_badges = relationship("UserBadge", back_populates="user", cascade="all, delete-orphan", passive_deletes=True)


class Topic(Base):
    __tablename__ = "topics"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False)
    slug = Column(String(255), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    icon = Column(String(100), default="book")
    color = Column(String(20), default="#6366f1")
    order_index = Column(Integer, default=0)
    prerequisite_topic_ids = Column(JSON, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())

    # Relationships
    learning_items = relationship("LearningItem", back_populates="topic")
    questions = relationship("Question", back_populates="topic")


class LearningItem(Base):
    __tablename__ = "learning_items"

    id = Column(Integer, primary_key=True, index=True)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    content_type = Column(Enum("document", "video", "flashcard_set", "quiz"), nullable=False)
    difficulty = Column(Enum("beginner", "intermediate", "advanced"), default="beginner")
    content_url = Column(String(1000), nullable=True)
    video_url = Column(String(1000), nullable=True)
    keywords = Column(JSON, nullable=True)
    tfidf_vector = Column(JSON, nullable=True)
    content_body = Column(Text, nullable=True)
    estimated_minutes = Column(Integer, default=15)
    view_count = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    # Relationships
    topic = relationship("Topic", back_populates="learning_items")
    flashcards = relationship("Flashcard", back_populates="item", cascade="all, delete-orphan", passive_deletes=True)
    quiz = relationship("Quiz", back_populates="item", uselist=False, cascade="all, delete-orphan", passive_deletes=True)
    sessions = relationship("LearningSession", back_populates="item", cascade="all, delete-orphan", passive_deletes=True)
    recommendations = relationship("Recommendation", back_populates="item", cascade="all, delete-orphan", passive_deletes=True)


class Flashcard(Base):
    __tablename__ = "flashcards"

    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(Integer, ForeignKey("learning_items.id", ondelete="CASCADE"), nullable=False)
    question = Column(Text, nullable=False)
    answer = Column(Text, nullable=False)
    hint = Column(String(500), nullable=True)
    order_index = Column(Integer, default=0)
    created_at = Column(DateTime, server_default=func.now())

    # Relationships
    item = relationship("LearningItem", back_populates="flashcards")
    logs = relationship("FlashcardLog", back_populates="flashcard", cascade="all, delete-orphan", passive_deletes=True)


class Quiz(Base):
    __tablename__ = "quizzes"

    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(Integer, ForeignKey("learning_items.id", ondelete="CASCADE"), unique=True)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    time_limit_minutes = Column(Integer, default=30)
    pass_score = Column(Integer, default=60)
    shuffle_questions = Column(Boolean, default=True)
    total_questions = Column(Integer, default=0)
    created_at = Column(DateTime, server_default=func.now())

    # Relationships
    item = relationship("LearningItem", back_populates="quiz")
    questions = relationship("Question", back_populates="quiz", cascade="all, delete-orphan", passive_deletes=True)
    results = relationship("QuizResult", back_populates="quiz", cascade="all, delete-orphan", passive_deletes=True)


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    quiz_id = Column(Integer, ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    content = Column(Text, nullable=False)
    options = Column(JSON, nullable=False)
    correct_option = Column(Integer, nullable=False)
    explanation = Column(Text, nullable=True)
    difficulty = Column(Enum("easy", "medium", "hard"), default="medium")
    order_index = Column(Integer, default=0)
    created_at = Column(DateTime, server_default=func.now())

    # Relationships
    quiz = relationship("Quiz", back_populates="questions")
    topic = relationship("Topic", back_populates="questions")


class LearningSession(Base):
    __tablename__ = "learning_sessions"
    __table_args__ = (UniqueConstraint("user_id", "item_id", name="uq_user_item"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    item_id = Column(Integer, ForeignKey("learning_items.id", ondelete="CASCADE"), nullable=False)
    started_at = Column(DateTime, server_default=func.now())
    ended_at = Column(DateTime, nullable=True)
    duration_seconds = Column(Integer, default=0)
    completion_rate = Column(Float, default=0.0)
    interaction_score = Column(Float, default=0.0)
    status = Column(Enum("in_progress", "completed", "abandoned"), default="in_progress")

    # Relationships
    user = relationship("User", back_populates="sessions")
    item = relationship("LearningItem", back_populates="sessions")


class FlashcardLog(Base):
    __tablename__ = "flashcard_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    flashcard_id = Column(Integer, ForeignKey("flashcards.id", ondelete="CASCADE"), nullable=False)
    result = Column(Enum("correct", "incorrect", "skipped"), nullable=False)
    response_time_ms = Column(Integer, default=0)
    answered_at = Column(DateTime, server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="flashcard_logs")
    flashcard = relationship("Flashcard", back_populates="logs")


class QuizResult(Base):
    __tablename__ = "quiz_results"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    quiz_id = Column(Integer, ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False)
    score = Column(Float, nullable=False, default=0)
    total_questions = Column(Integer, nullable=False)
    correct_answers = Column(Integer, default=0)
    answers = Column(JSON, nullable=True)
    time_spent_seconds = Column(Integer, default=0)
    is_passed = Column(Boolean, default=False)
    taken_at = Column(DateTime, server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="quiz_results")
    quiz = relationship("Quiz", back_populates="results")


class LearningProfile(Base):
    __tablename__ = "learning_profiles"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    topic_scores = Column(JSON, nullable=True)
    difficulty_distribution = Column(JSON, nullable=True)
    preferred_difficulty = Column(Enum("beginner", "intermediate", "advanced"), default="beginner")
    profile_vector = Column(JSON, nullable=True)
    total_study_hours = Column(Float, default=0.0)
    total_items_completed = Column(Integer, default=0)
    total_quizzes_taken = Column(Integer, default=0)
    avg_quiz_score = Column(Float, default=0.0)
    learning_streak = Column(Integer, default=1)
    active_dates = Column(JSON, nullable=True)
    is_onboarded = Column(Boolean, default=False)
    last_updated = Column(DateTime, server_default=func.now(), onupdate=func.now())

    # Relationships
    user = relationship("User", back_populates="profile")


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    item_id = Column(Integer, ForeignKey("learning_items.id", ondelete="CASCADE"), nullable=False)
    score = Column(Float, nullable=False, default=0.0)
    reason = Column(String(500), nullable=True)
    score_breakdown = Column(JSON, nullable=True)
    rec_type = Column(Enum("content", "path", "review", "cold_start"), default="content")
    rank_position = Column(Integer, default=1, nullable=False)
    is_clicked = Column(Boolean, default=False)
    generated_at = Column(DateTime, server_default=func.now())
    clicked_at = Column(DateTime, nullable=True)

    # Relationships
    user = relationship("User", back_populates="recommendations")
    item = relationship("LearningItem", back_populates="recommendations")


class LearningPath(Base):
    __tablename__ = "learning_paths"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(500), default="Lo trinh hoc cua toi")
    item_sequence = Column(JSON, nullable=True)
    progress_percent = Column(Float, default=0.0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    # Relationships
    user = relationship("User", back_populates="learning_paths")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), default="info") # info, success, warning, error
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="notifications")


class StudyPlan(Base):
    __tablename__ = "study_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    hours_per_week = Column(Float, default=4.0, nullable=False)
    study_days_per_week = Column(Integer, default=4, nullable=False)
    plan_mode = Column(Enum("daily", "weekly", "monthly"), default="weekly", nullable=False)
    start_date = Column(DateTime, server_default=func.now())
    target_end_date = Column(DateTime, nullable=True)
    last_adjusted_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    # Relationships
    user = relationship("User", back_populates="study_plan")


# --- GAMIFICATION MODELS (Nhóm 3 - Mục 16-22, 40) ---

class PointRule(Base):
    __tablename__ = "point_rules"

    id = Column(Integer, primary_key=True, index=True)
    rule_key = Column(String(100), unique=True, nullable=False, index=True)
    title = Column(String(255), nullable=False)
    description = Column(String(500), nullable=True)
    points = Column(Integer, nullable=False, default=10)
    is_active = Column(Boolean, default=True)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())


class PointTransaction(Base):
    __tablename__ = "point_transactions"
    __table_args__ = (UniqueConstraint("user_id", "reference_key", name="uq_user_point_ref"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    rule_key = Column(String(100), nullable=False)
    points = Column(Integer, nullable=False)
    reason = Column(String(500), nullable=False)
    reference_key = Column(String(150), nullable=False)
    created_at = Column(DateTime, server_default=func.now(), index=True)

    user = relationship("User", back_populates="point_transactions")


class Badge(Base):
    __tablename__ = "badges"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(100), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    description = Column(String(500), nullable=False)
    category = Column(Enum("achievement", "improvement", "consistency", "mastery"), default="achievement")
    icon = Column(String(50), default="trophy")
    color = Column(String(30), default="#2583E8")
    criteria_type = Column(String(100), nullable=False)
    criteria_value = Column(Integer, nullable=False, default=1)
    points_reward = Column(Integer, nullable=False, default=50)
    is_active = Column(Boolean, default=True)


class UserBadge(Base):
    __tablename__ = "user_badges"
    __table_args__ = (UniqueConstraint("user_id", "badge_id", name="uq_user_badge"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    badge_id = Column(Integer, ForeignKey("badges.id", ondelete="CASCADE"), nullable=False)
    awarded_at = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="user_badges")
    badge = relationship("Badge")


# --- COMMUNITY, STUDY GROUPS, FORUM & MODERATION MODELS (Nhóm 4 - Mục 23-30, 40, 41) ---

class StudyGroup(Base):
    __tablename__ = "study_groups"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    topic_id = Column(Integer, ForeignKey("topics.id", ondelete="SET NULL"), nullable=True)
    invite_code = Column(String(20), unique=True, nullable=False, index=True)
    created_by = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    is_public = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())

    topic = relationship("Topic")
    creator = relationship("User", foreign_keys=[created_by])
    members = relationship("StudyGroupMember", back_populates="group", cascade="all, delete-orphan")
    messages = relationship("GroupMessage", back_populates="group", cascade="all, delete-orphan")


class StudyGroupMember(Base):
    __tablename__ = "study_group_members"
    __table_args__ = (UniqueConstraint("group_id", "user_id", name="uq_group_member"),)

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("study_groups.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(Enum("leader", "member"), default="member", nullable=False)
    joined_at = Column(DateTime, server_default=func.now())

    group = relationship("StudyGroup", back_populates="members")
    user = relationship("User")


class GroupMessage(Base):
    __tablename__ = "group_messages"

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("study_groups.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    content = Column(Text, nullable=False)
    message_type = Column(Enum("message", "question", "resource"), default="message", nullable=False)
    attachment_url = Column(String(500), nullable=True)
    attachment_name = Column(String(255), nullable=True)
    is_hidden = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now(), index=True)

    group = relationship("StudyGroup", back_populates="messages")
    user = relationship("User")


class ForumPost(Base):
    __tablename__ = "forum_posts"

    id = Column(Integer, primary_key=True, index=True)
    topic_id = Column(Integer, ForeignKey("topics.id", ondelete="SET NULL"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(300), nullable=False)
    content = Column(Text, nullable=False)
    views_count = Column(Integer, default=0)
    is_resolved = Column(Boolean, default=False)
    is_hidden = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now(), index=True)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    topic = relationship("Topic")
    user = relationship("User")
    comments = relationship("ForumComment", back_populates="post", cascade="all, delete-orphan")


class ForumComment(Base):
    __tablename__ = "forum_comments"

    id = Column(Integer, primary_key=True, index=True)
    post_id = Column(Integer, ForeignKey("forum_posts.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    parent_id = Column(Integer, ForeignKey("forum_comments.id", ondelete="CASCADE"), nullable=True)
    content = Column(Text, nullable=False)
    mentioned_user_ids = Column(JSON, nullable=True)
    is_helpful = Column(Boolean, default=False)
    helpful_count = Column(Integer, default=0)
    is_hidden = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())

    post = relationship("ForumPost", back_populates="comments")
    user = relationship("User")


class CommentHelpfulVote(Base):
    __tablename__ = "comment_helpful_votes"
    __table_args__ = (UniqueConstraint("comment_id", "user_id", name="uq_comment_helpful_vote"),)

    id = Column(Integer, primary_key=True, index=True)
    comment_id = Column(Integer, ForeignKey("forum_comments.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime, server_default=func.now())


class ContentReport(Base):
    __tablename__ = "content_reports"

    id = Column(Integer, primary_key=True, index=True)
    reporter_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    target_type = Column(Enum("forum_post", "forum_comment", "group_message"), nullable=False)
    target_id = Column(Integer, nullable=False, index=True)
    reason = Column(String(500), nullable=False)
    status = Column(Enum("pending", "resolved_hidden", "dismissed"), default="pending", nullable=False, index=True)
    reviewed_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    review_note = Column(String(500), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    reviewed_at = Column(DateTime, nullable=True)

    reporter = relationship("User", foreign_keys=[reporter_id])
    reviewer = relationship("User", foreign_keys=[reviewed_by])


class Friendship(Base):
    __tablename__ = "friendships"
    __table_args__ = (UniqueConstraint("requester_id", "addressee_id", name="uq_friendship_pair"),)

    id = Column(Integer, primary_key=True, index=True)
    requester_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    addressee_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(Enum("pending", "accepted", "rejected"), default="pending", nullable=False, index=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    requester = relationship("User", foreign_keys=[requester_id])
    addressee = relationship("User", foreign_keys=[addressee_id])


class DirectMessage(Base):
    __tablename__ = "direct_messages"

    id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    receiver_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    attachment_url = Column(String(500), nullable=True)
    attachment_name = Column(String(255), nullable=True)
    attachment_type = Column(String(20), nullable=True)  # image | file
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, server_default=func.now(), index=True)

    sender = relationship("User", foreign_keys=[sender_id])
    receiver = relationship("User", foreign_keys=[receiver_id])


# --- SESSION MANAGEMENT MODEL (Nhóm 5 - Mục 34) ---

class UserSession(Base):
    __tablename__ = "user_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    jti = Column(String(64), unique=True, nullable=False, index=True)
    ip_address = Column(String(64), nullable=True)
    user_agent = Column(String(255), nullable=True)
    is_revoked = Column(Boolean, default=False, nullable=False, index=True)
    created_at = Column(DateTime, server_default=func.now())
    expires_at = Column(DateTime, nullable=False)
    revoked_at = Column(DateTime, nullable=True)

    user = relationship("User")


# --- SURVEY & ONBOARDING MODELS ---

class Survey(Base):
    __tablename__ = "surveys"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    status = Column(Enum("draft", "published", "archived"), default="draft")
    is_active = Column(Boolean, default=False)
    version = Column(Integer, default=1)
    time_limit_minutes = Column(Integer, default=15)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    questions = relationship("SurveyQuestion", back_populates="survey", cascade="all, delete-orphan")
    attempts = relationship("SurveyAttempt", back_populates="survey", cascade="all, delete-orphan")


class SurveyQuestion(Base):
    __tablename__ = "survey_questions"

    id = Column(Integer, primary_key=True, index=True)
    survey_id = Column(Integer, ForeignKey("surveys.id", ondelete="CASCADE"), nullable=False)
    content = Column(Text, nullable=False)
    question_type = Column(Enum("single_choice", "multiple_choice", "rating", "text"), nullable=False)
    category = Column(Enum("knowledge", "goal", "interest", "self_assessment"), nullable=False)
    topic_id = Column(Integer, ForeignKey("topics.id", ondelete="SET NULL"), nullable=True)
    difficulty = Column(Enum("beginner", "intermediate", "advanced"), nullable=True)
    weight = Column(Float, default=1.0)
    is_required = Column(Boolean, default=True)
    order_index = Column(Integer, default=0)
    status = Column(Enum("active", "inactive"), default="active")
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    survey = relationship("Survey", back_populates="questions")
    topic = relationship("Topic")
    options = relationship("SurveyOption", back_populates="question", cascade="all, delete-orphan")


class SurveyOption(Base):
    __tablename__ = "survey_options"

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(Integer, ForeignKey("survey_questions.id", ondelete="CASCADE"), nullable=False)
    content = Column(String(500), nullable=False)
    value = Column(String(255), nullable=True)  # For mapping to profile keys
    is_correct = Column(Boolean, default=False)
    score = Column(Float, default=0.0)
    order_index = Column(Integer, default=0)

    question = relationship("SurveyQuestion", back_populates="options")


class SurveyAttempt(Base):
    __tablename__ = "survey_attempts"

    id = Column(Integer, primary_key=True, index=True)
    survey_id = Column(Integer, ForeignKey("surveys.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    started_at = Column(DateTime, server_default=func.now())
    completed_at = Column(DateTime, nullable=True)
    status = Column(Enum("in_progress", "completed", "abandoned"), default="in_progress")
    total_score = Column(Float, default=0.0)
    analysis_result = Column(JSON, nullable=True)

    survey = relationship("Survey", back_populates="attempts")
    user = relationship("User", back_populates="survey_attempts")
    answers = relationship("SurveyAnswer", back_populates="attempt", cascade="all, delete-orphan")


class SurveyAnswer(Base):
    __tablename__ = "survey_answers"

    id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("survey_attempts.id", ondelete="CASCADE"), nullable=False)
    question_id = Column(Integer, ForeignKey("survey_questions.id", ondelete="CASCADE"), nullable=False)
    option_id = Column(Integer, ForeignKey("survey_options.id", ondelete="SET NULL"), nullable=True)
    text_value = Column(Text, nullable=True)
    score = Column(Float, default=0.0)

    attempt = relationship("SurveyAttempt", back_populates="answers")
    question = relationship("SurveyQuestion")
    option = relationship("SurveyOption")

