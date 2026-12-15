import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/authApi';
import { 
  UserCircleIcon, 
  KeyIcon, 
  DevicePhoneMobileIcon, 
  EnvelopeIcon,
  CameraIcon,
  PhotoIcon,
  ArrowUpTrayIcon,
  TrashIcon,
  SparklesIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { Breadcrumbs } from '../components/common/UIComponents';

const PRESET_AVATARS = [
  {
    id: 'male_1',
    label: 'Nam sinh 1',
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='50' fill='%233b82f6'/><circle cx='50' cy='46' r='22' fill='%23fed7aa'/><path d='M28 36 C28 20 72 20 72 36 C72 26 64 22 50 22 C36 22 28 26 28 36 Z' fill='%23451a03'/><circle cx='42' cy='44' r='3' fill='%231e293b'/><circle cx='58' cy='44' r='3' fill='%231e293b'/><path d='M44 54 Q50 60 56 54' stroke='%23b45309' stroke-width='2.5' fill='none' stroke-linecap='round'/><path d='M24 94 C24 76 35 70 50 70 C65 70 76 76 76 94 Z' fill='%231e40af'/></svg>"
  },
  {
    id: 'female_1',
    label: 'Nữ sinh 1',
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='50' fill='%23f97316'/><path d='M24 40 C22 66 22 75 32 75 C32 60 32 40 32 40' fill='%237c2d12'/><path d='M76 40 C78 66 78 75 68 75 C68 60 68 40 68 40' fill='%237c2d12'/><circle cx='50' cy='46' r='22' fill='%23fed7aa'/><path d='M26 38 C26 18 74 18 74 38 C65 24 35 24 26 38 Z' fill='%237c2d12'/><circle cx='42' cy='44' r='3' fill='%231e293b'/><circle cx='58' cy='44' r='3' fill='%231e293b'/><circle cx='38' cy='50' r='3' fill='%23fda4af' opacity='0.6'/><circle cx='62' cy='50' r='3' fill='%23fda4af' opacity='0.6'/><path d='M44 54 Q50 60 56 54' stroke='%23b45309' stroke-width='2.5' fill='none' stroke-linecap='round'/><path d='M24 94 C24 76 35 70 50 70 C65 70 76 76 76 94 Z' fill='%23c2410c'/></svg>"
  },
  {
    id: 'scholar_glasses',
    label: 'Sinh viên kính',
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='50' fill='%2310b981'/><circle cx='50' cy='46' r='22' fill='%23fed7aa'/><path d='M28 34 C28 20 72 20 72 34 C64 24 36 24 28 34 Z' fill='%231e293b'/><circle cx='41' cy='44' r='7' stroke='%230f172a' stroke-width='2.5' fill='none'/><circle cx='59' cy='44' r='7' stroke='%230f172a' stroke-width='2.5' fill='none'/><line x1='48' y1='44' x2='52' y2='44' stroke='%230f172a' stroke-width='2'/><circle cx='41' cy='44' r='2.5' fill='%230f172a'/><circle cx='59' cy='44' r='2.5' fill='%230f172a'/><path d='M45 56 Q50 60 55 56' stroke='%23b45309' stroke-width='2' fill='none' stroke-linecap='round'/><path d='M24 94 C24 76 35 70 50 70 C65 70 76 76 76 94 Z' fill='%23065f46'/></svg>"
  },
  {
    id: 'female_purple',
    label: 'Nữ sinh 2',
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='50' fill='%238b5cf6'/><circle cx='50' cy='46' r='22' fill='%23ffedd5'/><path d='M26 44 C26 22 74 22 74 44 C74 44 76 56 68 56 C68 34 32 34 32 56 C24 56 26 44 26 44 Z' fill='%23374151'/><circle cx='42' cy='44' r='3' fill='%231e293b'/><circle cx='58' cy='44' r='3' fill='%231e293b'/><path d='M44 54 Q50 60 56 54' stroke='%23c2410c' stroke-width='2.5' fill='none' stroke-linecap='round'/><path d='M24 94 C24 76 35 70 50 70 C65 70 76 76 76 94 Z' fill='%235b21b6'/></svg>"
  },
  {
    id: 'coder_headphone',
    label: 'Lập trình viên',
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='50' fill='%236366f1'/><circle cx='50' cy='46' r='22' fill='%23fed7aa'/><path d='M28 36 C28 20 72 20 72 36 Z' fill='%230f172a'/><circle cx='42' cy='44' r='3' fill='%231e293b'/><circle cx='58' cy='44' r='3' fill='%231e293b'/><path d='M44 54 Q50 60 56 54' stroke='%23b45309' stroke-width='2.5' fill='none' stroke-linecap='round'/><path d='M25 46 A 25 25 0 0 1 75 46' stroke='%23f97316' stroke-width='4' fill='none'/><rect x='22' y='40' width='8' height='14' rx='4' fill='%23ea580c'/><rect x='70' y='40' width='8' height='14' rx='4' fill='%23ea580c'/><path d='M24 94 C24 76 35 70 50 70 C65 70 76 76 76 94 Z' fill='%233730a3'/></svg>"
  },
  {
    id: 'ai_bot',
    label: 'Robot AI',
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='50' fill='%2306b6d4'/><line x1='50' y1='20' x2='50' y2='30' stroke='%23e0f2fe' stroke-width='3'/><circle cx='50' cy='18' r='4' fill='%2338bdf8'/><rect x='28' y='30' width='44' height='36' rx='10' fill='%23f0f9ff' stroke='%23bae6fd' stroke-width='2'/><rect x='34' y='38' width='32' height='18' rx='5' fill='%230f172a'/><circle cx='42' cy='47' r='3.5' fill='%2338bdf8'/><circle cx='58' cy='47' r='3.5' fill='%2338bdf8'/><rect x='44' y='60' width='12' height='2' rx='1' fill='%230284c7'/><path d='M24 94 C24 78 35 74 50 74 C65 74 76 78 76 94 Z' fill='%230284c7'/></svg>"
  }
];

export default function Settings() {
  const { user, refreshUser } = useAuth();
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    full_name: '',
    phone_number: '',
    contact_email: '',
    email: '',
    password: '',
    confirm_password: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState(null);
  
  // Avatar UI states
  const [previewUrl, setPreviewUrl] = useState(null);
  const [showPresets, setShowPresets] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [customUrl, setCustomUrl] = useState('');

  // Password validation states
  const [validations, setValidations] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false
  });

  useEffect(() => {
    if (user) {
      setFormData({
        full_name: user.full_name || '',
        phone_number: user.phone_number || '',
        contact_email: user.contact_email || '',
        email: user.email || '',
        password: '',
        confirm_password: ''
      });
      setPreviewUrl(user.avatar_url || null);
    }
  }, [user]);

  useEffect(() => {
    const p = formData.password;
    if (!p) {
      setValidations({ length: false, uppercase: false, lowercase: false, number: false, special: false });
      return;
    }
    setValidations({
      length: p.length >= 8,
      uppercase: /[A-Z]/.test(p),
      lowercase: /[a-z]/.test(p),
      number: /\d/.test(p),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(p)
    });
  }, [formData.password]);

  const isPasswordValid = !formData.password || Object.values(validations).every(Boolean);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Vui lòng chọn file hình ảnh hợp lệ (JPG, PNG, WEBP)!' });
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setPreviewUrl(localPreview);
    setUploading(true);
    setMessage(null);

    try {
      await authApi.uploadAvatar(file);
      if (refreshUser) {
        await refreshUser();
      }
      setMessage({ type: 'success', text: 'Đã tải lên và cập nhật ảnh đại diện thành công!' });
      setShowPresets(false);
      setShowUrlInput(false);
    } catch (err) {
      console.error(err);
      setMessage({ 
        type: 'error', 
        text: err.response?.data?.detail || 'Lỗi khi tải ảnh lên máy chủ.' 
      });
      setPreviewUrl(user?.avatar_url || null);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSelectPreset = async (url) => {
    setUploading(true);
    setMessage(null);
    setPreviewUrl(url);

    try {
      await authApi.updateProfile({ avatar_url: url });
      if (refreshUser) {
        await refreshUser();
      }
      setMessage({ type: 'success', text: 'Đã cập nhật ảnh đại diện sang mẫu đã chọn!' });
      setShowPresets(false);
      setShowUrlInput(false);
    } catch (err) {
      console.error(err);
      setMessage({ 
        type: 'error', 
        text: err.response?.data?.detail || 'Lỗi khi cập nhật avatar mẫu.' 
      });
      setPreviewUrl(user?.avatar_url || null);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveUrl = async () => {
    const trimmed = customUrl.trim();
    if (!trimmed) return;

    setUploading(true);
    setMessage(null);
    setPreviewUrl(trimmed);

    try {
      await authApi.updateProfile({ avatar_url: trimmed });
      if (refreshUser) {
        await refreshUser();
      }
      setMessage({ type: 'success', text: 'Đã lưu đường dẫn ảnh đại diện thành công!' });
      setShowUrlInput(false);
      setCustomUrl('');
    } catch (err) {
      console.error(err);
      setMessage({ 
        type: 'error', 
        text: err.response?.data?.detail || 'Lỗi khi lưu link ảnh đại diện.' 
      });
      setPreviewUrl(user?.avatar_url || null);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAvatar = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa ảnh đại diện hiện tại?')) return;

    setUploading(true);
    setMessage(null);

    try {
      await authApi.deleteAvatar();
      setPreviewUrl(null);
      if (refreshUser) {
        await refreshUser();
      }
      setMessage({ type: 'success', text: 'Đã xóa ảnh đại diện thành công!' });
      setShowPresets(false);
      setShowUrlInput(false);
    } catch (err) {
      console.error(err);
      setMessage({ 
        type: 'error', 
        text: err.response?.data?.detail || 'Lỗi khi xóa ảnh đại diện.' 
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    if (formData.password) {
      if (!isPasswordValid) {
        setMessage({ type: 'error', text: 'Mật khẩu mới chưa đáp ứng đủ 5 tiêu chuẩn an toàn!' });
        setLoading(false);
        return;
      }
      if (formData.password !== formData.confirm_password) {
        setMessage({ type: 'error', text: 'Mật khẩu xác nhận không khớp!' });
        setLoading(false);
        return;
      }
    }

    try {
      const updateData = {
        full_name: formData.full_name,
        phone_number: formData.phone_number,
        contact_email: formData.contact_email,
      };
      if (formData.password) {
        updateData.password = formData.password;
      }

      await authApi.updateProfile(updateData);
      setMessage({ type: 'success', text: 'Cập nhật thông tin tài khoản thành công!' });
      setFormData(prev => ({ ...prev, password: '', confirm_password: '' }));
      if (refreshUser) { await refreshUser(); } 
    } catch (err) {
      console.error(err);
      setMessage({ 
        type: 'error', 
        text: err.response?.data?.detail || 'Có lỗi xảy ra khi cập nhật thông tin.' 
      });
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  const currentDisplayAvatar = previewUrl || user?.avatar_url;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20 font-sans">
      <Breadcrumbs
        items={[
          { label: 'Bảng điều khiển', href: '/dashboard' },
          { label: 'Cài đặt tài khoản' },
        ]}
      />

      <div className="card-modern p-6 sm:p-10 bg-white">
        <div className="pb-6 mb-8 border-b border-slate-100">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Cài đặt tài khoản</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Quản lý hồ sơ cá nhân, ảnh đại diện và thiết lập bảo mật
          </p>
        </div>

        {message && (
          <div className={`p-4 rounded-xl mb-6 text-sm flex items-start gap-2.5 ${
            message.type === 'success' 
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' 
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}>
            {message.type === 'success' ? (
              <CheckCircleIcon className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <ExclamationTriangleIcon className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span className="font-medium leading-relaxed">{message.text}</span>
          </div>
        )}

        {/* Profile Card Header with Avatar Management */}
        <div className="p-6 bg-[#F7FAFE] border border-[#E2EAF4] rounded-2xl mb-8">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            {/* Avatar Circle with quick button */}
            <div className="relative group shrink-0">
              <div className="w-20 h-20 rounded-full overflow-hidden border-3 border-white shadow-md bg-primary-100 flex items-center justify-center">
                {currentDisplayAvatar ? (
                  <img 
                    src={currentDisplayAvatar} 
                    alt={user.full_name} 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <span className="text-primary-700 font-bold text-2xl">
                    {(user?.full_name || 'U').split(' ').pop().charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                title="Tải ảnh mới từ máy tính"
                className="absolute -bottom-1 -right-1 p-2 bg-primary-600 hover:bg-primary-700 text-white rounded-full shadow-md border-2 border-white transition-transform active:scale-95 disabled:bg-slate-400 cursor-pointer"
              >
                <CameraIcon className="w-3.5 h-3.5" />
              </button>

              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/png, image/jpeg, image/jpg, image/webp"
                className="hidden"
              />
            </div>

            {/* User Meta Information & Actions */}
            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{user?.full_name}</h2>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">{user?.email}</p>
                </div>
                <div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-50 text-primary-700 border border-primary-200">
                    {user?.role === 'admin' ? 'Quản trị viên' : 'Sinh viên'}
                  </span>
                </div>
              </div>

              {/* Avatar Action Toolbar */}
              <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="btn-primary text-xs py-1.5 px-3"
                >
                  <ArrowUpTrayIcon className="w-3.5 h-3.5 mr-1" />
                  {uploading ? 'Đang xử lý...' : 'Tải ảnh từ máy'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPresets(!showPresets);
                    setShowUrlInput(false);
                  }}
                  className={`btn-secondary text-xs py-1.5 px-3 ${showPresets ? 'border-primary-400 bg-primary-50 text-primary-700' : ''}`}
                >
                  <SparklesIcon className="w-3.5 h-3.5 text-amber-500 mr-1" />
                  {showPresets ? 'Đóng chọn mẫu' : 'Chọn avatar mẫu'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowUrlInput(!showUrlInput);
                    setShowPresets(false);
                  }}
                  className={`btn-secondary text-xs py-1.5 px-3 ${showUrlInput ? 'border-primary-400 bg-primary-50 text-primary-700' : ''}`}
                >
                  <PhotoIcon className="w-3.5 h-3.5 mr-1" />
                  Dán link ảnh
                </button>

                {currentDisplayAvatar && (
                  <button
                    type="button"
                    onClick={handleDeleteAvatar}
                    disabled={uploading}
                    className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Xóa ảnh đại diện"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Preset Avatars Drawer */}
          {showPresets && (
            <div className="mt-6 pt-5 border-t border-[#E2EAF4]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Bộ sưu tập avatar sinh viên
                </span>
                <span className="text-[11px] text-slate-400">Bấm chọn 1 mẫu</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {PRESET_AVATARS.map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.url)}
                    className="p-2 bg-white rounded-xl border border-[#E2EAF4] hover:border-primary-400 hover:shadow-xs transition-all flex flex-col items-center gap-1.5 cursor-pointer"
                  >
                    <img src={preset.url} alt={preset.label} className="w-10 h-10 rounded-full" />
                    <span className="text-[11px] font-semibold text-slate-600 truncate w-full text-center">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Custom URL Input Drawer */}
          {showUrlInput && (
            <div className="mt-5 pt-4 border-t border-[#E2EAF4] flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                placeholder="Dán liên kết ảnh trực tiếp (https://...)"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                className="input-field text-xs flex-1"
              />
              <button
                type="button"
                onClick={handleSaveUrl}
                disabled={!customUrl.trim() || uploading}
                className="btn-primary text-xs py-2 px-4 shrink-0"
              >
                Lưu liên kết
              </button>
            </div>
          )}
        </div>

        {/* User Information Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Thông tin cá nhân
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tên đăng nhập (Username)
              </label>
              <input
                type="text"
                disabled
                value={formData.email}
                className="input-field bg-slate-50 text-slate-500 cursor-not-allowed text-sm"
              />
              <p className="text-[11px] text-slate-400 mt-1">Tên đăng nhập không thể thay đổi để đảm bảo an toàn tài khoản.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Họ và Tên
              </label>
              <div className="relative">
                <UserCircleIcon className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={formData.full_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                  className="input-field pl-10 text-sm"
                  placeholder="Nhập họ và tên"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Email liên hệ
                </label>
                <div className="relative">
                  <EnvelopeIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={formData.contact_email}
                    onChange={(e) => setFormData(prev => ({ ...prev, contact_email: e.target.value }))}
                    className="input-field pl-10 text-sm"
                    placeholder="name@gmail.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Số điện thoại
                </label>
                <div className="relative">
                  <DevicePhoneMobileIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    value={formData.phone_number}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone_number: e.target.value }))}
                    className="input-field pl-10 text-sm"
                    placeholder="0987654321"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Change Password Group */}
          <div className="pt-6 border-t border-slate-100 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Đổi mật khẩu (Bỏ trống nếu không muốn đổi)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Mật khẩu mới
                </label>
                <div className="relative">
                  <KeyIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                    className="input-field pl-10 text-sm"
                    placeholder="Mật khẩu mới ít nhất 8 ký tự"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Xác nhận mật khẩu mới
                </label>
                <div className="relative">
                  <KeyIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    value={formData.confirm_password}
                    onChange={(e) => setFormData(prev => ({ ...prev, confirm_password: e.target.value }))}
                    className="input-field pl-10 text-sm"
                    placeholder="Nhập lại mật khẩu mới"
                  />
                </div>
              </div>
            </div>

            {formData.password && (
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1 text-xs text-slate-600">
                <p className="font-semibold text-slate-700 mb-1">Yêu cầu bảo mật mật khẩu mới:</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <span className={`flex items-center gap-1.5 ${validations.length ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                    <CheckCircleIcon className="w-4 h-4" /> Ít nhất 8 ký tự
                  </span>
                  <span className={`flex items-center gap-1.5 ${validations.uppercase ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                    <CheckCircleIcon className="w-4 h-4" /> Có chữ hoa
                  </span>
                  <span className={`flex items-center gap-1.5 ${validations.lowercase ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                    <CheckCircleIcon className="w-4 h-4" /> Có chữ thường
                  </span>
                  <span className={`flex items-center gap-1.5 ${validations.number ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                    <CheckCircleIcon className="w-4 h-4" /> Có chữ số
                  </span>
                  <span className={`flex items-center gap-1.5 ${validations.special ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                    <CheckCircleIcon className="w-4 h-4" /> Ký tự đặc biệt (!@#$)
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={loading || (formData.password && (!isPasswordValid || formData.password !== formData.confirm_password))}
              className="btn-primary text-sm px-6 py-2.5 disabled:opacity-50"
            >
              {loading ? 'Đang lưu thay đổi...' : 'Lưu thông tin tài khoản'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
