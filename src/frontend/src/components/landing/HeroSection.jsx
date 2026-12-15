import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRightIcon,
  SparklesIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';
import { scrollToSection } from './LandingCommon';

/**
 * Hình ảnh đồ họa quảng cáo 3D cho website DB Learning.
 * Trực quan, hiện đại, mang phong cách Bright Blue công nghệ cao,
 * thể hiện các khối cơ sở dữ liệu quan hệ và lộ trình học tập thông minh.
 */
function HeroPromoBanner() {
  return (
    <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
      {/* Vầng sáng nền thẩm mỹ */}
      <div className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-gradient-to-tr from-primary-200/50 via-sky-100/40 to-transparent blur-2xl" />

      {/* Thẻ bay (Floating Pill) phía trên bên trái */}
      <motion.div
        initial={{ y: -8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.4 }}
        className="absolute -top-4 -left-3 z-20 hidden sm:flex items-center gap-2 rounded-2xl bg-white/95 px-3.5 py-2 shadow-lg shadow-primary-950/5 border border-primary-100/80 backdrop-blur-md"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
          <SparklesIcon className="h-4 w-4" />
        </span>
        <div className="text-left">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Học tập thông minh</p>
          <p className="text-xs font-bold text-slate-800">Lộ trình thích ứng theo năng lực</p>
        </div>
      </motion.div>

      {/* Thẻ bay (Floating Pill) phía dưới bên phải */}
      <motion.div
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.4 }}
        className="absolute -bottom-4 -right-3 z-20 hidden sm:flex items-center gap-2 rounded-2xl bg-white/95 px-3.5 py-2 shadow-lg shadow-primary-950/5 border border-emerald-100/80 backdrop-blur-md"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
          <ShieldCheckIcon className="h-4 w-4" />
        </span>
        <div className="text-left">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Nội dung học tập</p>
          <p className="text-xs font-bold text-slate-800">Chủ đề mở rộng • Lý thuyết • Quiz • Flashcard</p>
        </div>
      </motion.div>

      {/* Khung ảnh quảng cáo chính */}
      <div className="group overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-2 shadow-2xl shadow-primary-950/10 transition-all hover:border-primary-300">
        <div className="overflow-hidden rounded-2xl bg-slate-50">
          <img
            src="/hero-banner.jpg"
            alt="Quảng cáo hệ thống học tập Cơ sở dữ liệu DB Learning"
            className="w-full h-auto object-cover transform transition-transform duration-700 group-hover:scale-[1.03]"
            loading="eager"
          />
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

          {/* 3 điểm nổi bật nhanh */}
          <div className="mt-10 pt-8 border-t border-slate-200/80 grid grid-cols-3 gap-4 text-left">
            <div>
              <p className="text-xl sm:text-2xl font-extrabold text-primary-600">Cá nhân hóa</p>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Lộ trình theo năng lực</p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-extrabold text-primary-600">3 trong 1</p>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Lý thuyết • Quiz • Flashcard</p>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-extrabold text-primary-600">Mở rộng</p>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Chủ đề cập nhật liên tục</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="lg:col-span-5"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <HeroPromoBanner />
        </motion.div>
      </div>
    </section>
  );
}
