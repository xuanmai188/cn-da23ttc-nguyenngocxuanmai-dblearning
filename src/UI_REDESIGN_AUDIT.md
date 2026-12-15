# TÀI LIỆU KIỂM KÊ VÀ PHÂN TÍCH GIAO DIỆN (UI REDESIGN AUDIT)
## HỆ THỐNG CÁ NHÂN HÓA LỘ TRÌNH HỌC TẬP CƠ SỞ DỮ LIỆU (`dblearning`)

> **Ngày thực hiện:** 29/11/2026  
> **Phiên bản hệ thống:** Frontend ReactJS 18 + Vite 5 + Tailwind CSS 3 | Backend FastAPI + MySQL 8  
> **Mục tiêu:** Phân tích toàn diện hiện trạng giao diện, kiểm kê chi tiết từng trang, route, component, API và chức năng cần bảo toàn trước khi tiến hành chuẩn hóa sang hệ thống thiết kế **Bright Blue – Modern Educational Platform**.

---

## I. TỔNG QUAN HỆ THỐNG & CÔNG NGHỆ HIỆN TẠI

- **Frontend Core:** ReactJS 18.2.0, Vite 5.2.0, React Router DOM 6.23.1, Axios 1.6.8.
- **UI & Animation:** Tailwind CSS 3.4.3, Framer Motion 11.2.6, @heroicons/react 2.1.3, Recharts 3.10.1, React Markdown 10.1.0, rehype-raw, rehype-sanitize, remark-gfm.
- **Xác thực:** JWT Token (lưu LocalStorage), Google OAuth (@react-oauth/google 0.13.5), Bcrypt.
- **Backend & Database:** Python FastAPI, SQLAlchemy ORM, MySQL 8.
- **Thuật toán ML cốt lõi:** Content-Based Filtering, TF-IDF, One-Hot Encoding, Cosine Similarity (độc lập tại backend, tuyệt đối không chỉnh sửa).

---

## II. BẢNG KIỂM KÊ CHI TIẾT CÁC TRANG & ROUTE TRONG HỆ THỐNG

### 1. Nhóm Trang Công Khai & Xác Thực (Public & Auth)

| STT | Tên Màn Hình | Route | File Trang Chính | Component Phụ Trợ | API Sử Dụng | Chức Năng Bắt Buộc Bảo Toàn | Vấn Đề Giao Diện Hiện Tại | Rủi Ro Khi Chỉnh Sửa |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **01** | Trang chủ giới thiệu | `/` | `src/pages/Home.jsx` | `src/components/landing/*` (Navbar, Hero, About, Features, Topics, Steps, Recommendation, CTA, Footer) | `learningApi.getTopics()` | Giới thiệu hệ thống học tập CSDL, các chức năng (Flashcard, Quiz, Lộ trình), thuật toán Content-Based Filtering, điều hướng Đăng nhập / Đăng ký. | Cần đồng bộ màu sắc thương hiệu Bright Blue (`#1769D2`, `#2583E8`, `#EAF4FF`). | Rớt chữ hoặc vỡ bố cục trên mobile nếu không kiểm soát whitespace. |
| **02** | Đăng nhập sinh viên | `/login` | `src/pages/Login.jsx` | `GoogleLogin`, `EyeIcon`, `EyeSlashIcon` | `authApi.login()`, `authApi.loginGoogle()` | Đăng nhập bằng username/password, đăng nhập Google OAuth, tự chuyển hướng sinh viên vào `/dashboard`, chặn tài khoản admin không đăng nhập ở đây. | Form đăng nhập đơn điệu, thông báo lỗi chưa đồng bộ khung thông báo chung. | Mất Google OAuth token hoặc hỏng chuyển hướng role. |
| **03** | Đăng ký tài khoản | `/register` | `src/pages/Register.jsx` | `GoogleLogin`, Thanh đo bảo mật mật khẩu | `authApi.register()`, `authApi.loginGoogle()` | Kiểm tra regex 5 tiêu chí mật khẩu (8 ký tự, hoa, thường, số, ký tự đặc biệt), so khớp mật khẩu xác nhận, đăng ký Google. | Form dài, các nhãn cảnh báo validation còn chiếm nhiều diện tích gây tràn form. | Vi phạm regex mật khẩu hoặc hỏng cơ chế validate realtime. |
| **04** | Quên mật khẩu | `/forgot-password` | `src/pages/ForgotPassword.jsx` | Thẻ hướng dẫn, debug link | `authApi.forgotPassword()` | Gửi email đặt lại mật khẩu, hiển thị liên kết debug reset link nếu có. | Giao diện cơ bản, chưa theo ngôn ngữ thiết kế chung. | Thay đổi cấu trúc payload email. |
| **05** | Đặt lại mật khẩu | `/reset-password` | `src/pages/ResetPassword.jsx` | Kiểm tra token URL, validate mật khẩu | `authApi.resetPassword()` | Lấy token từ URL search params, validate 5 tiêu chí mật khẩu mới, cập nhật mật khẩu. | Thông báo trạng thái còn thô sơ, chưa có card hoàn thành đẹp mắt. | Đổi tên search param `token` làm mất token đặt lại. |
| **06** | Đăng nhập Quản trị viên | `/admin/login` | `src/pages/admin/AdminLogin.jsx` | Form bảo mật Admin | `authApi.login()` | Xác thực quản trị viên, kiểm tra role `admin`, từ chối tài khoản sinh viên, tự chuyển hướng sang `/admin/dashboard`. | Đang sử dụng nền tối đen (`bg-slate-950`) lệch hoàn toàn với phong cách Bright Blue sáng sủa. | Sửa nhầm điều kiện check role làm sinh viên vào được trang admin. |

