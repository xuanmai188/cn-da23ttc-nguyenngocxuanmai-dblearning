import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { motion } from 'framer-motion';
import { CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/solid';
import { EyeIcon, EyeSlashIcon, AcademicCapIcon, ArrowLeftIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Password validation states
  const [validations, setValidations] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false
  });

  useEffect(() => {
    setValidations({
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    });
  }, [password]);

  const isPasswordValid = Object.values(validations).every(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      setError('Liên kết không hợp lệ hoặc đã thiếu mã xác thực (Token).');
      return;
    }
    
    if (!isPasswordValid) {
      setError('Vui lòng nhập mật khẩu đáp ứng đủ các yêu cầu bảo mật.');
      return;
    }
    
    if (password !== confirmPassword) {
      setError('Mật khẩu nhập lại không khớp. Vui lòng kiểm tra lại.');
      return;
    }

    setError('');
    setIsLoading(true);
    
    try {
      const response = await authApi.resetPassword(token, password);
      setMessage(response.message || 'Mật khẩu của bạn đã được cập nhật thành công!');
      setIsSuccess(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError(err.response?.data?.detail || 'Có lỗi xảy ra, mã xác thực có thể đã hết hạn hoặc đã được sử dụng.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!token && !isSuccess) {
    return (
      <div className="min-h-screen bg-[#F7FAFE] flex items-center justify-center p-4 font-sans">
        <div className="bg-white p-8 rounded-2xl shadow-xl border border-[#E2EAF4] text-center max-w-sm w-full">
          <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <XCircleIcon className="w-10 h-10" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">Liên kết không hợp lệ</h2>
          <p className="text-slate-500 text-sm mb-6 leading-relaxed">
            Không tìm thấy mã xác thực khôi phục (Token) trong đường dẫn của bạn hoặc liên kết đã hết hạn.
          </p>
          <Link to="/forgot-password" className="btn-primary w-full text-center">
            Yêu cầu liên kết mới
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7FAFE] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-primary-100/50 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-sky-100/60 blur-3xl" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        {/* Brand */}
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
            Tạo mật khẩu mới
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Vui lòng nhập mật khẩu mới an toàn cho tài khoản của bạn
          </p>
        </div>

        {/* Card */}
        <motion.div 
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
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

          {isSuccess ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-4"
            >
              <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircleIcon className="w-9 h-9" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Thành công!</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {message}
              </p>
              <p className="text-xs text-slate-400">
                Đang tự động chuyển hướng đến trang đăng nhập trong giây lát...
              </p>
              <div className="pt-2">
                <Link to="/login" className="btn-primary w-full text-center">
                  Đăng nhập ngay
                </Link>
              </div>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Mật khẩu mới
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    className="w-full px-3.5 py-2.5 border border-[#E2EAF4] rounded-xl text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-primary-100 focus:border-primary-500 transition-all outline-none pr-10 text-sm"
                    placeholder="Mật khẩu ít nhất 8 ký tự"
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

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Xác nhận mật khẩu mới
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    className="w-full px-3.5 py-2.5 border border-[#E2EAF4] rounded-xl text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-primary-100 focus:border-primary-500 transition-all outline-none pr-10 text-sm"
                    placeholder="Nhập lại mật khẩu mới"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              {/* Password criteria */}
              {password && (
                <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5 text-xs text-slate-600">
                  <p className="font-semibold text-slate-700 mb-1">Tiêu chuẩn mật khẩu an toàn:</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <span className={`flex items-center gap-1.5 ${validations.length ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                      <CheckCircleIcon className="w-4 h-4" /> Ít nhất 8 ký tự
                    </span>
                    <span className={`flex items-center gap-1.5 ${validations.uppercase ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                      <CheckCircleIcon className="w-4 h-4" /> Chữ in hoa
                    </span>
                    <span className={`flex items-center gap-1.5 ${validations.lowercase ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                      <CheckCircleIcon className="w-4 h-4" /> Chữ in thường
                    </span>
                    <span className={`flex items-center gap-1.5 ${validations.number ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                      <CheckCircleIcon className="w-4 h-4" /> Chữ số
                    </span>
                    <span className={`flex items-center gap-1.5 ${validations.special ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                      <CheckCircleIcon className="w-4 h-4" /> Ký tự đặc biệt
                    </span>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading || !isPasswordValid || password !== confirmPassword}
                className="w-full bg-primary-600 hover:bg-primary-700 text-white py-3 rounded-xl font-semibold transition-all duration-200 shadow-md shadow-primary-600/20 hover:shadow-lg hover:-translate-y-0.5 focus:ring-4 focus:ring-primary-100 disabled:opacity-50 disabled:transform-none disabled:cursor-not-allowed flex justify-center mt-3 text-sm cursor-pointer"
              >
                {isLoading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
              </button>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-primary-600 transition-colors"
                >
                  <ArrowLeftIcon className="w-3.5 h-3.5 mr-1" />
                  Hủy và quay lại đăng nhập
                </Link>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
}
