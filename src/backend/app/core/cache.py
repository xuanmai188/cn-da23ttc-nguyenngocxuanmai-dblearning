"""
Tầng Cache phân tán dùng chung với Redis (phục vụ mở rộng 10.000+ người dùng):
- Đồng bộ Rate Limiting giữa nhiều worker / nhiều container.
- Cache Token Blacklist (jti bị thu hồi) giúp giảm hàng chục nghìn truy vấn MySQL/phút.
- Cache kết quả Leaderboard & dữ liệu đọc nhiều (TTL ngắn).
- Tự động fallback an toàn về RAM nếu Redis tạm thời chưa sẵn sàng.
"""
import json
import logging
import time
from typing import Any, Optional

from app.core.config import settings

logger = logging.getLogger(__name__)

try:
    import redis  # type: ignore
except ImportError:
    redis = None

_redis_client = None
_last_retry_ts = 0.0
_RETRY_COOLDOWN_SEC = 15.0


def get_redis():
    """Trả về Redis client đang hoạt động, hoặc None nếu không kết nối được."""
    global _redis_client, _last_retry_ts
    if redis is None or not settings.REDIS_URL:
        return None
    if _redis_client is not None:
        return _redis_client

    now = time.monotonic()
    if now - _last_retry_ts < _RETRY_COOLDOWN_SEC:
        return None
    _last_retry_ts = now

    try:
        client = redis.Redis.from_url(
            settings.REDIS_URL,
            decode_responses=True,
            socket_connect_timeout=1.0,
            socket_timeout=1.0,
            max_connections=50,
        )
        client.ping()
        _redis_client = client
        logger.info("Đã kết nối Redis thành công tại %s", settings.REDIS_URL)
        return _redis_client
    except Exception as exc:
        logger.warning("Redis tạm thời chưa khả dụng (%s) - sử dụng chế độ fallback an toàn.", exc)
        _redis_client = None
        return None


def _reset_redis_on_error():
    global _redis_client, _last_retry_ts
    _redis_client = None
    _last_retry_ts = time.monotonic()


def cache_get_json(key: str) -> Optional[Any]:
    r = get_redis()
    if not r:
        return None
    try:
        raw = r.get(key)
        return json.loads(raw) if raw is not None else None
    except Exception:
        _reset_redis_on_error()
        return None


def cache_set_json(key: str, value: Any, ttl_seconds: int = 60) -> bool:
    r = get_redis()
    if not r:
        return False
    try:
        r.setex(key, ttl_seconds, json.dumps(value, default=str))
        return True
    except Exception:
        _reset_redis_on_error()
        return False


def cache_delete(key: str) -> None:
    r = get_redis()
    if not r:
        return
    try:
        r.delete(key)
    except Exception:
        _reset_redis_on_error()


def cache_delete_prefix(prefix: str) -> None:
    """Xóa toàn bộ các khóa Redis bắt đầu bằng prefix (dùng để làm mới cache bảng xếp hạng)."""
    r = get_redis()
    if not r:
        return
    try:
        keys = list(r.scan_iter(match=f"{prefix}*"))
        if keys:
            r.delete(*keys)
    except Exception:
        _reset_redis_on_error()


def redis_incr_with_ttl(key: str, window_seconds: int) -> Optional[tuple[int, int]]:
    """Tăng bộ đếm nguyên tử trên Redis cho Rate Limiting đa worker. Trả về (count, ttl)."""
    r = get_redis()
    if not r:
        return None
    try:
        pipe = r.pipeline()
        pipe.incr(key)
        pipe.ttl(key)
        count, ttl = pipe.execute()
        if count == 1 or ttl < 0:
            r.expire(key, window_seconds)
            ttl = window_seconds
        return int(count), max(1, int(ttl))
    except Exception:
        _reset_redis_on_error()
        return None


def mark_jti_revoked(jti: str, ttl_seconds: int = 86400) -> None:
    """Đánh dấu JWT jti đã bị thu hồi vào Redis Blacklist."""
    if not jti:
        return
    r = get_redis()
    if not r:
        return
    try:
        r.setex(f"revoked_jti:{jti}", max(60, ttl_seconds), "1")
    except Exception:
        _reset_redis_on_error()


def is_jti_revoked_in_redis(jti: str) -> Optional[bool]:
    """
    Kiểm tra nhanh jti bị thu hồi trên Redis (< 0.5ms).
    Trả về True/False nếu Redis hoạt động, hoặc None để fallback sang MySQL.
    """
    if not jti:
        return False
    r = get_redis()
    if not r:
        return None
    try:
        return r.exists(f"revoked_jti:{jti}") == 1
    except Exception:
        _reset_redis_on_error()
        return None


def get_redis_status() -> dict:
    """Thông số trạng thái Redis cho /api/system/health và /api/system/metrics."""
    r = get_redis()
    if not r:
        return {"status": "fallback_memory", "latency_ms": None, "used_memory_mb": None}
    try:
        t0 = time.perf_counter()
        r.ping()
        lat = round((time.perf_counter() - t0) * 1000.0, 2)
        info = r.info(section="memory")
        used_mb = round(info.get("used_memory", 0) / (1024 * 1024), 2)
        return {"status": "connected", "latency_ms": lat, "used_memory_mb": used_mb}
    except Exception:
        _reset_redis_on_error()
        return {"status": "fallback_memory", "latency_ms": None, "used_memory_mb": None}
