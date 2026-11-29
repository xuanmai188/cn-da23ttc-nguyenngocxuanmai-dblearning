import { useState, useEffect, useCallback } from 'react';
import { LockClosedIcon, ArrowRightOnRectangleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import axios from 'axios';

export default function AccountLockedModal() {
  const [isLocked, setIsLocked] = useState(false);
  const [reason, setReason] = useState('Tài khoản của bạn đã bị quản trị viên khóa khỏi hệ thống.');

  const handleTriggerLock = useCallback((msg) => {
    if (msg) setReason(msg);
    setIsLocked(true);
    document.body.style.overflow = 'hidden';
  }, []);

  const handleLogoutAndRedirect = () => {
    localStorage.removeItem('token');
    document.body.style.overflow = '';
    window.location.href = '/login';
  };

  useEffect(() => {
    // 1. Lắng nghe event khi bất kỳ API nào báo bị khóa
    const onLockedEvent = (e) => {
      handleTriggerLock(e.detail?.message);
    };
    window.addEventListener('account-locked', onLockedEvent);

    // 2. Kiểm tra heartbeat định kỳ mỗi 4 giây nếu người dùng đang đăng nhập
    const checkAccountStatus = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;

      try {
        const res = await axios.get('http://localhost:8000/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data && res.data.is_active === false) {
          handleTriggerLock('Tài khoản của bạn đã bị quản trị viên khóa khỏi hệ thống.');
        }
      } catch (err) {
        const detail = err.response?.data?.detail;
        if (
          detail === 'Tài khoản đã bị khóa' ||
          (typeof detail === 'string' && detail.toLowerCase().includes('tài khoản đã bị khóa'))
        ) {
          handleTriggerLock(detail);
        }
      }
    };

    // Chạy kiểm tra ngay khi mở tab / focus vào tab
    const onFocus = () => {
      checkAccountStatus();
    };
    window.addEventListener('focus', onFocus);

    // Polling định kỳ mỗi 4 giây
    const interval = setInterval(checkAccountStatus, 4000);

    return () => {
      window.removeEventListener('account-locked', onLockedEvent);
      window.removeEventListener('focus', onFocus);
      clearInterval(interval);
    };
  }, [handleTriggerLock]);

  if (!isLocked) return null;

  return (
    <div 
      className="fixed inset-0 z-[999999] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-fade-in"
      style={{ margin: 0 }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-red-100 overflow-hidden text-center p-8 sm:p-10 transform transition-all scale-100 animate-scale-up">
        {/* Glow effect top border */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-red-500 via-rose-500 to-amber-500" />

        {/* Icon cảnh báo khóa */}
        <div className="relative mx-auto w-24 h-24 mb-6">
          <div className="absolute inset-0 rounded-full bg-red-100/60 animate-ping opacity-75" />
          <div className="relative w-24 h-24 rounded-full bg-red-50 border-4 border-red-100 flex items-center justify-center text-red-600 shadow-inner">
            <LockClosedIcon className="w-12 h-12 stroke-[2]" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md">
            <ExclamationTriangleIcon className="w-5 h-5 stroke-[2.5]" />
          </div>
        </div>

        {/* Tiêu đề & nội dung */}
        <span className="inline-block px-3 py-1 bg-red-100 text-red-700 text-xs font-bold uppercase tracking-wider rounded-full mb-3">
          Thông báo bảo mật
        </span>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mb-3">
          Tài khoản đã bị khóa!
        </h2>
        
        <div className="bg-red-50/80 border border-red-200/80 rounded-2xl p-4 mb-5 text-left shadow-inner">
          <div className="text-[11px] font-bold text-red-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></span>
            Căn cứ khóa tài khoản
          </div>
          <p className="text-red-950 text-sm leading-relaxed font-medium select-text break-words">
            {reason}
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 mb-8 text-xs text-slate-500 text-left space-y-1">
          <div className="font-semibold text-slate-700 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            Mọi phiên học & thao tác đã bị vô hiệu hóa
          </div>
          <p className="text-[11px] text-slate-400 pl-3">
            Vui lòng liên hệ ban quản trị hệ thống nếu bạn cần trợ giúp hoặc yêu cầu mở khóa tài khoản.
          </p>
        </div>

        {/* Nút OK thoát ra đăng nhập */}
        <button
          onClick={handleLogoutAndRedirect}
          className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-semibold rounded-xl shadow-lg shadow-red-500/25 transition-all duration-200 active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-red-200"
        >
          <span>OK - Thoát ra trang đăng nhập</span>
          <ArrowRightOnRectangleIcon className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
