import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { motion } from 'framer-motion';
import { ShieldCheckIcon, EyeIcon, EyeSlashIcon, LockClosedIcon, AcademicCapIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { user, login, logout, loading } = useAuth();
  const navigate = useNavigate();

  // Nếu đã đăng nhập với vai trò admin thì chuyển thẳng vào dashboard
  useEffect(() => {
    if (!loading && user && user.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [user, loading, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const userData = await login(username.trim(), password);
      if (userData?.role !== 'admin') {
        logout();
        setError('Tài khoản sinh viên không có quyền truy cập cổng Quản trị.');
        return;
      }
      navigate('/admin/dashboard');
    } catch (err) {
      let msg = err.response?.data?.detail || 'Đăng nhập quản trị thất bại. Vui lòng kiểm tra lại thông tin.';
      if (msg.includes('Email')) {
        msg = msg.replace('Email', 'Tên đăng nhập');
      }
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7FAFE] text-slate-800 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      {/* Background Soft Glow */}
      <div className="pointer-events-none absolute -top-32 -right-32 w-96 h-96 bg-primary-100/60 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 w-96 h-96 bg-sky-100/60 rounded-full blur-3xl" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary-700 to-primary-600 flex items-center justify-center text-white shadow-lg shadow-primary-600/25 group-hover:scale-105 transition-transform">
              <AcademicCapIcon className="w-7 h-7" />
            </div>
            <div className="text-left">
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight block">DB Learning</span>
              <span className="text-xs font-semibold text-primary-600 block -mt-1">Cổng Quản Trị Hệ Thống</span>
            </div>
          </Link>
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 border border-primary-200 text-xs font-bold text-primary-700">
            <ShieldCheckIcon className="w-4 h-4 text-primary-600" />
            Dành riêng cho Quản trị viên
          </div>
        </div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white py-8 px-6 shadow-xl shadow-slate-200/50 rounded-2xl border border-[#E2EAF4] sm:px-10"
        >
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3.5 rounded-xl mb-6 text-sm flex items-start gap-2.5 shadow-xs">
              <LockClosedIcon className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <span className="leading-relaxed font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Tên đăng nhập quản trị
              </label>
              <input
                type="text"
                required
                className="w-full px-3.5 py-2.5 border border-[#E2EAF4] rounded-xl text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-primary-100 focus:border-primary-500 transition-all outline-none text-sm"
                placeholder="admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Mật khẩu quản trị
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  className="w-full px-3.5 py-2.5 border border-[#E2EAF4] rounded-xl text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-primary-100 focus:border-primary-500 transition-all outline-none pr-10 text-sm"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white py-3 rounded-xl font-semibold transition-all duration-200 shadow-md shadow-primary-600/20 hover:shadow-lg hover:-translate-y-0.5 focus:ring-4 focus:ring-primary-100 disabled:opacity-60 disabled:transform-none disabled:cursor-not-allowed flex justify-center items-center gap-2 cursor-pointer text-sm"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Đang xác thực bảo mật...</span>
                </>
              ) : (
                'Đăng nhập Quản trị'
              )}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#E2EAF4] text-center">
            <Link
              to="/login"
              className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-primary-600 transition-colors"
            >
              <ArrowLeftIcon className="w-3.5 h-3.5 mr-1" />
              Chuyển sang Cổng Sinh viên
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
