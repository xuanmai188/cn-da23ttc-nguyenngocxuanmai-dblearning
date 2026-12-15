# SƯỜN BÁO CÁO ĐỒ ÁN CHUYÊN NGÀNH CÔNG NGHỆ THÔNG TIN

**Tên đề tài đề xuất:**  
**XÂY DỰNG HỆ THỐNG HỌC TẬP TRỰC TUYẾN CÁ NHÂN HÓA LỘ TRÌNH MÔN CƠ SỞ DỮ LIỆU (DB LEARNING)**

---

## QUY CÁCH ĐỊNH DẠNG FILE WORD (THEO ĐÚNG MẪU)

- **Khổ giấy:** A4 (210 × 297 mm), lề Trái 3.0 cm, Phải 2.0 cm, Trên 2.5 cm, Dưới 2.5 cm.
- **Font chữ:** Times New Roman, cỡ chữ **13pt**, giãn dòng **1.5 lines**, canh đều hai bên (Justify).
- **Hệ thống Style (để xuất Mục lục tự động):**
  - `Heading 1`: `CHƯƠNG 1: TỔNG QUAN` (In hoa, đậm, 14–16pt).
  - `Heading 2`: `1.1 Vấn đề nghiên cứu` (In đậm, 13–14pt).
  - `Heading 3`: `2.1.1 Tổng quan về ReactJS` (In đậm nghiêng hoặc đậm, 13pt).
  - `Heading 4`: `3.2.1.1 Quản lý tài khoản...` (In nghiêng đậm, 13pt).
- **Đánh số trang:**
  - Phần mở đầu (Lời cảm ơn → Danh mục từ viết tắt): chữ số La Mã thường (`i, ii, iii, iv, v, vi...`).
  - Từ `CHƯƠNG 1` đến hết `DANH MỤC TÀI LIỆU THAM KHẢO`: chữ số Ả Rập (`1, 2, 3...`).
- **Header / Footer:**
  - Header: Tên đề tài (chữ nhỏ, màu xám, có đường kẻ đôi bên dưới — giống mẫu).
  - Footer: Họ tên sinh viên (trái) và số trang (phải), có đường kẻ phía trên.
- **Độ dài khuyến nghị:** 60 – 75 trang (tương đương mẫu 61 trang).

---

## PHẦN MỞ ĐẦU (Đánh số trang i, ii, iii...)

1. **TRANG BÌA CHÍNH & TRANG BÌA PHỤ** (Tên trường, Khoa CNTT, Tên đề tài, GVHD, SVTH, MSSV, Lớp, Năm học)
2. **NHẬN XÉT CỦA GIẢNG VIÊN HƯỚNG DẪN**
3. **LỜI CẢM ƠN**
4. **LỜI CAM ĐOAN**
5. **DANH MỤC CÁC TỪ VIẾT TẮT** *(CSDL, DBMS, ERD, SQL, API, REST, JWT, ORM, SPA, CBF, CF, TF-IDF, CTR, UI/UX, OAuth...)*
6. **DANH MỤC BẢNG BIỂU**
7. **DANH MỤC HÌNH ẢNH / SƠ ĐỒ**
8. **MỤC LỤC** *(Tạo tự động bằng References → Table of Contents)*

---

## CHƯƠNG 1: TỔNG QUAN *(~3 – 4 trang)*

### 1.1 Vấn đề nghiên cứu
- Bối cảnh thực tế giảng dạy và tự học môn **Cơ sở dữ liệu (CSDL)** ở bậc đại học: khối lượng kiến thức từ trừu tượng (ER, Đại số quan hệ, Chuẩn hóa 1NF–BCNF) đến thực hành (SQL, Index, Transaction, NoSQL) rất lớn, có tính kế thừa (tiên quyết) chặt chẽ.
- Hạn chế của các hệ thống học trực tuyến (LMS) truyền thống: cung cấp **một danh sách bài học cố định cho tất cả sinh viên**, không phân biệt người mới bắt đầu hay người đã biết nền tảng SQL, không phát hiện chủ đề yếu và không có lịch học tự động theo quỹ thời gian cá nhân.
- Lý do chọn đề tài: xây dựng nền tảng học tập cá nhân hóa môn CSDL bằng tiếng Việt — **DB Learning**.

