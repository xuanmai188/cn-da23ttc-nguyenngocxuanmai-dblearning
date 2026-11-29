"""Giới hạn tần suất request (sliding window, in-memory) cho các endpoint nhạy cảm."""
import time
import threading
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status

_lock = threading.Lock()
_hits = defaultdict(deque)


def clear_rate_limits():
    """Xóa toàn bộ lịch sử rate limit trong bộ nhớ (dùng khi cần reset)."""
    with _lock:
        _hits.clear()


def rate_limit(name: str, max_requests: int, window_seconds: int):
    """Tạo dependency giới hạn max_requests lần / window_seconds giây theo IP + endpoint."""

    def dependency(request: Request):
        forwarded = request.headers.get("x-forwarded-for")
        ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "unknown")
        key = f"{name}:{ip}"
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
