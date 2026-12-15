# FORM YÊU CẦU CHATGPT VIẾT CHƯƠNG 1 – TỔNG QUAN

> Cách dùng: Sao chép toàn bộ phần nằm giữa hai đường kẻ "BẮT ĐẦU PROMPT" và "KẾT THÚC PROMPT" dán vào ChatGPT.
> Các chỗ có dấu [ ... ] là thông tin cần bạn điền hoặc kiểm tra lại trước khi gửi.

---------------------------------------- BẮT ĐẦU PROMPT ----------------------------------------

# VAI TRÒ
Bạn là một giảng viên ngành Công nghệ thông tin có kinh nghiệm hướng dẫn và chấm báo cáo đồ án chuyên ngành, viết văn phong học thuật tiếng Việt chuẩn mực, rõ ràng, mạch lạc.

# NHIỆM VỤ
Hãy viết nội dung đầy đủ cho "CHƯƠNG 1: TỔNG QUAN" của báo cáo đồ án chuyên ngành Công nghệ thông tin, dựa HOÀN TOÀN vào thông tin dự án mà tôi cung cấp bên dưới. Không tự bịa thêm số liệu hoặc chức năng không có trong thông tin.

# THÔNG TIN CHUNG
- Tên đề tài: Xây dựng hệ thống học tập trực tuyến cá nhân hóa lộ trình môn Cơ sở dữ liệu (DB Learning)
- Ngành: Công nghệ thông tin
- Sinh viên thực hiện: [Họ và tên] – MSSV: [MSSV]
- Giảng viên hướng dẫn: [Học vị. Họ và tên]
- Đối tượng sử dụng hệ thống: sinh viên đại học học môn Cơ sở dữ liệu (người học) và quản trị viên/giảng viên (người quản lý)

# CẤU TRÚC BẮT BUỘC (giữ nguyên tên và thứ tự các mục)
CHƯƠNG 1: TỔNG QUAN
1.1 Vấn đề nghiên cứu
1.2 Mục tiêu và phạm vi nghiên cứu
1.3 Hướng tiếp cận và phương pháp giải quyết
1.4 Kết quả đạt được

# THÔNG TIN DỰ ÁN (NGUỒN DỮ LIỆU DUY NHẤT ĐƯỢC PHÉP SỬ DỤNG)

## A. Bối cảnh và vấn đề
- Cơ sở dữ liệu là học phần nền tảng của ngành CNTT. Nội dung gồm lý thuyết (mô hình thực thể – liên kết ER, mô hình quan hệ, đại số quan hệ, chuẩn hóa dữ liệu) và thực hành (SQL cơ bản, SQL nâng cao, giao dịch, chỉ mục, tối ưu truy vấn, NoSQL).
- Các chủ đề phụ thuộc nhau chặt chẽ (kiến thức tiên quyết): Giới thiệu CSDL → Mô hình ER → Mô hình quan hệ → SQL cơ bản → SQL nâng cao; Chuẩn hóa dữ liệu cần Mô hình quan hệ; Giao dịch cần SQL cơ bản; Chỉ mục và tối ưu truy vấn cần SQL nâng cao và Chuẩn hóa; NoSQL cần Giới thiệu CSDL.
- Hạn chế của cách học trực tuyến phổ biến hiện nay:
  1. Lộ trình cố định cho mọi người học, không phân biệt sinh viên mới và sinh viên đã biết SQL.
  2. Thiếu đánh giá năng lực đầu vào và không tự nhận diện chủ đề người học đang yếu.
  3. Đề xuất học liệu (nếu có) thiếu giải thích lý do và không ràng buộc thứ tự kiến thức tiên quyết.
  4. Thiếu hỗ trợ lập kế hoạch học theo quỹ thời gian cá nhân, không cảnh báo trễ tiến độ.
  5. Học liệu tiếng Việt và nơi trao đổi với bạn học bị phân tán ở nhiều nguồn.
- Ba câu hỏi nghiên cứu: (1) Xây dựng và cập nhật hồ sơ năng lực từng sinh viên như thế nào? (2) Đề xuất học liệu phù hợp, giải thích được và tuân thủ kiến thức tiên quyết như thế nào? (3) Hỗ trợ duy trì tiến độ bằng kế hoạch học tập, cảnh báo và cộng đồng như thế nào?

