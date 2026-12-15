import os
import uuid
import shutil
import secrets
import logging
import threading
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Request, status, UploadFile, File
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core import security
from app.core.cache import mark_jti_revoked
from app.core.config import settings
from app.api import deps
from app.core.rate_limit import rate_limit, clear_rate_limits
from app.models.models import User, LearningProfile, LearningSession, QuizResult, UserSession
from app.schemas.user import (
    UserCreate, User as UserSchema, Token, 
    ForgotPasswordRequest, ResetPasswordRequest, UserUpdate,
    GoogleLoginRequest
)

logger = logging.getLogger(__name__)

router = APIRouter()

# Chính sách phòng chống Brute Force: Khóa tài khoản sau 5 lần nhập sai mật khẩu liên tiếp
MAX_FAILED_LOGIN_ATTEMPTS = 5
_login_lock = threading.Lock()
_failed_login_attempts: dict[int, int] = {}


@router.post("/register", response_model=UserSchema, status_code=status.HTTP_201_CREATED,
             dependencies=[Depends(rate_limit("register", 10, 3600))])
def register(
    *,
    db: Session = Depends(deps.get_db),
    user_in: UserCreate,
):
    """
    Đăng ký tài khoản mới.
    """
    user = db.query(User).filter(User.email == user_in.email).first()
    if user:
        raise HTTPException(
            status_code=400,
            detail="Email đã được sử dụng",
        )
    
    user = User(
        email=user_in.email,
        password_hash=security.get_password_hash(user_in.password),
        full_name=user_in.full_name,
        phone_number=user_in.phone_number,
        contact_email=user_in.contact_email,
        avatar_url=user_in.avatar_url,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Khởi tạo Learning Profile trống cho user mới
    profile = LearningProfile(user_id=user.id)
    db.add(profile)
    db.commit()

    return user


@router.post("/login", response_model=Token,
             dependencies=[Depends(rate_limit("login", 60, 60))])
def login(
    request: Request,
    db: Session = Depends(deps.get_db),
    form_data: OAuth2PasswordRequestForm = Depends()
):
    """
    Đăng nhập bằng email/tên đăng nhập và password. Trả về access token.
    (Lưu ý: OAuth2PasswordRequestForm dùng username field cho email/tên đăng nhập)
    """
    username_clean = (form_data.username or "").strip()
    user = db.query(User).filter(
        (func.lower(User.email) == username_clean.lower()) |
        (func.lower(User.contact_email) == username_clean.lower())
    ).first()

    # 1. Nếu tài khoản đã bị khóa -> Báo ngay lập tức bất kể người dùng nhập đúng hay sai mật khẩu
    if user and not user.is_active:
        detail_msg = f"Tài khoản đã bị khóa. Lý do: {user.lock_reason}" if user.lock_reason else "Tài khoản đã bị khóa do vi phạm tiêu chuẩn bảo mật và học vụ."
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail_msg)

    # 2. Nếu không tìm thấy tài khoản
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Tên đăng nhập hoặc mật khẩu không chính xác",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # 3. Kiểm tra mật khẩu
    if not security.verify_password(form_data.password, user.password_hash):
        with _login_lock:
            _failed_login_attempts[user.id] = _failed_login_attempts.get(user.id, 0) + 1
            attempts = _failed_login_attempts[user.id]

        if attempts >= MAX_FAILED_LOGIN_ATTEMPTS:
            # TỰ ĐỘNG KHÓA TÀI KHOẢN KHI NHẬP SAI QUÁ 5 LẦN
            user.is_active = False
            user.locked_at = datetime.utcnow()
            user.lock_reason = (
                f"Vi phạm bảo mật: Nhập sai mật khẩu {attempts} lần liên tiếp. "
                f"Hệ thống tự động khóa tài khoản để phòng chống dò mật khẩu (Brute Force)."
            )
            db.commit()
            db.refresh(user)
            with _login_lock:
                _failed_login_attempts.pop(user.id, None)

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Tài khoản đã bị khóa do nhập sai mật khẩu {attempts} lần liên tiếp. Lý do: {user.lock_reason}. Vui lòng liên hệ Quản trị viên để mở khóa."
            )
        else:
            remaining = MAX_FAILED_LOGIN_ATTEMPTS - attempts
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Tên đăng nhập hoặc mật khẩu không chính xác. Bạn còn {remaining} lần thử trước khi tài khoản bị khóa.",
                headers={"WWW-Authenticate": "Bearer"},
            )

    # 4. Đăng nhập thành công -> Reset bộ đếm số lần nhập sai
    with _login_lock:
        _failed_login_attempts.pop(user.id, None)

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    session_jti = uuid.uuid4().hex
    access_token = security.create_access_token(
        data={"sub": str(user.id), "jti": session_jti}, expires_delta=access_token_expires
    )

    # Mục 34: Lưu phiên đăng nhập vào bảng user_sessions
    try:
        forwarded = request.headers.get("x-forwarded-for")
        client_ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else None)
        ua = (request.headers.get("user-agent") or "")[:250]
        db.add(
            UserSession(
                user_id=user.id,
                jti=session_jti,
                ip_address=client_ip,
                user_agent=ua,
                is_revoked=False,
                expires_at=datetime.utcnow() + access_token_expires,
            )
        )
        db.commit()
    except Exception as e:
        logger.warning(f"Không thể lưu phiên đăng nhập cho user {user.id}: {e}")

    # Ghi nhận ngày đăng nhập vào active_dates nếu đã có lịch sử học tập
    try:
        from datetime import datetime as dt_now
        VN_OFFSET = timedelta(hours=7)
        today_str = str((dt_now.utcnow() + VN_OFFSET).date())
        profile = db.query(LearningProfile).filter(LearningProfile.user_id == user.id).first()
        has_history = db.query(LearningSession).filter(LearningSession.user_id == user.id).count() > 0 or \
                      db.query(QuizResult).filter(QuizResult.user_id == user.id).count() > 0
        if profile and has_history:
            current_dates = set(profile.active_dates or [])
            current_dates.add(today_str)
            profile.active_dates = sorted(list(current_dates), reverse=True)[:60]
            db.commit()
    except Exception as e:
        logger.error(f"Error recording active login date: {e}")

    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/google", response_model=Token,
             dependencies=[Depends(rate_limit("google_login", 60, 60))])
