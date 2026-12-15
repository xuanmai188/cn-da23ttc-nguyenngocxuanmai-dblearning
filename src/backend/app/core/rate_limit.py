"""Giới hạn tần suất request phân tán (Redis + fallback in-memory) cho hệ thống đa worker."""
import time
import threading
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status
from app.core.cache import redis_incr_with_ttl

_lock = threading.Lock()
_hits = defaultdict(deque)


def clear_rate_limits():
    """Xóa lịch sử rate limit trong bộ nhớ (dùng khi kiểm thử)."""
    with _lock:
        _hits.clear()


def rate_limit(name: str, max_requests: int, window_seconds: int):
    """Tạo dependency giới hạn max_requests lần / window_seconds giây theo IP + endpoint."""

    def dependency(request: Request):
        forwarded = request.headers.get("x-forwarded-for")
        ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "unknown")
        key = f"rl:{name}:{ip}"

        # Ưu tiên bộ đếm phân tán trên Redis (đồng bộ trên tất cả worker & container)
        redis_res = redis_incr_with_ttl(key, window_seconds)
        if redis_res is not None:
            count, ttl = redis_res
            if count > max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Bạn thao tác quá nhiều lần. Vui lòng thử lại sau {ttl} giây.",
                    headers={"Retry-After": str(ttl)},
                )
            return

        # Fallback in-memory nếu Redis chưa sẵn sàng
        now = time.monotonic()
        with _lock:
            q = _hits[key]
            while q and now - q[0] > window_seconds:
                q.popleft()
            if len(q) >= max_requests:
                retry_after = int(window_seconds - (now - q[0])) + 1
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Bạn thao tác quá nhiều lần. Vui lòng thử lại sau {retry_after} giây.",
                    headers={"Retry-After": str(retry_after)},
                )
            q.append(now)

    return dependency