## B. Mục tiêu cụ thể của đề tài
- M1: Xây dựng hồ sơ năng lực từng sinh viên (khảo sát đầu vào 5 câu hỏi; hồ sơ lưu cấp độ, điểm thành thạo 9 chủ đề, giờ học, chuỗi ngày học).
- M2: Đề xuất học liệu cá nhân hóa có giải thích (kết hợp lọc theo nội dung, lọc cộng tác, lọc phổ biến; kèm lý do và tỷ trọng từng thành phần).
- M3: Ràng buộc thứ tự kiến thức tiên quyết (khóa bài nâng cao và bài kiểm tra khi chưa đạt chủ đề tiên quyết; nêu rõ chủ đề còn thiếu và dẫn tới chủ đề đó).
- M4: Hỗ trợ lập kế hoạch và theo dõi tiến độ (giờ/tuần, ngày mục tiêu, so sánh tiến độ thực tế với dự kiến, phân bổ lại lịch).
- M5: Cung cấp học liệu đa phương thức (bài lý thuyết Markdown, video YouTube tiếng Việt, tài liệu PDF, thẻ ghi nhớ, bài kiểm tra trắc nghiệm).
- M6: Tạo môi trường cộng đồng và động lực học (diễn đàn, nhóm học, gợi ý bạn học, nhắn tin 1-1 kèm hình ảnh/tệp; điểm thưởng, huy hiệu, bảng xếp hạng).
- M7: Cung cấp công cụ quản trị (quản lý người dùng, nội dung, khảo sát; thống kê và báo cáo xuất CSV; kiểm duyệt nội dung cộng đồng).

## C. Phạm vi và giới hạn
- Nội dung: học phần Cơ sở dữ liệu với 9 chủ đề: Giới thiệu CSDL; Mô hình thực thể – liên kết (ER); Mô hình quan hệ; SQL cơ bản; SQL nâng cao; Chuẩn hóa dữ liệu; Giao dịch và kiểm soát tương tranh; Chỉ mục và tối ưu truy vấn; NoSQL cơ bản. Có thể mở rộng thêm chủ đề/học liệu qua chức năng quản trị.
- Người dùng: sinh viên và quản trị viên (phân quyền riêng). Dữ liệu kiểm thử gồm 63 tài khoản sinh viên được khởi tạo với các mức năng lực khác nhau và 1 tài khoản quản trị.
- Kỹ thuật: ứng dụng web chạy trên trình duyệt (máy tính, máy tính bảng, điện thoại), triển khai bằng Docker Compose.
- Giới hạn: chưa có môi trường chạy và chấm tự động câu lệnh SQL; chưa có ứng dụng di động riêng; chưa triển khai thử nghiệm dài hạn trên lớp học thực tế nên chưa đánh giá được mức cải thiện kết quả học tập thực tế. Hiệu quả cá nhân hóa được đánh giá qua đối chiếu kết quả hệ thống sinh ra giữa các nhóm sinh viên kiểm thử.

## D. Hướng tiếp cận và phương pháp
- Hướng tiếp cận: lấy người học làm trung tâm; mọi nội dung hiển thị được tính từ hồ sơ năng lực của từng người và cập nhật sau mỗi hoạt động học. Kiến trúc tách lớp: giao diện ReactJS giao tiếp với dịch vụ FastAPI qua RESTful API; dữ liệu trong MySQL; Redis làm bộ nhớ đệm; đóng gói bằng Docker.
- Phương pháp 1 – Phân tích yêu cầu: đối chiếu Moodle, Coursera, W3Schools/SQLZoo để xác định khoảng trống; phân tích cấu trúc học phần để xác lập 9 chủ đề và đồ thị tiên quyết.
- Phương pháp 2 – Mô hình hóa hồ sơ năng lực: khảo sát đầu vào 5 câu hỏi (tự đánh giá SQL, kiến thức ERD, khóa chính, chủ đề quan tâm, mục tiêu học tập) để giải quyết bài toán khởi động lạnh; sau đó cập nhật theo dữ liệu thực. Điểm thành thạo mỗi chủ đề = 60% điểm kiểm tra + 30% tỷ lệ hoàn thành bài học + 10% độ chính xác thẻ ghi nhớ.
- Phương pháp 3 – Đề xuất kết hợp có giải thích: lọc theo nội dung (TF-IDF và độ tương đồng cosine), lọc cộng tác theo người dùng (tìm sinh viên có hồ sơ gần giống), lọc theo độ phổ biến; điều chỉnh theo chủ đề yếu và điều kiện tiên quyết; lưu lý do và tỷ trọng từng thành phần cho mỗi đề xuất.
- Phương pháp 4 – Ràng buộc tiên quyết và lập kế hoạch: chủ đề tiên quyết đạt khi hoàn thành ít nhất 1 bài và không ở trạng thái yếu, hoặc độ thành thạo từ 50% trở lên; kế hoạch phân bổ bài chưa học theo giờ/tuần và ngày mục tiêu, phân loại tiến độ: vượt, đúng, chậm, nguy cơ trễ.
- Phương pháp 5 – Phát triển lặp và kiểm thử: phát triển theo từng nhóm chức năng; sau mỗi nhóm rà soát nhất quán dữ liệu và chạy lại kiểm thử; kiểm thử gọi trực tiếp endpoint API theo từng vai trò, đối chiếu số liệu hồ sơ với dữ liệu gốc, kiểm tra mã nguồn bằng ESLint, đóng gói bằng Vite.
- Công nghệ: Frontend – ReactJS 18, Vite 5, Tailwind CSS 3, React Router DOM 6, Axios, Recharts, React Markdown, Framer Motion. Backend – Python, FastAPI, SQLAlchemy, JWT, Bcrypt, Google OAuth 2.0. Dữ liệu và hạ tầng – MySQL 8, Redis 7, Nginx, Docker Compose (5 dịch vụ).

