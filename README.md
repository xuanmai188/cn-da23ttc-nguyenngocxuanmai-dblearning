# Thông tin Đồ án (Project Information)

| Hạng mục | Thông tin |
|---|---|
| **Tên đề tài** | **XÂY DỰNG HỆ THỐNG CÁ NHÂN HÓA LỘ TRÌNH HỌC TẬP** *(Học phần Cơ sở dữ liệu — DB Learning)* |
| **Giảng viên hướng dẫn** | **Phạm Minh Đương** |
| **Sinh viên thực hiện** | **Nguyễn Ngọc Xuân Mai** (MSSV: `110123133`, Lớp: `DA23TTC`) |

---

## DB Learning — Hệ thống Cá nhân hóa Lộ trình Học tập Môn Cơ sở Dữ liệu

Ứng dụng web Full-stack hỗ trợ sinh viên tự học môn **Cơ sở dữ liệu** với cơ chế xây dựng hồ sơ năng lực động, đề xuất học liệu bằng **Mô hình gợi ý Lai (Hybrid Recommendation)**, quản lý lộ trình theo kiến thức tiên quyết, lập kế hoạch học tập, gamification (thành tích – bảng xếp hạng), cộng đồng học tập và cổng quản trị hệ thống.

---

## 🚀 Tính năng chính (Features)

### 1. Dành cho Sinh viên
- **Xác thực & Quản lý tài khoản:** Đăng ký, đăng nhập (JWT + Bcrypt), hỗ trợ đăng nhập Google OAuth, quên/đặt lại mật khẩu, quản lý phiên đăng nhập (`user_sessions`).
- **Khảo sát đầu vào & Hồ sơ năng lực động:** Tự động đánh giá trình độ nền tảng, xây dựng vector hồ sơ theo `9` chủ đề Cơ sở dữ liệu (`learning_profiles`) và tự cập nhật sau mỗi hoạt động học lý thuyết, Flashcard hoặc Quiz.
- **Đề xuất học liệu cá nhân hóa (Mô hình Lai — Hybrid Recommender):**
  - **Lọc dựa trên nội dung (Content-Based Filtering — 60%):** Kết hợp `0.50 × Chủ đề (One-Hot) + 0.30 × Từ khóa (TF-IDF) + 0.20 × Độ khó` kèm ràng buộc kiến thức tiên quyết và tăng ưu tiên ôn tập chủ đề yếu (`< 60đ`).
  - **Lọc cộng tác theo người dùng (User-Based Collaborative Filtering — 25%):** Xây dựng ma trận tương tác `User × Item` và tính Cosine Similarity chọn Top-10 học viên tương đồng (`Sim > 0.10`).
  - **Lọc theo độ phổ biến (Popularity-Based Filtering — 15%):** Chuẩn hóa theo lượt hoàn thành, lượt làm Quiz, ôn Flashcard và lượt xem.
  - **Xử lý Cold-Start & Dự phòng:** Tự động chuyển sang `80% CBF + 20% Phổ biến` hoặc chiến lược Cold-Start khi người học mới chưa có lịch sử tương tác.
- **Học tập đa dạng:** Bài học lý thuyết Markdown kèm tài liệu PDF và video hướng dẫn YouTube tiếng Việt, thẻ ghi nhớ **Flashcard** tương tác và bài kiểm tra **Quiz** chấm điểm tự động.
- **Lộ trình & Kế hoạch học tập cá nhân:** Phân nhóm học liệu (*Đã hoàn thành, Đang học, Tiếp theo, Chưa mở khóa theo tiên quyết*); tự thiết lập số giờ/tuần, số buổi/tuần, chế độ ngày/tuần/tháng; theo dõi tiến độ thực tế so với kế hoạch, cảnh báo chậm tiến độ và phân bổ lại lịch học.
- **Thành tích & Bảng xếp hạng:** Tích lũy điểm thưởng XP, cấp độ, huy hiệu, mục tiêu nhỏ cá nhân hóa và bảng xếp hạng đồng bộ toàn hệ thống.
- **Cộng đồng học tập & Nhắn tin:** Diễn đàn hỏi đáp theo chủ đề, nhóm học tập, gợi ý/quản lý kết bạn và nhắn tin trực tiếp hỗ trợ gửi hình ảnh, tệp đính kèm.