### 1.2 Hướng tiếp cận
- Kết hợp mô hình phát triển ứng dụng web hiện đại tách biệt Frontend – Backend (ReactJS 18 + FastAPI + MySQL 8 + Redis 7 + Nginx + Docker).
- Áp dụng **Hệ thống đề xuất lai (Hybrid Recommendation System)** kết hợp Lọc theo nội dung (CBF — TF-IDF & Cosine Similarity), Lọc cộng tác người dùng (User-Based CF), Lọc phổ biến (Popularity) và Ràng buộc kiến thức tiên quyết (Prerequisite Graph).
- Tích hợp **Kế hoạch học tập cá nhân**, **Gamification** và **Cộng đồng học tập** để duy trì động lực học dài hạn.

### 1.3 Cách giải quyết vấn đề
- **Giai đoạn khởi đầu (Cold-Start):** Khảo sát đầu vào 5 câu hỏi đánh giá kiến thức & mục tiêu → khởi tạo Hồ sơ năng lực (`LearningProfile`).
- **Giai đoạn học tập & thích nghi động:** Ghi nhận toàn bộ hành vi (đọc lý thuyết Markdown, xem video YouTube hướng dẫn, ôn Flashcard, làm Quiz) → tự động tính lại điểm thành thạo từng chủ đề (`topic_scores`) và cập nhật lại gợi ý tức thì.
- **Giai đoạn hỗ trợ & quản trị:** Phân bổ lịch học cá nhân kèm cảnh báo trễ tiến độ, kết nối bạn học cùng trình độ, và cung cấp bộ thống kê/báo cáo học vụ, kiểm duyệt cộng đồng cho quản trị viên.

### 1.4 Kết quả đạt được
- Tóm tắt ngắn gọn các kết quả nổi bật: 9 chủ đề học tập, 60 học liệu (kèm 18 video tiếng Việt nhúng YouTube, Flashcard, 9 bộ Quiz), 63 tài khoản học viên kiểm thử thực tế, 33 bảng MySQL, 11 nhóm API RESTful, thuật toán Hybrid giải thích được lý do đề xuất, kiến trúc chịu tải hỗ trợ mở rộng (Redis + Nginx + 4 Uvicorn workers).

---

## CHƯƠNG 2: NGHIÊN CỨU LÝ THUYẾT *(~16 – 20 trang)*

### 2.1 Giới thiệu về ReactJS và Vite
- `2.1.1` Tổng quan về ReactJS 18 và công cụ đóng gói Vite 5
- `2.1.2` Các đặc điểm kỹ thuật nổi bật *(Virtual DOM, Component-based, Hooks, React Router DOM 6, HMR của Vite)*
- `2.1.3` Ưu điểm của ReactJS và Vite
- `2.1.4` Nhược điểm và giới hạn cần lưu ý

### 2.2 Giới thiệu về Tailwind CSS
- `2.2.1` Tổng quan về Tailwind CSS 3
- `2.2.2` Các đặc điểm kỹ thuật nổi bật *(Utility-first, Responsive Breakpoints, Typography cho Markdown)*
- `2.2.3` Ưu điểm của Tailwind CSS
- `2.2.4` Nhược điểm của Tailwind CSS

### 2.3 Giới thiệu về Python và FastAPI
- `2.3.1` Tổng quan về Python 3 và Framework FastAPI
- `2.3.2` Các tính năng nổi bật *(ASGI/Uvicorn bất đồng bộ, Pydantic Validation, OpenAPI/Swagger tự động, Dependency Injection)*
- `2.3.3` Ưu điểm của FastAPI
- `2.3.4` Nhược điểm của FastAPI

### 2.4 Giới thiệu về Hệ quản trị CSDL MySQL 8 và SQLAlchemy ORM
- `2.4.1` Tổng quan về MySQL 8.0
- `2.4.2` Đặc điểm nổi bật của MySQL *(InnoDB, ACID Transaction, Indexing B+ Tree, kiểu dữ liệu JSON)*
- `2.4.3` Tổng quan về thư viện SQLAlchemy ORM 2.0
- `2.4.4` Ưu điểm và nhược điểm khi kết hợp MySQL + SQLAlchemy