def login_google(
    request: GoogleLoginRequest,
    db: Session = Depends(deps.get_db)
):
    """
    Đăng nhập hoặc đăng ký tự động bằng Google ID Token.
    """
    credential = request.credential.strip()
    if not credential:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mã xác thực Google không hợp lệ"
        )

    id_info = None

    # 1. Thử xác thực qua thư viện google-auth
    try:
        from google.oauth2 import id_token
        from google.auth.transport import requests as google_requests
        aud = settings.GOOGLE_CLIENT_ID if getattr(settings, "GOOGLE_CLIENT_ID", None) else None
        id_info = id_token.verify_oauth2_token(
            credential,
            google_requests.Request(),
            audience=aud
        )
    except Exception as e:
        logger.warning(f"google-auth verify failed: {e}. Thử fallback qua tokeninfo API...")
        # 2. Phương án dự phòng: gọi endpoint tokeninfo của Google
        try:
            import requests as http_requests
            resp = http_requests.get(
                f"https://oauth2.googleapis.com/tokeninfo?id_token={credential}",
                timeout=5
            )
            if resp.status_code == 200:
                id_info = resp.json()
            else:
                raise ValueError("Tokeninfo verification returned non-200")
        except Exception as fallback_err:
            logger.error(f"Fallback tokeninfo failed: {fallback_err}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Mã xác thực Google không hợp lệ hoặc đã hết hạn",
                headers={"WWW-Authenticate": "Bearer"},
            )

    if not id_info or "email" not in id_info:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Không thể xác thực thông tin tài khoản từ Google"
        )

    email = id_info.get("email", "").lower().strip()
    full_name = id_info.get("name") or id_info.get("given_name") or email.split("@")[0]
    avatar_url = id_info.get("picture")

    # Kiểm tra xem tài khoản đã tồn tại trong hệ thống chưa
    user = db.query(User).filter(User.email == email).first()

    if user:
        if not user.is_active:
            detail_msg = f"Tài khoản đã bị khóa. Lý do: {user.lock_reason}" if user.lock_reason else "Tài khoản đã bị khóa do vi phạm tiêu chuẩn học vụ"
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=detail_msg
            )
        if user.role == "admin":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Tài khoản Quản trị viên không thể đăng nhập tại đây. Vui lòng sử dụng cổng đăng nhập quản trị."
            )
        # Đồng bộ avatar và email liên hệ nếu chưa có
        changed = False
        if not user.avatar_url and avatar_url:
            user.avatar_url = avatar_url
            changed = True
        if not user.contact_email and email:
            user.contact_email = email
            changed = True
        if changed:
            db.commit()
    else:
        # Tạo người dùng mới với vai trò student
        # Sinh chuỗi mật khẩu ngẫu nhiên để thỏa mãn NOT NULL password_hash
        random_pwd = secrets.token_urlsafe(32)
        user = User(
            email=email,
            password_hash=security.get_password_hash(random_pwd),
            full_name=full_name,
            contact_email=email,
            avatar_url=avatar_url,
            role="student",
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        # Khởi tạo Learning Profile trống cho học viên mới (phục vụ Cold-Start Onboarding & Gợi ý lộ trình)
        profile = LearningProfile(user_id=user.id)
        db.add(profile)
        db.commit()

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    session_jti = uuid.uuid4().hex
    access_token = security.create_access_token(
        data={"sub": str(user.id), "jti": session_jti}, expires_delta=access_token_expires
    )

    # Mục 34: Lưu phiên đăng nhập vào bảng user_sessions
    try:
        forwarded = request.headers.get("x-forwarded-for")
        client_ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else None)
        ua = (request.headers.get("user-agent") or "")[:250]
        db.add(
            UserSession(
                user_id=user.id,
                jti=session_jti,
                ip_address=client_ip,
                user_agent=ua,
                is_revoked=False,
                expires_at=datetime.utcnow() + access_token_expires,
            )
        )
        db.commit()
    except Exception as e:
        logger.warning(f"Không thể lưu phiên đăng nhập cho user {user.id}: {e}")

    # Ghi nhận ngày đăng nhập vào active_dates nếu đã có lịch sử học tập
    try:
        from datetime import datetime as dt_now
        VN_OFFSET = timedelta(hours=7)
        today_str = str((dt_now.utcnow() + VN_OFFSET).date())
        profile = db.query(LearningProfile).filter(LearningProfile.user_id == user.id).first()
        has_history = db.query(LearningSession).filter(LearningSession.user_id == user.id).count() > 0 or \
                      db.query(QuizResult).filter(QuizResult.user_id == user.id).count() > 0
        if profile and has_history:
            current_dates = set(profile.active_dates or [])
            current_dates.add(today_str)
            profile.active_dates = sorted(list(current_dates), reverse=True)[:60]
            db.commit()
    except Exception as e:
        logger.error(f"Error recording active login date: {e}")

    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=UserSchema)
