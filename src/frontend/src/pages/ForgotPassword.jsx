import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { motion } from 'framer-motion';
import { EnvelopeIcon, CheckCircleIcon, AcademicCapIcon, ArrowLeftIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [debugLink, setDebugLink] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setDebugLink('');
    setIsLoading(true);
    
    try {
      const response = await authApi.forgotPassword(email);
      setMessage(response.message || 'Yêu cầu đặt lại mật khẩu đã được xử lý thành công.');
      if (response.debug_reset_link) {
        setDebugLink(response.debug_reset_link);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Có lỗi xảy ra, vui lòng kiểm tra email và thử lại sau.');
    } finally {
      setIsLoading(false);
    }
  };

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
            Khôi phục mật khẩu
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Nhập email tài khoản để nhận liên kết đặt lại mật khẩu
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

          {message ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircleIcon className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Yêu cầu đã được gửi</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {message}
              </p>

              {debugLink && (
                <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-left text-xs space-y-1 mt-4">
                  <span className="font-bold text-primary-800 block">Liên kết thử nghiệm (Môi trường phát triển):</span>
                  <a href={debugLink} className="text-primary-600 underline break-all font-mono">
                    {debugLink}
                  </a>
                </div>
              )}

              <div className="pt-4">
                <Link
                  to="/login"
                  className="btn-primary w-full text-center"
                >
                  Quay lại đăng nhập
                </Link>
              </div>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Email đăng ký
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <EnvelopeIcon className="w-5 h-5" />
                  </div>
                  <input
                    type="email"
                    required
                    className="w-full pl-10 pr-3.5 py-2.5 border border-[#E2EAF4] rounded-xl text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-primary-100 focus:border-primary-500 transition-all outline-none text-sm"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-primary-600 hover:bg-primary-700 text-white py-3 rounded-xl font-semibold transition-all duration-200 shadow-md shadow-primary-600/20 hover:shadow-lg hover:-translate-y-0.5 focus:ring-4 focus:ring-primary-100 disabled:opacity-60 disabled:transform-none disabled:cursor-not-allowed flex justify-center items-center gap-2 text-sm cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Đang gửi mã...</span>
                  </>
                ) : (
                  'Gửi yêu cầu đặt lại'
                )}
              </button>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-primary-600 transition-colors"
                >
                  <ArrowLeftIcon className="w-3.5 h-3.5 mr-1" />
                  Quay lại đăng nhập
                </Link>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
}