### 2.5 Giới thiệu về Redis, Nginx và Docker
- `2.5.1` Tổng quan về Redis 7 *(Caching, Rate Limiting, giảm tải truy vấn lặp lại)*
- `2.5.2` Tổng quan về Nginx *(Reverse Proxy, Load Balancing, phục vụ tài nguyên tĩnh)*
- `2.5.3` Tổng quan về Docker và Docker Compose *(Containerization đa dịch vụ)*

### 2.6 Cơ sở lý thuyết về Hệ thống đề xuất cá nhân hóa (Hybrid Recommendation System)
- `2.6.1` Tổng quan về hệ thống đề xuất trong giáo dục trực tuyến (E-Learning)
- `2.6.2` Lọc dựa trên nội dung (Content-Based Filtering — TF-IDF và độ tương đồng Cosine)
- `2.6.3` Lọc cộng tác dựa trên người dùng (User-Based Collaborative Filtering)
- `2.6.4` Lọc theo độ phổ biến (Popularity-Based Filtering) và giải quyết bài toán Khởi động lạnh (Cold-Start)
- `2.6.5` Mô hình kết hợp Lai (Hybrid) gắn với đồ thị kiến thức tiên quyết (Prerequisite Constraints)

### 2.7 Các nghiệp vụ liên quan đến đề tài
- `2.7.1` Nghiệp vụ xác thực, phân quyền và bảo mật *(JWT, Bcrypt, Google OAuth 2.0, Quên/Đặt lại mật khẩu, Khóa tài khoản)*
- `2.7.2` Nghiệp vụ khảo sát đầu vào và xây dựng hồ sơ năng lực học tập (`LearningProfile`)
- `2.7.3` Nghiệp vụ học tập đa phương thức *(Bài học Markdown, Video YouTube, Thẻ ghi nhớ Flashcard, Bài kiểm tra Quiz)*
- `2.7.4` Nghiệp vụ cá nhân hóa lộ trình, đề xuất học liệu và lập kế hoạch học tập
- `2.7.5` Nghiệp vụ Gamification và Cộng đồng học tập *(Điểm thưởng, Huy hiệu, Xếp hạng, Diễn đàn, Nhóm học, Kết bạn & Nhắn tin 1-1)*
- `2.7.6` Nghiệp vụ quản trị đào tạo, báo cáo học vụ và kiểm duyệt cộng đồng

### 2.8 Các công trình nghiên cứu và hệ thống liên quan
- Khảo sát và lập bảng so sánh 3–4 hệ thống hiện có (**Moodle**, **Coursera**, **W3Schools/SQLZoo**) với **DB Learning** theo các tiêu chí: Cá nhân hóa lộ trình, Giải thích lý do đề xuất, Kế hoạch học tập tự điều chỉnh, Ràng buộc tiên quyết môn CSDL, Hỗ trợ tiếng Việt & Video tiếng Việt, Cộng đồng học tập tích hợp.

---

## CHƯƠNG 3: HIỆN THỰC HÓA NGHIÊN CỨU *(~22 – 28 trang)*

### 3.1 Mô tả hệ thống
- `3.1.1` Tổng quan kiến trúc hệ thống *(Sơ đồ kiến trúc tổng thể: Client Browser → Nginx Reverse Proxy → React SPA / FastAPI 4 Workers → MySQL 8 + Redis 7)*
- `3.1.2` Mục tiêu và yêu cầu chi tiết của hệ thống

### 3.2 Xác định các yêu cầu chức năng của hệ thống
- `3.2.1` Nhóm chức năng dành cho Học viên (Sinh viên)
  - `3.2.1.1` Quản lý tài khoản & Khảo sát đầu vào *(Đăng ký, Đăng nhập JWT / Google OAuth, Quên mật khẩu, Khảo sát 5 câu)*
  - `3.2.1.2` Bảng điều khiển & Hồ sơ năng lực cá nhân hóa *(Tổng quan tiến độ, Chủ đề thế mạnh / cần củng cố, Đề xuất Hybrid & Học liệu phổ biến)*
  - `3.2.1.3` Học tập theo Chủ đề, Bài học (Markdown + Video YouTube + PDF), Flashcard và Quiz
  - `3.2.1.4` Lộ trình cá nhân hóa & Ràng buộc kiến thức tiên quyết (`/my-path` — 3 tab: Quản lý lộ trình, Đề xuất thông minh + CTR, Hồ sơ năng lực & Lịch sử)
  - `3.2.1.5` Kế hoạch học tập tự động & Thông báo học tập (`/study-plan` — Phân bổ theo buổi/tuần/tháng, Cảnh báo trễ tiến độ, Phân bổ lại kế hoạch)
  - `3.2.1.6` Thành tích, Huy hiệu & Bảng xếp hạng (`/gamification`)
  - `3.2.1.7` Cộng đồng, Nhóm học tập, Gợi ý bạn học cùng trình độ & Nhắn tin 1-1 kèm gửi ảnh/tệp (`/community`)
