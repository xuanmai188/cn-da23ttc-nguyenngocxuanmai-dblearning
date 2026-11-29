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
  CheckCircleIcon
} from '@heroicons/react/24/outline';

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

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        full_name: user.full_name || '',
        phone_number: user.phone_number || '',
        contact_email: user.contact_email || user.email || '',
        email: user.email || ''
      }));
      setPreviewUrl(null);
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Upload file avatar trực tiếp từ máy
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Kích thước ảnh đại diện tối đa là 5MB!' });
      return;
    }

    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Vui lòng chọn file hình ảnh (JPG, PNG, WEBP, GIF)!' });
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
      setPreviewUrl(null);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Chọn avatar mẫu có sẵn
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
      setPreviewUrl(null);
    } finally {
      setUploading(false);
    }
  };

  // Lưu link URL ảnh bên ngoài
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
      setPreviewUrl(null);
    } finally {
      setUploading(false);
    }
  };

  // Xóa ảnh đại diện (trở về chữ cái mặc định)
  const handleDeleteAvatar = async () => {
    if (!window.confirm('Bạn có chắc muốn xóa ảnh đại diện và quay về chữ cái mặc định?')) return;

    setUploading(true);
    setMessage(null);

    try {
      await authApi.deleteAvatar();
      if (refreshUser) {
        await refreshUser();
      }
      setPreviewUrl(null);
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

    // Validation
    if (formData.password && formData.password !== formData.confirm_password) {
      setMessage({ type: 'error', text: 'Mật khẩu xác nhận không khớp!' });
      setLoading(false);
      return;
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
      
      setMessage({ type: 'success', text: 'Cập nhật thông tin thành công!' });
      
      // Clear password fields
      setFormData(prev => ({ ...prev, password: '', confirm_password: '' }));
      
      if (refreshUser) { await refreshUser(); } 
    } catch (err) {
      console.error(err);
      setMessage({ 
        type: 'error', 
        text: err.response?.data?.detail || 'Có lỗi xảy ra khi cập nhật.' 
      });
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  const currentDisplayAvatar = previewUrl || user?.avatar_url;

  return (
    <div className="max-w-2xl mx-auto pt-6 pb-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Cài đặt Tài khoản</h1>
      
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        
        {/* Profile Card Header with Avatar Management */}
        <div className="mb-8 pb-6 border-b border-gray-100">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            
            {/* Avatar Circle with Camera Quick Button */}
            <div className="relative group flex-shrink-0">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-md bg-gradient-to-br from-primary-100 to-indigo-100 flex items-center justify-center">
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
                  <span className="text-primary-700 font-bold text-3xl">
                    {(user?.full_name || '').split(' ').pop().charAt(0).toUpperCase() || 'U'}
                  </span>
                )}
              </div>

              {/* Quick Camera Click Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                title="Tải ảnh mới từ máy tính"
                className="absolute bottom-0 right-0 p-2 bg-primary-600 hover:bg-primary-700 text-white rounded-full shadow-lg border-2 border-white transition-transform active:scale-95 disabled:bg-gray-400"
              >
                {uploading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <CameraIcon className="w-4 h-4" />
                )}
              </button>

              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/png, image/jpeg, image/jpg, image/webp, image/gif"
                className="hidden"
              />
            </div>

            {/* User Meta Information & Actions */}
            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{user?.full_name}</h2>
                  <p className="text-sm text-gray-500">{user?.email}</p>
                </div>
                <div>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-primary-50 text-primary-700 border border-primary-200">
                    {user?.role === 'admin' ? 'Quản trị viên' : 'Học viên'}
                  </span>
                </div>
              </div>

              {/* Avatar Action Toolbar */}
              <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-600 hover:bg-primary-700 text-white shadow-sm transition-colors disabled:bg-primary-300"
                >
                  <ArrowUpTrayIcon className="w-3.5 h-3.5" />
                  {uploading ? 'Đang xử lý...' : 'Tải ảnh từ máy'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPresets(!showPresets);
                    setShowUrlInput(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    showPresets ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                  }`}
                >
                  <SparklesIcon className="w-3.5 h-3.5 text-amber-500" />
                  {showPresets ? 'Đóng chọn mẫu' : 'Chọn avatar mẫu'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowUrlInput(!showUrlInput);
                    setShowPresets(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    showUrlInput ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                  }`}
                >
                  <PhotoIcon className="w-3.5 h-3.5 text-blue-500" />
                  Dán link ảnh
                </button>

                {user?.avatar_url && (
                  <button
                    type="button"
                    onClick={handleDeleteAvatar}
                    disabled={uploading}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                    Xóa ảnh
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Preset Avatars Drawer */}
          {showPresets && (
            <div className="mt-5 p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                  <SparklesIcon className="w-4 h-4 text-amber-500" />
                  Bộ sưu tập Avatar sinh viên
                </span>
                <span className="text-xs text-gray-400">Bấm chọn 1 mẫu</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {PRESET_AVATARS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.url)}
                    className="flex flex-col items-center p-2 rounded-xl bg-white hover:bg-primary-50 border border-gray-200 hover:border-primary-400 transition-all hover:scale-105 group shadow-sm"
                  >
                    <img 
                      src={preset.url} 
                      alt={preset.label}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    <span className="text-[11px] text-gray-600 font-medium mt-1.5 truncate max-w-full group-hover:text-primary-700">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* URL Input Box */}
          {showUrlInput && (
            <div className="mt-5 p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block mb-2">
                Nhập đường dẫn (URL) ảnh từ internet
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://example.com/anh-dai-dien.jpg"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  className="flex-1 text-sm rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                />
                <button
                  type="button"
                  onClick={handleSaveUrl}
                  disabled={!customUrl.trim() || uploading}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-lg shadow-sm disabled:bg-gray-300 transition-colors"
                >
                  Lưu ảnh
                </button>
              </div>
            </div>
          )}

        </div>
        
        {message && (
          <div className={`p-4 rounded-xl mb-6 font-medium flex items-center gap-2 ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            {message.type === 'success' && <CheckCircleIcon className="w-5 h-5 flex-shrink-0" />}
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Email (Readonly) */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Tên đăng nhập</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <EnvelopeIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input 
                type="text" 
                value={formData.email}
                disabled
                className="pl-10 w-full rounded-xl border-gray-300 bg-gray-50 text-gray-500 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              />
            </div>
            <p className="mt-1 text-xs text-gray-500">Tên đăng nhập không thể thay đổi để đảm bảo an toàn tài khoản.</p>
          </div>

          {/* Full Name */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Họ và tên</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <UserCircleIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input 
                type="text" 
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                required
                className="pl-10 w-full rounded-xl border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                placeholder="Nhập họ và tên..."
              />
            </div>
          </div>

          {/* Phone Number */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Số điện thoại</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <DevicePhoneMobileIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input 
                type="tel" 
                name="phone_number"
                value={formData.phone_number}
                onChange={handleChange}
                className="pl-10 w-full rounded-xl border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                placeholder="Ví dụ: 0912345678"
              />
            </div>
          </div>

          {/* Contact Email */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Email liên hệ</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <EnvelopeIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input 
                type="email" 
                name="contact_email"
                value={formData.contact_email}
                onChange={handleChange}
                className="pl-10 w-full rounded-xl border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                placeholder="Ví dụ: nguyenvana@gmail.com"
              />
            </div>
          </div>

          <hr className="border-gray-100 my-8" />
          
          <h2 className="text-xl font-bold text-gray-800 mb-4">Đổi mật khẩu</h2>
          <p className="text-sm text-gray-500 mb-6">Bỏ trống nếu bạn không muốn thay đổi mật khẩu.</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Mật khẩu mới</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <KeyIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input 
                  type="password" 
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="pl-10 w-full rounded-xl border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  placeholder="••••••••"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Xác nhận mật khẩu</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <KeyIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input 
                  type="password" 
                  name="confirm_password"
                  value={formData.confirm_password}
                  onChange={handleChange}
                  className="pl-10 w-full rounded-xl border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  placeholder="••••••••"
                />
              </div>
            </div>
          </div>

          <div className="pt-6 mt-4 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="bg-primary-600 text-white px-8 py-3 rounded-xl font-semibold hover:bg-primary-700 transition-colors shadow-sm disabled:bg-primary-400"
            >
              {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}