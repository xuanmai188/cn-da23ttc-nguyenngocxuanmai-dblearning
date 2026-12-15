import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { EyeIcon, EyeSlashIcon, ExclamationTriangleIcon, AcademicCapIcon } from '@heroicons/react/24/outline';
import { GoogleLogin } from '@react-oauth/google';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const { user, login, logout, loading, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  // Nếu đã đăng nhập thì chuyển về trang phù hợp
  useEffect(() => {
    if (!loading && user) {
      if (user.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [user, loading, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    
    try {
      const userData = await login(username.trim(), password);
      // Chặn tài khoản admin không được đăng nhập ở trang học viên
      if (userData?.role === 'admin') {
        logout();
        setError('Tài khoản Quản trị viên không thể đăng nhập tại đây. Vui lòng sử dụng cổng đăng nhập quản trị.');
        return;
      }
      navigate('/dashboard');
    } catch (err) {
      let msg = err.response?.data?.detail || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.';
      if (msg.includes('Email')) {
        msg = msg.replace('Email', 'Tên đăng nhập');
      }
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError('');
    setIsLoading(true);
    try {
      if (!credentialResponse?.credential) {
        throw new Error('Không nhận được mã xác thực từ Google');
      }
      const userData = await loginWithGoogle(credentialResponse.credential);
      if (userData?.role === 'admin') {
        logout();
        setError('Tài khoản Quản trị viên không thể đăng nhập tại đây. Vui lòng sử dụng cổng đăng nhập quản trị.');
        return;
      }
      navigate('/dashboard');
    } catch (err) {
      let msg = err.response?.data?.detail || err.message || 'Đăng nhập Google thất bại. Vui lòng thử lại.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError('Đăng nhập Google không thành công hoặc cửa sổ đăng nhập đã bị đóng.');
  };

  return (
    <div className="min-h-screen bg-[#F7FAFE] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      {/* Background Soft Blobs */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-primary-100/50 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-sky-100/60 blur-3xl" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        {/* Logo Brand */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary-600 to-primary-500 flex items-center justify-center text-white shadow-lg shadow-primary-500/25 group-hover:scale-105 transition-transform">
              <AcademicCapIcon className="w-7 h-7" />
            </div>
            <div className="text-left">
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight block">DB Learning</span>
              <span className="text-xs font-semibold text-primary-600 block -mt-1">Học tập Cơ sở dữ liệu</span>
            </div>
          </Link>
          <h2 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
            Chào mừng bạn trở lại!
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Đăng nhập để tiếp tục lộ trình học tập cá nhân hóa
          </p>
        </div>

        {/* Card */}
        <motion.div 
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white py-8 px-6 shadow-xl shadow-slate-200/50 rounded-2xl border border-[#E2EAF4] sm:px-10"
        >
          {error && (
            <div className="bg-rose-50 text-rose-700 p-3.5 rounded-xl mb-6 text-sm border border-rose-200 flex items-start gap-2.5 shadow-xs">
              <ExclamationTriangleIcon className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed font-medium">
                {error}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Tên đăng nhập
              </label>
              <input
                type="text"
                required
                className="w-full px-3.5 py-2.5 border border-[#E2EAF4] rounded-xl text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-primary-100 focus:border-primary-500 transition-all outline-none text-sm"
                placeholder="Nhập tên đăng nhập của bạn"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-sm font-semibold text-slate-700">
                  Mật khẩu
                </label>
                <Link to="/forgot-password" className="text-xs font-semibold text-primary-600 hover:text-primary-700 transition-colors">
                  Quên mật khẩu?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  className="w-full px-3.5 py-2.5 border border-[#E2EAF4] rounded-xl text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-primary-100 focus:border-primary-500 transition-all outline-none pr-10 text-sm"
                  placeholder="Nhập mật khẩu"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? (
                    <EyeSlashIcon className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <EyeIcon className="h-5 w-5" aria-hidden="true" />
                  )}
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
                  <span>Đang xử lý...</span>
                </>
              ) : (
                'Đăng nhập'
              )}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E2EAF4]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-3 text-slate-400 font-semibold tracking-wider">Hoặc tiếp tục với</span>
            </div>
          </div>

          <div className="flex justify-center w-full">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              shape="rectangular"
              theme="outline"
              size="large"
              width="384"
              text="signin_with"
              locale="vi"
            />
          </div>

          <p className="mt-6 text-center text-sm text-slate-600">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="font-semibold text-primary-600 hover:text-primary-700 transition-colors">
              Đăng ký tài khoản mới
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
