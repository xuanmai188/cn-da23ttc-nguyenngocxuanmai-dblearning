# KIẾN TRÚC CHỊU TẢI & XỬ LÝ QUY MÔ 10.000 NGƯỜI DÙNG – HỆ THỐNG DB LEARNING

## 1. Phân tích bài toán thực tế với 10.000 người dùng
Khi hệ thống có **10.000 người dùng đăng ký** (giả định giờ cao điểm có khoảng **3% – 10% truy cập đồng thời**, tương đương **300 – 1.000 concurrent users**), dữ liệu và lưu lượng sẽ tăng mạnh:
- Bảng `learning_sessions`: ~600.000 bản ghi (`10.000 SV × 60 bài học`).
- Bảng `quiz_results`, `point_transactions`, `notifications`, `user_sessions`: hàng trăm nghìn đến hàng triệu bản ghi.
- Các điểm dễ gây nghẽn nhất:
  1. **Nghẽn CPU** do chạy lại thuật toán ML (`TfidfVectorizer` + `Cosine Similarity`) đồng bộ.
  2. **Nghẽn MySQL** do thiếu Index, cạn Connection Pool, hoặc kéo toàn bộ bảng về ứng dụng xử lý.
  3. **Nghẽn Backend đơn luồng** khi chỉ chạy 1 process Uvicorn.
  4. **Mất đồng bộ trạng thái** (Rate Limit, Token thu hồi, Cache) khi nhân bản nhiều server.

---

## 2. Sơ đồ Kiến trúc Chịu tải đã triển khai trong dự án

```
[Người dùng (10.000 SV)]
          │
          ▼
┌───────────────────────────────┐
│   Nginx Reverse Proxy & LB    │  ← least_conn, keepalive 32, Gzip 60-80%, Static Cache 7d
│   (nginx/conf.d/default.conf) │
└───────────────┬───────────────┘
                │
    ┌───────────┴───────────┐
    ▼                       ▼
┌─────────────────────┐  (Sẵn sàng nhân bản ngang: backend-2, backend-3...)
│ FastAPI Backend     │
│ Multi-Worker (4x)   │  ← Uvicorn --workers 4, Monitoring Middleware, Healthcheck
└───────┬───────┬─────┘
        │       │
        ▼       ▼
┌───────────┐ ┌─────────────────────────┐
│  Redis 7  │ │        MySQL 8.0        │
│  (256MB)  │ │ Pool 20 + Overflow 30   │
│  LRU Cache│ │ 5 Composite Indexes     │
│  RateLimit│ │ SQL Aggregation + LIMIT │
│  Blacklist│ │ Auto Backup mysqldump   │
└───────────┘ └─────────────────────────┘
```

---

## 3. Các giải pháp kỹ thuật đã triển khai trực tiếp trong mã nguồn

### 3.1. Tầng Ứng dụng & Cân bằng tải (Backend & Nginx)
- **Đa tiến trình (Multi-Worker):** Cấu hình `uvicorn --workers 4` trong `backend/Dockerfile` và `docker-compose.yml` để tận dụng đa nhân CPU thay vì chạy đơn luồng.
- **Nginx Reverse Proxy & Load Balancing (`nginx/conf.d/default.conf`):** Cấu hình `upstream backend_pool` sử dụng thuật toán `least_conn`, kết nối `keepalive 32`, bật nén `gzip` cho JSON/CSS/JS và cache trình duyệt 7 ngày cho tệp tĩnh (`/static/`).
- **Healthcheck & Giám sát (`backend/app/core/monitoring.py`, `/api/system/health`, `/api/system/metrics`):** Đo thời gian phản hồi trung bình, P95, tỷ lệ lỗi `5xx`, độ trễ MySQL/Redis, CPU/RAM/Disk theo thời gian thực.

### 3.2. Tầng Cache phân tán & Quản lý Phiên (Redis 7)
- **Service Redis (`docker-compose.yml`, `backend/app/core/cache.py`):** Cấp phát `maxmemory 256mb` với chính sách `allkeys-lru`, tự động fallback an toàn nếu Redis gián đoạn.
- **Rate Limiting phân tán (`backend/app/core/rate_limit.py`):** Dùng lệnh nguyên tử `INCR` + `EXPIRE` trên Redis để chống spam/DDoS đồng bộ trên tất cả các worker và container.
- **Token Blacklist (`backend/app/api/deps.py`, `auth.py`):** Lưu `jti` của phiên bị đăng xuất/thu hồi vào Redis (`SETEX revoked_jti:<jti>`), kiểm tra trong **< 0.8 ms** thay vì truy vấn MySQL trên mọi request.
- **Cache dữ liệu đọc nhiều:** Đệm bảng xếp hạng Leaderboard (`TTL 60s`) trên Redis.