### 2. Dành cho Quản trị viên (Admin Portal)
- **Tổng quan & Thống kê đào tạo:** Theo dõi tăng trưởng người dùng, tiến độ theo chủ đề, tra cứu năng suất từng học viên và bảng xếp hạng đồng bộ.
- **Quản lý nội dung & Khảo sát:** CRUD đầy đủ Chủ đề, Học liệu, Flashcard, Quiz, Câu hỏi Quiz và Bộ câu hỏi Khảo sát đầu vào.
- **Phân tích 3 Bộ lọc Đề xuất (`/admin/recommendations`):** Hiển thị trực quan dữ liệu thật từ động cơ gợi ý theo 3 mục riêng biệt: **Lọc phổ biến**, **Lọc cộng tác** và **Lọc nội dung**.
- **Báo cáo học vụ & Kiểm duyệt:** Xuất báo cáo hoạt động, kết quả học tập, hiệu quả gợi ý, khảo sát (CSV/PDF); duyệt báo cáo vi phạm cộng đồng và quản lý cấu hình hệ thống.

---

## 🛠 Công nghệ sử dụng (Tech Stack)

### Frontend
- **Node.js 18**, **React 18.2**, **Vite 5.2**
- **Tailwind CSS 3.4**, **Framer Motion 11**, **Heroicons 2.1**
- **React Router DOM 6.23**, **Axios 1.6**, **Recharts 3.10**, **React Markdown 10**

### Backend & Thuật toán Gợi ý
- **Python 3.11**, **FastAPI 0.111**, **Uvicorn 0.30** (multi-worker)
- **SQLAlchemy 2.0**, **PyMySQL 1.1**, **Pydantic 2.7**
- **Bảo mật:** JWT (`python-jose`), mã hóa mật khẩu Bcrypt (`passlib`, `bcrypt`), phân quyền RBAC (Student / Admin)
- **Học máy & Tính toán:** **scikit-learn 1.5** (`TfidfVectorizer`, `cosine_similarity`), **NumPy 1.26**

### Cơ sở dữ liệu & Hạ tầng triển khai
- **MySQL 8.0** (`33` bảng, mã hóa `utf8mb4_unicode_ci`)
- **Redis 7** (bộ nhớ đệm phân tán & giới hạn tần suất API / Rate Limiting)
- **Nginx** (phục vụ tài liệu học tập PDF và tệp tĩnh)
- **Docker & Docker Compose** (đóng gói đồng bộ 5 dịch vụ)
- **Swagger UI / OpenAPI** (tài liệu hóa & kiểm thử RESTful API tự động)

---

## 📂 Cấu trúc thư mục dự án

```text
dblearning/
├── backend/                 # Mã nguồn FastAPI, ORM Models, ML Recommender & Services
│   ├── app/
│   │   ├── api/             # REST API endpoints (auth, survey, learning, path, study_plan, gamification, community, admin, reports)
│   │   ├── core/            # Cấu hình, database, JWT security, Redis cache, rate limiter
│   │   ├── ml/              # profile_builder.py & recommender.py (CBF + User-Based CF + Popularity)
│   │   ├── models/          # Định nghĩa 33 bảng CSDL (models.py)
│   │   ├── schemas/         # Pydantic schemas
│   │   └── services/        # study_planner.py, gamification.py, ...
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/                # Mã nguồn React + Vite
│   ├── src/
│   │   ├── api/             # axiosClient, adminApi, reportApi, ...
│   │   ├── components/      # Layout sinh viên/quản trị, khảo sát, diễn đàn, chat
│   │   ├── context/         # AuthContext
│   │   └── pages/           # Trang Sinh viên & Cổng Quản trị (bao gồm RecommendationFilters.jsx)
│   ├── Dockerfile
│   └── package.json
├── database/
│   └── db_learning.sql      # Toàn bộ cấu trúc 33 bảng & dữ liệu mẫu (tự động nạp bởi Docker)
├── nginx/
│   └── conf.d/default.conf  # Cấu hình Nginx phục vụ tệp tĩnh
├── static/                  # Tài liệu PDF bài học & tệp đính kèm cộng đồng
├── scripts/                 # Script sao lưu/khôi phục CSDL và kiểm thử tải
├── docker-compose.yml       # Khởi chạy đồng bộ MySQL, Redis, Backend, Frontend, Nginx
├── .env                     # Biến môi trường cục bộ
└── .env.example             # Mẫu cấu hình biến môi trường
```

