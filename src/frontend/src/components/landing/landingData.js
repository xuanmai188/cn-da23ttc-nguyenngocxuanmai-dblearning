import {
  ClipboardDocumentListIcon,
  SparklesIcon,
  BookOpenIcon,
  RectangleStackIcon,
  ClipboardDocumentCheckIcon,
  ChartBarIcon,
  UserPlusIcon,
  MapIcon,
  AcademicCapIcon,
} from '@heroicons/react/24/outline';

// ---------------------------------------------------------------------------
// Dữ liệu tĩnh của trang chủ. Tách riêng khỏi component để dễ chỉnh sửa/thay thế.
// ---------------------------------------------------------------------------

/** Các mục điều hướng — `id` trùng với id của từng khu vực trên trang. */
export const NAV_ITEMS = [
  { id: 'trang-chu', label: 'Trang chủ' },
  { id: 'gioi-thieu', label: 'Giới thiệu' },
  { id: 'chuc-nang', label: 'Chức năng' },
  { id: 'chu-de', label: 'Chủ đề học tập' },
  { id: 'huong-dan', label: 'Hướng dẫn sử dụng' },
];

export const FEATURES = [
  {
    icon: ClipboardDocumentListIcon,
    title: 'Khảo sát nhu cầu học tập',
    description:
      'Thu thập thông tin ban đầu để xác định nhu cầu và định hướng học tập của từng người học.',
  },
  {
    icon: SparklesIcon,
    title: 'Đề xuất nội dung học tập',
    description:
      'Sắp xếp và đề xuất các nội dung phù hợp dựa trên thông tin người học và tiến độ học tập.',
  },
  {
    icon: BookOpenIcon,
    title: 'Bài học theo chủ đề',
    description: 'Cung cấp kiến thức môn Cơ sở dữ liệu được chia theo từng chủ đề rõ ràng.',
  },
  {
    icon: RectangleStackIcon,
    title: 'Thẻ ghi nhớ',
    description: 'Hỗ trợ ôn tập và ghi nhớ các khái niệm quan trọng bằng thẻ Flashcard.',
  },
  {
    icon: ClipboardDocumentCheckIcon,
    title: 'Bài kiểm tra',
    description: 'Giúp bạn tự đánh giá mức độ hiểu bài thông qua các câu hỏi trắc nghiệm.',
  },
  {
    icon: ChartBarIcon,
    title: 'Theo dõi tiến độ',
    description: 'Hiển thị tình trạng hoàn thành bài học và kết quả học tập của bạn.',
  },
];

/**
 * DỮ LIỆU MINH HỌA — KHÔNG PHẢI DANH SÁCH CHỦ ĐỀ CỐ ĐỊNH.
 * API `/learning/topics` yêu cầu đăng nhập nên khách chưa đăng nhập chưa lấy được dữ liệu thật.
 * Khi người dùng đã đăng nhập, `TopicsSection` sẽ tự thay bằng dữ liệu thật từ API
 * (quản trị viên có thể thêm/sửa/xóa chủ đề bất kỳ lúc nào).
 */
export const SAMPLE_TOPICS = [
  { id: 'mau-1', name: 'Tổng quan về cơ sở dữ liệu', description: 'Khái niệm cơ sở dữ liệu, hệ quản trị cơ sở dữ liệu và các mô hình dữ liệu cơ bản.' },
  { id: 'mau-2', name: 'Mô hình thực thể – liên kết', description: 'Thực thể, thuộc tính, khóa và các kiểu liên kết trong sơ đồ ER.' },
  { id: 'mau-3', name: 'Mô hình dữ liệu quan hệ', description: 'Quan hệ, khóa chính, khóa ngoại và các phép toán đại số quan hệ.' },
  { id: 'mau-4', name: 'Ngôn ngữ truy vấn SQL', description: 'Khai báo, truy vấn, nối bảng và gom nhóm dữ liệu bằng SQL.' },
  { id: 'mau-5', name: 'Chuẩn hóa cơ sở dữ liệu', description: 'Phụ thuộc hàm và các dạng chuẩn giúp giảm dư thừa dữ liệu.' },
  { id: 'mau-6', name: 'Giao dịch và xử lý giao dịch', description: 'Tính chất của giao dịch, điều khiển đồng thời và khôi phục dữ liệu.' },
  { id: 'mau-7', name: 'Tối ưu hóa truy vấn', description: 'Cách hệ quản trị thực thi truy vấn và sử dụng chỉ mục hiệu quả.' },
];

export const STEPS = [
  {
    icon: UserPlusIcon,
    title: 'Đăng ký hoặc đăng nhập',
    description: 'Tạo tài khoản mới hoặc đăng nhập bằng tài khoản đã có (hỗ trợ cả tài khoản Google).',
  },
  {
    icon: ClipboardDocumentListIcon,
    title: 'Thực hiện khảo sát ban đầu',
    description: 'Cung cấp thông tin và nhu cầu học tập để hệ thống hiểu rõ hơn về bạn.',
  },
  {
    icon: MapIcon,
    title: 'Khám phá bài học',
    description: 'Xem các bài học theo chủ đề và tham khảo những nội dung được hệ thống đề xuất.',
  },
  {
    icon: AcademicCapIcon,
    title: 'Học tập và theo dõi tiến độ',
    description: 'Học bài, ôn tập bằng thẻ ghi nhớ, làm bài kiểm tra và xem lại kết quả của mình.',
  },
];

/** Các bước của cơ chế đề xuất — mô tả đúng theo bộ gợi ý đang được triển khai trong backend. */
export const RECOMMEND_STEPS = [
  {
    badge: 'Bước 1',
    title: 'Phân tích đặc điểm bài học',
    description:
      'Mỗi bài học được mô tả bằng các đặc điểm như nội dung văn bản, chủ đề và mức độ khó.',
  },
  {
    badge: 'Bước 2',
    title: 'Biểu diễn thành vectơ số',
    description:
      'TF-IDF biểu diễn nội dung văn bản; One-Hot Encoding biểu diễn các đặc trưng phân loại như chủ đề và mức độ.',
  },
  {
    badge: 'Bước 3',
    title: 'Xây dựng hồ sơ học tập',
    description:
      'Hồ sơ người học được tổng hợp từ kết quả khảo sát và các bài đã học, theo cùng cách biểu diễn với bài học.',
  },
  {
    badge: 'Bước 4',
    title: 'Tính độ tương đồng và sắp xếp',
    description:
      'Cosine Similarity đo mức độ gần nhau giữa hồ sơ học tập và từng bài học, từ đó xếp thứ tự nội dung để đề xuất.',
  },
];

export const TERMS = [
  { term: 'TF-IDF', meaning: 'Kỹ thuật đánh giá mức độ quan trọng của một từ khóa trong nội dung văn bản.' },
  { term: 'One-Hot Encoding', meaning: 'Cách biểu diễn đặc trưng phân loại (ví dụ chủ đề, mức độ) thành dãy số 0 và 1.' },
  { term: 'Cosine Similarity', meaning: 'Phép đo độ giống nhau giữa hai vectơ dựa trên góc giữa chúng.' },
];

export const FOOTER_LINKS = [
  { id: 'gioi-thieu', label: 'Giới thiệu' },
  { id: 'chuc-nang', label: 'Chức năng' },
  { id: 'chu-de', label: 'Chủ đề học tập' },
  { id: 'huong-dan', label: 'Hướng dẫn sử dụng' },
];

export const SYSTEM_NAME = 'Học tập Cơ sở dữ liệu';