---

### 2. Nhóm Trang Sinh Viên (Student Portal)

| STT | Tên Màn Hình | Route | File Trang Chính | Component Phụ Trợ | API Sử Dụng | Chức Năng Bắt Buộc Bảo Toàn | Vấn Đề Giao Diện Hiện Tại | Rủi Ro Khi Chỉnh Sửa |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **07** | Bảng điều khiển sinh viên | `/dashboard` | `src/pages/Dashboard.jsx` | `OnboardingModal`, thẻ đề xuất | `recommendationApi.getProfile()`, `recommendationApi.getRecommendations()`, `recommendationApi.trackClick()` | Kích hoạt Onboarding nếu chưa khảo sát, thống kê tiến độ cá nhân, danh sách đề xuất Content-Based, theo dõi click gợi ý. | Tỷ lệ card chưa cân đối, chữ "Dashboard" ở menu chưa thuần Việt, banner còn gradient đậm. | Sửa nhầm trigger mở `OnboardingModal` hoặc track click. |
| **08** | Lộ trình và nội dung đề xuất | `/my-path` | `src/pages/LearningPath.jsx` | Timeline roadmap, thẻ phân loại | `recommendationApi.getProfile()`, `recommendationApi.getRecommendations()` | Hiển thị lộ trình học tập cá nhân hóa, phân nhóm bài học hoàn thành / ôn tập / tiếp theo, cấp độ năng lực. | Đang dùng màu tím/indigo (`bg-indigo-600`) lệch tông xanh giáo dục. | Tự ý can thiệp sắp xếp thứ tự đề xuất do ML backend trả về. |
| **09** | Danh sách chủ đề học tập | `/topics` | `src/pages/Topics.jsx` | Thẻ chủ đề, thanh tiến độ tổng thể | `learningApi.getTopics()` | Liệt kê danh sách chủ đề CSDL động từ DB, tính tỷ lệ hoàn thành chủ đề, điều hướng chi tiết chủ đề. | Thiếu thanh tìm kiếm / lọc chủ đề theo độ khó, thẻ chủ đề chưa tối ưu responsive. | Giới hạn cứng số lượng chủ đề thay vì map động từ API. |
| **10** | Chi tiết chủ đề | `/topics/:topicId` | `src/pages/TopicDetail.jsx` | Danh sách bài học, Flashcard, Quiz | `learningApi.getTopicDetails()` | Breadcrumbs điều hướng, mô tả chủ đề, danh sách các mục học (Tài liệu, Flashcard, Quiz), trạng thái hoàn thành. | Bố cục danh sách bài học còn chật, thiếu biểu tượng phân loại trực quan cho từng dạng bài. | Sai lệch route sang `/learning/:itemId`, `/flashcard/:itemId` hoặc `/quiz/:itemId`. |
| **11** | Chi tiết bài học | `/learning/:itemId` | `src/pages/LearningItem.jsx` | `ReactMarkdown`, `rehype-raw`, `rehype-sanitize`, `remark-gfm` | `learningApi.getLearningItem()`, `learningApi.startSession()`, `learningApi.endSession()`, `recommendationApi.trackItemClick()` | Trình bày lý thuyết CSDL bằng Markdown (bảng, code SQL, hình ảnh), tự chuyển hướng nếu nhầm quiz/flashcard, quản lý phiên học (session) và hoàn thành. | Bố cục 1 cột đơn điệu, thiếu thanh mục lục bên trái và thanh trạng thái tiến độ bên phải theo yêu cầu 3 khu vực. | Hỏng render mã nguồn SQL hoặc làm mất lệnh đóng session học tập. |
| **12** | Thẻ ghi nhớ (Flashcard) | `/flashcard/:itemId` | `src/pages/Flashcard.jsx` | Thẻ lật 3D Framer Motion, bộ đếm thẻ | `quizApi.getFlashcards()`, `quizApi.logFlashcard()`, `learningApi.startSession()`, `learningApi.endSession()` | Lật mặt trước/sau thẻ thuật ngữ, ghi nhận thời gian trả lời (`response_time_ms`), đánh giá nhớ/chưa nhớ, tổng kết vòng học. | Thẻ thiếu hiệu ứng đổ bóng thanh thoát, thanh điều khiển trên màn hình nhỏ còn khó chạm. | Thay đổi payload của `quizApi.logFlashcard()`. |
| **13** | Bài kiểm tra trắc nghiệm | `/quiz/:itemId` | `src/pages/Quiz.jsx` | Danh sách câu hỏi, đồng hồ, bảng kết quả, lịch sử | `quizApi.getQuiz()`, `quizApi.getQuizHistory()`, `quizApi.submitQuiz()`, `learningApi.startSession()`, `learningApi.endSession()` | Xem lịch sử các lần thi, làm bài trắc nghiệm nhiều câu hỏi, tính điểm, giải thích đáp án đúng/sai, lưu kết quả lên server. | Bảng câu hỏi chuyển câu chưa mượt, màn hình kết quả cần biểu đồ / thẻ điểm rõ ràng hơn. | Mất mảng câu trả lời khi người dùng chuyển qua lại giữa các câu. |
| **14** | Cài đặt tài khoản | `/settings` | `src/pages/Settings.jsx` | Bộ chọn Avatar (Preset, Upload, URL), Đổi mật khẩu | `authApi.updateProfile()`, `authApi.uploadAvatar()`, `authApi.deleteAvatar()`, `authApi.getMe()` | Cập nhật họ tên, số điện thoại, email liên hệ, đổi ảnh đại diện (SVG mẫu, tải ảnh từ máy, nhập link), đổi mật khẩu. | Form còn dài dòng, các tab cài đặt chưa phân tách rõ ràng, nút chọn ảnh bị trùng lặp. | Hỏng gửi multipart form-data khi tải ảnh hoặc hỏng URL preset avatar. |