## E. Kết quả đạt được (số liệu thực tế đã kiểm chứng)
- Nội dung học tập: 9 chủ đề; 60 học liệu gồm 45 bài lý thuyết, 6 bộ thẻ ghi nhớ (42 thẻ) và 9 bài kiểm tra (45 câu hỏi); 27 tài liệu PDF đính kèm; 18 bài có video YouTube tiếng Việt.
- Cơ sở dữ liệu: MySQL 8 gồm 33 bảng, chia 6 nhóm (tài khoản; học liệu; hành vi học và cá nhân hóa; khảo sát; kế hoạch và điểm thưởng; cộng đồng và kiểm duyệt).
- Backend: 11 nhóm API RESTful, hơn 140 endpoint; xác thực JWT và Google OAuth; phân quyền sinh viên/quản trị viên; chặn tài khoản bị khóa.
- Giao diện: 26 trang thuộc 3 nhóm (công khai và xác thực, sinh viên, quản trị), tương thích máy tính, máy tính bảng, điện thoại.
- Dữ liệu kiểm thử: 63 sinh viên (27 cơ bản, 21 trung cấp, 15 nâng cao); 63/63 hoàn thành khảo sát đầu vào; hơn 1.000 phiên học; 241 lượt làm bài kiểm tra.
- Cá nhân hóa: 960 đề xuất kèm lý do và tỷ trọng; hồ sơ năng lực 9 chủ đề; kế hoạch học tập cho từng sinh viên đang hoạt động; 8 huy hiệu.
- Cộng đồng và quản trị: diễn đàn, nhóm học, kết bạn, nhắn tin 1-1 kèm hình ảnh và tệp; kiểm duyệt báo cáo vi phạm; 4 nhóm báo cáo học vụ xuất CSV.
- Kiểm thử: 43/43 endpoint trả kết quả đúng; 0/63 hồ sơ sai lệch so với dữ liệu gốc; ESLint 0 lỗi, 0 cảnh báo; build sản phẩm thành công.
- Minh chứng cá nhân hóa (đối chiếu 3 sinh viên kiểm thử): sinh viên khá giỏi (Quiz trung bình 96,2 điểm) được gợi ý nội dung nâng cao như Stored Procedure và Trigger, và kế hoạch được đánh giá vượt tiến độ (+14,8%); sinh viên yếu (Quiz trung bình 45,0 điểm) được gợi ý quay lại củng cố Mô hình ER, và kế hoạch bị cảnh báo nguy cơ trễ tiến độ (-65,0%).
- Lỗi dữ liệu đã phát hiện và khắc phục trong kiểm thử: phiên học bị cộng dồn thời gian khi người học bỏ quên bài nhiều ngày (đã giới hạn tối đa 2 giờ mỗi phiên); tài khoản bị khóa vẫn xuất hiện trong bảng xếp hạng và hoạt động gần đây (đã loại trừ); trạng thái khóa bài không đồng bộ giữa các trang (đã thống nhất).

# YÊU CẦU VỀ NỘI DUNG TỪNG MỤC
- 1.1 Vấn đề nghiên cứu: trình bày bối cảnh, đặc thù kiến thức tiên quyết của môn học, thực trạng và hạn chế (dùng 5 hạn chế ở mục A), nêu ba câu hỏi nghiên cứu và ý nghĩa thực tiễn/kỹ thuật của đề tài.
- 1.2 Mục tiêu và phạm vi nghiên cứu: nêu mục tiêu tổng quát, 7 mục tiêu cụ thể M1–M7, đối tượng nghiên cứu, phạm vi và giới hạn. Kèm 1 bảng "Bảng 1.1: Mục tiêu cụ thể và tiêu chí đánh giá" với các cột: Mã, Mục tiêu cụ thể, Nội dung thực hiện, Tiêu chí đánh giá.
- 1.3 Hướng tiếp cận và phương pháp giải quyết: nêu hướng tiếp cận, 5 phương pháp, công nghệ sử dụng; giải thích ngắn gọn vì sao chọn cách làm đó.
- 1.4 Kết quả đạt được: kèm 1 bảng "Bảng 1.2: Tổng hợp quy mô và kết quả đạt được của hệ thống DB Learning" (2 cột: Hạng mục, Kết quả cụ thể); đối chiếu kết quả với từng mục tiêu M1–M7; nêu các lỗi đã khắc phục; cuối mục viết một đoạn "Bố cục báo cáo" giới thiệu Chương 2 (cơ sở lý thuyết và công nghệ), Chương 3 (phân tích, thiết kế, hiện thực), Chương 4 (giao diện, kiểm thử, đánh giá cá nhân hóa), Chương 5 (kết luận, hạn chế, hướng phát triển).

