import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import { motion } from 'framer-motion';
import {
  UsersIcon,
  BookOpenIcon,
  ClipboardDocumentCheckIcon,
  ChartBarSquareIcon,
  CalendarDaysIcon,
  TrophyIcon,
  FireIcon,
  ClockIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CheckBadgeIcon,
  DocumentTextIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  GlobeAltIcon,
  UserIcon
} from '@heroicons/react/24/outline';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [userGrowth, setUserGrowth] = useState([]);
  const [topicStats, setTopicStats] = useState([]);
  const [performance, setPerformance] = useState(null);
  const [activeStudents, setActiveStudents] = useState([]);
  const [popularLessons, setPopularLessons] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [fullActivities, setFullActivities] = useState([]);
  const [loadingActivities, setLoadingActivities] = useState(false);

  // Modal cho Bài học truy cập nhiều nhất
  const [isPopularModalOpen, setIsPopularModalOpen] = useState(false);
  const [fullPopularLessons, setFullPopularLessons] = useState([]);
  const [loadingPopularLessons, setLoadingPopularLessons] = useState(false);
  const [loading, setLoading] = useState(true);

  // Bộ lọc phạm vi Hiệu quả học tập (Mặc định: Toàn hệ thống; hỗ trợ tra cứu học viên theo từ khóa)
  const [performanceScope, setPerformanceScope] = useState('all');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentQuery, setStudentQuery] = useState('');
  const [studentResults, setStudentResults] = useState([]);
  const [searchingStudent, setSearchingStudent] = useState(false);
  const [showStudentDropdown, setShowStudentDropdown] = useState(false);
  const [loadingPerf, setLoadingPerf] = useState(false);
  const lookupRef = useRef(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [
          statsData, growthData, topicData, perfData,
          studentsData, lessonsData, activityData
        ] = await Promise.all([
          adminApi.getDashboardStats(),
          adminApi.getUserGrowthChart(),
          adminApi.getTopicLearningChart(),
          adminApi.getPerformanceStats(),
          adminApi.getActiveStudents(6),
          adminApi.getPopularLessons(),
          adminApi.getRecentActivities()
        ]);

        // Format dates in userGrowth to DD/MM
        const formattedGrowth = growthData.map(d => {
          const date = new Date(d.date);
          return { ...d, displayDate: `${date.getDate()}/${date.getMonth() + 1}` };
        });

        setStats(statsData);
        setUserGrowth(formattedGrowth);
        setTopicStats(topicData);
        setPerformance(perfData);
        setActiveStudents(studentsData);
        setPopularLessons(lessonsData);
        setRecentActivities(activityData);
      } catch (err) {
        console.error("Error fetching admin stats", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  // Đóng hộp kết quả tra cứu khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (lookupRef.current && !lookupRef.current.contains(e.target)) {
        setShowStudentDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Tìm kiếm học viên động qua server khi người quản trị nhập từ khóa (debounce 250ms)
  useEffect(() => {
    const q = studentQuery.trim();
    if (!q) {
      setStudentResults([]);
      setSearchingStudent(false);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingStudent(true);
      try {
        const res = await adminApi.getUsers({ role: 'student', search: q, limit: 6 });
        setStudentResults(res?.users || []);
      } catch (err) {
        console.error('Lỗi tra cứu học viên:', err);
        setStudentResults([]);
      } finally {
        setSearchingStudent(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [studentQuery]);

  const handlePerformanceScopeChange = async (scopeValue, studentObj = null) => {
    setPerformanceScope(scopeValue);
    setSelectedStudent(studentObj);
    setShowStudentDropdown(false);
    setStudentQuery('');
    setStudentResults([]);
    setLoadingPerf(true);
    try {
      const params = scopeValue === 'all' ? {} : { user_id: Number(scopeValue) };
      const data = await adminApi.getPerformanceStats(params);
      setPerformance(data);
    } catch (err) {
      console.error("Failed to update performance stats", err);
    } finally {
      setLoadingPerf(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const todaySess = stats?.today_sessions ?? 0;
  const yestSess = stats?.yesterday_sessions ?? 0;
  const sessDiff = todaySess - yestSess;
  const sessDiffPct = yestSess > 0 ? Math.round((sessDiff / yestSess) * 100) : 0;

  let sessSubtext = "\u004b\u0068\u00f4\u006e\u0067\u0020\u0111\u1ed5\u0069\u0020\u0073\u006f\u0020\u0076\u1edbi\u0020\u0068\u00f4\u006d\u0020\u0071\u0075\u0061 (" + yestSess + " \u006c\u01b0\u1ee3\u0074)";
  let sessBadge = null;

  if (sessDiff > 0) {
    sessSubtext = "\u0054\u0103\u006e\u0067 " + sessDiff + " \u006c\u01b0\u1ee3\u0074 so v\u1edbi h\u00f4m qua (" + yestSess + " \u006c\u01b0\u1ee3\u0074)";
    sessBadge = {
      text: "+" + sessDiff + (sessDiffPct > 0 ? " (+" + sessDiffPct + "%)" : ""),
      color: "text-emerald-600",
      icon: ArrowTrendingUpIcon
    };
  } else if (sessDiff < 0) {
    sessSubtext = "\u0047\u0069\u1ea3\u006d " + Math.abs(sessDiff) + " \u006c\u01b0\u1ee3\u0074 so v\u1edbi h\u00f4m qua (" + yestSess + " \u006c\u01b0\u1ee3\u0074)";
    sessBadge = {
      text: sessDiff + (sessDiffPct !== 0 ? " (" + sessDiffPct + "%)" : ""),
      color: "text-rose-600",
      icon: ArrowTrendingDownIcon
    };
  } else {
    sessSubtext = "\u0042\u1eb1\u006e\u0067 h\u00f4m qua (" + yestSess + " \u006c\u01b0\u1ee3\u0074)";
    sessBadge = null;
  }

  const statCards = [
    {
      name: "\u0054\u1ed5\u006e\u0067\u0020\u006e\u0067\u01b0\u1edd\u0069\u0020\u0064\u00f9\u006e\u0067",
      value: stats?.total_users || 0,
      badge: (stats?.user_growth_rate || 0) > 0 ? {
        text: "+" + stats?.user_growth_rate + " \u006d\u1edbi",
        color: "text-emerald-600",
        icon: ArrowTrendingUpIcon
      } : null,
      subtext: (stats?.total_students || 0) + " \u0073\u0069\u006e\u0068\u0020\u0076\u0069\u00ea\u006e | " + (stats?.total_admins || 0) + " \u0071\u0075\u1ea3\u006e\u0020\u0074\u0072\u1ecb\u0020\u0076\u0069\u00ea\u006e",
      icon: UsersIcon, color: "text-blue-600", bg: "bg-blue-100", iconBg: "bg-blue-50"
    },
    {
      name: "\u0054\u1ed5\u006e\u0067\u0020\u0062\u00e0\u0069\u0020\u0068\u1ecdc",
      value: stats?.total_learning_items || 0,
      badge: (stats?.item_growth_rate || 0) > 0 ? {
        text: "+" + stats?.item_growth_rate + " \u006d\u1edbi",
        color: "text-emerald-600",
        icon: ArrowTrendingUpIcon
      } : null,
      subtext: (stats?.total_topics || 0) + " \u0063\u0068\u1ee7\u0020\u0111\u1ec1 | " + (stats?.total_learning_items || 0) + " \u0062\u00e0\u0069\u0020\u0068\u1ecdc",
      icon: BookOpenIcon, color: "text-green-600", bg: "bg-green-100", iconBg: "bg-green-50"
    },
    {
      name: "\u0054\u1ed5\u006e\u0067 quiz",
      value: stats?.total_quizzes || 0,
      badge: (stats?.quiz_growth_rate || 0) > 0 ? {
        text: "+" + stats?.quiz_growth_rate + " \u006d\u1edbi",
        color: "text-emerald-600",
        icon: ArrowTrendingUpIcon
      } : null,
      subtext: (stats?.total_questions || 0) + " \u0063\u00e2\u0075\u0020\u0068\u1ecfi",
      icon: ClipboardDocumentCheckIcon, color: "text-rose-600", bg: "bg-rose-100", iconBg: "bg-rose-50"
    },
    {
      name: "\u004c\u01b0\u1ee3\u0074\u0020\u0068\u1ecdc\u0020\u0068\u00f4\u006d\u0020\u006e\u0061\u0079",
      value: todaySess,
      badge: sessBadge,
      subtext: sessSubtext,
      icon: ChartBarSquareIcon, color: "text-purple-600", bg: "bg-purple-100", iconBg: "bg-purple-50"
    },
  ];

  // Helper for pie chart colors if API doesn't provide enough
  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#F43F5E', '#64748B'];


  const handleViewAllActivities = async () => {
    setIsActivityModalOpen(true);
    setLoadingActivities(true);
    try {
      const data = await adminApi.getRecentActivities(50); // Fetch up to 50
      setFullActivities(data);
    } catch (err) {
      console.error('Failed to fetch full activities', err);
    } finally {
      setLoadingActivities(false);
    }
  };

  const handleViewAllPopularLessons = async () => {
    setIsPopularModalOpen(true);
    setLoadingPopularLessons(true);
    try {
      const data = await adminApi.getPopularLessons(50); // Fetch up to 50
      setFullPopularLessons(data);
    } catch (err) {
      console.error('Failed to fetch popular lessons', err);
    } finally {
      setLoadingPopularLessons(false);
    }
  };
  return (
    <div className="space-y-6">
      {/* Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tổng quan hệ thống</h1>
          <p className="text-slate-500 mt-1 text-sm">Theo dõi tình hình hoạt động và hiệu quả học tập của sinh viên</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm transition-colors">
          <CalendarDaysIcon className="w-5 h-5 text-slate-400" />
          30 ngày gần đây
        </button>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, idx) => (
          <motion.div
            key={stat.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition-shadow"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-xl ${stat.iconBg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-slate-500">{stat.name}</p>
                <div className="flex items-end justify-end gap-2 mt-1">
                  <span className="text-3xl font-bold text-slate-900 leading-none">{stat.value}</span>
                  {stat.badge && (
                    <span className={`flex items-center text-sm font-semibold mb-0.5 ${stat.badge.color}`}>
                      <stat.badge.icon className="w-4 h-4 mr-0.5" />
                      {stat.badge.text}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-500 font-medium">{stat.subtext}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Growth Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-6">
            <UsersIcon className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-800">Số lượng người dùng mới</h2>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={userGrowth} margin={{ top: 5, right: 20, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="displayDate" tick={{ fontSize: 12, fill: '#64748b' }} tickMargin={10} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  labelStyle={{ fontWeight: 'bold', color: '#0F172A', marginBottom: '4px' }}
                />
                <Line type="monotone" dataKey="count" name="Đăng ký mới" stroke="#2563EB" strokeWidth={3} dot={{ r: 4, fill: '#2563EB', strokeWidth: 0 }} activeDot={{ r: 6, stroke: '#DBEAFE', strokeWidth: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Topic Learning Pie Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-2">
            <ChartBarSquareIcon className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-800">Lượt học theo chủ đề</h2>
          </div>
          <div className="h-[280px] w-full flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={topicStats.length > 0 ? topicStats : [{ name: 'Chưa có', sessions: 1 }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="sessions"
                >
                  {topicStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                  ))}
                  {topicStats.length === 0 && <Cell fill="#cbd5e1" />}
                </Pie>
                <Tooltip
                  formatter={(value) => [value, 'Lượt học']}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Legend layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: '13px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: 3 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Performance Stats - Tái thiết kế chuyên nghiệp & Tối ưu thị giác */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/90 p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div>
            {/* Header: Tiêu đề & Badge phạm vi */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
                  <ChartBarSquareIcon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 tracking-tight leading-none">
                    Hiệu quả đào tạo
                  </h2>
                  <p className="text-[11px] text-slate-400 font-medium mt-1">
                    Đo lường chất lượng &amp; mức độ tương tác
                  </p>
                </div>
              </div>

              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase shrink-0 ${performanceScope === 'all'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200/80'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                }`}>
                {performanceScope === 'all' ? 'Toàn hệ thống' : 'Cá nhân'}
              </span>
            </div>

            {/* Scope Filter & Always-On Student Lookup Toolbar */}
            <div className="my-3.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100 space-y-2" ref={lookupRef}>
              {/* Dòng trạng thái phạm vi hiện tại */}
              {selectedStudent ? (
                <div className="flex items-center justify-between gap-2 bg-emerald-50/70 border border-emerald-200/80 rounded-lg px-2.5 py-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <UserIcon className="w-3 h-3" />
                    </div>
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {selectedStudent.full_name}{' '}
                      <span className="font-medium text-slate-500">(@{selectedStudent.email})</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePerformanceScopeChange('all', null)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white hover:bg-blue-50 border border-slate-200 text-slate-600 hover:text-blue-700 text-[11px] font-bold transition-colors shrink-0"
                    title="Quay lại xem Toàn hệ thống"
                  >
                    <XMarkIcon className="w-3 h-3" />
                    Toàn hệ thống
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700">
                    <GlobeAltIcon className="w-3.5 h-3.5" />
                    Đang hiển thị: Toàn hệ thống
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">Tra cứu trực tiếp bên dưới</span>
                </div>
              )}

              {/* Ô nhập tra cứu luôn sẵn sàng để đổi sang học viên khác ngay lập tức */}
              <div className="relative">
                <MagnifyingGlassIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={studentQuery}
                  onFocus={() => {
                    if (studentQuery.trim()) setShowStudentDropdown(true);
                  }}
                  onChange={(e) => {
                    setStudentQuery(e.target.value);
                    setShowStudentDropdown(true);
                  }}
                  placeholder={
                    selectedStudent
                      ? 'Nhập tên, tài khoản hoặc email học viên khác để chuyển nhanh...'
                      : 'Tra cứu học viên theo tên, tài khoản, email...'
                  }
                  className="w-full text-xs font-medium bg-white border border-slate-200 hover:border-blue-400 rounded-lg pl-8 pr-7 py-1.5 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                />
                {studentQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setStudentQuery('');
                      setStudentResults([]);
                      setShowStudentDropdown(false);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Xóa từ khóa tra cứu"
                  >
                    <XMarkIcon className="w-3.5 h-3.5" />
                  </button>
                )}

                {/* Popover kết quả tra cứu (chỉ hiện khi có nhập từ khóa, tối đa 6 kết quả) */}
                {showStudentDropdown && studentQuery.trim().length > 0 && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg z-30 overflow-hidden">
                    {searchingStudent ? (
                      <div className="px-3 py-2.5 text-xs text-slate-500 text-center">
                        Đang tìm học viên...
                      </div>
                    ) : studentResults.length > 0 ? (
                      <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                        {studentResults.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => handlePerformanceScopeChange(String(s.id), s)}
                            className={`w-full px-3 py-2 text-left hover:bg-blue-50/70 transition-colors flex items-center justify-between gap-2 ${
                              selectedStudent?.id === s.id ? 'bg-emerald-50/60' : ''
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-800 truncate">{s.full_name}</p>
                              <p className="text-[10px] text-slate-400 truncate">
                                @{s.email}{s.contact_email ? ` • ${s.contact_email}` : ''}
                              </p>
                            </div>
                            <span className="text-[10px] font-bold text-blue-600 shrink-0">
                              {selectedStudent?.id === s.id ? 'Đang xem' : 'Xem →'}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="px-3 py-2.5 text-xs text-slate-400 text-center">
                        Không tìm thấy học viên khớp &ldquo;{studentQuery.trim()}&rdquo;
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {loadingPerf ? (
              <div className="py-14 flex flex-col items-center justify-center">
                <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-2.5" />
                <span className="text-xs text-slate-400 font-medium">Đang tính toán chỉ số học vụ...</span>
              </div>
            ) : (
              <div className="space-y-4">
                {/* 1. HERO KPI SCORE: Điểm Quiz trung bình với Gauge thị giác */}
                <div className="p-3.5 rounded-xl bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/50 border border-blue-100 flex items-center justify-between shadow-2xs">
                  <div className="min-w-0 pr-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                      Điểm thi Quiz trung bình
                    </span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-black text-slate-900 tracking-tight">
                        {performance?.avg_quiz_score || 0}
                      </span>
                      <span className="text-xs font-bold text-slate-400">/ 100 điểm</span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${(performance?.avg_quiz_score || 0) >= 80
                          ? 'bg-emerald-100 text-emerald-800'
                          : (performance?.avg_quiz_score || 0) >= 60
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                        {(performance?.avg_quiz_score || 0) >= 80 ? '⭐ Xuất sắc (Giỏi)' : (performance?.avg_quiz_score || 0) >= 60 ? '✓ Đạt chuẩn (Khá)' : '⚡ Cần cải thiện'}
                      </span>
                      {performance?.student_name && (
                        <span className="text-[11px] font-medium text-slate-600 truncate max-w-[140px]" title={performance.student_name}>
                          {performance.student_name}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Circular Visual Gauge */}
                  <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                    <svg className="w-14 h-14 transform -rotate-90" viewBox="0 0 56 56">
                      <circle cx="28" cy="28" r="22" stroke="currentColor" strokeWidth="4.5" className="text-slate-200" fill="transparent" />
                      <circle
                        cx="28" cy="28" r="22" stroke="currentColor" strokeWidth="4.5"
                        className={(performance?.avg_quiz_score || 0) >= 70 ? 'text-emerald-500' : 'text-blue-600'}
                        fill="transparent"
                        strokeDasharray="138.2"
                        strokeDashoffset={138.2 - (138.2 * Math.min(performance?.avg_quiz_score || 0, 100)) / 100}
                        strokeLinecap="round"
                      />
                    </svg>
                    <TrophyIcon className="w-5 h-5 text-amber-500 absolute" />
                  </div>
                </div>

                {/* 2. TỶ LỆ HOÀN THÀNH BÀI HỌC */}
                <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <CheckBadgeIcon className="w-4 h-4 text-blue-600" />
                      <span className="text-xs font-bold text-slate-700">Tỷ lệ hoàn thành bài học</span>
                    </div>
                    <span className="text-xs font-black text-blue-700">{performance?.completion_rate || 0}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full transition-all duration-700"
                      style={{ width: `${Math.min(performance?.completion_rate || 0, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between items-center mt-1 text-[10px] text-slate-400">
                    <span>Mức độ kiên trì học tập</span>
                    <span>Hoàn tất / Tổng mở bài</span>
                  </div>
                </div>

                {/* 3. CƠ CẤU HOẠT ĐỘNG: TÀI LIỆU VS QUIZ (Segmented Comparison) */}
                <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Cơ cấu hoạt động học vụ</span>
                    <span className="text-[10px] font-semibold text-slate-400">Tài liệu vs Quiz</span>
                  </div>

                  {/* Thanh tỷ trọng xếp chồng */}
                  <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden flex">
                    <div
                      className="bg-purple-500 h-full transition-all duration-500"
                      style={{ width: `${Math.min(performance?.document_view_rate || 0, 100)}%` }}
                      title={`Tài liệu: ${performance?.document_view_rate || 0}%`}
                    />
                    <div
                      className="bg-amber-500 h-full transition-all duration-500"
                      style={{ width: `${Math.min(performance?.quiz_attempt_rate || 0, 100)}%` }}
                      title={`Quiz: ${performance?.quiz_attempt_rate || 0}%`}
                    />
                  </div>

                  {/* Nhãn chi tiết */}
                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <div className="flex items-center gap-1.5 p-1.5 bg-white rounded-lg border border-purple-100 shadow-2xs">
                      <span className="w-2 h-2 rounded-full bg-purple-500 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[10px] text-slate-500 font-medium">Lý thuyết</div>
                        <div className="text-xs font-bold text-purple-700 leading-none mt-0.5">{performance?.document_view_rate || 0}%</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 p-1.5 bg-white rounded-lg border border-amber-100 shadow-2xs">
                      <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[10px] text-slate-500 font-medium">Luyện Quiz</div>
                        <div className="text-xs font-bold text-amber-700 leading-none mt-0.5">{performance?.quiz_attempt_rate || 0}%</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer thông tin lượt học & trạng thái thời gian thực */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1">
              <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
              Tổng: <strong className="text-slate-800 font-bold">{performance?.total_sessions || 0}</strong> lượt học
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Thời gian thực
            </span>
          </div>
        </div>

        {/* Active Students - Tối ưu bố cục cân đối & Không còn khoảng trống thừa */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/90 p-5 lg:col-span-2 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 mb-2 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20 shrink-0">
                  <TrophyIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900 tracking-tight leading-none">
                      Bảng xếp hạng sinh viên tích cực
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/60 uppercase">
                      Top dẫn đầu
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-medium mt-1">
                    Đồng bộ với Bảng xếp hạng học viên (Điểm thưởng XP, danh hiệu &amp; tiến độ học)
                  </p>
                </div>
              </div>
              <button
                onClick={() => navigate('/admin/users')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>Xem tất cả học viên</span>
                <span>&rarr;</span>
              </button>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-[11px] text-slate-400 uppercase bg-slate-50/80 rounded-lg">
                  <tr>
                    <th className="px-3.5 py-2.5 font-bold rounded-l-lg text-center w-12">Hạng</th>
                    <th className="px-3 py-2.5 font-bold">Sinh viên</th>
                    <th className="px-3 py-2.5 font-bold text-center">Bài học</th>
                    <th className="px-3 py-2.5 font-bold text-center">Lượt Quiz</th>
                    <th className="px-3 py-2.5 font-bold text-center">Điểm TB</th>
                    <th className="px-3 py-2.5 font-bold text-center">Điểm XP</th>
                    <th className="px-3.5 py-2.5 font-bold text-right rounded-r-lg">Tổng giờ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80">
                  {activeStudents.map((student, idx) => {
                    const isTop1 = idx === 0;
                    const isTop2 = idx === 1;
                    const isTop3 = idx === 2;

                    return (
                      <tr key={student.id} className="hover:bg-blue-50/30 transition-colors group">
                        {/* Hạng & Huy hiệu */}
                        <td className="px-3.5 py-2.5 text-center">
                          {isTop1 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-800 text-xs font-black shadow-2xs border border-amber-200">
                              🥇
                            </span>
                          ) : isTop2 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-200 text-slate-700 text-xs font-black shadow-2xs border border-slate-300">
                              🥈
                            </span>
                          ) : isTop3 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-orange-100 text-orange-800 text-xs font-black shadow-2xs border border-orange-200">
                              🥉
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-slate-400">
                              #{idx + 1}
                            </span>
                          )}
                        </td>

                        {/* Tên sinh viên & Avatar */}
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2.5">
                            {student.avatar_url ? (
                              <img
                                src={student.avatar_url}
                                alt=""
                                className="w-7 h-7 rounded-full object-cover border border-slate-200 shadow-2xs shrink-0"
                              />
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold shrink-0">
                                {(student.full_name || '').split(' ').pop().charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors block text-xs truncate max-w-[200px]">
                                {student.full_name}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Số bài đã học */}
                        <td className="px-3 py-2.5 text-center">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-xs">
                            {student.completed_items} bài
                          </span>
                        </td>

                        {/* Số quiz đã làm */}
                        <td className="px-3 py-2.5 text-center">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-xs">
                            {student.quizzes_taken} bài
                          </span>
                        </td>

                        {/* Điểm trung bình có badge màu */}
                        <td className="px-3 py-2.5 text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${student.avg_score >= 80
                              ? 'bg-emerald-100 text-emerald-800'
                              : student.avg_score >= 60
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                            {student.avg_score} đ
                          </span>
                        </td>

                        {/* Điểm thưởng XP đồng bộ Gamification */}
                        <td className="px-3 py-2.5 text-center">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-primary-50 text-primary-700 font-extrabold text-xs border border-primary-100">
                            {(student.total_points || 0).toLocaleString('vi-VN')} XP
                          </span>
                        </td>

                        {/* Thời gian học */}
                        <td className="px-3.5 py-2.5 text-right font-medium text-slate-600 text-xs">
                          {student.total_hours}h
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer vinh danh & đồng bộ chiều cao */}
          <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold border border-amber-200/60">
                ⭐ Thủ khoa tích cực
              </span>
              <span className="text-slate-700 font-semibold">
                {activeStudents[0]?.full_name || 'Học viên'} ({(activeStudents[0]?.total_points || 0).toLocaleString('vi-VN')} XP • {activeStudents[0]?.completed_items || 0} bài • {activeStudents[0]?.avg_score || 0}đ TB)
              </span>
            </div>
            <span className="text-slate-400">
              Tự động cập nhật theo Learning Profile
            </span>
          </div>
        </div>
      </div>

      {/* Row 4: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Popular Lessons */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FireIcon className="w-5 h-5 text-red-500" />
              <h2 className="text-lg font-bold text-slate-800">Bài học truy cập nhiều nhất</h2>
            </div>
            <button onClick={handleViewAllPopularLessons} className="text-sm font-medium text-blue-600 hover:text-blue-700 cursor-pointer">Xem tất cả &rarr;</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-y border-slate-100">
                <tr>
                  <th className="px-4 py-3 font-medium">#</th>
                  <th className="px-4 py-3 font-medium">Tên bài học</th>
                  <th className="px-4 py-3 font-medium text-right">Lượt truy cập</th>
                </tr>
              </thead>
              <tbody>
                {popularLessons.map((lesson, idx) => (
                  <tr key={lesson.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-500">{idx + 1}</td>
                    <td className="px-4 py-3 flex items-center gap-2">
                      <DocumentTextIcon className="w-4 h-4 text-slate-400" />
                      <span className="font-medium text-slate-900 truncate max-w-[200px]">{lesson.title}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-700">{lesson.view_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ClockIcon className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-800">Hoạt động gần đây</h2>
            </div>
            <button onClick={handleViewAllActivities} className="text-sm font-medium text-blue-600 hover:text-blue-700 cursor-pointer">Xem tất cả &rarr;</button>
          </div>
          <div className="space-y-4 mt-2">
            {recentActivities.map((act) => (
              <div key={act.id} className="flex items-start gap-4">
                <div className={`p-2 rounded-lg mt-1 ${act.type === 'quiz' ? 'bg-rose-100 text-rose-600' :
                    act.type === 'document' ? 'bg-purple-100 text-purple-600' :
                      'bg-green-100 text-green-600'
                  }`}>
                  {act.type === 'quiz' ? <ClipboardDocumentCheckIcon className="w-4 h-4" /> :
                    act.type === 'document' ? <DocumentTextIcon className="w-4 h-4" /> :
                      <BookOpenIcon className="w-4 h-4" />}
                </div>
                <div className="flex-1">
                  <p className="text-sm text-slate-800">
                    <span className="font-semibold">{act.user_name}</span> {act.action} <span className="font-medium">{act.target}</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">{act.time_ago}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>


      {/* 1. Activity Log Modal (Xem tất cả Hoạt động gần đây) */}
      {isActivityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                  <ClockIcon className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">Nhật ký hoạt động</h2>
                  <p className="text-sm text-slate-500">Danh sách 50 hoạt động gần đây nhất của sinh viên</p>
                </div>
              </div>
              <button
                onClick={() => setIsActivityModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {loadingActivities ? (
                <div className="text-center py-12 text-slate-500 flex flex-col items-center gap-2">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  <span>Đang tải nhật ký hoạt động...</span>
                </div>
              ) : fullActivities.length === 0 ? (
                <div className="text-center py-12 text-slate-500">Chưa có hoạt động nào.</div>
              ) : (
                <div className="space-y-3">
                  {fullActivities.map((act) => (
                    <div key={act.id} className="flex items-start gap-4 p-3.5 hover:bg-slate-50 rounded-xl transition-colors border border-transparent hover:border-slate-100">
                      <div className={`p-2 rounded-lg mt-0.5 ${act.type === 'quiz' ? 'bg-rose-100 text-rose-600' :
                          act.type === 'flashcard_set' ? 'bg-amber-100 text-amber-600' :
                            'bg-blue-100 text-blue-600'
                        }`}>
                        {act.type === 'quiz' ? <ClipboardDocumentCheckIcon className="w-5 h-5" /> :
                          act.type === 'flashcard_set' ? <BookOpenIcon className="w-5 h-5" /> :
                            <DocumentTextIcon className="w-5 h-5" />}
                      </div>
                      <div className="flex-1">
                        <p className="text-slate-800 text-sm leading-relaxed">
                          <span className="font-semibold text-slate-900">{act.user_name}</span>{" "}
                          <span className="text-slate-600">{act.action}</span>{" "}
                          <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md inline-block my-0.5">
                            {act.target || act.item_title}
                          </span>
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-slate-400">{act.time_ago}</span>
                          <span className="text-xs text-slate-300">•</span>
                          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${act.type === 'quiz' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                              act.type === 'flashcard_set' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                                'bg-blue-50 text-blue-700 border border-blue-100'
                            }`}>
                            {act.type === 'quiz' ? 'Bài kiểm tra' : act.type === 'flashcard_set' ? 'Bộ Flashcard' : 'Bài học lý thuyết'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setIsActivityModalOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 hover:bg-white transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Popular Lessons Modal (Xem tất cả Bài học truy cập nhiều nhất) */}
      {isPopularModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-red-50 text-red-500 rounded-xl">
                  <FireIcon className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">Bài học truy cập nhiều nhất</h2>
                  <p className="text-sm text-slate-500">Bảng xếp hạng chi tiết mức độ quan tâm và lượt học của sinh viên</p>
                </div>
              </div>
              <button
                onClick={() => setIsPopularModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1">
              {loadingPopularLessons ? (
                <div className="text-center py-16 text-slate-500 flex flex-col items-center gap-3">
                  <div className="w-8 h-8 border-4 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                  <span>Đang tải bảng xếp hạng bài học...</span>
                </div>
              ) : fullPopularLessons.length === 0 ? (
                <div className="text-center py-16 text-slate-500">Chưa có dữ liệu bài học.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-y border-slate-100">
                      <tr>
                        <th className="px-4 py-3 font-semibold text-center w-16">#</th>
                        <th className="px-4 py-3 font-semibold">Tên bài học</th>
                        <th className="px-4 py-3 font-semibold">Chủ đề</th>
                        <th className="px-4 py-3 font-semibold text-center">Thể loại</th>
                        <th className="px-4 py-3 font-semibold text-center">Tỷ lệ hoàn thành</th>
                        <th className="px-4 py-3 font-semibold text-right">Lượt truy cập</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {fullPopularLessons.map((lesson, idx) => {
                        const rankBadge = idx === 0 ? "bg-amber-100 text-amber-800 border-amber-300 font-bold" :
                          idx === 1 ? "bg-slate-200 text-slate-800 border-slate-300 font-bold" :
                            idx === 2 ? "bg-orange-100 text-orange-800 border-orange-300 font-bold" :
                              "text-slate-500";
                        return (
                          <tr key={lesson.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-4 py-3 text-center">
                              {idx < 3 ? (
                                <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs border ${rankBadge}`}>
                                  {idx + 1}
                                </span>
                              ) : (
                                <span className="text-slate-400 font-medium">{idx + 1}</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span className="font-semibold text-slate-900 block max-w-sm truncate" title={lesson.title}>
                                {lesson.title}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-xs px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md font-medium whitespace-nowrap">
                                {lesson.topic_name}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full ${lesson.content_type === 'quiz' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                                  lesson.content_type === 'flashcard_set' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                                    'bg-blue-50 text-blue-700 border border-blue-200'
                                }`}>
                                {lesson.content_type === 'quiz' ? 'Trắc nghiệm' :
                                  lesson.content_type === 'flashcard_set' ? 'Flashcard' : 'Lý thuyết'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className="bg-emerald-500 h-1.5 rounded-full"
                                    style={{ width: `${Math.min(100, lesson.completion_rate || 0)}%` }}
                                  ></div>
                                </div>
                                <span className="text-xs font-semibold text-slate-600">{lesson.completion_rate}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className="font-mono font-bold text-slate-900 text-sm">{lesson.view_count}</span>
                              <span className="text-xs text-slate-400 ml-1">lượt</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">
                Hiển thị {fullPopularLessons.length} bài học có lượt tương tác cao nhất
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsPopularModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 hover:bg-white transition-colors"
                >
                  Đóng
                </button>
                <button
                  onClick={() => {
                    setIsPopularModalOpen(false);
                    navigate('/admin/content');
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-colors"
                >
                  Đến Quản lý nội dung &rarr;
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