---

### 3. Nhóm Trang Quản Trị Viên (Admin Portal)

| STT | Tên Màn Hình | Route | File Trang Chính | Component Phụ Trợ | API Sử Dụng | Chức Năng Bắt Buộc Bảo Toàn | Vấn Đề Giao Diện Hiện Tại | Rủi Ro Khi Chỉnh Sửa |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **15** | Bảng điều khiển quản trị | `/admin/dashboard` | `src/pages/admin/AdminDashboard.jsx` | Recharts (LineChart, PieChart), Modal hoạt động, Modal bài học hot | `adminApi.getDashboardStats()`, `adminApi.getUserGrowthChart()`, `adminApi.getTopicLearningChart()`, `adminApi.getPerformanceStats()`, `adminApi.getActiveStudents()`, `adminApi.getPopularLessons()`, `adminApi.getRecentActivities()` | Thống kê số lượng người dùng/học liệu, biểu đồ tăng trưởng người dùng, tỷ lệ học theo chủ đề, hiệu quả đào tạo (toàn hệ thống vs từng sinh viên), sinh viên tích cực. | Đã được cải tiến gần đây nhưng cần đồng bộ hoàn toàn vào hệ màu Bright Blue, tránh co kéo layout. | Làm hỏng Recharts ResponsiveContainer khi resize màn hình. |
| **16** | Quản lý người dùng | `/admin/users` | `src/pages/admin/UserManagement.jsx` | `UserStatsCards`, `UserFilters`, `UserTable`, `UserDetailPanel`, `UserFormModal`, `LockUserModal` | `adminApi.getUsers()`, `adminApi.getUserStats()`, `adminApi.getUserDetails()`, `adminApi.getUserHistory()`, `adminApi.createUser()`, `adminApi.updateUser()`, `adminApi.deleteUser()`, `adminApi.toggleUserStatus()`, `adminApi.resetUserPassword()` | Thống kê số lượng user/sinh viên/admin/bị khóa, bộ lọc tìm kiếm, phân trang, thêm/sửa tài khoản, xem chi tiết lịch sử học tập, khóa tài khoản theo tiêu chí vi phạm. | Modal khóa tài khoản và chi tiết người dùng cần thanh thoát, bảng danh sách cần xử lý cuộn ngang an toàn trên mobile. | Đổi tham số lọc hoặc logic phân quyền sinh viên/admin. |
| **17** | Quản lý nội dung học tập | `/admin/content` | `src/pages/admin/ContentManagement.jsx` | `LessonManagement`, `FlashcardManagement`, `FlashcardsModal`, `QuizManagement`, `QuestionManagementModal` | `adminApi.getTopics()`, `adminApi.getItems()`, `adminApi.createItem()`, `adminApi.updateItem()`, `adminApi.deleteItem()`, `adminApi.getQuizzes()`, `adminApi.getQuestionsByQuiz()`, `adminApi.getFlashcardsByItem()` | Quản lý chủ đề, bài học lý thuyết, bộ thẻ Flashcard (thêm/sửa câu hỏi - đáp án), bài kiểm tra trắc nghiệm và ngân hàng câu hỏi. | Các tab quản lý chuyển đổi cần đồng bộ trạng thái active, form modal nhập liệu dài cần chia bước hoặc nhóm trường. | Làm mất modal nhập câu hỏi trắc nghiệm hoặc bộ thẻ ghi nhớ. |
| **18** | Quản lý thuật toán đề xuất | `/admin/recommendations` | `src/pages/admin/RecommendationManagement.jsx` | Thẻ trạng thái thuật toán, nút tính toán lại | `adminApi.getRecommendationsOverview()`, `adminApi.recalculateRecommendations()` | Xem tổng quan phân bố gợi ý Content-Based, kích hoạt tính toán lại ma trận tương đồng Cosine Similarity cho toàn bộ người dùng. | Giao diện còn sơ sài, thiếu giải thích trực quan về các tham số TF-IDF và Cosine. | Tự ý thêm tham số cấu hình mà backend không hỗ trợ. |
| **19** | Thống kê khảo sát đầu vào | `/admin/onboarding` | `src/pages/admin/OnboardingStats.jsx` | `OverviewTab`, `QuestionsTab`, `ResultsTab`, `PreviewModal`, `SurveyQuestionsModal`, `SurveyResultModal` | `adminApi.getSurveys()`, `adminApi.getSurveyStats()`, `adminApi.getSurveyResults()`, `adminApi.createSurvey()`, `adminApi.activateSurvey()` | Quản trị bộ câu hỏi khảo sát định hướng, kích hoạt khảo sát, xem biểu đồ kết quả khảo sát phân loại mục tiêu học tập sinh viên. | Các tab chia tách tốt nhưng icon và màu sắc chưa đồng nhất với hệ màu mới. | Làm mất logic xem trước khảo sát (`PreviewModal`) hoặc kết quả chi tiết. |
| **20** | Thống kê nâng cao | `/admin/statistics` | `src/pages/admin/Statistics.jsx` | Recharts, bộ lọc thời gian, thẻ tỷ lệ | `adminApi.getFullStatistics()` | Thống kê chuyên sâu tỷ lệ hoàn thành, thời gian học tập trung bình, điểm thi trung bình theo từng mốc thời gian. | Các biểu đồ cần căn chỉnh độ cao và màu sắc đường cong chuẩn thương hiệu `#2583E8` và `#21B89A`. | Thay đổi format ngày tháng làm Recharts không vẽ được dữ liệu. |
| **21** | Báo cáo đào tạo | `/admin/reports` | `src/pages/admin/Reports.jsx` | 4 tab báo cáo (Hoạt động, Kết quả, Đề xuất, Khảo sát) | `reportApi.getLearningActivity()`, `reportApi.getLearningResults()`, `reportApi.getRecommendations()`, `reportApi.getSurveys()` | Lọc báo cáo học vụ theo ngày/tháng, xem bảng kết quả thi và mức độ gắn kết với đề xuất, hỗ trợ tải xuất dữ liệu nếu có. | Bảng dữ liệu dài gây tràn màn hình trên laptop/tablet nếu thiếu container cuộn độc lập. | Sửa key trong object dữ liệu trả về từ 4 API con. |
| **22** | Cài đặt hệ thống quản trị | `/admin/settings` | `src/pages/admin/AdminSettings.jsx` | Form thiết lập, thông báo | Lưu cấu hình hệ thống / hiển thị thông tin phiên bản | Cấu hình tham số hệ thống học tập, quản lý cache hoặc bảo trì. | Form cơ bản, cần bổ sung thẻ phân nhóm và trạng thái lưu rõ ràng. | Gửi các trường không hợp lệ lên backend. |