def read_users_me(
    current_user: User = Depends(deps.get_current_active_user),
):
    """
    Lấy thông tin người dùng đang đăng nhập.
    """
    return current_user


@router.post("/forgot-password", dependencies=[Depends(rate_limit("forgot", 5, 900))])
def forgot_password(
    request: ForgotPasswordRequest,
    db: Session = Depends(deps.get_db)
):
    """
    Yêu cầu lấy lại mật khẩu.
    Chỉ trả về reset_link (để test) thay vì gửi email.
    """
    user = db.query(User).filter(
        (User.email == request.email) | (User.contact_email == request.email)
    ).first()
    if not user:
        # Trả về thành công ảo để chống dò email
        return {"message": "Nếu email hợp lệ, một link khôi phục đã được gửi."}

    # Tạo token với hạn 15 phút, type="reset_password"
    expires = timedelta(minutes=15)
    reset_token = security.create_access_token(
        data={"sub": str(user.id), "type": "reset_password"}, 
        expires_delta=expires
    )
    
    # Ở môi trường thực tế, reset_link này sẽ được gửi qua Email
    reset_link = f"http://localhost:3000/reset-password?token={reset_token}"
    
    return {
        "message": "Nếu email hợp lệ, một link khôi phục đã được gửi.",
        "debug_reset_link": reset_link
    }


