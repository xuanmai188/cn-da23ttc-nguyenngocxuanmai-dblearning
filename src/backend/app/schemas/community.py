from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


# --- User Mention Search (Mục 28) ---
class MentionUserItem(BaseModel):
    id: int
    email: str
    full_name: str


# --- Study Groups (Mục 23, 24, 25) ---
class StudyGroupCreate(BaseModel):
    name: str = Field(..., min_length=3, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    topic_id: Optional[int] = None
    is_public: bool = True


class JoinByCodeRequest(BaseModel):
    invite_code: str = Field(..., min_length=4, max_length=20)


class GroupInviteRequest(BaseModel):
    identifier: str = Field(..., min_length=2, max_length=255)  # email hoặc tên đăng nhập


class GroupRoleUpdateRequest(BaseModel):
    role: str = Field(..., pattern="^(leader|member)$")


class GroupMemberItem(BaseModel):
    user_id: int
    email: str
    full_name: str
    role: str
    joined_at: datetime


class GroupMessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=3000)
    message_type: str = Field(default="message", pattern="^(message|question|resource)$")
    attachment_url: Optional[str] = None
    attachment_name: Optional[str] = None


class GroupMessageItem(BaseModel):
    id: int
    group_id: int
    user_id: int
    author_name: str
    author_email: str
    content: str
    message_type: str
    attachment_url: Optional[str] = None
    attachment_name: Optional[str] = None
    created_at: datetime


class StudyGroupSummary(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    topic_id: Optional[int] = None
    topic_name: Optional[str] = None
    invite_code: str
    is_public: bool
    member_count: int
    is_member: bool
    my_role: Optional[str] = None
    created_at: datetime


class StudyGroupDetail(StudyGroupSummary):
    members: List[GroupMemberItem]
    messages: List[GroupMessageItem]


# --- Forum & Comments (Mục 26, 27, 28, 29) ---
class ForumPostCreate(BaseModel):
    topic_id: Optional[int] = None
    title: str = Field(..., min_length=5, max_length=280)
    content: str = Field(..., min_length=10, max_length=6000)


class ForumCommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=3000)
    parent_id: Optional[int] = None


class ForumCommentItem(BaseModel):
    id: int
    post_id: int
    user_id: int
    author_name: str
    author_email: str
    parent_id: Optional[int] = None
    content: str
    is_helpful: bool
    helpful_count: int
    user_voted_helpful: bool = False
    created_at: datetime


class ForumPostSummary(BaseModel):
    id: int
    topic_id: Optional[int] = None
    topic_name: Optional[str] = None
    user_id: int
    author_name: str
    title: str
    content: str
    views_count: int
    comments_count: int
    is_resolved: bool
    created_at: datetime


class ForumPostDetail(ForumPostSummary):
    comments: List[ForumCommentItem]


# --- Reports & Moderation (Mục 30, 40) ---
class ContentReportCreate(BaseModel):
    target_type: str = Field(..., pattern="^(forum_post|forum_comment|group_message)$")
    target_id: int
    reason: str = Field(..., min_length=5, max_length=500)


class ContentReportReviewRequest(BaseModel):
    action: str = Field(..., pattern="^(hide|dismiss)$")
    review_note: Optional[str] = Field(default=None, max_length=500)


class ContentReportAdminItem(BaseModel):
    id: int
    reporter_name: str
    target_type: str
    target_id: int
    target_preview: str
    target_author: str
    reason: str
    status: str
    review_note: Optional[str] = None
    created_at: datetime
    reviewed_at: Optional[datetime] = None


# --- Peer Discovery, Friendships & Direct Messages ---
class PeerSuggestionItem(BaseModel):
    user_id: int
    email: str
    full_name: str
    avatar_url: Optional[str] = None
    preferred_difficulty: str = "beginner"
    total_items_completed: int = 0
    avg_quiz_score: float = 0.0
    match_reason: str
    friendship_status: str  # none, pending_sent, pending_received, friends
    friendship_id: Optional[int] = None


class FriendRequestItem(BaseModel):
    friendship_id: int
    user_id: int
    email: str
    full_name: str
    avatar_url: Optional[str] = None
    preferred_difficulty: str = "beginner"
    created_at: datetime


class FriendsOverviewResponse(BaseModel):
    total_community_students: int
    friends: List[PeerSuggestionItem]
    incoming_requests: List[FriendRequestItem]
    outgoing_requests: List[FriendRequestItem] = []
    unread_dm_count: int


class FriendRespondRequest(BaseModel):
    action: str = Field(..., pattern="^(accept|reject)$")


class DirectMessageCreate(BaseModel):
    content: str = Field(default="", max_length=2000)
    attachment_url: Optional[str] = None
    attachment_name: Optional[str] = None
    attachment_type: Optional[str] = None  # image | file


class DirectMessageItem(BaseModel):
    id: int
    sender_id: int
    receiver_id: int
    sender_name: str
    content: str
    attachment_url: Optional[str] = None
    attachment_name: Optional[str] = None
    attachment_type: Optional[str] = None
    is_read: bool
    created_at: datetime


class ConversationSummaryItem(BaseModel):
    peer_id: int
    email: str
    full_name: str
    avatar_url: Optional[str] = None
    last_message: str
    last_message_is_mine: bool
    last_message_at: datetime
    unread_count: int


class ConversationListResponse(BaseModel):
    conversations: List[ConversationSummaryItem]
    total_unread_messages: int