---

### 4. Layout & Các Component Toàn Cục

| STT | Tên Component | File | Phạm Vi Sử Dụng | Chức Năng Bắt Buộc Bảo Toàn | Lỗi & Điểm Yếu Phát Hiện Qua Kiểm Kê |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **23** | Giao diện sinh viên | `src/components/Layout.jsx` | Bao bọc toàn bộ 8 trang sinh viên | Sidebar cố định, logo DBLearning, avatar người dùng, điều hướng đúng route, menu mobile dạng drawer, đăng xuất. | Chưa có Top Header trên màn hình desktop (chỉ có mobile); mục menu dùng chữ tiếng Anh "Dashboard"; độ rộng cố định `max-w-5xl` làm thu hẹp không gian hiển thị. |
| **24** | Giao diện quản trị | `src/components/AdminLayout.jsx` | Bao bọc toàn bộ 8 trang quản trị | Sidebar riêng, Breadcrumb, Menu xổ nội dung, Thông báo chuông thông minh, Đánh dấu đã đọc, Đăng xuất admin. | **LỖI LINT CỰC KỲ NGHIÊM TRỌNG:** Chưa import `adminApi` và thiếu `formatDistanceToNow`, `vi` từ date-fns; cần khắc phục ngay để tránh crash runtime. |
| **25** | Khảo sát ban đầu | `src/components/OnboardingModal.jsx` | Tự động kích hoạt khi sinh viên mới chưa khảo sát | Lấy khảo sát active, render câu hỏi trắc nghiệm/văn bản, validate câu hỏi bắt buộc, gửi kết quả khảo sát hoặc bỏ qua. | Popup chưa có thanh tiến trình bước (step progress) và màu nút bấm chưa chuẩn Bright Blue. |
| **26** | Khóa tài khoản | `src/components/AccountLockedModal.jsx` | Toàn hệ thống (Mount tại `App.jsx`) | Polling heartbeat mỗi 4 giây, bắt sự kiện `account-locked`, khóa màn hình và buộc đăng xuất khi tài khoản bị vô hiệu hóa. | Giao diện modal thông báo khóa cần trang trọng, hiển thị rõ lý do vi phạm và nút đăng xuất rõ ràng. |
| **27** | Bảo vệ tuyến đường | `ProtectedRoute.jsx`, `AdminRoute.jsx` | Điều hướng trong `App.jsx` | Kiểm tra token xác thực, phân biệt role `student` và `admin`, chuyển hướng về `/login` hoặc `/admin/login`. | Hoạt động chuẩn, tuyệt đối không chỉnh sửa luồng bảo vệ. |