@router.post("/reset-password", dependencies=[Depends(rate_limit("reset", 10, 900))])
def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(deps.get_db)
):
    """
    Khôi phục mật khẩu dựa vào token
    """
    try:
        payload = security.decode_token(request.token)
        if payload.get("type") != "reset_password":
            raise HTTPException(status_code=400, detail="Token không hợp lệ")
        
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=400, detail="Token không hợp lệ")
            
        user = db.query(User).filter(User.id == int(user_id)).first()
        if not user:
            raise HTTPException(status_code=404, detail="Người dùng không tồn tại")
            
        user.password_hash = security.get_password_hash(request.new_password)
        db.commit()
        
        return {"message": "Mật khẩu đã được khôi phục thành công"}
        
    except Exception as e:
        raise HTTPException(status_code=400, detail="Token không hợp lệ hoặc đã hết hạn")


@router.put("/me", response_model=UserSchema)
def update_user_me(
    *,
    db: Session = Depends(deps.get_db),
    user_in: UserUpdate,
    current_user: User = Depends(deps.get_current_active_user)
):
    """
    Cập nhật thông tin cá nhân.
    """
    if user_in.full_name is not None:
        current_user.full_name = user_in.full_name
    if user_in.phone_number is not None:
        current_user.phone_number = user_in.phone_number
    if user_in.contact_email is not None:
        current_user.contact_email = user_in.contact_email
    if user_in.avatar_url is not None:
        current_user.avatar_url = user_in.avatar_url.strip() if user_in.avatar_url.strip() != "" else None
    if user_in.password is not None:
        current_user.password_hash = security.get_password_hash(user_in.password)
    
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/avatar/upload", response_model=UserSchema)
async def upload_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db)
):
    """
    Tải lên và cập nhật ảnh đại diện (avatar) cho học viên.
    Hỗ trợ các định dạng: JPG, JPEG, PNG, WEBP, GIF.
    Kích thước tối đa: 5MB.
    """
    valid_extensions = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in valid_extensions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Định dạng file không hợp lệ. Vui lòng chọn ảnh JPG, PNG, WEBP hoặc GIF."
        )

    # Đọc nội dung và kiểm tra dung lượng tối đa 5MB
    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Dung lượng ảnh vượt quá giới hạn 5MB."
        )

    # Thư mục lưu trữ: static/avatars
    static_dir = os.path.join(os.getcwd(), "static", "avatars")
    os.makedirs(static_dir, exist_ok=True)

    # Xóa file avatar cũ nếu trước đó user đã upload lên hệ thống cục bộ
    if current_user.avatar_url and "/static/avatars/" in current_user.avatar_url:
        try:
            old_filename = current_user.avatar_url.split("/static/avatars/")[-1]
            old_filepath = os.path.join(static_dir, old_filename)
            if os.path.exists(old_filepath):
                os.remove(old_filepath)
        except Exception as e:
            logger.warning(f"Lỗi khi xóa avatar cũ: {e}")

    # Tạo tên file duy nhất theo ID học viên
    filename = f"user_{current_user.id}_{uuid.uuid4().hex[:8]}{ext}"
    filepath = os.path.join(static_dir, filename)

    with open(filepath, "wb") as buffer:
        buffer.write(content)

    # Lưu URL vào thông tin học viên
    avatar_url = f"http://localhost:8000/static/avatars/{filename}"
    current_user.avatar_url = avatar_url
    db.add(current_user)
    db.commit()
    db.refresh(current_user)

    return current_user


