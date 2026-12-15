"""Middleware giám sát hiệu năng, lỗi và thu thập tài nguyên máy chủ (Nhóm 5 - Mục 35 & 38)."""
import os
import shutil
import threading
import time
from collections import deque
from datetime import datetime
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request


class SystemMetricsStore:
    def __init__(self):
        self._lock = threading.Lock()
        self.started_at = datetime.utcnow()
        self.total_requests = 0
        self.error_4xx = 0
        self.error_5xx = 0
        self.latencies_ms = deque(maxlen=500)
        self.recent_errors = deque(maxlen=20)

    def record(self, method: str, path: str, status_code: int, duration_ms: float):
        with self._lock:
            self.total_requests += 1
            self.latencies_ms.append(duration_ms)
            if 400 <= status_code < 500:
                self.error_4xx += 1
            elif status_code >= 500:
                self.error_5xx += 1
                self.recent_errors.appendleft(
                    {
                        "timestamp": datetime.utcnow().isoformat(),
                        "method": method,
                        "path": path,
                        "status_code": status_code,
                        "duration_ms": round(duration_ms, 1),
                    }
                )

    def snapshot(self) -> dict:
        with self._lock:
            lats = sorted(self.latencies_ms)
            avg_ms = round(sum(lats) / len(lats), 1) if lats else 0.0
            p95_ms = round(lats[int(len(lats) * 0.95) - 1], 1) if lats else 0.0
            max_ms = round(lats[-1], 1) if lats else 0.0
            uptime_seconds = int((datetime.utcnow() - self.started_at).total_seconds())
            err_rate = round((self.error_5xx / self.total_requests) * 100.0, 2) if self.total_requests > 0 else 0.0
            return {
                "uptime_seconds": uptime_seconds,
                "total_requests": self.total_requests,
                "error_4xx": self.error_4xx,
                "error_5xx": self.error_5xx,
                "error_5xx_rate_percent": err_rate,
                "avg_latency_ms": avg_ms,
                "p95_latency_ms": p95_ms,
                "max_latency_ms": max_ms,
                "recent_errors": list(self.recent_errors),
            }


metrics_store = SystemMetricsStore()


class PerformanceMonitorMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        start = time.perf_counter()
        status_code = 500
        try:
            response = await call_next(request)
            status_code = response.status_code
            duration_ms = (time.perf_counter() - start) * 1000.0
            response.headers["X-Response-Time-Ms"] = f"{duration_ms:.1f}"
            return response
        finally:
            duration_ms = (time.perf_counter() - start) * 1000.0
            if not request.url.path.startswith("/static"):
                metrics_store.record(request.method, request.url.path, status_code, duration_ms)


def get_server_resources() -> dict:
    """Thu thập CPU load, RAM và Disk của máy chủ (hỗ trợ Linux container & fallback Windows)."""
    cpu_count = os.cpu_count() or 1
    load_1m = 0.0
    try:
        load_1m = round(os.getloadavg()[0], 2)
    except (AttributeError, OSError):
        load_1m = 0.0

    # Đọc RAM từ /proc/meminfo trên Linux container
    mem_total_mb = 0.0
    mem_used_mb = 0.0
    mem_percent = 0.0
    if os.path.exists("/proc/meminfo"):
        try:
            info = {}
            with open("/proc/meminfo", "r", encoding="utf-8") as f:
                for line in f:
                    parts = line.split(":")
                    if len(parts) == 2:
                        val = parts[1].strip().split()[0]
                        info[parts[0]] = int(val)
            total_kb = info.get("MemTotal", 0)
            avail_kb = info.get("MemAvailable", info.get("MemFree", 0))
            if total_kb > 0:
                mem_total_mb = round(total_kb / 1024.0, 1)
                mem_used_mb = round((total_kb - avail_kb) / 1024.0, 1)
                mem_percent = round(((total_kb - avail_kb) / total_kb) * 100.0, 1)
        except Exception:
            pass

    disk = shutil.disk_usage(".")
    disk_total_gb = round(disk.total / (1024 ** 3), 2)
    disk_used_gb = round(disk.used / (1024 ** 3), 2)
    disk_percent = round((disk.used / disk.total) * 100.0, 1) if disk.total > 0 else 0.0

    return {
        "cpu_cores": cpu_count,
        "cpu_load_1m": load_1m,
        "cpu_load_percent_est": round(min(100.0, (load_1m / cpu_count) * 100.0), 1),
        "ram_total_mb": mem_total_mb,
        "ram_used_mb": mem_used_mb,
        "ram_percent": mem_percent,
        "disk_total_gb": disk_total_gb,
        "disk_used_gb": disk_used_gb,
        "disk_percent": disk_percent,
    }