---

## III. HỆ THỐNG MÀU SẮC & QUY CHUẨN THIẾT KẾ MỚI (BRIGHT BLUE DESIGN SYSTEM)

Theo quy định của đề bài, toàn bộ hệ thống sẽ được chuyển đổi sang chuẩn màu sau:

```css
:root {
  /* Màu chủ đạo giáo dục hiện đại */
  --color-primary-dark: #1769D2;      /* Xanh dương đậm */
  --color-primary: #2583E8;           /* Xanh dương chính */
  --color-primary-light: #EAF4FF;     /* Xanh dương nhạt / nền phụ */
  --color-bg-main: #F7FAFE;           /* Nền ứng dụng chính */
  --color-bg-card: #FFFFFF;           /* Nền thẻ trắng tinh khôi */
  --color-accent-teal: #21B89A;       /* Xanh ngọc điểm nhấn / thành công */
  --color-accent-orange: #FFA43B;     /* Cam nhấn / chuỗi học tập / cảnh báo nhẹ */
  
  /* Màu chữ phân cấp */
  --color-text-main: #172B4D;         /* Chữ chính (độ tương phản cao) */
  --color-text-muted: #64748B;        /* Chữ phụ, mô tả */
  --color-border: #E2EAF4;            /* Đường viền tinh tế */

  /* Trạng thái */
  --color-status-success: #10B981;
  --color-status-warning: #F59E0B;
  --color-status-error: #EF4444;
  --color-status-info: #2583E8;
}
```

