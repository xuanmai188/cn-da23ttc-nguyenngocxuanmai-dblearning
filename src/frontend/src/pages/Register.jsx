import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { GoogleLogin } from '@react-oauth/google';
import { AcademicCapIcon, CheckCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

export default function Register() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirm_password: '',
    full_name: '',
    contact_email: '',
    phone_number: ''
  });
  const [error, setError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ contact_email: '', phone_number: '' });
  const [isLoading, setIsLoading] = useState(false);
  
  // Password validation states
  const [validations, setValidations] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false
  });

  const { register, loginWithGoogle } = useAuth();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const p = formData.password;
    setValidations({
      length: p.length >= 8,
      uppercase: /[A-Z]/.test(p),
      lowercase: /[a-z]/.test(p),
      number: /\d/.test(p),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(p)
    });
  }, [formData.password]);

  // Tự động kiểm tra khớp mật khẩu khi một trong hai trường thay đổi
  useEffect(() => {
    if (formData.confirm_password) {
      if (formData.password !== formData.confirm_password) {
        setConfirmPasswordError('Mật khẩu nhập lại không khớp');
      } else {
        setConfirmPasswordError('');
      }
    } else {
      setConfirmPasswordError('');
    }
  }, [formData.password, formData.confirm_password]);

  const isPasswordValid = Object.values(validations).every(Boolean);
  const isPasswordsMatch = Boolean(
    formData.password &&
    formData.confirm_password &&
    formData.password === formData.confirm_password
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (name === 'contact_email') {
      const emailRegex = /^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/;
      if (value && !emailRegex.test(value)) {
        setFieldErrors(prev => ({ ...prev, contact_email: 'Email không hợp lệ (Ví dụ: name@gmail.com)' }));
      } else {
        setFieldErrors(prev => ({ ...prev, contact_email: '' }));
      }
    }
    
    if (name === 'phone_number') {
      const phoneRegex = /^(0|\+84)[3|5|7|8|9][0-9]{8}$/;
      if (value && !phoneRegex.test(value)) {
        setFieldErrors(prev => ({ ...prev, phone_number: 'Phải gồm 10 số và bắt đầu bằng đầu số VN hợp lệ' }));
      } else {
        setFieldErrors(prev => ({ ...prev, phone_number: '' }));
      }
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setIsGoogleLoading(true);
      setError('');
      const loggedInUser = await loginWithGoogle(credentialResponse.credential);
      if (loggedInUser?.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      console.error('Lỗi đăng ký Google:', err);
      setError(err?.response?.data?.detail || 'Đăng ký/Đăng nhập bằng Google thất bại. Vui lòng thử lại.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError('Không thể kết nối với dịch vụ Google. Vui lòng thử lại.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.full_name || !formData.email || !formData.contact_email || !formData.phone_number || !formData.password) {
      setError('Vui lòng điền đầy đủ các thông tin bắt buộc (*)');
      return;
    }

    if (!isPasswordValid) {
      setError('Vui lòng nhập mật khẩu đáp ứng đủ các yêu cầu bảo mật.');
      return;
    }

    if (!formData.confirm_password) {
      setError('Vui lòng nhập lại mật khẩu xác nhận.');
      setConfirmPasswordError('Vui lòng nhập lại mật khẩu');
      return;
    }

    // Chặn triệt để khi mật khẩu không khớp
    if (formData.password !== formData.confirm_password) {
      setError('Mật khẩu nhập lại không khớp. Vui lòng kiểm tra lại.');
      setConfirmPasswordError('Mật khẩu nhập lại không khớp');
      return;
    }
    
    // Validate email
    const emailRegex = /^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/;
    if (!emailRegex.test(formData.contact_email)) {
      setError('Email liên hệ không hợp lệ. Vui lòng kiểm tra lại.');
      return;
    }

    // Validate phone (10 digits)
    const phoneRegex = /^(0|\+84)[3|5|7|8|9][0-9]{8}$/;
    if (!phoneRegex.test(formData.phone_number)) {
      setError('Số điện thoại không hợp lệ. Phải gồm 10 chữ số và bắt đầu hợp lệ ở VN.');
      return;
    }

    setError('');
    setIsLoading(true);
    
    try {
      // Chỉ gửi các trường cần thiết lên backend (không gửi confirm_password)
      const payload = {
        email: formData.email,
        password: formData.password,
        full_name: formData.full_name,
        contact_email: formData.contact_email,
        phone_number: formData.phone_number
      };
      await register(payload);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.detail || 'Đăng ký thất bại. Tên đăng nhập có thể đã tồn tại.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7FAFE] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      {/* Background Soft Blobs */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary-100/50 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-sky-100/60 blur-3xl" />

      <div className="sm:mx-auto sm:w-full sm:max-w-xl relative z-10 px-4">
        {/* Brand Header */}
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
            Đăng ký tài khoản học tập
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Khám phá lộ trình học tập cá nhân hóa môn Cơ sở dữ liệu ngay hôm nay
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

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Họ và Tên <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  name="full_name"
                  required
                  className="w-full px-3.5 py-2.5 border border-[#E2EAF4] rounded-xl text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-primary-100 focus:border-primary-500 transition-all outline-none text-sm"
                  placeholder="Nguyễn Văn A"
                  value={formData.full_name}
                  onChange={handleChange}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Tên đăng nhập <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  name="email"
                  required
                  className="w-full px-3.5 py-2.5 border border-[#E2EAF4] rounded-xl text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-primary-100 focus:border-primary-500 transition-all outline-none text-sm"
                  placeholder="Nhập tên đăng nhập"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Email liên hệ <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  name="contact_email"
                  required
                  className={`w-full px-3.5 py-2.5 border rounded-xl outline-none transition-all text-sm ${
                    fieldErrors.contact_email 
                      ? 'border-rose-300 focus:ring-2 focus:ring-rose-100 focus:border-rose-500' 
                      : 'border-[#E2EAF4] focus:ring-2 focus:ring-primary-100 focus:border-primary-500'
                  }`}
                  placeholder="name@gmail.com"
                  value={formData.contact_email}
                  onChange={handleChange}
                />
                {fieldErrors.contact_email && <p className="text-rose-600 text-xs mt-1">{fieldErrors.contact_email}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Số điện thoại <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  name="phone_number"
                  required
                  className={`w-full px-3.5 py-2.5 border rounded-xl outline-none transition-all text-sm ${
                    fieldErrors.phone_number 
                      ? 'border-rose-300 focus:ring-2 focus:ring-rose-100 focus:border-rose-500' 
                      : 'border-[#E2EAF4] focus:ring-2 focus:ring-primary-100 focus:border-primary-500'
                  }`}
                  placeholder="0987654321"
                  value={formData.phone_number}
                  onChange={handleChange}
                />
                {fieldErrors.phone_number && <p className="text-rose-600 text-xs mt-1">{fieldErrors.phone_number}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Mật khẩu <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  name="password"
                  required
                  className="w-full px-3.5 py-2.5 border border-[#E2EAF4] rounded-xl text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-primary-100 focus:border-primary-500 transition-all outline-none text-sm"
                  placeholder="Mật khẩu ít nhất 8 ký tự"
                  value={formData.password}
                  onChange={handleChange}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Nhập lại mật khẩu <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  name="confirm_password"
                  required
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-900 placeholder-slate-400 outline-none transition-all text-sm ${
                    confirmPasswordError 
                      ? 'border-rose-300 focus:ring-2 focus:ring-rose-100 focus:border-rose-500' 
                      : 'border-[#E2EAF4] focus:ring-2 focus:ring-primary-100 focus:border-primary-500'
                  }`}
                  placeholder="Nhập lại mật khẩu"
                  value={formData.confirm_password}
                  onChange={handleChange}
                />
                {confirmPasswordError && (
                  <p className="text-rose-600 text-xs mt-1">{confirmPasswordError}</p>
                )}
              </div>
            </div>

            {/* Password Validation Checklist */}
            {formData.password && (
              <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5 text-xs text-slate-600">
                <p className="font-semibold text-slate-700 mb-1">Tiêu chuẩn bảo mật mật khẩu:</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <span className={`flex items-center gap-1.5 ${validations.length ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                    <CheckCircleIcon className="w-4 h-4" /> Ít nhất 8 ký tự
                  </span>
                  <span className={`flex items-center gap-1.5 ${validations.uppercase ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                    <CheckCircleIcon className="w-4 h-4" /> Chứa chữ hoa
                  </span>
                  <span className={`flex items-center gap-1.5 ${validations.lowercase ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                    <CheckCircleIcon className="w-4 h-4" /> Chứa chữ thường
                  </span>
                  <span className={`flex items-center gap-1.5 ${validations.number ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                    <CheckCircleIcon className="w-4 h-4" /> Chứa chữ số
                  </span>
                  <span className={`flex items-center gap-1.5 ${validations.special ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                    <CheckCircleIcon className="w-4 h-4" /> Ký tự đặc biệt (!@#$)
                  </span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={
                isLoading ||
                !isPasswordValid ||
                !isPasswordsMatch ||
                Boolean(confirmPasswordError) ||
                Boolean(fieldErrors.contact_email) ||
                Boolean(fieldErrors.phone_number)
              }
              className="w-full bg-primary-600 hover:bg-primary-700 text-white py-3 rounded-xl font-semibold transition-all duration-200 shadow-md shadow-primary-600/20 hover:shadow-lg hover:-translate-y-0.5 focus:ring-4 focus:ring-primary-100 disabled:opacity-50 disabled:transform-none disabled:cursor-not-allowed flex justify-center mt-4 text-sm cursor-pointer"
            >
              {isLoading ? 'Đang xử lý...' : 'Đăng ký ngay'}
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
            {isGoogleLoading ? (
              <div className="flex items-center space-x-2 text-primary-600 font-semibold text-sm py-2">
                <div className="w-4 h-4 border-2 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
                <span>Đang xử lý đăng ký với Google...</span>
              </div>
            ) : (
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                useOneTap={false}
                theme="outline"
                size="large"
                width="384"
                text="signup_with"
                shape="rectangular"
                locale="vi"
              />
            )}
          </div>

          <p className="mt-6 text-center text-sm text-slate-600">
            Đã có tài khoản?{' '}
            <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700 transition-colors">
              Đăng nhập ngay
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
