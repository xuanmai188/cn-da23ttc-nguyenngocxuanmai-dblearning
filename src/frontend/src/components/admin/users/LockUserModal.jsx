import { useState, useEffect } from 'react';
import { LockClosedIcon, XMarkIcon, ExclamationTriangleIcon, ShieldExclamationIcon } from '@heroicons/react/24/outline';

const LOCK_CRITERIA = [
  {
    id: 'academic_dishonesty',
    label: 'Gian lận học thuật & kiểm tra',
    description: 'Nộp bài Quiz phi thực tế (< 5s), sử dụng script can thiệp kết quả hoặc gian lận điểm số.',
    defaultNote: 'Phát hiện hành vi làm bài trắc nghiệm có thời gian bất thường hoặc sử dụng công cụ can thiệp kết quả.'
  },
  {
    id: 'security_sharing',
    label: 'Vi phạm bảo mật & Chia sẻ tài khoản',
    description: 'Đăng nhập đồng thời từ nhiều địa chỉ IP/thiết bị bất thường, cho mượn tài khoản làm bài.',
    defaultNote: 'Tài khoản phát sinh nhiều phiên đăng nhập bất thường từ các địa chỉ IP khác nhau trong thời gian ngắn.'
  },
  {
    id: 'profile_violation',
    label: 'Vi phạm chuẩn mực hồ sơ',
    description: 'Ảnh đại diện (avatar) hoặc họ tên có nội dung phản cảm, thô tục, hoặc giả mạo giảng viên/nhà trường.',
    defaultNote: 'Hồ sơ người dùng (ảnh đại diện hoặc họ tên hiển thị) không tuân thủ quy chuẩn văn hóa học đường.'
  },
  {
    id: 'academic_status',
    label: 'Trạng thái học vụ & Đào tạo',
    description: 'Sinh viên đã có quyết định thôi học, rút học phần hoặc không thuộc danh sách môn Cơ sở dữ liệu kỳ này.',
    defaultNote: 'Tài khoản tạm ngừng hoạt động do cập nhật danh sách học vụ học phần Cơ sở dữ liệu học kỳ này.'
  },
  {
    id: 'dormant_account',
    label: 'Tài khoản ngủ đông (> 90 ngày)',
    description: 'Tài khoản không phát sinh bất kỳ hoạt động học tập nào trong suốt một học kỳ.',
    defaultNote: 'Tài khoản không phát sinh hoạt động học tập trong thời gian dài (trên 90 ngày).'
  },
  {
    id: 'other',
    label: 'Lý do khác',
    description: 'Nhập lý do cụ thể theo quyết định của ban quản trị hệ thống.',
    defaultNote: 'Vi phạm quy định sử dụng hệ sinh thái học tập DBLearning.'
  }
];

export default function LockUserModal({ isOpen, user, onClose, onConfirm, loading }) {
  const [selectedCriteria, setSelectedCriteria] = useState(LOCK_CRITERIA[0].id);
  const [customNote, setCustomNote] = useState(LOCK_CRITERIA[0].defaultNote);

  useEffect(() => {
    if (user) {
      setSelectedCriteria(LOCK_CRITERIA[0].id);
      setCustomNote(LOCK_CRITERIA[0].defaultNote);
    }
  }, [user]);

  if (!isOpen || !user) return null;

  const handleCriteriaChange = (criteriaId) => {
    setSelectedCriteria(criteriaId);
    const crit = LOCK_CRITERIA.find(c => c.id === criteriaId);
    if (crit) {
      setCustomNote(crit.defaultNote);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const crit = LOCK_CRITERIA.find(c => c.id === selectedCriteria);
    const fullReason = `${crit?.label}: ${customNote.trim()}`;
    onConfirm(user, fullReason);
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').pop().charAt(0).toUpperCase();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div 
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar alert */}
        <div className="h-2 bg-gradient-to-r from-red-500 via-rose-500 to-amber-500" />

        {/* Modal Header */}
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center shadow-inner flex-shrink-0">
                <ShieldExclamationIcon className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">Khóa tài khoản sinh viên</h2>
                <p className="text-xs text-slate-500 mt-0.5">Thiết lập tiêu chuẩn vi phạm và lý do để minh bạch học vụ</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              disabled={loading}
              className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* User mini badge */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm overflow-hidden flex-shrink-0 border border-blue-200">
              {user.avatar_url ? (
                <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                getInitials(user.full_name)
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-slate-900 text-sm truncate">{user.full_name}</div>
              <div className="text-xs text-slate-500 truncate">{user.email}</div>
            </div>
            <span className="px-2.5 py-1 bg-red-100 text-red-700 rounded-full text-xs font-semibold whitespace-nowrap">
              Sắp bị khóa
            </span>
          </div>

          {/* Tiêu chí vi phạm */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              1. Chọn tiêu chuẩn / nhóm vi phạm <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedCriteria}
              onChange={(e) => handleCriteriaChange(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 shadow-sm"
            >
              {LOCK_CRITERIA.map((crit) => (
                <option key={crit.id} value={crit.id}>
                  {crit.label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-500 italic">
              {LOCK_CRITERIA.find(c => c.id === selectedCriteria)?.description}
            </p>
          </div>

          {/* Chi tiết lý do */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              2. Nội dung ghi chú vi phạm cụ thể <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Nhập bằng chứng hoặc căn cứ vi phạm học vụ..."
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 shadow-sm"
            />
          </div>

          {/* Minh bạch cho học viên */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5">
            <ExclamationTriangleIcon className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-800 leading-relaxed">
              <span className="font-semibold">Tính minh bạch học vụ:</span> Lý do trên sẽ được gửi trực tiếp đến màn hình thông báo của sinh viên khi đăng nhập để họ nắm rõ vi phạm và liên hệ giải trình.
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={loading || !customNote.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 shadow-md shadow-red-500/20 transition-all active:scale-98 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <LockClosedIcon className="w-4 h-4" />
              {loading ? 'Đang khóa...' : 'Xác nhận khóa tài khoản'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