- `3.2.2` Nhóm chức năng dành cho Quản trị viên (Admin)
  - `3.2.2.1` Tổng quan quản trị & Tra cứu hiệu quả đào tạo từng học viên (`/admin/dashboard`)
  - `3.2.2.2` Quản lý người dùng & Khóa/Mở khóa tài khoản kèm lý do (`/admin/users`)
  - `3.2.2.3` Quản lý nội dung học tập *(Chủ đề, Bài học + gắn Link YouTube, Flashcard, Quiz & Ngân hàng câu hỏi)* (`/admin/content`)
  - `3.2.2.4` Quản lý Khảo sát đầu vào & Xem kết quả (`/admin/onboarding`)
  - `3.2.2.5` Thống kê đào tạo & Báo cáo học vụ 4 nhóm xuất CSV (`/admin/statistics`, `/admin/reports`)
  - `3.2.2.6` Kiểm duyệt nội dung cộng đồng (`/admin/moderation`) và Cài đặt quản trị (`/admin/settings`)
- `3.2.3` Yêu cầu phi chức năng của hệ thống *(Hiệu năng & chịu tải 10.000 người dùng với Redis Cache/Connection Pooling/Uvicorn Multi-worker, Bảo mật, Responsive Bright Blue, Khả năng sao lưu & giám sát `/api/system/health`)*

### 3.3 Phân tích và thiết kế hệ thống
- `3.3.1` Đặc tả ứng dụng
  - Sơ đồ Use Case tổng quát (2 tác nhân chính: Sinh viên, Quản trị viên)
  - Sơ đồ Use Case phân rã cho Sinh viên và Quản trị viên
  - Bảng đặc tả các Use Case cốt lõi *(Đăng nhập/Khảo sát, Làm Quiz & cập nhật hồ sơ, Xem Lộ trình & Đề xuất Hybrid, Lập Kế hoạch học tập, Kiểm duyệt báo cáo)*
  - Sơ đồ Tuần tự (Sequence Diagram) / Sơ đồ Hoạt động (Activity Diagram) cho luồng **Cá nhân hóa động**: `Học bài / Làm Quiz → Cập nhật LearningProfile → Xóa cache Redis → Chạy Hybrid Recommender → Hiển thị lộ trình mới`
- `3.3.2` Mô hình dữ liệu hệ thống
  - Sơ đồ Thực thể – Liên kết (ERD — xuất từ PowerDesigner `docs/erd/dblearning_powerdesigner.sql`)
  - Mô tả chi tiết các nhóm bảng dữ liệu chính trong MySQL (33 bảng chia làm 6 nhóm: *Tài khoản & Phiên*, *Học liệu & Quiz & Flashcard*, *Hồ sơ năng lực & Đề xuất & Lộ trình*, *Khảo sát đầu vào*, *Kế hoạch & Gamification & Thông báo*, *Cộng đồng & Kết bạn & Nhắn tin & Kiểm duyệt*)
- `3.3.3` Thiết kế thuật toán Đề xuất Lai (Hybrid) và Logic nghiệp vụ cốt lõi
  - Công thức tính điểm thành thạo chủ đề (`60% Quiz + 30% Hoàn thành bài học + 10% Flashcard`)
  - Công thức xếp hạng Hybrid (`CBF + CF + Popularity`) và cơ chế thích nghi trọng số theo mức độ dữ liệu người dùng (Cold-Start → Warm)
  - Thuật toán kiểm tra ràng buộc kiến thức tiên quyết và giới hạn thời lượng phiên học an toàn (trần 2 giờ chống cộng dồn giờ ảo)
  - Thuật toán phân bổ lịch học cá nhân và phân loại nhịp độ (`ahead / on_track / behind / at_risk`)

