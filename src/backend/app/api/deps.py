import logging
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.cache import is_jti_revoked_in_redis
from app.core.database import get_db
from app.models.models import User, UserSession
from app.schemas.user import TokenPayload

logger = logging.getLogger(__name__)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"/api/auth/login")

def get_current_user(
    db: Session = Depends(get_db), token: str = Depends(oauth2_scheme)
) -> User:
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        user_id = payload.get("sub")
        if user_id is None:
            raise JWTError("user_id missing in token")
        jti = payload.get("jti")
        token_data = TokenPayload(sub=int(user_id))
    except (JWTError, ValueError) as e:
        logger.warning(f"JWT decode error: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Thông tin xác thực không hợp lệ hoặc đã hết hạn",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Mục 34 & Scaling 10k: Kiểm tra jti trên Redis (< 0.5ms), chỉ fallback sang MySQL nếu Redis offline
    if jti:
        redis_revoked = is_jti_revoked_in_redis(jti)
        if redis_revoked is True:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Phiên đăng nhập đã kết thúc hoặc bị thu hồi. Vui lòng đăng nhập lại.",
                headers={"WWW-Authenticate": "Bearer"},
            )
        if redis_revoked is None:
            revoked = (
                db.query(UserSession.id)
                .filter(UserSession.jti == jti, UserSession.is_revoked == True)
                .first()
            )
            if revoked:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Phiên đăng nhập đã kết thúc hoặc bị thu hồi. Vui lòng đăng nhập lại.",
                    headers={"WWW-Authenticate": "Bearer"},
                )
        
    user = db.query(User).filter(User.id == token_data.sub).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Không tìm thấy thông tin người dùng",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        detail_msg = f"Tài khoản đã bị khóa. Lý do: {user.lock_reason}" if user.lock_reason else "Tài khoản đã bị khóa do vi phạm tiêu chuẩn học vụ"
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=detail_msg
        )
    return user

def get_current_active_user(
    current_user: User = Depends(get_current_user),
) -> User:
    if not current_user.is_active:
        detail_msg = f"Tài khoản đã bị khóa. Lý do: {current_user.lock_reason}" if current_user.lock_reason else "Tài khoản đã bị khóa do vi phạm tiêu chuẩn học vụ"
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=detail_msg
        )
    return current_user

def get_current_active_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Người dùng không có quyền truy cập này"
        )
    return current_user
