import { useState, useEffect } from 'react';
import { XMarkIcon, EnvelopeIcon, PhoneIcon, CalendarIcon, ClockIcon, BookOpenIcon, CheckBadgeIcon, ChartBarIcon, PencilIcon, LockClosedIcon, LockOpenIcon, KeyIcon, TrashIcon, ShieldExclamationIcon } from '@heroicons/react/24/outline';
import { adminApi } from '../../../api/adminApi';

export default function UserDetailPanel({ user, onClose, onEdit, onDelete, onToggleActive }) {
  const [activeTab, setActiveTab] = useState('info');
  const [details, setDetails] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchDetailData = async () => {
      setLoading(true);
      try {
        const [detailData, historyData] = await Promise.all([
          adminApi.getUserDetails(user.id),
          adminApi.getUserHistory(user.id)
        ]);
        setDetails(detailData);
        setHistory(historyData.history);
      } catch (err) {
        console.error("Error fetching user details", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetailData();
  }, [user]);

  const handleToggleBlock = async () => {
    if (onToggleActive) {
      onToggleActive(details || user);
      return;
    }
    if (!window.confirm(`Bạn có chắc muốn ${details?.is_active ? 'khóa' : 'mở khóa'} tài khoản này?`)) return;
    try {
      await adminApi.toggleUserStatus(user.id);
      alert('Thao tác thành công! Vui lòng tải lại trang hoặc tắt bảng chi tiết.');
      onClose(); // Close panel so user can refresh table, or better just close it.
    } catch (err) {
      alert('Lỗi: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleDeleteUser = async () => {
    if (onDelete) {
      onDelete(details || user);
      return;
    }
    if (!window.confirm(`CẢNH BÁO: Bạn có chắc muốn XÓA VĨNH VIỄN tài khoản "${details?.full_name || user.full_name}" khỏi hệ thống?\nThao tác này không thể hoàn tác!`)) return;
    try {
      await adminApi.deleteUser(user.id);
      alert('Đã xóa tài khoản thành công!');
      onClose();
    } catch (err) {
      alert('Lỗi: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleResetPassword = async () => {
    if (!window.confirm('Mật khẩu sẽ được đặt lại thành 123456. Bạn có chắc không?')) return;
    try {
      await adminApi.resetUserPassword(user.id);
      alert('Đã đặt lại mật khẩu thành công!');
    } catch (err) {
      alert('Lỗi: ' + (err.response?.data?.detail || err.message));
    }
  };

  if (!user) return null;

  return (
    <div className="w-full bg-white shadow-sm border border-slate-200 rounded-xl flex flex-col h-[calc(100vh-120px)] sticky top-6">
      
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <h2 className="text-lg font-bold text-slate-900">Thông tin người dùng</h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors">
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {/* User Profile Summary */}
            <div className="px-5 py-5 border-b border-slate-100">
              <div className="flex items-center gap-4">
                {(details?.avatar_url || user?.avatar_url) ? (
                  <img 
                    src={details?.avatar_url || user?.avatar_url} 
                    alt={details.full_name} 
                    className="w-16 h-16 rounded-full object-cover border-2 border-slate-100 shadow-sm shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xl font-bold shrink-0">
                    {(details?.full_name || '').split(' ').pop().charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{details?.full_name}</h3>
                  <div className="mt-1 flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                      details?.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${details?.is_active ? 'bg-green-500' : 'bg-red-500'}`}></span>
                      {details?.is_active ? 'Hoạt động' : 'Tạm khóa'}
                    </span>
                    <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                      {details?.role === 'admin' ? 'Quản trị viên' : 'Sinh viên'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="px-5 border-b border-slate-200">
              <div className="flex gap-6 -mb-px">
                {['info', 'progress', 'history'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`py-3 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === tab 
                        ? 'border-blue-600 text-blue-600' 
                        : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {tab === 'info' ? 'Thông tin' : tab === 'progress' ? 'Tiến độ học tập' : 'Lịch sử'}
                  </button>
                ))}
              </div>
            </div>

            {/* Tab Content */}
            <div className="px-5 py-5">
              
              {/* INFO TAB */}
              {activeTab === 'info' && (
                <div className="space-y-4">
                  {/* Cảnh báo tài khoản bị khóa & lý do minh bạch */}
                  {!details?.is_active && (
                    <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-red-700 font-bold text-xs uppercase tracking-wide">
                        <ShieldExclamationIcon className="w-4 h-4 text-red-600" />
                        Tài khoản đang bị tạm khóa
                      </div>
                      <div className="text-xs text-red-800 bg-white/80 p-2.5 rounded-lg border border-red-100 leading-relaxed">
                        <span className="font-semibold text-slate-700">Lý do: </span>
                        {details?.lock_reason || 'Vi phạm tiêu chuẩn học vụ'}
                      </div>
                      {details?.locked_at && (
                        <div className="text-[11px] text-red-600/80">
                          Khóa lúc: {new Date(details.locked_at + 'Z').toLocaleString('vi-VN')}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tên đăng nhập & Email liên hệ hiển thị toàn chiều rộng để không bị đụng nhau */}
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <EnvelopeIcon className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-500 font-medium">Tên đăng nhập (Email hệ thống)</p>
                        <p className="text-sm font-semibold text-slate-900 break-all select-all leading-snug">{details?.email}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <EnvelopeIcon className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-500 font-medium">Email liên hệ</p>
                        <p className="text-sm font-semibold text-slate-900 break-all select-all leading-snug">
                          {details?.contact_email || <span className="text-slate-400 italic font-normal">Chưa cập nhật</span>}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Các thông tin ngắn hơn chia thành 2 cột cân đối */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="flex items-center gap-2.5 p-2.5 bg-slate-50/70 rounded-lg border border-slate-100">
                      <PhoneIcon className="w-4 h-4 text-slate-400 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] text-slate-500 font-medium">Số điện thoại</p>
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {details?.phone_number || <span className="text-slate-400 italic font-normal">Chưa cập nhật</span>}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 p-2.5 bg-slate-50/70 rounded-lg border border-slate-100">
                      <CalendarIcon className="w-4 h-4 text-slate-400 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] text-slate-500 font-medium">Ngày đăng ký</p>
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {details?.created_at ? new Date(details?.created_at + 'Z').toLocaleDateString('vi-VN') : '—'}
                        </p>
                      </div>
                    </div>

                    <div className="col-span-2 flex items-center gap-2.5 p-2.5 bg-slate-50/70 rounded-lg border border-slate-100">
                      <ClockIcon className="w-4 h-4 text-slate-400 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] text-slate-500 font-medium">Hoạt động cuối</p>
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {details?.last_activity_at || 'Chưa có hoạt động'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {details?.role === 'student' && (
                    <div className="mt-8">
                      <h4 className="text-sm font-bold text-slate-900 mb-4">Thống kê nhanh</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                          <BookOpenIcon className="w-6 h-6 text-blue-600 mb-2" />
                          <div className="text-xl font-bold text-slate-900 leading-none mb-1">{details?.stats?.completed_lessons}</div>
                          <div className="text-[11px] text-slate-500 font-medium">Bài học đã hoàn thành</div>
                        </div>
                        <div className="bg-green-50/50 p-4 rounded-xl border border-green-100">
                          <CheckBadgeIcon className="w-6 h-6 text-green-600 mb-2" />
                          <div className="text-xl font-bold text-slate-900 leading-none mb-1">{details?.stats?.taken_quizzes}</div>
                          <div className="text-[11px] text-slate-500 font-medium">Quiz đã làm</div>
                        </div>
                        <div className="bg-purple-50/50 p-4 rounded-xl border border-purple-100">
                          <ChartBarIcon className="w-6 h-6 text-purple-600 mb-2" />
                          <div className="text-xl font-bold text-slate-900 leading-none mb-1">{details?.stats?.avg_score}</div>
                          <div className="text-[11px] text-slate-500 font-medium">Điểm trung bình</div>
                        </div>
                        <div className="bg-orange-50/50 p-4 rounded-xl border border-orange-100">
                          <ClockIcon className="w-6 h-6 text-orange-600 mb-2" />
                          <div className="text-xl font-bold text-slate-900 leading-none mb-1">{details?.stats?.total_hours}h</div>
                          <div className="text-[11px] text-slate-500 font-medium">Tổng thời gian học</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* PROGRESS TAB */}
              {activeTab === 'progress' && (
                <div className="text-center py-10">
                  <ChartBarIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500 text-sm">Chi tiết tiến độ học tập (Tính năng đang nâng cấp)</p>
                </div>
              )}

              {/* HISTORY TAB */}
              {activeTab === 'history' && (
                <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
                  {history.length === 0 ? (
                    <p className="text-center text-sm text-slate-500 py-6 relative z-10 bg-white">Không có lịch sử hoạt động</p>
                  ) : (
                    history.map((h, i) => (
                      <div key={h.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                        <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-slate-100 text-slate-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                          {h.target_type === 'quiz' ? <CheckBadgeIcon className="w-4 h-4 text-purple-500" /> : <BookOpenIcon className="w-4 h-4 text-blue-500" />}
                        </div>
                        <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                          <div className="flex items-center justify-between mb-1">
                            <div className="font-bold text-slate-900 text-sm">{h.action}</div>
                            <div className="text-[10px] font-medium text-slate-400">{h.time_ago}</div>
                          </div>
                          <div className="text-xs text-slate-600 truncate">{h.target}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 space-y-2">
          <div className="grid grid-cols-2 gap-3">
            <button 
              onClick={() => onEdit(details || user)}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              <PencilIcon className="w-4 h-4" />
              Chỉnh sửa
            </button>
            <button 
              onClick={handleToggleBlock}
              className={`flex items-center justify-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors ${details?.is_active ? 'bg-amber-600 hover:bg-amber-700' : 'bg-green-600 hover:bg-green-700'}`}
            >
              {details?.is_active ? <LockClosedIcon className="w-4 h-4" /> : <LockOpenIcon className="w-4 h-4" />}
              {details?.is_active ? 'Khóa tài khoản' : 'Mở khóa'}
            </button>
          </div>
          <button 
            onClick={handleDeleteUser}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors shadow-sm"
          >
            <TrashIcon className="w-4 h-4" />
            Xóa tài khoản vĩnh viễn
          </button>
        </div>

      </div>
  );
}
