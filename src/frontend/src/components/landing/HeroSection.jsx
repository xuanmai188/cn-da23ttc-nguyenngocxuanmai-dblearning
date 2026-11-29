import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRightIcon,
  BookOpenIcon,
  RectangleStackIcon,
  ClipboardDocumentCheckIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { scrollToSection } from './LandingCommon';

/** Hình minh họa giao diện học tập (chỉ là hình vẽ minh họa, không chứa số liệu thật). */
function HeroIllustration() {
  const items = [
    { icon: BookOpenIcon, tag: 'Tài liệu', title: 'Mô hình thực thể – liên kết', tone: 'bg-primary-50 text-primary-700' },
    { icon: RectangleStackIcon, tag: 'Flashcard', title: 'Khái niệm khóa chính, khóa ngoại', tone: 'bg-sky-50 text-sky-700' },
    { icon: ClipboardDocumentCheckIcon, tag: 'Bài kiểm tra', title: 'Câu hỏi trắc nghiệm về SQL', tone: 'bg-indigo-50 text-indigo-700' },
  ];

  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-tr from-primary-200/60 via-sky-100/60 to-transparent blur-2xl" />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-primary-900/10">
        {/* Thanh tiêu đề cửa sổ */}
        <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="ml-3 text-xs font-medium text-slate-400">Giao diện học tập (minh họa)</span>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex items-center gap-2">
            <SparklesIcon className="h-5 w-5 text-primary-600" />
            <h3 className="text-sm font-bold text-slate-800">Gợi ý cho bạn</h3>
          </div>

          <ul className="space-y-3">
            {items.map(({ icon: Icon, tag, title, tone }, i) => (
              <motion.li
                key={title}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 + i * 0.12 }}
                className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition-shadow hover:shadow-md"
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tone}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{tag}</p>
                  <p className="truncate text-sm font-semibold text-slate-800">{title}</p>
                </div>
              </motion.li>
            ))}
          </ul>

          <div className="rounded-xl bg-primary-50 px-4 py-3 text-xs leading-relaxed text-primary-800">
            Nội dung được sắp xếp theo mức độ phù hợp với hồ sơ và tiến độ học tập của từng người học.
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HeroSection({ user }) {
  return (
    <section id="trang-chu" className="relative scroll-mt-16 overflow-hidden bg-gradient-to-b from-primary-50 via-white to-white pt-28 pb-16 sm:pt-32 lg:pb-24">
      <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-primary-100/60 blur-3xl" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 xl:gap-14 lg:px-8">
        <motion.div
          className="lg:col-span-7"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-primary-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-primary-700 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-primary-500 animate-pulse" />
            Môn Cơ sở dữ liệu dành cho sinh viên
          </span>

          <h1 className="mt-6 text-3xl font-extrabold uppercase tracking-normal leading-[1.35] text-slate-900 sm:text-4xl sm:leading-[1.3] lg:text-[38px] xl:text-[42px] lg:leading-[1.28]">
            Học tập thông minh –
            <span className="mt-2 block bg-gradient-to-r from-primary-600 via-primary-700 to-sky-600 bg-clip-text text-transparent">
              <span className="inline-block">Lộ trình</span>{' '}
              <span className="inline-block whitespace-nowrap">phù hợp với bạn</span>
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Hệ thống hỗ trợ sinh viên học tập môn Cơ sở dữ liệu thông qua nội dung bài học, thẻ ghi nhớ, bài kiểm tra
            và các đề xuất được xây dựng dựa trên nhu cầu cũng như tiến độ học tập cá nhân.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to={user ? (user.role === 'admin' ? '/admin/dashboard' : '/dashboard') : '/register'}
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-primary-600/25 transition-all hover:-translate-y-0.5 hover:bg-primary-700 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
            >
              Bắt đầu học tập
              <ArrowRightIcon className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('gioi-thieu')}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-base font-semibold text-slate-700 transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:text-primary-700 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
            >
              Tìm hiểu hệ thống
            </button>
          </div>
        </motion.div>

        <motion.div
          className="lg:col-span-5"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <HeroIllustration />
        </motion.div>
      </div>
    </section>
  );
}
