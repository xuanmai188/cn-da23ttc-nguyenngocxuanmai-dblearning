import { motion } from 'framer-motion';
import { CheckCircleIcon } from '@heroicons/react/24/outline';

/** Tiêu đề khu vực dùng chung cho các phần của trang chủ. */
export function SectionHeading({ eyebrow, title, description, center = true }) {
  return (
    <div className={`max-w-3xl ${center ? 'mx-auto text-center' : ''}`}>
      {eyebrow && (
        <span className="text-sm font-semibold uppercase tracking-wider text-primary-600">{eyebrow}</span>
      )}
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">{description}</p>}
    </div>
  );
}

const POINTS = [
  'Tiếp cận kiến thức môn Cơ sở dữ liệu theo từng chủ đề rõ ràng.',
  'Lựa chọn nội dung phù hợp với nhu cầu và mức độ hiện tại của bạn.',
  'Theo dõi quá trình học tập và kết quả của chính mình.',
];

export default function AboutSection() {
  return (
    <section id="gioi-thieu" className="scroll-mt-16 bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5 }}
        >
          <SectionHeading eyebrow="Về hệ thống" title="Giới thiệu hệ thống" center={false} />
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Hệ thống được xây dựng nhằm hỗ trợ sinh viên trong quá trình học môn Cơ sở dữ liệu. Thay vì phải tự tìm
            kiếm nội dung từ nhiều nguồn khác nhau, người học có thể tập trung vào những bài học phù hợp và theo dõi
            quá trình học tập của mình ngay trên một nền tảng.
          </p>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Hệ thống đóng vai trò công cụ hỗ trợ tự học, bổ trợ cho bài giảng trên lớp chứ không thay thế vai trò của
            giảng viên.
          </p>
        </motion.div>

        <motion.ul
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="space-y-4"
        >
          {POINTS.map((text) => (
            <li
              key={text}
              className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-primary-50/50 p-5 transition-all hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-md"
            >
              <CheckCircleIcon className="mt-0.5 h-6 w-6 shrink-0 text-primary-600" />
              <span className="text-base font-medium leading-relaxed text-slate-700">{text}</span>
            </li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
