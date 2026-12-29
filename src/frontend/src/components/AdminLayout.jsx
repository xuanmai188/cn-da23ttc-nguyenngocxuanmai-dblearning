import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminApi } from '../api/adminApi';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { 
  ChartBarIcon, 
  UsersIcon, 
  BookOpenIcon, 
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
  AcademicCapIcon,
  ChevronDownIcon,
  ClipboardDocumentCheckIcon,
  DocumentChartBarIcon,
  ShieldExclamationIcon,
  Cog6ToothIcon,
  BellIcon,
  CheckCircleIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [isContentMenuOpen, setIsContentMenuOpen] = useState(false);
  const [isRecMenuOpen, setIsRecMenuOpen] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const data = await adminApi.getNotifications();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || data.unread_count || 0);
    } catch (error) {
      console.error('Lỗi khi tải thông báo quản trị:', error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await adminApi.markAllNotificationsRead();
      setUnreadCount(0);
      setNotifications(notifications.map(n => ({ ...n, is_read: true })));
    } catch (error) {
      console.error('Lỗi khi đánh dấu đã đọc tất cả:', error);
    }
  };

  const handleMarkRead = async (id, is_read) => {
    if (is_read) return;
    try {
      await adminApi.markNotificationRead(id);
      setUnreadCount(prev => Math.max(0, prev - 1));
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (error) {
      console.error('Lỗi khi đánh dấu đã đọc thông báo:', error);
    }
  };

  // Tự động mở menu nhóm tương ứng theo trang hiện tại
  useEffect(() => {
    if (location.pathname.startsWith('/admin/content')) {
      setIsContentMenuOpen(true);
    }
    if (location.pathname.startsWith('/admin/recommendations')) {
      setIsRecMenuOpen(true);
    }
  }, [location.pathname]);

  const navigation = [
    { name: 'Tổng quan', href: '/admin/dashboard', icon: ChartBarIcon },
    { name: 'Quản lý người dùng', href: '/admin/users', icon: UsersIcon },
    { 
      name: 'Quản lý nội dung', 
      icon: BookOpenIcon,
      basePath: '/admin/content',
      isGroup: true,
      isOpen: isContentMenuOpen,
      setIsOpen: setIsContentMenuOpen,
      children: [
        { name: 'Chủ đề học tập', href: '/admin/content?tab=topics' },
        { name: 'Bài học lý thuyết', href: '/admin/content?tab=items' },
        { name: 'Thẻ ghi nhớ Flashcard', href: '/admin/content?tab=flashcards' },
        { name: 'Bài kiểm tra Quiz', href: '/admin/content?tab=quiz' },
      ]
    },
    {
      name: 'Bộ lọc Đề xuất',
      icon: SparklesIcon,
      basePath: '/admin/recommendations',
      isGroup: true,
      isOpen: isRecMenuOpen,
      setIsOpen: setIsRecMenuOpen,
      children: [
        { name: 'Lọc phổ biến', href: '/admin/recommendations?tab=popular' },
        { name: 'Lọc cộng tác', href: '/admin/recommendations?tab=collaborative' },
        { name: 'Lọc nội dung', href: '/admin/recommendations?tab=content' },
      ]
    },
    { name: 'Khảo sát đầu vào', href: '/admin/onboarding', icon: ClipboardDocumentCheckIcon },
    { name: 'Thống kê đào tạo', href: '/admin/statistics', icon: ChartBarIcon },
    { name: 'Báo cáo học vụ', href: '/admin/reports', icon: DocumentChartBarIcon },
    { name: 'Kiểm duyệt cộng đồng', href: '/admin/moderation', icon: ShieldExclamationIcon },
    { name: 'Cài đặt quản trị', href: '/admin/settings', icon: Cog6ToothIcon },
  ];

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-[#F7FAFE] flex font-sans text-slate-800">
      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar Admin */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-[#E2EAF4] flex flex-col transition-transform duration-300 lg:translate-x-0 lg:static lg:shrink-0 shadow-xs ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header Logo */}
        <div className="h-18 flex items-center justify-between px-6 border-b border-[#E2EAF4]">
          <Link to="/admin/dashboard" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-700 to-primary-500 flex items-center justify-center text-white shadow-md shadow-primary-500/20 group-hover:scale-105 transition-transform">
              <AcademicCapIcon className="w-6 h-6" />
            </div>
            <div>
              <span className="text-lg font-bold text-slate-900 tracking-tight block">DB Learning</span>
              <span className="text-[11px] font-semibold text-primary-600 uppercase tracking-wider block -mt-1">Cổng Quản Trị</span>
            </div>
          </Link>
          <button 
            onClick={() => setIsSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Đóng menu"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto" aria-label="Menu quản trị viên">
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Hệ thống & Dữ liệu
          </p>
          {navigation.map((item) => {
            if (item.isGroup) {
              const isGroupActive = location.pathname.startsWith(item.basePath || '/admin/content');
              return (
                <div key={item.name} className="space-y-1">
                  <button
                    onClick={() => item.setIsOpen(!item.isOpen)}
                    className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      isGroupActive 
                        ? 'bg-primary-50 text-primary-700' 
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon className={`w-5 h-5 ${isGroupActive ? 'text-primary-600' : 'text-slate-400'}`} />
                      <span>{item.name}</span>
                    </div>
                    <ChevronDownIcon className={`w-4 h-4 transition-transform duration-200 ${item.isOpen ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {item.isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="pl-11 pr-2 space-y-1 overflow-hidden"
                      >
                        {item.children.map((subItem) => {
                          const isSubActive = location.pathname + location.search === subItem.href;
                          return (
                            <Link
                              key={subItem.name}
                              to={subItem.href}
                              onClick={() => setIsSidebarOpen(false)}
                              className={`block px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                                isSubActive
                                  ? 'text-primary-700 bg-primary-100/60 font-bold'
                                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                              }`}
                            >
                              {subItem.name}
                            </Link>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            }

            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setIsSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all relative ${
                  isActive 
                    ? 'bg-primary-50 text-primary-700 shadow-xs' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 bg-primary-600 rounded-r-full" />
                )}
                <item.icon className={`w-5 h-5 transition-colors ${isActive ? 'text-primary-600' : 'text-slate-400'}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Admin Profile & Logout */}
        <div className="p-4 border-t border-[#E2EAF4] bg-slate-50/50">
          <div className="flex items-center gap-3 p-2 rounded-xl bg-white border border-[#E2EAF4] mb-2">
            <div className="w-9 h-9 rounded-full bg-primary-600 flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-xs">
              {(user?.full_name || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">{user?.full_name || 'Quản trị viên'}</p>
              <span className="inline-block px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Toàn quyền
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full px-3 py-2 text-xs font-semibold text-rose-600 rounded-lg hover:bg-rose-50 border border-transparent hover:border-rose-100 transition-colors cursor-pointer"
          >
            <ArrowRightOnRectangleIcon className="w-4 h-4" />
            Đăng xuất quản trị
          </button>
        </div>
      </aside>

      {/* Main Admin Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Header */}
        <header className="h-18 bg-white border-b border-[#E2EAF4] flex items-center justify-between px-4 sm:px-6 lg:px-8 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Mở thanh điều hướng"
            >
              <Bars3Icon className="w-6 h-6" />
            </button>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                Khu vực Quản trị Hệ thống
              </h2>
              <p className="text-xs text-slate-400 hidden sm:block">
                Giám sát người dùng, nội dung học tập và thuật toán đề xuất
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowNotifMenu(!showNotifMenu)}
                className="relative p-2.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-[#E2EAF4] transition-colors"
                aria-label="Thông báo hệ thống"
              >
                <BellIcon className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Notifications Menu */}
              <AnimatePresence>
                {showNotifMenu && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-[#E2EAF4] z-50 overflow-hidden"
                  >
                    <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/70">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">Thông báo</span>
                        {unreadCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-primary-100 text-primary-700">
                            {unreadCount} mới
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-xs font-semibold text-primary-600 hover:text-primary-700 transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircleIcon className="w-4 h-4" />
                          Đã đọc tất cả
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <div className="p-8 text-center text-slate-400 text-sm">
                          Không có thông báo mới nào
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            onClick={() => handleMarkRead(notif.id, notif.is_read)}
                            className={`p-3.5 hover:bg-slate-50 transition-colors cursor-pointer flex gap-3 ${
                              !notif.is_read ? 'bg-primary-50/40' : ''
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                notif.is_read ? 'bg-transparent' : 'bg-primary-600'
                              }`}
                            />
                            <div className="flex-1 min-w-0">
                              <p className={`text-xs ${!notif.is_read ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                                {notif.title}
                              </p>
                              <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{notif.message}</p>
                              <p className="text-[10px] text-slate-400 mt-1.5">
                                {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true, locale: vi })}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 overflow-y-auto bg-[#F7FAFE] p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