# YÊU CẦU VỀ VĂN PHONG VÀ HÌNH THỨC
1. Viết bằng tiếng Việt học thuật, ngôi thứ nhất số nhiều hoặc dạng khách quan ("đề tài", "hệ thống"); không dùng ngôn ngữ quảng cáo, không dùng từ cường điệu như "hoàn hảo", "vượt trội", "tuyệt vời".
2. Giữ nguyên tên các mục như cấu trúc ở trên. KHÔNG tạo thêm mục con đánh số (như 1.1.1) vì mẫu báo cáo của tôi chỉ có 1.1 đến 1.4; có thể dùng đoạn văn có câu dẫn và gạch đầu dòng.
3. Độ dài khoảng 4–5 trang A4 (khoảng 1.800–2.500 từ, chưa tính bảng), mỗi đoạn văn 4–6 câu, câu văn ngắn gọn, liên kết mạch lạc.
4. Thuật ngữ tiếng Anh viết kèm giải thích tiếng Việt ở lần xuất hiện đầu tiên, ví dụ: lọc cộng tác (Collaborative Filtering – CF), khởi động lạnh (Cold-Start).
5. Bảng trình bày dạng bảng văn bản (cột ngăn bằng ký tự "|") để tôi dễ dán vào Word; có tiêu đề bảng đặt phía trên bảng.
6. Chỉ xuất văn bản thuần, KHÔNG dùng ký hiệu in đậm/in nghiêng của Markdown (**, __, #) ở trong nội dung; tiêu đề mục ghi dạng chữ thường theo đúng mẫu, ví dụ "1.1 Vấn đề nghiên cứu".

# RÀNG BUỘC QUAN TRỌNG (TRÁNH SAI SỰ THẬT)
- Chỉ dùng số liệu và chức năng có trong phần "THÔNG TIN DỰ ÁN". Nếu cần thông tin mà tôi chưa cung cấp, hãy ghi "[Cần bổ sung: ...]" thay vì tự suy đoán.
- Không khẳng định hệ thống đã cải thiện điểm số hay kết quả học tập của sinh viên thật. Các tài khoản sinh viên là dữ liệu kiểm thử; phải nói rõ điều này khi nhắc đến số liệu.
- Không bịa tên trường, tên giảng viên, số liệu khảo sát thực tế, đường dẫn hay tài liệu tham khảo. Nếu trích dẫn nguồn, chỉ dùng các nguồn nổi tiếng và đảm bảo có thật, ghi chú để tôi tự kiểm tra lại.
- Giữ tính nhất quán số liệu giữa phần 1.2, 1.3 và 1.4 (ví dụ luôn là 9 chủ đề, 60 học liệu, 33 bảng, 63 sinh viên kiểm thử).

# ĐẦU RA MONG MUỐN
Trả về lần lượt nội dung của 1.1, 1.2, 1.3, 1.4 (kèm Bảng 1.1 và Bảng 1.2). Sau khi hoàn thành, thêm một danh sách ngắn "Điểm cần tôi kiểm tra lại" nêu các chỗ bạn không chắc chắn hoặc chỗ cần tôi bổ sung số liệu.

----------------------------------------- KẾT THÚC PROMPT -----------------------------------------

## GHI CHÚ SỬ DỤNG SAU KHI CHATGPT TRẢ KẾT QUẢ
1. Đối chiếu lại các con số với phần E của prompt; nếu ChatGPT tự thêm số liệu lạ thì xóa hoặc sửa.
2. Nếu bài quá ngắn: gửi tiếp "Hãy mở rộng mục 1.3 thêm ví dụ minh họa về luồng cá nhân hóa của một sinh viên cụ thể".
3. Nếu bài quá dài hoặc lặp ý: gửi tiếp "Hãy rút gọn còn khoảng 4 trang, bỏ các ý lặp giữa mục 1.3 và 1.4".
4. Dán vào Word với kiểu định dạng Heading 2 cho các mục 1.1–1.4, font Times New Roman 13pt, giãn dòng 1.5.
5. Thay các thông tin [ ... ] bằng thông tin thật của bạn trước khi nộp.