### 3.4 Thiết kế API *(11 nhóm API thực tế từ `backend/app/api/api.py`)*
- `3.4.1` Nhóm API xác thực và người dùng (`/api/auth/*`)
- `3.4.2` Nhóm API chủ đề, bài học và thẻ ghi nhớ (`/api/learning/*`)
- `3.4.3` Nhóm API bài kiểm tra trắc nghiệm (`/api/quiz/*`)
- `3.4.4` Nhóm API khảo sát đầu vào (`/api/survey/*`)
- `3.4.5` Nhóm API hồ sơ năng lực, đề xuất cá nhân hóa và lộ trình (`/api/recommendations/*`)
- `3.4.6` Nhóm API kế hoạch học tập và thông báo (`/api/study-plan/*`)
- `3.4.7` Nhóm API điểm thưởng, huy hiệu và bảng xếp hạng (`/api/gamification/*`)
- `3.4.8` Nhóm API cộng đồng, nhóm học, kết bạn, nhắn tin và kiểm duyệt (`/api/community/*`)
- `3.4.9` Nhóm API quản trị hệ thống, báo cáo học vụ và giám sát (`/api/admin/*`, `/api/admin/reports/*`, `/api/system/*`)

---

## CHƯƠNG 4: KẾT QUẢ NGHIÊN CỨU *(~14 – 18 trang)*

### 4.1 Giao diện người dùng (Trang công khai & Sinh viên)
*(Chụp ảnh màn hình rõ nét, đánh số Hình 4.1, Hình 4.2... kèm giải thích luồng thao tác)*
- `4.1.1` Trang chủ giới thiệu hệ thống (`/`) và luồng Đăng nhập / Đăng ký / Google OAuth (`/login`, `/register`)
- `4.1.2` Khảo sát đầu vào cho sinh viên mới (`OnboardingModal`)
- `4.1.3` Bảng điều khiển & Hồ sơ cá nhân hóa (`/dashboard`) — *Minh họa trực quan thẻ Hồ sơ cá nhân hóa, Năng lực 9 chủ đề, Đề xuất Hybrid kèm % CBF/CF/Pop và Học liệu phổ biến*
- `4.1.4` Lộ trình cá nhân hóa & Ràng buộc kiến thức tiên quyết (`/my-path` — 3 tab: Quản lý lộ trình, Đề xuất thông minh + Hiệu quả CTR, Hồ sơ năng lực)
- `4.1.5` Danh sách chủ đề, Chi tiết chủ đề và Bài học tích hợp Video YouTube + Markdown + PDF (`/topics`, `/topics/:id`, `/learning/:id`)
- `4.1.6` Ôn tập Thẻ ghi nhớ (`/flashcard/:id`) và Làm bài kiểm tra (`/quiz/:id`)
- `4.1.7` Kế hoạch học tập cá nhân hóa (`/study-plan`) và Thành tích & Bảng xếp hạng (`/gamification`)
- `4.1.8` Cộng đồng học tập, Gợi ý bạn học cùng trình độ và Khung chat Messenger 1-1 gửi ảnh/tệp (`/community`)

### 4.2 Giao diện quản trị hệ thống
- `4.2.1` Tổng quan quản trị & Tra cứu hiệu quả đào tạo từng sinh viên (`/admin/dashboard`)
- `4.2.2` Quản lý người dùng & Khóa/Mở khóa tài khoản (`/admin/users`)
- `4.2.3` Quản lý nội dung học tập, gắn Video YouTube, Flashcard và Ngân hàng Quiz (`/admin/content`)
- `4.2.4` Quản lý Khảo sát đầu vào — 63/63 sinh viên hoàn thành (`/admin/onboarding`)
- `4.2.5` Thống kê đào tạo (`/admin/statistics`) và Báo cáo học vụ 4 tab + Xuất CSV (`/admin/reports`)
- `4.2.6` Kiểm duyệt nội dung cộng đồng (`/admin/moderation`) và Cài đặt quản trị (`/admin/settings`)