---

## 💻 Yêu cầu hệ thống (System Requirements)

- **Docker Desktop** (Windows/macOS) hoặc **Docker Engine + Docker Compose v2** (Linux).
- Các cổng đang trống trên máy: `3000` (Frontend), `8000` (Backend API), `3306` (MySQL), `6379` (Redis), `8080` (Nginx).
- *(Tùy chọn nếu chạy thủ công không dùng Docker)*: Python 3.11+, Node.js 18+, MySQL 8.0+, Redis 7+.

---

## ⚙️ Hướng dẫn cài đặt và khởi chạy (Installation & Running)

### 1. Giải nén hoặc Clone mã nguồn
Di chuyển vào thư mục gốc của dự án:
```bash
cd dblearning
```

### 2. Cấu hình biến môi trường (`.env`)
Dự án đã đi kèm sẵn file `.env` dùng cho môi trường chạy thử cục bộ. Nếu chưa có file `.env`, sao chép từ `.env.example`:
```bash
cp .env.example .env
```
Các biến môi trường chính trong `.env`:
```env
MYSQL_ROOT_PASSWORD=rootpassword123
MYSQL_DATABASE=dblearning
MYSQL_USER=dbuser
MYSQL_PASSWORD=dbpassword123
SECRET_KEY=your-super-secret-key-minimum-32-characters-long
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
```

### 3. Khởi chạy toàn bộ hệ thống bằng Docker Compose
Chạy lệnh sau tại thư mục `dblearning/`:
```bash
docker compose up -d --build
```
*(Ở lần đầu chạy, Docker sẽ tự build Backend/Frontend và MySQL sẽ tự động nạp toàn bộ 33 bảng cùng dữ liệu mẫu từ `database/db_learning.sql` trong khoảng 30–60 giây).*

### 4. Kiểm tra trạng thái & Truy cập ứng dụng
Kiểm tra các container đang hoạt động:
```bash
docker compose ps
```

Sau khi tất cả container ở trạng thái `Up / healthy`, truy cập trên trình duyệt:
- **Cổng Sinh viên:** `http://localhost:3000`
- **Cổng Quản trị (Admin):** `http://localhost:3000/admin/login`
- **3 Bộ lọc Đề xuất (Admin):** `http://localhost:3000/admin/recommendations`
- **API Documentation (Swagger UI):** `http://localhost:8000/docs`
- **Kiểm tra tình trạng hệ thống (Health Check):** `http://localhost:8000/api/system/health`

### Lệnh hữu ích khác
- **Dừng hệ thống:**
  ```bash
  docker compose down
  ```
- **Nạp lại CSDL sạch từ `database/db_learning.sql`:**
  ```bash
  docker compose down -v
  docker compose up -d --build
  ```

---

## 📖 Tài liệu API (API Documentation)

Hệ thống xây dựng theo kiến trúc **RESTful API** trên nền **FastAPI**, tự động sinh tài liệu tương tác chuẩn OpenAPI tại:
```text
http://localhost:8000/docs
```