@router.delete("/avatar", response_model=UserSchema)
def delete_avatar(
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db)
):
    """
    Xóa ảnh đại diện tùy chỉnh, khôi phục về avatar mặc định theo chữ cái đầu.
    """
    if current_user.avatar_url and "/static/avatars/" in current_user.avatar_url:
        try:
            static_dir = os.path.join(os.getcwd(), "static", "avatars")
            old_filename = current_user.avatar_url.split("/static/avatars/")[-1]
            old_filepath = os.path.join(static_dir, old_filename)
            if os.path.exists(old_filepath):
                os.remove(old_filepath)
        except Exception as e:
            logger.warning(f"Lỗi khi xóa avatar cũ: {e}")

    current_user.avatar_url = None
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user


# --- SESSION MANAGEMENT ENDPOINTS (Nhóm 5 - Mục 34) ---

@router.post("/logout")
def logout_current_session(
    token: str = Depends(deps.oauth2_scheme),
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Đăng xuất và thu hồi token phiên hiện tại."""
    payload = security.decode_token(token)
    jti = payload.get("jti")
    if jti:
        mark_jti_revoked(jti, ttl_seconds=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60)
        sess = db.query(UserSession).filter(UserSession.jti == jti, UserSession.user_id == current_user.id).first()
        if sess:
            sess.is_revoked = True
            sess.revoked_at = datetime.utcnow()
            db.commit()
    return {"ok": True, "message": "Đã đăng xuất và thu hồi phiên hiện tại"}


@router.get("/sessions")
def list_my_sessions(
    token: str = Depends(deps.oauth2_scheme),
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Liệt kê các phiên đăng nhập đang hoạt động của tài khoản."""
    payload = security.decode_token(token)
    current_jti = payload.get("jti")
    now = datetime.utcnow()
    sessions = (
        db.query(UserSession)
        .filter(
            UserSession.user_id == current_user.id,
            UserSession.is_revoked == False,
            UserSession.expires_at > now,
        )
        .order_by(UserSession.created_at.desc())
        .limit(20)
        .all()
    )
    return [
        {
            "id": s.id,
            "ip_address": s.ip_address,
            "user_agent": s.user_agent,
            "created_at": s.created_at,
            "expires_at": s.expires_at,
            "is_current": s.jti == current_jti,
        }
        for s in sessions
    ]


@router.post("/sessions/{session_id}/revoke")
def revoke_session(
    session_id: int,
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Thu hồi 1 phiên đăng nhập từ xa."""
    sess = (
        db.query(UserSession)
        .filter(UserSession.id == session_id, UserSession.user_id == current_user.id)
        .first()
    )
    if not sess:
        raise HTTPException(status_code=404, detail="Phiên đăng nhập không tồn tại")
    sess.is_revoked = True
    sess.revoked_at = datetime.utcnow()
    mark_jti_revoked(sess.jti, ttl_seconds=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60)
    db.commit()
    return {"ok": True}


@router.post("/sessions/revoke-all")
def revoke_other_sessions(
    token: str = Depends(deps.oauth2_scheme),
    current_user: User = Depends(deps.get_current_active_user),
    db: Session = Depends(deps.get_db),
):
    """Đăng xuất tất cả các thiết bị khác, chỉ giữ lại phiên hiện tại."""
    payload = security.decode_token(token)
    current_jti = payload.get("jti")
    q = db.query(UserSession).filter(
        UserSession.user_id == current_user.id,
        UserSession.is_revoked == False,
    )
    if current_jti:
        q = q.filter(UserSession.jti != current_jti)
    sessions_to_revoke = q.all()
    for s in sessions_to_revoke:
        s.is_revoked = True
        s.revoked_at = datetime.utcnow()
        mark_jti_revoked(s.jti, ttl_seconds=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60)
    db.commit()
    return {"ok": True, "revoked_count": len(sessions_to_revoke)}
