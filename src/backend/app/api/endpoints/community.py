import os
import re
import secrets
import uuid
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy import or_, and_, func
from sqlalchemy.orm import Session, joinedload

from app.api import deps
from app.core.rate_limit import rate_limit
from app.models.models import (
    User,
    Topic,
    LearningProfile,
    Notification,
    StudyGroup,
    StudyGroupMember,
    GroupMessage,
    ForumPost,
    ForumComment,
    CommentHelpfulVote,
    ContentReport,
    Friendship,
    DirectMessage,
)
from app.schemas.community import (
    MentionUserItem,
    StudyGroupCreate,
    JoinByCodeRequest,
    GroupInviteRequest,
    GroupRoleUpdateRequest,
    GroupMessageCreate,
    GroupMessageItem,
    StudyGroupSummary,
    StudyGroupDetail,
    ForumPostCreate,
    ForumCommentCreate,
    ForumCommentItem,
    ForumPostSummary,
    ForumPostDetail,
    ContentReportCreate,
    ContentReportReviewRequest,
    ContentReportAdminItem,
    PeerSuggestionItem,
    FriendsOverviewResponse,
    FriendRespondRequest,
    DirectMessageCreate,
    DirectMessageItem,
    ConversationListResponse,
)

router = APIRouter()

IMAGE_UPLOAD_EXTS = {".png", ".jpg", ".jpeg", ".gif", ".webp"}
ALLOWED_UPLOAD_EXTS = IMAGE_UPLOAD_EXTS | {".pdf", ".doc", ".docx", ".txt", ".sql", ".zip"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB
UPLOAD_DIR = os.path.join("static", "community")


def _sanitize_text(raw: str) -> str:
    """Loại bỏ thẻ HTML/script nguy hiểm chống XSS (Mục 41)."""
    if not raw:
        return ""
    cleaned = re.sub(r"<script[^>]*>.*?</script>", "", raw, flags=re.IGNORECASE | re.DOTALL)
    cleaned = re.sub(r"<[^>]+>", "", cleaned)
    return cleaned.strip()


def _extract_and_notify_mentions(
    db: Session, content: str, author: User, context_title: str
) -> List[int]:
    """Phân tích @username trong nội dung và gửi thông báo đến người được nhắc (Mục 28 & 39)."""
    handles = set(re.findall(r"@([A-Za-z0-9_.-]{2,50})", content or ""))
    if not handles:
        return []

    mentioned_users = (
        db.query(User)
        .filter(User.is_active == True, User.email.in_(list(handles)))
        .all()
    )
    mentioned_ids = []
    for u in mentioned_users:
        if u.id == author.id:
            continue
        mentioned_ids.append(u.id)
        db.add(
            Notification(
                user_id=u.id,
                title=f"{author.full_name} đã nhắc đến bạn",
                message=f"Bạn được gắn thẻ trong: {context_title}",
                type="info",
                is_read=False,
            )
        )
    return mentioned_ids


def _generate_invite_code(db: Session) -> str:
    for _ in range(10):
        code = secrets.token_hex(4).upper()
        if not db.query(StudyGroup).filter(StudyGroup.invite_code == code).first():
            return code
    return uuid.uuid4().hex[:8].upper()


# =========================================================
# 1. TÌM KIẾM NGƯỜI DÙNG CHO @MENTION (Mục 28)
# =========================================================

@router.get("/users/search", response_model=List[MentionUserItem])
def search_users_for_mention(
    q: str = Query(default="", max_length=60),
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    query = db.query(User).filter(User.is_active == True)
    if q.strip():
        like = f"%{q.strip()}%"
        query = query.filter(or_(User.full_name.ilike(like), User.email.ilike(like)))
    users = query.order_by(User.full_name.asc()).limit(8).all()
    return [{"id": u.id, "email": u.email, "full_name": u.full_name} for u in users]


# =========================================================
# 2. NHÓM HỌC TẬP, THÀNH VIÊN & TRAO ĐỔI (Mục 23, 24, 25)
# =========================================================

@router.get("/groups", response_model=List[StudyGroupSummary])
def list_study_groups(
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    groups = (
        db.query(StudyGroup)
        .options(joinedload(StudyGroup.topic), joinedload(StudyGroup.members))
        .order_by(StudyGroup.created_at.desc())
        .all()
    )
    out = []
    for g in groups:
        my_member = next((m for m in g.members if m.user_id == current_user.id), None)
        if not g.is_public and not my_member:
            continue
        out.append(
            {
                "id": g.id,
                "name": g.name,
                "description": g.description,
                "topic_id": g.topic_id,
                "topic_name": g.topic.name if g.topic else None,
                "invite_code": g.invite_code,
                "is_public": g.is_public,
                "member_count": len(g.members),
                "is_member": my_member is not None,
                "my_role": my_member.role if my_member else None,
                "created_at": g.created_at,
            }
        )
    return out


@router.post(
    "/groups",
    response_model=StudyGroupSummary,
    dependencies=[Depends(rate_limit("create_group", 10, 3600))],
)
def create_study_group(
    payload: StudyGroupCreate,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    name = _sanitize_text(payload.name)
    desc = _sanitize_text(payload.description or "")
    if len(name) < 3:
        raise HTTPException(status_code=400, detail="Tên nhóm phải có ít nhất 3 ký tự hợp lệ")

    group = StudyGroup(
        name=name,
        description=desc or None,
        topic_id=payload.topic_id,
        invite_code=_generate_invite_code(db),
        created_by=current_user.id,
        is_public=payload.is_public,
    )
    db.add(group)
    db.flush()

    leader = StudyGroupMember(group_id=group.id, user_id=current_user.id, role="leader")
    db.add(leader)
    db.commit()
    db.refresh(group)

    topic_name = None
    if group.topic_id:
        t = db.query(Topic).filter(Topic.id == group.topic_id).first()
        topic_name = t.name if t else None

    return {
        "id": group.id,
        "name": group.name,
        "description": group.description,
        "topic_id": group.topic_id,
        "topic_name": topic_name,
        "invite_code": group.invite_code,
        "is_public": group.is_public,
        "member_count": 1,
        "is_member": True,
        "my_role": "leader",
        "created_at": group.created_at,
    }


@router.post("/groups/join-by-code")
def join_group_by_code(
    payload: JoinByCodeRequest,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    code = payload.invite_code.strip().upper()
    group = db.query(StudyGroup).filter(StudyGroup.invite_code == code).first()
    if not group:
        raise HTTPException(status_code=404, detail="Mã mời nhóm không tồn tại")

    existing = (
        db.query(StudyGroupMember)
        .filter(StudyGroupMember.group_id == group.id, StudyGroupMember.user_id == current_user.id)
        .first()
    )
    if existing:
        return {"ok": True, "group_id": group.id, "message": "Bạn đã là thành viên của nhóm này"}

    db.add(StudyGroupMember(group_id=group.id, user_id=current_user.id, role="member"))
    db.commit()
    return {"ok": True, "group_id": group.id, "message": f"Đã tham gia nhóm '{group.name}'"}


@router.post("/groups/{group_id}/join")
def join_study_group(
    group_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    group = db.query(StudyGroup).filter(StudyGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Nhóm học tập không tồn tại")
    if not group.is_public:
        raise HTTPException(status_code=403, detail="Nhóm riêng tư, vui lòng tham gia bằng mã mời")

    existing = (
        db.query(StudyGroupMember)
        .filter(StudyGroupMember.group_id == group.id, StudyGroupMember.user_id == current_user.id)
        .first()
    )
    if existing:
        return {"ok": True, "group_id": group.id}

    db.add(StudyGroupMember(group_id=group.id, user_id=current_user.id, role="member"))
    db.commit()
    return {"ok": True, "group_id": group.id}


@router.post("/groups/{group_id}/leave")
def leave_study_group(
    group_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    membership = (
        db.query(StudyGroupMember)
        .filter(StudyGroupMember.group_id == group_id, StudyGroupMember.user_id == current_user.id)
        .first()
    )
    if not membership:
        raise HTTPException(status_code=404, detail="Bạn không thuộc nhóm này")

    db.delete(membership)
    db.flush()

    # Nếu trưởng nhóm rời đi và còn thành viên khác -> tự động chuyển quyền trưởng nhóm
    if membership.role == "leader":
        next_member = (
            db.query(StudyGroupMember)
            .filter(StudyGroupMember.group_id == group_id)
            .order_by(StudyGroupMember.joined_at.asc())
            .first()
        )
        if next_member:
            next_member.role = "leader"
    db.commit()
    return {"ok": True}


@router.get("/groups/{group_id}", response_model=StudyGroupDetail)
def get_study_group_detail(
    group_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    group = (
        db.query(StudyGroup)
        .options(
            joinedload(StudyGroup.topic),
            joinedload(StudyGroup.members).joinedload(StudyGroupMember.user),
        )
        .filter(StudyGroup.id == group_id)
        .first()
    )
    if not group:
        raise HTTPException(status_code=404, detail="Nhóm học tập không tồn tại")

    my_member = next((m for m in group.members if m.user_id == current_user.id), None)
    if not my_member and not group.is_public:
        raise HTTPException(status_code=403, detail="Bạn cần tham gia nhóm để xem nội dung")

    messages = (
        db.query(GroupMessage)
        .options(joinedload(GroupMessage.user))
        .filter(GroupMessage.group_id == group_id, GroupMessage.is_hidden == False)
        .order_by(GroupMessage.created_at.asc())
        .limit(100)
        .all()
    )

    return {
        "id": group.id,
        "name": group.name,
        "description": group.description,
        "topic_id": group.topic_id,
        "topic_name": group.topic.name if group.topic else None,
        "invite_code": group.invite_code,
        "is_public": group.is_public,
        "member_count": len(group.members),
        "is_member": my_member is not None,
        "my_role": my_member.role if my_member else None,
        "created_at": group.created_at,
        "members": [
            {
                "user_id": m.user_id,
                "email": m.user.email if m.user else "",
                "full_name": m.user.full_name if m.user else "Học viên",
                "role": m.role,
                "joined_at": m.joined_at,
            }
            for m in sorted(group.members, key=lambda x: (0 if x.role == "leader" else 1, x.joined_at))
        ],
        "messages": [
            {
                "id": msg.id,
                "group_id": msg.group_id,
                "user_id": msg.user_id,
                "author_name": msg.user.full_name if msg.user else "Học viên",
                "author_email": msg.user.email if msg.user else "",
                "content": msg.content,
                "message_type": msg.message_type,
                "attachment_url": msg.attachment_url,
                "attachment_name": msg.attachment_name,
                "created_at": msg.created_at,
            }
            for msg in messages
        ],
    }


@router.post("/groups/{group_id}/invite")
def invite_member_to_group(
    group_id: int,
    payload: GroupInviteRequest,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    leader_check = (
        db.query(StudyGroupMember)
        .filter(
            StudyGroupMember.group_id == group_id,
            StudyGroupMember.user_id == current_user.id,
            StudyGroupMember.role == "leader",
        )
        .first()
    )
    if not leader_check:
        raise HTTPException(status_code=403, detail="Chỉ trưởng nhóm mới có quyền thêm/mời thành viên")

    group = db.query(StudyGroup).filter(StudyGroup.id == group_id).first()
    ident = payload.identifier.strip()
    target = (
        db.query(User)
        .filter(User.is_active == True, or_(User.email == ident, User.contact_email == ident))
        .first()
    )
    if not target:
        raise HTTPException(status_code=404, detail="Không tìm thấy tài khoản sinh viên với tên đăng nhập/email này")

    existing = (
        db.query(StudyGroupMember)
        .filter(StudyGroupMember.group_id == group_id, StudyGroupMember.user_id == target.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Sinh viên này đã ở trong nhóm")

    db.add(StudyGroupMember(group_id=group_id, user_id=target.id, role="member"))
    db.add(
        Notification(
            user_id=target.id,
            title=f"Bạn đã được thêm vào nhóm '{group.name}'",
            message=f"{current_user.full_name} đã mời bạn tham gia nhóm học tập '{group.name}'.",
            type="info",
            is_read=False,
        )
    )
    db.commit()
    return {"ok": True, "user_id": target.id, "full_name": target.full_name}


@router.delete("/groups/{group_id}/members/{member_user_id}")
def remove_group_member(
    group_id: int,
    member_user_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    leader_check = (
        db.query(StudyGroupMember)
        .filter(
            StudyGroupMember.group_id == group_id,
            StudyGroupMember.user_id == current_user.id,
            StudyGroupMember.role == "leader",
        )
        .first()
    )
    if not leader_check:
        raise HTTPException(status_code=403, detail="Chỉ trưởng nhóm mới có quyền xóa thành viên")
    if member_user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Hãy sử dụng chức năng Rời nhóm")

    target = (
        db.query(StudyGroupMember)
        .filter(StudyGroupMember.group_id == group_id, StudyGroupMember.user_id == member_user_id)
        .first()
    )
    if not target:
        raise HTTPException(status_code=404, detail="Thành viên không tồn tại trong nhóm")

    db.delete(target)
    db.commit()
    return {"ok": True}


@router.put("/groups/{group_id}/members/{member_user_id}/role")
def update_group_member_role(
    group_id: int,
    member_user_id: int,
    payload: GroupRoleUpdateRequest,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    leader_check = (
        db.query(StudyGroupMember)
        .filter(
            StudyGroupMember.group_id == group_id,
            StudyGroupMember.user_id == current_user.id,
            StudyGroupMember.role == "leader",
        )
        .first()
    )
    if not leader_check:
        raise HTTPException(status_code=403, detail="Chỉ trưởng nhóm mới có quyền phân quyền")

    target = (
        db.query(StudyGroupMember)
        .filter(StudyGroupMember.group_id == group_id, StudyGroupMember.user_id == member_user_id)
        .first()
    )
    if not target:
        raise HTTPException(status_code=404, detail="Thành viên không tồn tại trong nhóm")

    target.role = payload.role
    db.commit()
    return {"ok": True, "user_id": member_user_id, "role": target.role}


@router.post("/groups/{group_id}/upload")
async def upload_group_attachment(
    group_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Tải tài liệu đính kèm trong nhóm học tập (giới hạn 5MB & định dạng an toàn - Mục 25 & 41)."""
    membership = (
        db.query(StudyGroupMember)
        .filter(StudyGroupMember.group_id == group_id, StudyGroupMember.user_id == current_user.id)
        .first()
    )
    if not membership:
        raise HTTPException(status_code=403, detail="Bạn phải là thành viên nhóm mới có thể tải tài liệu")

    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_UPLOAD_EXTS:
        raise HTTPException(
            status_code=400,
            detail=f"Định dạng tệp không được hỗ trợ. Chỉ chấp nhận: {', '.join(sorted(ALLOWED_UPLOAD_EXTS))}",
        )

    content = await file.read()
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="Dung lượng tệp vượt quá giới hạn tối đa 5MB")

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    safe_name = f"grp_{group_id}_{uuid.uuid4().hex[:10]}{ext}"
    save_path = os.path.join(UPLOAD_DIR, safe_name)
    with open(save_path, "wb") as f:
        f.write(content)

    return {
        "attachment_url": f"/static/community/{safe_name}",
        "attachment_name": os.path.basename(file.filename or safe_name)[:200],
    }


@router.post(
    "/groups/{group_id}/messages",
    response_model=GroupMessageItem,
    dependencies=[Depends(rate_limit("group_msg", 40, 60))],
)
def post_group_message(
    group_id: int,
    payload: GroupMessageCreate,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    membership = (
        db.query(StudyGroupMember)
        .filter(StudyGroupMember.group_id == group_id, StudyGroupMember.user_id == current_user.id)
        .first()
    )
    if not membership:
        raise HTTPException(status_code=403, detail="Bạn cần tham gia nhóm để gửi tin nhắn")

    group = db.query(StudyGroup).filter(StudyGroup.id == group_id).first()
    clean_content = _sanitize_text(payload.content)
    if not clean_content:
        raise HTTPException(status_code=400, detail="Nội dung tin nhắn không hợp lệ")

    msg = GroupMessage(
        group_id=group_id,
        user_id=current_user.id,
        content=clean_content,
        message_type=payload.message_type,
        attachment_url=payload.attachment_url,
        attachment_name=_sanitize_text(payload.attachment_name or "") or None,
    )
    db.add(msg)
    _extract_and_notify_mentions(db, clean_content, current_user, f"Nhóm '{group.name}'")
    db.commit()
    db.refresh(msg)

    return {
        "id": msg.id,
        "group_id": msg.group_id,
        "user_id": msg.user_id,
        "author_name": current_user.full_name,
        "author_email": current_user.email,
        "content": msg.content,
        "message_type": msg.message_type,
        "attachment_url": msg.attachment_url,
        "attachment_name": msg.attachment_name,
        "created_at": msg.created_at,
    }


# =========================================================
# 3. DIỄN ĐÀN, BÌNH LUẬN, @MENTION & CÂU TRẢ LỜI HỮU ÍCH (Mục 26-29)
# =========================================================

@router.get("/forum/posts", response_model=List[ForumPostSummary])
def list_forum_posts(
    topic_id: Optional[int] = None,
    search: Optional[str] = None,
    limit: int = Query(default=30, ge=1, le=100),
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    query = (
        db.query(ForumPost)
        .options(joinedload(ForumPost.topic), joinedload(ForumPost.user), joinedload(ForumPost.comments))
        .filter(ForumPost.is_hidden == False)
    )
    if topic_id:
        query = query.filter(ForumPost.topic_id == topic_id)
    if search and search.strip():
        like = f"%{search.strip()}%"
        query = query.filter(or_(ForumPost.title.ilike(like), ForumPost.content.ilike(like)))

    posts = query.order_by(ForumPost.created_at.desc()).limit(limit).all()
    return [
        {
            "id": p.id,
            "topic_id": p.topic_id,
            "topic_name": p.topic.name if p.topic else "Thảo luận chung",
            "user_id": p.user_id,
            "author_name": p.user.full_name if p.user else "Học viên",
            "title": p.title,
            "content": p.content,
            "views_count": p.views_count or 0,
            "comments_count": sum(1 for c in p.comments if not c.is_hidden),
            "is_resolved": p.is_resolved,
            "created_at": p.created_at,
        }
        for p in posts
    ]


@router.post(
    "/forum/posts",
    response_model=ForumPostSummary,
    dependencies=[Depends(rate_limit("forum_post", 15, 3600))],
)
def create_forum_post(
    payload: ForumPostCreate,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    title = _sanitize_text(payload.title)
    content = _sanitize_text(payload.content)
    if len(title) < 5 or len(content) < 10:
        raise HTTPException(status_code=400, detail="Tiêu đề hoặc nội dung bài viết quá ngắn")

    post = ForumPost(
        topic_id=payload.topic_id,
        user_id=current_user.id,
        title=title,
        content=content,
    )
    db.add(post)
    db.commit()
    db.refresh(post)

    topic_name = "Thảo luận chung"
    if post.topic_id:
        t = db.query(Topic).filter(Topic.id == post.topic_id).first()
        if t:
            topic_name = t.name

    return {
        "id": post.id,
        "topic_id": post.topic_id,
        "topic_name": topic_name,
        "user_id": post.user_id,
        "author_name": current_user.full_name,
        "title": post.title,
        "content": post.content,
        "views_count": 0,
        "comments_count": 0,
        "is_resolved": False,
        "created_at": post.created_at,
    }


@router.get("/forum/posts/{post_id}", response_model=ForumPostDetail)
def get_forum_post_detail(
    post_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    post = (
        db.query(ForumPost)
        .options(
            joinedload(ForumPost.topic),
            joinedload(ForumPost.user),
            joinedload(ForumPost.comments).joinedload(ForumComment.user),
        )
        .filter(ForumPost.id == post_id, ForumPost.is_hidden == False)
        .first()
    )
    if not post:
        raise HTTPException(status_code=404, detail="Bài viết không tồn tại hoặc đã bị ẩn")

    post.views_count = (post.views_count or 0) + 1
    db.commit()

    visible_comments = [c for c in post.comments if not c.is_hidden]
    comment_ids = [c.id for c in visible_comments]
    user_votes = set()
    if comment_ids:
        user_votes = {
            row[0]
            for row in db.query(CommentHelpfulVote.comment_id)
            .filter(
                CommentHelpfulVote.user_id == current_user.id,
                CommentHelpfulVote.comment_id.in_(comment_ids),
            )
            .all()
        }

    # Sắp xếp câu trả lời hữu ích lên đầu, sau đó theo thời gian
    visible_comments.sort(key=lambda c: (0 if c.is_helpful else 1, -c.helpful_count, c.created_at))

    return {
        "id": post.id,
        "topic_id": post.topic_id,
        "topic_name": post.topic.name if post.topic else "Thảo luận chung",
        "user_id": post.user_id,
        "author_name": post.user.full_name if post.user else "Học viên",
        "title": post.title,
        "content": post.content,
        "views_count": post.views_count,
        "comments_count": len(visible_comments),
        "is_resolved": post.is_resolved,
        "created_at": post.created_at,
        "comments": [
            {
                "id": c.id,
                "post_id": c.post_id,
                "user_id": c.user_id,
                "author_name": c.user.full_name if c.user else "Học viên",
                "author_email": c.user.email if c.user else "",
                "parent_id": c.parent_id,
                "content": c.content,
                "is_helpful": c.is_helpful,
                "helpful_count": c.helpful_count or 0,
                "user_voted_helpful": c.id in user_votes,
                "created_at": c.created_at,
            }
            for c in visible_comments
        ],
    }


@router.post(
    "/forum/posts/{post_id}/comments",
    response_model=ForumCommentItem,
    dependencies=[Depends(rate_limit("forum_comment", 30, 60))],
)
def add_forum_comment(
    post_id: int,
    payload: ForumCommentCreate,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    post = db.query(ForumPost).filter(ForumPost.id == post_id, ForumPost.is_hidden == False).first()
    if not post:
        raise HTTPException(status_code=404, detail="Bài viết không tồn tại")

    clean_content = _sanitize_text(payload.content)
    if not clean_content:
        raise HTTPException(status_code=400, detail="Nội dung bình luận không hợp lệ")

    mentioned_ids = _extract_and_notify_mentions(db, clean_content, current_user, f"Bài viết '{post.title}'")

    comment = ForumComment(
        post_id=post_id,
        user_id=current_user.id,
        parent_id=payload.parent_id,
        content=clean_content,
        mentioned_user_ids=mentioned_ids,
    )
    db.add(comment)

    # Thông báo cho chủ bài viết nếu người bình luận khác tác giả
    if post.user_id != current_user.id and post.user_id not in mentioned_ids:
        db.add(
            Notification(
                user_id=post.user_id,
                title=f"{current_user.full_name} đã trả lời câu hỏi của bạn",
                message=f"Có phản hồi mới trong chủ đề '{post.title}'.",
                type="info",
                is_read=False,
            )
        )

    db.commit()
    db.refresh(comment)

    return {
        "id": comment.id,
        "post_id": comment.post_id,
        "user_id": comment.user_id,
        "author_name": current_user.full_name,
        "author_email": current_user.email,
        "parent_id": comment.parent_id,
        "content": comment.content,
        "is_helpful": False,
        "helpful_count": 0,
        "user_voted_helpful": False,
        "created_at": comment.created_at,
    }


@router.post("/forum/comments/{comment_id}/helpful")
def toggle_comment_helpful(
    comment_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Đánh dấu / bỏ đánh dấu câu trả lời hữu ích (Mục 29)."""
    comment = (
        db.query(ForumComment)
        .options(joinedload(ForumComment.post))
        .filter(ForumComment.id == comment_id, ForumComment.is_hidden == False)
        .first()
    )
    if not comment:
        raise HTTPException(status_code=404, detail="Bình luận không tồn tại")

    vote = (
        db.query(CommentHelpfulVote)
        .filter(CommentHelpfulVote.comment_id == comment_id, CommentHelpfulVote.user_id == current_user.id)
        .first()
    )
    if vote:
        db.delete(vote)
        comment.helpful_count = max(0, (comment.helpful_count or 1) - 1)
        voted = False
    else:
        db.add(CommentHelpfulVote(comment_id=comment_id, user_id=current_user.id))
        comment.helpful_count = (comment.helpful_count or 0) + 1
        voted = True

    # Nếu tác giả bài viết hoặc admin đánh dấu hữu ích -> đánh dấu chính thức & giải quyết bài hỏi
    if comment.post and (comment.post.user_id == current_user.id or current_user.role == "admin"):
        comment.is_helpful = voted
        if voted:
            comment.post.is_resolved = True
    elif comment.helpful_count >= 2:
        comment.is_helpful = True

    db.commit()
    return {
        "ok": True,
        "comment_id": comment.id,
        "is_helpful": comment.is_helpful,
        "helpful_count": comment.helpful_count,
        "user_voted_helpful": voted,
    }


# =========================================================
# 4. BÁO CÁO VI PHẠM & KIỂM DUYỆT ADMIN (Mục 30 & 40)
# =========================================================

@router.post(
    "/reports",
    dependencies=[Depends(rate_limit("content_report", 15, 3600))],
)
def report_content(
    payload: ContentReportCreate,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    reason = _sanitize_text(payload.reason)
    if len(reason) < 5:
        raise HTTPException(status_code=400, detail="Vui lòng nhập lý do báo cáo rõ ràng hơn")

    report = ContentReport(
        reporter_id=current_user.id,
        target_type=payload.target_type,
        target_id=payload.target_id,
        reason=reason,
        status="pending",
    )
    db.add(report)
    db.commit()
    return {"ok": True, "report_id": report.id, "message": "Đã gửi báo cáo vi phạm đến quản trị viên"}


@router.get("/admin/reports", response_model=List[ContentReportAdminItem])
def admin_list_reports(
    status: Optional[str] = Query(default=None),
    current_admin: User = Depends(deps.get_current_active_admin),
    db: Session = Depends(deps.get_db),
):
    query = db.query(ContentReport).options(joinedload(ContentReport.reporter))
    if status and status in ("pending", "resolved_hidden", "dismissed"):
        query = query.filter(ContentReport.status == status)
    reports = query.order_by(ContentReport.created_at.desc()).limit(100).all()

    out = []
    for r in reports:
        preview = "(Nội dung đã bị xóa)"
        author = "Không xác định"
        if r.target_type == "forum_post":
            obj = db.query(ForumPost).options(joinedload(ForumPost.user)).filter(ForumPost.id == r.target_id).first()
            if obj:
                preview = f"{obj.title}: {obj.content[:140]}"
                author = obj.user.full_name if obj.user else author
        elif r.target_type == "forum_comment":
            obj = db.query(ForumComment).options(joinedload(ForumComment.user)).filter(ForumComment.id == r.target_id).first()
            if obj:
                preview = obj.content[:180]
                author = obj.user.full_name if obj.user else author
        elif r.target_type == "group_message":
            obj = db.query(GroupMessage).options(joinedload(GroupMessage.user)).filter(GroupMessage.id == r.target_id).first()
            if obj:
                preview = obj.content[:180]
                author = obj.user.full_name if obj.user else author

        out.append(
            {
                "id": r.id,
                "reporter_name": r.reporter.full_name if r.reporter else "Học viên",
                "target_type": r.target_type,
                "target_id": r.target_id,
                "target_preview": preview,
                "target_author": author,
                "reason": r.reason,
                "status": r.status,
                "review_note": r.review_note,
                "created_at": r.created_at,
                "reviewed_at": r.reviewed_at,
            }
        )
    return out


@router.post("/admin/reports/{report_id}/review")
def admin_review_report(
    report_id: int,
    payload: ContentReportReviewRequest,
    current_admin: User = Depends(deps.get_current_active_admin),
    db: Session = Depends(deps.get_db),
):
    report = db.query(ContentReport).filter(ContentReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Báo cáo không tồn tại")

    if payload.action == "hide":
        if report.target_type == "forum_post":
            obj = db.query(ForumPost).filter(ForumPost.id == report.target_id).first()
            if obj:
                obj.is_hidden = True
        elif report.target_type == "forum_comment":
            obj = db.query(ForumComment).filter(ForumComment.id == report.target_id).first()
            if obj:
                obj.is_hidden = True
        elif report.target_type == "group_message":
            obj = db.query(GroupMessage).filter(GroupMessage.id == report.target_id).first()
            if obj:
                obj.is_hidden = True
        report.status = "resolved_hidden"
    else:
        report.status = "dismissed"

    report.reviewed_by = current_admin.id
    report.review_note = _sanitize_text(payload.review_note or "") or None
    report.reviewed_at = datetime.utcnow()
    db.commit()
    return {"ok": True, "status": report.status}


# =========================================================
# 5. GỢI Ý BẠN HỌC, KẾT BẠN & NHẮN TIN TRỰC TIẾP 1-1
# =========================================================

DIFF_LABEL = {"beginner": "Cơ bản", "intermediate": "Trung cấp", "advanced": "Nâng cao"}


def _get_friendship_map(db: Session, user_id: int) -> dict:
    """Trả về dict {other_user_id: (status_str, friendship_id)} cho user hiện tại."""
    rows = (
        db.query(Friendship)
        .filter(
            or_(Friendship.requester_id == user_id, Friendship.addressee_id == user_id),
            Friendship.status.in_(["pending", "accepted"]),
        )
        .all()
    )
    fmap = {}
    for f in rows:
        if f.requester_id == user_id:
            other_id = f.addressee_id
            st = "friends" if f.status == "accepted" else "pending_sent"
        else:
            other_id = f.requester_id
            st = "friends" if f.status == "accepted" else "pending_received"
        fmap[other_id] = (st, f.id)
    return fmap


@router.get("/peers/suggestions", response_model=List[PeerSuggestionItem])
def get_peer_suggestions(
    search: Optional[str] = Query(default=None, max_length=80),
    limit: int = Query(default=12, ge=1, le=30),
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """
    Gợi ý bạn học cùng môi trường Cơ sở dữ liệu (ưu tiên cùng trình độ và cùng chủ đề quan tâm).
    Hỗ trợ tìm kiếm server-side cho quy mô 10.000+ sinh viên.
    """
    my_profile = db.query(LearningProfile).filter(LearningProfile.user_id == current_user.id).first()
    my_diff = my_profile.preferred_difficulty if my_profile and my_profile.preferred_difficulty else "beginner"
    my_topics = {
        str(k) for k, v in (my_profile.topic_scores or {}).items() if float(v or 0) > 0
    } if my_profile else set()
    topic_names = {str(t.id): t.name for t in db.query(Topic.id, Topic.name).all()}

    fmap = _get_friendship_map(db, current_user.id)

    q = (
        db.query(User)
        .options(joinedload(User.profile))
        .filter(User.role == "student", User.is_active == True, User.id != current_user.id)
    )
    if search and search.strip():
        like = f"%{search.strip()}%"
        q = q.filter(or_(User.full_name.ilike(like), User.email.ilike(like), User.contact_email.ilike(like)))

    # Lấy tối đa 60 ứng viên gần nhất để xếp hạng độ đồng điệu (an toàn cho quy mô lớn)
    candidates = q.order_by(User.created_at.desc()).limit(60).all()

    scored = []
    for u in candidates:
        prof = u.profile
        u_diff = prof.preferred_difficulty if prof and prof.preferred_difficulty else "beginner"
        u_topics = {
            str(k) for k, v in (prof.topic_scores or {}).items() if float(v or 0) > 0
        } if prof else set()
        shared_topics = my_topics.intersection(u_topics)

        score = 0
        reasons = []
        if u_diff == my_diff:
            score += 3
            reasons.append(f"Cùng trình độ {DIFF_LABEL.get(u_diff, 'Cơ bản')}")
        if shared_topics:
            score += min(3, len(shared_topics))
            first_tid = sorted(shared_topics)[0]
            tname = topic_names.get(first_tid, "Cơ sở dữ liệu")
            reasons.append(f"Cùng quan tâm {tname}")
        if prof and (prof.total_items_completed or 0) > 0:
            score += 1

        if not reasons:
            reasons.append(f"Học viên trình độ {DIFF_LABEL.get(u_diff, 'Cơ bản')} cùng hệ thống")

        fst, fid = fmap.get(u.id, ("none", None))
        scored.append(
            (
                0 if fst == "friends" else 1,  # Ưu tiên gợi ý người chưa kết bạn trước khi không tìm kiếm
                score,
                prof.total_items_completed if prof else 0,
                {
                    "user_id": u.id,
                    "email": u.email,
                    "full_name": u.full_name,
                    "avatar_url": u.avatar_url,
                    "preferred_difficulty": u_diff,
                    "total_items_completed": int(prof.total_items_completed or 0) if prof else 0,
                    "avg_quiz_score": round(float(prof.avg_quiz_score or 0.0), 1) if prof else 0.0,
                    "match_reason": " • ".join(reasons[:2]),
                    "friendship_status": fst,
                    "friendship_id": fid,
                },
            )
        )

    scored.sort(key=lambda x: (x[0], x[1], x[2]), reverse=True)
    return [item[3] for item in scored[:limit]]


@router.get("/friends", response_model=FriendsOverviewResponse)
def get_friends_overview(
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Lấy danh sách bạn học đã kết nối, lời mời kết bạn đang chờ và số tin nhắn chưa đọc."""
    total_students = (
        db.query(func.count(User.id))
        .filter(User.role == "student", User.is_active == True)
        .scalar()
        or 0
    )

    accepted = (
        db.query(Friendship)
        .options(
            joinedload(Friendship.requester).joinedload(User.profile),
            joinedload(Friendship.addressee).joinedload(User.profile),
        )
        .filter(
            or_(Friendship.requester_id == current_user.id, Friendship.addressee_id == current_user.id),
            Friendship.status == "accepted",
        )
        .order_by(Friendship.updated_at.desc())
        .all()
    )

    friends_out = []
    for f in accepted:
        peer = f.addressee if f.requester_id == current_user.id else f.requester
        if not peer:
            continue
        prof = peer.profile
        u_diff = prof.preferred_difficulty if prof and prof.preferred_difficulty else "beginner"
        friends_out.append(
            {
                "user_id": peer.id,
                "email": peer.email,
                "full_name": peer.full_name,
                "avatar_url": peer.avatar_url,
                "preferred_difficulty": u_diff,
                "total_items_completed": int(prof.total_items_completed or 0) if prof else 0,
                "avg_quiz_score": round(float(prof.avg_quiz_score or 0.0), 1) if prof else 0.0,
                "match_reason": f"Bạn học • Trình độ {DIFF_LABEL.get(u_diff, 'Cơ bản')}",
                "friendship_status": "friends",
                "friendship_id": f.id,
            }
        )

    incoming = (
        db.query(Friendship)
        .options(joinedload(Friendship.requester).joinedload(User.profile))
        .filter(Friendship.addressee_id == current_user.id, Friendship.status == "pending")
        .order_by(Friendship.created_at.desc())
        .all()
    )
    incoming_out = []
    for f in incoming:
        req_u = f.requester
        if not req_u:
            continue
        prof = req_u.profile
        incoming_out.append(
            {
                "friendship_id": f.id,
                "user_id": req_u.id,
                "email": req_u.email,
                "full_name": req_u.full_name,
                "avatar_url": req_u.avatar_url,
                "preferred_difficulty": prof.preferred_difficulty if prof and prof.preferred_difficulty else "beginner",
                "created_at": f.created_at,
            }
        )

    outgoing = (
        db.query(Friendship)
        .options(joinedload(Friendship.addressee).joinedload(User.profile))
        .filter(Friendship.requester_id == current_user.id, Friendship.status == "pending")
        .order_by(Friendship.created_at.desc())
        .all()
    )
    outgoing_out = []
    for f in outgoing:
        addr_u = f.addressee
        if not addr_u:
            continue
        prof = addr_u.profile
        outgoing_out.append(
            {
                "friendship_id": f.id,
                "user_id": addr_u.id,
                "email": addr_u.email,
                "full_name": addr_u.full_name,
                "avatar_url": addr_u.avatar_url,
                "preferred_difficulty": prof.preferred_difficulty if prof and prof.preferred_difficulty else "beginner",
                "created_at": f.created_at,
            }
        )

    unread_dm = (
        db.query(func.count(DirectMessage.id))
        .filter(DirectMessage.receiver_id == current_user.id, DirectMessage.is_read == False)
        .scalar()
        or 0
    )

    return {
        "total_community_students": int(total_students),
        "friends": friends_out,
        "incoming_requests": incoming_out,
        "outgoing_requests": outgoing_out,
        "unread_dm_count": int(unread_dm),
    }


@router.post(
    "/friends/request/{target_user_id}",
    dependencies=[Depends(rate_limit("friend_req", 30, 3600))],
)
def send_friend_request(
    target_user_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    if target_user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Không thể tự kết bạn với chính mình")

    target = db.query(User).filter(User.id == target_user_id, User.is_active == True).first()
    if not target:
        raise HTTPException(status_code=404, detail="Không tìm thấy học viên này")

    existing = (
        db.query(Friendship)
        .filter(
            or_(
                and_(Friendship.requester_id == current_user.id, Friendship.addressee_id == target_user_id),
                and_(Friendship.requester_id == target_user_id, Friendship.addressee_id == current_user.id),
            )
        )
        .first()
    )
    if existing:
        if existing.status == "accepted":
            return {"ok": True, "status": "friends", "message": "Hai bạn đã là bạn học"}
        if existing.status == "pending":
            if existing.addressee_id == current_user.id:
                existing.status = "accepted"
                db.commit()
                return {"ok": True, "status": "friends", "message": f"Đã trở thành bạn học với {target.full_name}!"}
            return {"ok": True, "status": "pending_sent", "message": "Bạn đã gửi lời mời trước đó"}
        existing.requester_id = current_user.id
        existing.addressee_id = target_user_id
        existing.status = "pending"
    else:
        db.add(Friendship(requester_id=current_user.id, addressee_id=target_user_id, status="pending"))

    db.add(
        Notification(
            user_id=target_user_id,
            title=f"{current_user.full_name} muốn kết bạn học tập",
            message=f"{current_user.full_name} (@{current_user.email}) đã gửi lời mời kết bạn cùng học Cơ sở dữ liệu.",
            type="info",
            is_read=False,
        )
    )
    db.commit()
    return {"ok": True, "status": "pending_sent", "message": f"Đã gửi lời mời kết bạn tới {target.full_name}!"}


@router.post("/friends/respond/{friendship_id}")
def respond_friend_request(
    friendship_id: int,
    payload: FriendRespondRequest,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    f = (
        db.query(Friendship)
        .filter(Friendship.id == friendship_id, Friendship.addressee_id == current_user.id, Friendship.status == "pending")
        .first()
    )
    if not f:
        raise HTTPException(status_code=404, detail="Lời mời kết bạn không tồn tại")

    if payload.action == "accept":
        f.status = "accepted"
        db.add(
            Notification(
                user_id=f.requester_id,
                title=f"{current_user.full_name} đã chấp nhận kết bạn",
                message="Hai bạn đã trở thành bạn học! Hãy nhắn tin trao đổi bài học ngay.",
                type="success",
                is_read=False,
            )
        )
    else:
        f.status = "rejected"
    db.commit()
    return {"ok": True, "status": f.status}


@router.delete("/friends/{target_user_id}")
def remove_or_cancel_friendship(
    target_user_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Hủy kết bạn hoặc thu hồi lời mời kết bạn đã gửi."""
    f = (
        db.query(Friendship)
        .filter(
            or_(
                and_(Friendship.requester_id == current_user.id, Friendship.addressee_id == target_user_id),
                and_(Friendship.requester_id == target_user_id, Friendship.addressee_id == current_user.id),
            )
        )
        .first()
    )
    if not f:
        raise HTTPException(status_code=404, detail="Không tìm thấy quan hệ kết bạn")
    db.delete(f)
    db.commit()
    return {"ok": True}


@router.get("/conversations", response_model=ConversationListResponse)
def list_conversations(
    search: Optional[str] = Query(default=None, max_length=80),
    unread_only: bool = Query(default=False),
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Lấy danh sách các đoạn chat 1-1 gần nhất giống Messenger (tên, tin cuối, số tin chưa đọc, thời điểm)."""
    msgs = (
        db.query(DirectMessage)
        .filter(
            or_(
                DirectMessage.sender_id == current_user.id,
                DirectMessage.receiver_id == current_user.id,
            )
        )
        .order_by(DirectMessage.created_at.desc(), DirectMessage.id.desc())
        .limit(400)
        .all()
    )

    conv_map = {}
    unread_by_peer = {}
    total_unread = 0

    for m in msgs:
        peer_id = m.receiver_id if m.sender_id == current_user.id else m.sender_id
        if m.receiver_id == current_user.id and not m.is_read:
            unread_by_peer[peer_id] = unread_by_peer.get(peer_id, 0) + 1
            total_unread += 1
        if peer_id not in conv_map:
            conv_map[peer_id] = m

    peer_ids = list(conv_map.keys())
    peers = db.query(User).filter(User.id.in_(peer_ids)).all() if peer_ids else []
    peer_map = {u.id: u for u in peers}

    q_lower = (search or "").strip().lower()
    items = []
    for pid, last_m in conv_map.items():
        peer = peer_map.get(pid)
        if not peer:
            continue
        if q_lower and q_lower not in (peer.full_name or "").lower() and q_lower not in (peer.email or "").lower():
            continue
        u_cnt = unread_by_peer.get(pid, 0)
        if unread_only and u_cnt == 0:
            continue

        if last_m.content:
            preview = last_m.content
        elif last_m.attachment_type == "image":
            preview = "Đã gửi một hình ảnh"
        elif last_m.attachment_url:
            preview = f"Đã gửi tệp: {last_m.attachment_name or 'Tài liệu'}"
        else:
            preview = ""

        items.append(
            {
                "peer_id": peer.id,
                "email": peer.email,
                "full_name": peer.full_name,
                "avatar_url": peer.avatar_url,
                "last_message": preview[:120],
                "last_message_is_mine": last_m.sender_id == current_user.id,
                "last_message_at": last_m.created_at,
                "unread_count": u_cnt,
            }
        )

    return {
        "conversations": items,
        "total_unread_messages": total_unread,
    }


@router.get("/messages/{peer_id}", response_model=List[DirectMessageItem])
def get_direct_messages(
    peer_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Lấy lịch sử tin nhắn trao đổi trực tiếp 1-1 với 1 bạn học và đánh dấu đã đọc."""
    msgs = (
        db.query(DirectMessage)
        .options(joinedload(DirectMessage.sender))
        .filter(
            or_(
                and_(DirectMessage.sender_id == current_user.id, DirectMessage.receiver_id == peer_id),
                and_(DirectMessage.sender_id == peer_id, DirectMessage.receiver_id == current_user.id),
            )
        )
        .order_by(DirectMessage.created_at.asc())
        .limit(80)
        .all()
    )

    # Đánh dấu tin nhắn nhận được từ peer này là đã đọc
    db.query(DirectMessage).filter(
        DirectMessage.sender_id == peer_id,
        DirectMessage.receiver_id == current_user.id,
        DirectMessage.is_read == False,
    ).update({"is_read": True})
    db.commit()

    return [
        {
            "id": m.id,
            "sender_id": m.sender_id,
            "receiver_id": m.receiver_id,
            "sender_name": m.sender.full_name if m.sender else "Học viên",
            "content": m.content,
            "attachment_url": m.attachment_url,
            "attachment_name": m.attachment_name,
            "attachment_type": m.attachment_type,
            "is_read": m.is_read,
            "created_at": m.created_at,
        }
        for m in msgs
    ]


@router.post("/messages/upload")
async def upload_direct_message_attachment(
    file: UploadFile = File(...),
    current_user: User = Depends(deps.get_current_active_user),
):
    """Tải hình ảnh hoặc tệp tài liệu cho tin nhắn 1-1 (tối đa 5MB, định dạng an toàn)."""
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_UPLOAD_EXTS:
        raise HTTPException(
            status_code=400,
            detail=f"Định dạng không hỗ trợ. Chấp nhận: {', '.join(sorted(ALLOWED_UPLOAD_EXTS))}",
        )

    content = await file.read()
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="Dung lượng tệp vượt quá giới hạn tối đa 5MB")

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    safe_name = f"dm_{current_user.id}_{uuid.uuid4().hex[:10]}{ext}"
    save_path = os.path.join(UPLOAD_DIR, safe_name)
    with open(save_path, "wb") as f:
        f.write(content)

    att_type = "image" if ext in IMAGE_UPLOAD_EXTS else "file"
    return {
        "attachment_url": f"/static/community/{safe_name}",
        "attachment_name": os.path.basename(file.filename or safe_name)[:200],
        "attachment_type": att_type,
    }


@router.post(
    "/messages/{peer_id}",
    response_model=DirectMessageItem,
    dependencies=[Depends(rate_limit("direct_msg", 40, 60))],
)
def send_direct_message(
    peer_id: int,
    payload: DirectMessageCreate,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Gửi tin nhắn trao đổi học tập trực tiếp 1-1 (hỗ trợ văn bản, hình ảnh và tệp đính kèm)."""
    if peer_id == current_user.id:
        raise HTTPException(status_code=400, detail="Không thể tự nhắn tin cho chính mình")

    peer = db.query(User).filter(User.id == peer_id, User.is_active == True).first()
    if not peer:
        raise HTTPException(status_code=404, detail="Không tìm thấy học viên nhận tin")

    clean = _sanitize_text(payload.content or "")
    att_url = payload.attachment_url
    att_name = _sanitize_text(payload.attachment_name or "") or None
    att_type = payload.attachment_type if payload.attachment_type in ("image", "file") else None

    if not clean and not att_url:
        raise HTTPException(status_code=400, detail="Vui lòng nhập nội dung hoặc đính kèm hình ảnh/tệp")

    dm = DirectMessage(
        sender_id=current_user.id,
        receiver_id=peer_id,
        content=clean,
        attachment_url=att_url,
        attachment_name=att_name,
        attachment_type=att_type,
        is_read=False,
    )
    db.add(dm)
    db.flush()

    # Gộp thông báo tin nhắn: chỉ hiện ai nhắn, nhắn bao nhiêu tin chưa đọc và thời điểm (không xả nội dung chat vào chuông)
    unread_from_sender = (
        db.query(func.count(DirectMessage.id))
        .filter(
            DirectMessage.sender_id == current_user.id,
            DirectMessage.receiver_id == peer_id,
            DirectMessage.is_read == False,
        )
        .scalar()
        or 1
    )
    notif_title = f"{current_user.full_name} đã nhắn tin cho bạn"
    notif_msg = f"Bạn có {unread_from_sender} tin nhắn chưa đọc. Mở mục Đoạn chat để xem và trả lời."
    existing_notif = (
        db.query(Notification)
        .filter(
            Notification.user_id == peer_id,
            Notification.title == notif_title,
            Notification.is_read == False,
        )
        .order_by(Notification.created_at.desc())
        .first()
    )
    if existing_notif:
        existing_notif.message = notif_msg
        existing_notif.created_at = datetime.utcnow()
    else:
        db.add(
            Notification(
                user_id=peer_id,
                title=notif_title,
                message=notif_msg,
                type="info",
                is_read=False,
            )
        )
    db.commit()
    db.refresh(dm)

    return {
        "id": dm.id,
        "sender_id": dm.sender_id,
        "receiver_id": dm.receiver_id,
        "sender_name": current_user.full_name,
        "content": dm.content,
        "attachment_url": dm.attachment_url,
        "attachment_name": dm.attachment_name,
        "attachment_type": dm.attachment_type,
        "is_read": dm.is_read,
        "created_at": dm.created_at,
    }
