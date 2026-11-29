import { FOOTER_LINKS, SYSTEM_NAME } from './landingData';
import { Logo, scrollToSection } from './LandingCommon';

export default function LandingFooter() {
  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="md:col-span-2">
            <Logo light onClick={() => scrollToSection('trang-chu')} />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              Hệ thống hỗ trợ sinh viên học tập môn Cơ sở dữ liệu thông qua bài học, thẻ ghi nhớ, bài kiểm tra và
              các đề xuất nội dung theo nhu cầu, tiến độ học tập cá nhân.
            </p>
          </div>

          <nav aria-label="Liên kết nhanh">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Liên kết nhanh</h3>
            <ul className="mt-4 space-y-2.5">
              {FOOTER_LINKS.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(link.id)}
                    className="text-sm text-slate-400 transition-colors hover:text-white"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 text-sm text-slate-500">
          © {new Date().getFullYear()} {SYSTEM_NAME}. Bảo lưu mọi quyền.
        </div>
      </div>
    </footer>
  );
}
