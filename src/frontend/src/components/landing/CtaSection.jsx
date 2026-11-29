import { Link } from 'react-router-dom';

export default function CtaSection({ user }) {
  const linkBase =
    'inline-flex items-center justify-center rounded-xl px-7 py-3.5 text-base font-semibold transition-all hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-700';

  return (
    <section className="bg-white px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 px-6 py-12 text-center shadow-xl shadow-primary-900/20 sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-sky-300/20 blur-2xl" />

        <div className="relative">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
            Sẵn sàng bắt đầu hành trình học tập?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-primary-100 sm:text-lg">
            Đăng ký tài khoản để khám phá nội dung học tập và trải nghiệm các chức năng hỗ trợ học tập của hệ thống.
          </p>

          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            {user ? (
              <Link
                to={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'}
                className={`${linkBase} bg-white text-primary-700 shadow-lg hover:bg-primary-50`}
              >
                {user.role === 'admin' ? 'Vào trang quản trị' : 'Vào trang học tập'}
              </Link>
            ) : (
              <>
                <Link to="/register" className={`${linkBase} bg-white text-primary-700 shadow-lg hover:bg-primary-50`}>
                  Đăng ký ngay
                </Link>
                <Link to="/login" className={`${linkBase} border border-white/40 text-white hover:bg-white/10`}>
                  Đăng nhập
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