### Các nhóm Endpoint chính
| Nhóm API | Tiền tố đường dẫn | Mô tả chức năng |
|---|---|---|
| Xác thực | `/api/auth/*` | Đăng ký, đăng nhập JWT, Google OAuth, đăng xuất/thu hồi phiên, đổi mật khẩu |
| Khảo sát đầu vào | `/api/surveys/*` | Lấy bộ câu hỏi khảo sát, nộp bài, khởi tạo hồ sơ năng lực ban đầu |
| Học tập & Đánh giá | `/api/topics/*`, `/api/learning/*`, `/api/quizzes/*`, `/api/flashcards/*` | Học lý thuyết/video, lưu tiến độ, làm Quiz, ôn Flashcard |
| Gợi ý & Lộ trình | `/api/recommendations/*`, `/api/learning-path/*`, `/api/study-plan/*` | Gợi ý lai (CBF + CF + Popularity), lộ trình tiên quyết, kế hoạch học tập |
| Thành tích & Cộng đồng | `/api/gamification/*`, `/api/community/*`, `/api/notifications/*` | Điểm XP, huy hiệu, bảng xếp hạng, diễn đàn, nhóm học, kết bạn & nhắn tin |
| Quản trị & Báo cáo | `/api/admin/*`, `/api/reports/*` | Quản lý người dùng, nội dung, khảo sát, 3 bộ lọc đề xuất và báo cáo học vụ |

### Mã trạng thái HTTP (Status Codes)

| Mã trạng thái | Ý nghĩa |
|---|---|
| `200` | Thành công (OK) |
| `201` | Tạo mới dữ liệu thành công (Created) |
| `400` | Yêu cầu không hợp lệ / Lỗi nghiệp vụ (Bad Request) |
| `401` | Chưa xác thực hoặc Token hết hạn (Unauthorized) |
| `403` | Không đủ quyền truy cập, ví dụ Sinh viên gọi API Admin (Forbidden) |
| `404` | Không tìm thấy tài nguyên (Not Found) |
| `422` | Dữ liệu đầu vào sai định dạng kiểm tra của Pydantic (Unprocessable Entity) |
| `429` | Vượt quá giới hạn tần suất gọi API (Too Many Requests) |
| `500` | Lỗi hệ thống nội bộ (Internal Server Error) |

### 📝 Định dạng phản hồi (Response Formats)
- **Phản hồi thành công:** Trả về JSON (`application/json`) chứa đối tượng hoặc danh sách dữ liệu tương ứng.
- **Phản hồi lỗi:** Trả về JSON chuẩn FastAPI dạng `{"detail": "Thông báo lỗi cụ thể"}` kèm mã HTTP tương ứng.

---

## 👤 Tài khoản mẫu có sẵn trong CSDL

Bạn có thể đăng ký sinh viên mới trực tiếp tại `http://localhost:3000/register` để trải nghiệm trọn vẹn luồng khảo sát đầu vào, hoặc sử dụng các tài khoản mẫu đã có sẵn dữ liệu học tập trong `database/db_learning.sql`:

| Vai trò | Tên đăng nhập / Email | Đặc điểm dữ liệu mẫu |
|---|---|---|
| Quản trị viên | `admin` | Toàn quyền quản trị nội dung, khảo sát, báo cáo và 3 Bộ lọc Đề xuất |
| Sinh viên | `huyhung` | Tương tác đa dạng (`30/60` bài, Quiz + Flashcard, Lọc cộng tác rõ rệt) |
| Sinh viên | `student_yeu@dblearning.edu.vn` | Nhóm cần củng cố (có chủ đề yếu `< 60đ`, ưu tiên ôn tập & khóa tiên quyết) |
| Sinh viên | `student_gioi@dblearning.edu.vn` | Nhóm nâng cao (điểm Quiz cao, mở khóa bài chuyên sâu) |
| Sinh viên | `nguyenngocxuanmai188` | Nhóm khá / ổn định (`32/60` bài) |