---

## IV. BẢN ĐỒ RỦI RO VÀ NGUYÊN TẮC BẢO TOÀN NGHIỆP VỤ

1. **Tuyệt đối không sửa Backend:** Toàn bộ API endpoint, payload request/response, thuật toán Content-Based Filtering (Cosine Similarity + TF-IDF) và cấu trúc MySQL giữ nguyên 100%.
2. **Bảo toàn Router:** Giữ nguyên 100% các URL route hiện tại, không gộp trang, không đổi path, không xóa tham số động (`:itemId`, `:topicId`).
3. **Sửa ngay các lỗi tiềm ẩn:** Sửa triệt để các lỗi undefined (`adminApi`, `formatDistanceToNow`) và regex escape `\.` trong `AdminLayout.jsx`, `Register.jsx`, `UserFormModal.jsx`.
4. **Tiếng Việt 100% chuẩn mực:** Chuyển đổi mọi từ tiếng Anh sót lại (`Dashboard` $\rightarrow$ `Bảng điều khiển`, `Topics` $\rightarrow$ `Chủ đề học tập`, `Settings` $\rightarrow$ `Cài đặt`, `Submit` $\rightarrow$ `Nộp bài`, v.v.).
5. **Đảm bảo tính tương thích của Recharts và React Markdown:** Khi bọc lại card hoặc chia lưới, đảm bảo các phần tử Recharts nằm trong container có chiều cao cố định hoặc `min-h` rõ ràng để không bị collapse về 0px.

---
*Tài liệu kiểm kê đã hoàn tất và sẵn sàng cho Giai đoạn 2: Xây dựng hệ thống thiết kế.*
