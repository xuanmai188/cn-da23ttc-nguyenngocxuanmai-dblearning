import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';
import { NAV_ITEMS } from './landingData';
import { Logo, scrollToSection } from './LandingCommon';

/** Nút/đường dẫn hành động phụ thuộc trạng thái đăng nhập. */
function AuthActions({ user, onNavigate, stacked = false }) {
  const wrap = stacked ? 'flex flex-col gap-2' : 'flex items-center gap-2';
  const base =
    'inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

  if (user) {
    const isAdmin = user.role === 'admin';
    return (
      <div className={wrap}>
        <Link
          to={isAdmin ? '/admin/dashboard' : '/dashboard'}
          onClick={onNavigate}
          className={`${base} bg-primary-600 text-white shadow-sm hover:bg-primary-700 hover:shadow-md`}
        >
          {isAdmin ? 'Vào trang quản trị' : 'Vào trang học tập'}
        </Link>
      </div>
    );
  }

  return (
    <div className={wrap}>
      <Link
        to="/login"
        onClick={onNavigate}
        className={`${base} border border-primary-200 bg-white text-primary-700 hover:border-primary-300 hover:bg-primary-50`}
      >
        Đăng nhập
      </Link>
      <Link
        to="/register"
        onClick={onNavigate}
        className={`${base} bg-primary-600 text-white shadow-sm hover:bg-primary-700 hover:shadow-md`}
      >
        Đăng ký
      </Link>
    </div>
  );
}

export default function LandingNavbar({ user }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('trang-chu');

  // Đổ bóng cho thanh điều hướng khi cuộn trang
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Đánh dấu mục điều hướng theo khu vực đang xem
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    NAV_ITEMS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  // Khóa cuộn nền khi menu điện thoại đang mở
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const goTo = (id) => {
    setOpen(false);
    scrollToSection(id);
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled || open ? 'bg-white/95 shadow-sm backdrop-blur' : 'bg-white/70 backdrop-blur-sm'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8" aria-label="Điều hướng chính">
        <Logo onClick={() => goTo('trang-chu')} />

        {/* Điều hướng máy tính */}
        <ul className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => goTo(item.id)}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active === item.id
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-primary-700'
                }`}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>

        <div className="hidden lg:block">
          <AuthActions user={user} />
        </div>

        {/* Nút mở menu điện thoại */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 lg:hidden"
          aria-label={open ? 'Đóng menu' : 'Mở menu'}
          aria-expanded={open}
        >
          {open ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
        </button>
      </nav>

      {/* Menu điện thoại */}
      {open && (
        <div className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-slate-100 bg-white px-4 pb-5 pt-3 lg:hidden">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => goTo(item.id)}
                  className={`block w-full rounded-lg px-3 py-3 text-left text-base font-medium ${
                    active === item.id ? 'bg-primary-50 text-primary-700' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-slate-100 pt-4">
            <AuthActions user={user} stacked onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </header>
  );
}
