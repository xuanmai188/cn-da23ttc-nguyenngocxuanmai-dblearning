import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { studyPlanApi } from '../api/studyPlanApi';
import { communityApi } from '../api/communityApi';
import FloatingChatWidget from './community/FloatingChatWidget';
import { parseUtcDate, resolveStaticUrl } from '../utils/chatHelpers';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  ChartBarIcon,
  BookOpenIcon,
  MapIcon,
  CalendarDaysIcon,
  TrophyIcon,
  ChatBubbleLeftRightIcon,
  ChatBubbleOvalLeftEllipsisIcon,
  MagnifyingGlassIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
  AcademicCapIcon,
  UserCircleIcon,
  BellIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Student Notification Center
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const notifRef = useRef(null);

  // Messenger-style Chat Popover & Floating Chat Box
  const [conversations, setConversations] = useState([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [showChatMenu, setShowChatMenu] = useState(false);
  const [chatSearch, setChatSearch] = useState('');
  const [chatFilterUnread, setChatFilterUnread] = useState(false);
  const [activeChatPeer, setActiveChatPeer] = useState(null);
  const chatRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const data = await studyPlanApi.getNotifications(15);
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
    } catch {
      // ignore
    }
  };

  const fetchConversations = async (searchVal = chatSearch, unreadOnly = chatFilterUnread) => {
    try {
      const data = await communityApi.getConversations({
        search: searchVal.trim() || undefined,
        unread_only: unreadOnly,
      });
      setConversations(data.conversations || []);
      setUnreadMessages(data.total_unread_messages || 0);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchNotifications();
    fetchConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Đồng bộ tin nhắn & thông báo mới mỗi 15 giây
  useEffect(() => {
    const timer = setInterval(() => {
      fetchNotifications();
      fetchConversations();
    }, 15000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatSearch, chatFilterUnread]);

  // Lắng nghe sự kiện mở khung chat nổi từ trang Cộng đồng
  useEffect(() => {
    const handleOpenDirectChat = (e) => {
      if (e.detail) {
        setActiveChatPeer(e.detail);
        setShowChatMenu(false);
      }
    };
    window.addEventListener('open-direct-chat', handleOpenDirectChat);
    return () => window.removeEventListener('open-direct-chat', handleOpenDirectChat);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifMenu(false);
      }
      if (chatRef.current && !chatRef.current.contains(e.target)) {
        setShowChatMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await studyPlanApi.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await studyPlanApi.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const navigation = [
    { name: 'Bảng điều khiển', href: '/dashboard', icon: ChartBarIcon },
    { name: 'Chủ đề học tập', href: '/topics', icon: BookOpenIcon },
    { name: 'Lộ trình của tôi', href: '/my-path', icon: MapIcon },
    { name: 'Kế hoạch học tập', href: '/study-plan', icon: CalendarDaysIcon },
    { name: 'Thành tích & Xếp hạng', href: '/achievements', icon: TrophyIcon },
    { name: 'Cộng đồng & Nhóm học', href: '/community', icon: ChatBubbleLeftRightIcon },
    { name: 'Cài đặt tài khoản', href: '/settings', icon: Cog6ToothIcon },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getCurrentPageTitle = () => {
    if (location.pathname.startsWith('/dashboard')) return 'Bảng điều khiển';
    if (location.pathname.startsWith('/topics')) return 'Chủ đề học tập';
    if (location.pathname.startsWith('/my-path')) return 'Lộ trình & Hồ sơ năng lực';
    if (location.pathname.startsWith('/study-plan')) return 'Kế hoạch học tập';
    if (location.pathname.startsWith('/achievements')) return 'Thành tích & Bảng xếp hạng';
    if (location.pathname.startsWith('/community')) return 'Cộng đồng & Nhóm học tập';
    if (location.pathname.startsWith('/settings')) return 'Cài đặt tài khoản';
    if (location.pathname.startsWith('/learning')) return 'Nội dung bài học';
    return 'Hệ thống học tập';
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

      {/* Sidebar Desktop & Mobile Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-[#E2EAF4] flex flex-col transition-transform duration-300 lg:translate-x-0 lg:static lg:shrink-0 shadow-xs ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo Brand */}
        <div className="h-18 flex items-center justify-between px-6 border-b border-[#E2EAF4]">
          <Link to="/dashboard" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-600 to-primary-500 flex items-center justify-center text-white shadow-md shadow-primary-500/20 group-hover:scale-105 transition-transform">
              <AcademicCapIcon className="w-6 h-6" />
            </div>
            <div>
              <span className="text-lg font-bold text-slate-900 tracking-tight block">DB Learning</span>
              <span className="text-[11px] font-medium text-slate-400 block -mt-1">Cá nhân hóa lộ trình</span>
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

        {/* Navigation Links */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto" aria-label="Menu sinh viên">
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Học vụ &amp; Lộ trình
          </p>
          {navigation.map((item) => {
            const isActive =
              location.pathname === item.href ||
              (item.href !== '/dashboard' && location.pathname.startsWith(`${item.href}`));
            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setIsSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-all relative ${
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

        {/* User profile & Logout */}
        <div className="p-4 border-t border-[#E2EAF4] bg-slate-50/50">
          <Link
            to="/settings"
            onClick={() => setIsSidebarOpen(false)}
            className="flex items-center gap-3 p-2 rounded-xl hover:bg-white transition-colors group mb-2 border border-transparent hover:border-[#E2EAF4]"
          >
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.full_name || 'Học viên'}
                className="w-10 h-10 rounded-full object-cover border border-[#E2EAF4] shrink-0"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-sm shrink-0">
                {(user?.full_name || 'U').split(' ').pop().charAt(0).toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-800 truncate group-hover:text-primary-600 transition-colors">
                {user?.full_name || 'Học viên'}
              </p>
              <span className="inline-block px-2 py-0.5 text-[10px] font-semibold rounded-full bg-primary-100/70 text-primary-700">
                Sinh viên
              </span>
            </div>
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full px-3 py-2 text-xs font-semibold text-rose-600 rounded-lg hover:bg-rose-50 border border-transparent hover:border-rose-100 transition-colors cursor-pointer"
          >
            <ArrowRightOnRectangleIcon className="w-4 h-4" />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-18 bg-white border-b border-[#E2EAF4] flex items-center justify-between px-4 sm:px-6 lg:px-8 shrink-0">
          {/* Mobile hamburger & Title */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Mở menu điều hướng"
            >
              <Bars3Icon className="w-6 h-6" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                {getCurrentPageTitle()}
              </h1>
              <p className="text-xs text-slate-400 hidden sm:block">
                Hệ thống học tập &amp; Đề xuất cá nhân hóa môn Cơ sở dữ liệu
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2.5">
            {/* Messenger-style Conversations Popover */}
            <div className="relative" ref={chatRef}>
              <button
                onClick={() => {
                  const next = !showChatMenu;
                  setShowChatMenu(next);
                  setShowNotifMenu(false);
                  if (next) fetchConversations();
                }}
                className={`relative p-2 rounded-xl border transition-colors ${
                  showChatMenu
                    ? 'border-primary-300 bg-primary-50 text-primary-700'
                    : 'border-[#E2EAF4] bg-white text-slate-600 hover:border-primary-300 hover:text-primary-600'
                }`}
                aria-label="Đoạn chat"
                title="Đoạn chat"
              >
                <ChatBubbleOvalLeftEllipsisIcon className="w-5 h-5" />
                {unreadMessages > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {unreadMessages > 9 ? '9+' : unreadMessages}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showChatMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-[#E2EAF4] z-50 overflow-hidden"
                  >
                    {/* Header + Search + Tabs giống Messenger */}
                    <div className="p-3.5 border-b border-[#E2EAF4] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-extrabold text-slate-900">Đoạn chat</h3>
                        <Link
                          to="/community"
                          onClick={() => setShowChatMenu(false)}
                          className="text-xs font-bold text-primary-600 hover:underline"
                        >
                          Tìm bạn học
                        </Link>
                      </div>

                      <div className="relative">
                        <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={chatSearch}
                          onChange={(e) => {
                            setChatSearch(e.target.value);
                            fetchConversations(e.target.value, chatFilterUnread);
                          }}
                          placeholder="Tìm kiếm đoạn chat..."
                          className="w-full pl-9 pr-3 py-1.5 rounded-full bg-slate-100 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:outline-none border border-transparent focus:border-primary-300"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setChatFilterUnread(false);
                            fetchConversations(chatSearch, false);
                          }}
                          className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                            !chatFilterUnread
                              ? 'bg-[#EAF4FF] text-primary-700'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          Tất cả
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setChatFilterUnread(true);
                            fetchConversations(chatSearch, true);
                          }}
                          className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                            chatFilterUnread
                              ? 'bg-[#EAF4FF] text-primary-700'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          Chưa đọc
                        </button>
                      </div>
                    </div>

                    {/* Conversation List */}
                    <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                      {conversations.length > 0 ? (
                        conversations.map((c) => {
                          const hasUnread = c.unread_count > 0;
                          const initial = (c.full_name || 'U').split(' ').pop().charAt(0).toUpperCase();
                          return (
                            <button
                              key={c.peer_id}
                              type="button"
                              onClick={() => {
                                setActiveChatPeer(c);
                                setShowChatMenu(false);
                              }}
                              className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 transition-colors flex items-center gap-3"
                            >
                              {c.avatar_url ? (
                                <img
                                  src={resolveStaticUrl(c.avatar_url)}
                                  alt={c.full_name}
                                  className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                                />
                              ) : (
                                <div className="w-11 h-11 rounded-full bg-primary-100 text-primary-700 font-bold text-sm flex items-center justify-center shrink-0">
                                  {initial}
                                </div>
                              )}

                              <div className="flex-1 min-w-0">
                                <p className={`text-sm truncate ${hasUnread ? 'font-extrabold text-slate-900' : 'font-semibold text-slate-800'}`}>
                                  {c.full_name}
                                </p>
                                <div className="flex items-center gap-1.5 text-xs mt-0.5">
                                  <span className={`truncate ${hasUnread ? 'font-bold text-slate-900' : 'text-slate-500'}`}>
                                    {c.last_message_is_mine ? `Bạn: ${c.last_message}` : c.last_message}
                                  </span>
                                  <span className="text-slate-400 shrink-0">·</span>
                                  <span className="text-[11px] text-slate-400 shrink-0">
                                    {formatDistanceToNow(parseUtcDate(c.last_message_at), { locale: vi })}
                                  </span>
                                </div>
                              </div>

                              {hasUnread && (
                                <span className="w-2.5 h-2.5 rounded-full bg-primary-600 shrink-0" title={`${c.unread_count} tin chưa đọc`} />
                              )}
                            </button>
                          );
                        })
                      ) : (
                        <div className="p-8 text-center">
                          <ChatBubbleOvalLeftEllipsisIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-xs font-semibold text-slate-500">
                            {chatFilterUnread ? 'Không có đoạn chat chưa đọc.' : 'Chưa có cuộc trò chuyện nào.'}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-1">
                            Vào mục Cộng đồng &amp; Nhóm học để kết nối và nhắn tin với bạn học!
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Student Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => {
                  const next = !showNotifMenu;
                  setShowNotifMenu(next);
                  setShowChatMenu(false);
                  if (next) fetchNotifications();
                }}
                className={`relative p-2 rounded-xl border transition-colors ${
                  showNotifMenu
                    ? 'border-primary-300 bg-primary-50 text-primary-700'
                    : 'border-[#E2EAF4] bg-white text-slate-600 hover:border-primary-300 hover:text-primary-600'
                }`}
                aria-label="Thông báo học tập"
                title="Thông báo học tập"
              >
                <BellIcon className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotifMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-[#E2EAF4] z-50 overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-[#E2EAF4] flex items-center justify-between bg-[#F7FAFE]">
                      <div>
                        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Thông báo học tập</h3>
                        <p className="text-[11px] text-slate-500">{unreadCount} thông báo chưa đọc</p>
                      </div>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-xs font-semibold text-primary-600 hover:text-primary-700"
                        >
                          Đọc tất cả
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length > 0 ? (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              if (!n.is_read) handleMarkRead(n.id);
                              if (n.title?.includes('nhắn tin')) {
                                setShowNotifMenu(false);
                                setShowChatMenu(true);
                                fetchConversations();
                              }
                            }}
                            className={`p-3.5 cursor-pointer transition-colors ${
                              n.is_read ? 'bg-white hover:bg-slate-50' : 'bg-[#EAF4FF]/60 hover:bg-[#EAF4FF]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-bold text-slate-900">{n.title}</p>
                              {!n.is_read && <span className="w-2 h-2 rounded-full bg-primary-600 shrink-0 mt-1" />}
                            </div>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                            <p className="text-[10px] text-slate-400 mt-1.5">
                              {n.created_at
                                ? formatDistanceToNow(parseUtcDate(n.created_at), { addSuffix: true, locale: vi })
                                : ''}
                            </p>
                          </div>
                        ))
                      ) : (
                        <div className="p-8 text-center">
                          <CheckCircleIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-xs text-slate-500">Hiện chưa có thông báo mới nào.</p>
                        </div>
                      )}
                    </div>

                    <div className="px-4 py-2.5 border-t border-[#E2EAF4] bg-slate-50/70 text-center">
                      <Link
                        to="/study-plan"
                        onClick={() => setShowNotifMenu(false)}
                        className="text-xs font-bold text-primary-600 hover:text-primary-700"
                      >
                        Xem kế hoạch &amp; tiến độ học tập →
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link
              to="/settings"
              className="hidden sm:flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-xl border border-[#E2EAF4] bg-white text-slate-700 hover:border-primary-300 hover:text-primary-600 transition-colors"
            >
              <UserCircleIcon className="w-4 h-4 text-primary-500" />
              <span>Hồ sơ cá nhân</span>
            </Link>
          </div>
        </header>

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto bg-[#F7FAFE] p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>

      {/* Floating Messenger Chat Box (góc dưới bên phải) */}
      <FloatingChatWidget
        peer={activeChatPeer}
        onClose={() => setActiveChatPeer(null)}
        onMessagesRead={() => fetchConversations()}
      />
    </div>
  );
}