### 4.3 Kiểm thử và đánh giá tính cá nhân hóa của hệ thống
- `4.3.1` Kịch bản thực nghiệm đối chiếu cá nhân hóa giữa 2 nhóm học viên đối lập *(So sánh trực tiếp bảng kết quả & ảnh chụp giữa **Lê Minh Trí — Học viên Giỏi, 96.2đ, Vượt tiến độ** và **Trần Tuấn Khang — Học viên Cần Cải Thiện, 45.0đ, Nguy cơ trễ tiến độ** trên `/dashboard`, `/my-path`, `/study-plan`, `/community`)*
- `4.3.2` Kết quả kiểm thử chức năng, phân quyền & toàn vẹn dữ liệu *(Kiểm thử 43/43 API endpoints, chặn tài khoản bị khóa `400`, nhất quán 63/63 hồ sơ học tập, không có phiên học vượt trần thời lượng)*
- `4.3.3` Kết quả kiểm thử giao diện đa thiết bị (Desktop / Tablet / Mobile) và đánh giá hiệu năng *(Cache Redis, chỉ số phản hồi `/api/system/health`, kiến trúc mở rộng tải)*

---

## CHƯƠNG 5: KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN *(~2 – 3 trang)*

### 5.1 Kết quả đạt được
- Tổng kết các mục tiêu đã hoàn thành về mặt học thuật (mô hình cá nhân hóa Hybrid giải thích được + ràng buộc tiên quyết), mặt kỹ thuật (kiến trúc full-stack hiện đại, hiệu năng cao, bảo mật) và mặt trải nghiệm người dùng (giao diện Bright Blue tiếng Việt đồng bộ, trực quan, đa phương thức).

### 5.2 Hạn chế còn tồn tại và Hướng phát triển
- **Hạn chế:** Chưa có trình biên dịch/chạy thử câu lệnh SQL trực tiếp (SQL Sandbox) ngay trong trình duyệt; thuật toán lọc cộng tác sẽ càng chính xác hơn khi quy mô người dùng thực đạt hàng nghìn sinh viên.
- **Hướng phát triển:**
  1. Tích hợp **SQL Sandbox trực tuyến** chấm bài thực hành truy vấn SQL tự động.
  2. Ứng dụng **LLM / Trợ lý AI gia sư CSDL** giải thích lỗi truy vấn SQL và sinh bài tập theo điểm yếu của từng sinh viên.
  3. Phát triển **Ứng dụng di động (React Native / Flutter)** đồng bộ thông báo nhắc học hằng ngày.
  4. Mở rộng hỗ trợ nhiều môn học CNTT khác (Cấu trúc dữ liệu & Giải thuật, Mạng máy tính, Lập trình Web).

---

## DANH MỤC TÀI LIỆU THAM KHẢO *(~1 – 2 trang)*

1. F. Ricci, L. Rokach, and B. Shapira, *Recommender Systems Handbook*, 3rd ed., Springer, 2022.
2. B. Sarwar, G. Karypis, J. Konstan, and J. Riedl, *"Item-based collaborative filtering recommendation algorithms,"* in Proc. 10th International Conference on World Wide Web (WWW), 2001.
3. G. Salton and C. Buckley, *"Term-weighting approaches in automatic text retrieval,"* Information Processing & Management, vol. 24, no. 5, pp. 513–523, 1988.
4. R. Elmasri and S. B. Navathe, *Fundamentals of Database Systems*, 7th ed., Pearson, 2016.
5. A. Silberschatz, H. F. Korth, and S. Sudarshan, *Database System Concepts*, 7th ed., McGraw-Hill, 2020.
6. S. Ramírez, *FastAPI Official Documentation*, https://fastapi.tiangolo.com/.
7. Meta Open Source, *React Official Documentation*, https://react.dev/.
8. Tailwind Labs, *Tailwind CSS Documentation*, https://tailwindcss.com/docs.
9. Oracle Corporation, *MySQL 8.0 Reference Manual*, https://dev.mysql.com/doc/refman/8.0/en/.
10. SQLAlchemy Authors, *SQLAlchemy 2.0 Documentation*, https://docs.sqlalchemy.org/.
11. Redis Ltd., *Redis Official Documentation*, https://redis.io/docs/.
12. Docker Inc., *Docker & Docker Compose Documentation*, https://docs.docker.com/.
