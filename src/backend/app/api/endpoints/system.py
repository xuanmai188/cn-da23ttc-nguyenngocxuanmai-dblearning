import json
import os
import time
from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api import deps
from app.core.cache import get_redis_status
from app.core.database import engine
from app.core.monitoring import metrics_store, get_server_resources
from app.models.models import User, UserSession

router = APIRouter()

BACKUP_DIR = os.path.join("static", "backups")


@router.get("/health")
def health_check(db: Session = Depends(deps.get_db)):
    """Healthcheck cho Docker / Load Balancer / Hệ thống giám sát (Mục 38)."""
    start = time.perf_counter()
    db_ok = True
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_ok = False
    db_latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
    return {
        "status": "healthy" if db_ok else "degraded",
        "database": "connected" if db_ok else "error",
        "db_latency_ms": db_latency_ms,
        "redis": get_redis_status(),
        "timestamp": datetime.utcnow().isoformat(),
    }


@router.get("/metrics")
def get_system_metrics(
    current_admin: User = Depends(deps.get_current_active_admin),
    db: Session = Depends(deps.get_db),
):
    """Bảng số liệu giám sát hiệu năng, tài nguyên máy chủ, DB Pool và phiên đăng nhập (Mục 32, 34, 35, 38)."""
    start = time.perf_counter()
    db_ok = True
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_ok = False
    db_latency_ms = round((time.perf_counter() - start) * 1000.0, 2)

    pool = engine.pool
    pool_info = {
        "pool_size": pool.size() if hasattr(pool, "size") else 20,
        "checked_in": pool.checkedin() if hasattr(pool, "checkedin") else 0,
        "checked_out": pool.checkedout() if hasattr(pool, "checkedout") else 0,
        "overflow": pool.overflow() if hasattr(pool, "overflow") else 0,
    }

    now = datetime.utcnow()
    active_sessions = (
        db.query(UserSession)
        .filter(UserSession.is_revoked == False, UserSession.expires_at > now)
        .count()
    )

    return {
        "service_status": "healthy" if db_ok else "degraded",
        "db_latency_ms": db_latency_ms,
        "db_pool": pool_info,
        "redis": get_redis_status(),
        "active_sessions": active_sessions,
        "resources": get_server_resources(),
        "performance": metrics_store.snapshot(),
    }


@router.get("/backups")
def list_backups(
    current_admin: User = Depends(deps.get_current_active_admin),
):
    """Liệt kê các bản sao lưu dữ liệu hệ thống đã tạo (Mục 37)."""
    os.makedirs(BACKUP_DIR, exist_ok=True)
    files = []
    for fname in sorted(os.listdir(BACKUP_DIR), reverse=True):
        if fname.endswith((".json", ".sql")):
            fpath = os.path.join(BACKUP_DIR, fname)
            stat = os.stat(fpath)
            files.append(
                {
                    "filename": fname,
                    "size_kb": round(stat.st_size / 1024.0, 1),
                    "created_at": datetime.utcfromtimestamp(stat.st_mtime).isoformat(),
                    "download_url": f"/static/backups/{fname}",
                }
            )
    return {"backups": files[:20]}


@router.post("/backup")
def create_data_backup(
    current_admin: User = Depends(deps.get_current_active_admin),
    db: Session = Depends(deps.get_db),
):
    """Tạo bản sao lưu snapshot dữ liệu các bảng cốt lõi của hệ thống (Mục 37)."""
    os.makedirs(BACKUP_DIR, exist_ok=True)
    tables = [
        "users",
        "topics",
        "learning_items",
        "quizzes",
        "learning_profiles",
        "study_plans",
        "point_rules",
        "badges",
        "study_groups",
        "forum_posts",
    ]
    snapshot = {
        "backup_version": "1.0",
        "created_at": datetime.utcnow().isoformat(),
        "created_by": current_admin.email,
        "tables": {},
    }

    for tbl in tables:
        try:
            rows = db.execute(text(f"SELECT * FROM `{tbl}`")).mappings().all()
            cleaned_rows = []
            for row in rows:
                item = {}
                for k, v in row.items():
                    if k == "password_hash":
                        continue  # Không xuất mật khẩu băm vào file JSON tải về
                    item[k] = v.isoformat() if isinstance(v, datetime) else v
                cleaned_rows.append(item)
            snapshot["tables"][tbl] = cleaned_rows
        except Exception:
            snapshot["tables"][tbl] = []

    stamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    filename = f"dblearning_backup_{stamp}.json"
    filepath = os.path.join(BACKUP_DIR, filename)
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(snapshot, f, ensure_ascii=False, indent=2, default=str)

    size_kb = round(os.path.getsize(filepath) / 1024.0, 1)
    return {
        "ok": True,
        "filename": filename,
        "size_kb": size_kb,
        "download_url": f"/static/backups/{filename}",
        "tables_backed_up": len(tables),
    }