### 3.3. Tầng Thuật toán Đề xuất (ML Optimization)
- **Cache ma trận TF-IDF (`backend/app/ml/recommender.py`):** Chỉ tính lại ma trận `TfidfVectorizer` khi danh mục bài học/chủ đề thay đổi.
- **Cache kết quả đề xuất trong CSDL (`backend/app/api/endpoints/recommendation.py`):** `GET /api/recommendations` mặc định đọc từ bảng cache `recommendations`; việc cập nhật hồ sơ & gợi ý sau khi học bài/làm Quiz chạy bất đồng bộ qua `BackgroundTasks`.

### 3.4. Tầng Cơ sở dữ liệu (MySQL 8.0)
- **Connection Pooling (`backend/app/core/database.py`):** Cấu hình `pool_size=20`, `max_overflow=30`, `pool_timeout=30`, `pool_recycle=300`, `pool_pre_ping=True`.
- **Composite Indexes (`backend/app/core/migrations.py`):** Bổ sung 5 chỉ mục kết hợp (`idx_ls_user_status`, `idx_qr_user_taken`, `idx_rec_user_score`, `idx_notif_user_read`, `idx_fl_user_answered`) loại bỏ *Full Table Scan*.
- **Tối ưu truy vấn bảng xếp hạng (`backend/app/services/gamification_service.py`):** Chuyển `get_leaderboard` sang **100% SQL `GROUP BY + ORDER BY + LIMIT`** (không nạp toàn bộ danh sách sinh viên lên RAM Python).
- **Tìm kiếm & Phân trang phía Server:** Thay thế mọi danh sách thả xuống dài (như bộ lọc *Hiệu quả đào tạo* ở `AdminDashboard.jsx`) bằng ô tra cứu server-side có debounce, chỉ trả về tối đa 6 kết quả khớp nhất.
- **Sao lưu & Khôi phục (`scripts/backup_db.ps1`, `scripts/restore_db.ps1`):** Sử dụng `mysqldump --single-transaction` không khóa bảng khi hệ thống đang chạy.

---

## 4. Kết quả Kiểm thử Chịu tải Thực tế (`scripts/load_test.py`)

Kiểm thử chạy trực tiếp trên hệ thống thực qua 5 API tiêu biểu (`/api/system/health`, `/api/learning/topics`, `/api/recommendations`, `/api/study-plan`, `/api/gamification/me`):

| Chỉ số đo thực tế | Trước tối ưu (1 worker, không Redis) | Sau tối ưu (4 workers + Redis + SQL) | Cải thiện |
| :--- | :---: | :---: | :---: |
| Tải đồng thời | 15 users (75 requests) | **30 users (150 requests)** | **×2 tải** |
| Thông lượng (RPS) | 5.8 req/s | **21.1 req/s** | **×3.6 lần** |
| Độ trễ trung bình | 2.392 ms | **1.076 ms** | **Giảm 55%** |
| Độ trễ P95 | 10.623 ms | **3.361 ms** | **Giảm 68%** |
| Độ trễ Redis / MySQL | N/A / 1.45 ms | **0.73 ms / 3.97 ms** | Ổn định |
| Tỷ lệ thành công | 100% (0 lỗi) | **100% (150/150, 0 lỗi)** | **0% lỗi** |

---

## 5. Phương án Mở rộng Production khi triển khai thật cho 10.000+ Users
Khi triển khai lên hạ tầng máy chủ thực (Cloud/VPS), kiến trúc hiện tại đã sẵn sàng mở rộng ngang mà **không cần viết lại mã nguồn**:
1. **Nhân bản Backend (Horizontal Scaling):** Thêm các container `backend-2`, `backend-3` vào `upstream backend_pool` của Nginx (Redis đã đồng bộ sẵn Rate Limit, Cache và Token Blacklist).
2. **Tách hàng đợi ML:** Chuyển tác vụ `BackgroundTasks` sang **Celery + Redis Broker** chạy trên worker riêng khi có lượng nộp Quiz đồng thời lớn.
3. **Mở rộng MySQL:** Thiết lập mô hình **1 Master (Ghi) – 1 Read Replica (Đọc báo cáo/thống kê)** và lưu file tĩnh (`static/`) lên **Object Storage (S3/MinIO) + CDN**.
