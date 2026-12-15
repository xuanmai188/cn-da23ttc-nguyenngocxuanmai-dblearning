import React, { useState, useEffect, useMemo } from 'react';
import { adminApi } from '../../api/adminApi';
import { 
  UsersIcon, 
  AcademicCapIcon, 
  DocumentDuplicateIcon, 
  ChartBarIcon,
  ArrowPathIcon,
  CalendarDaysIcon,
  SparklesIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';
import { 
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area
} from 'recharts';

export default function Statistics() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);

  // Time filter state
  const [rangeType, setRangeType] = useState('30d');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [customOpen, setCustomOpen] = useState(false);

  // Table filters & sorting
  const [topicSortField, setTopicSortField] = useState('sessions');
  const [topicSortDir, setTopicSortDir] = useState('desc');
  const [topicPage, setTopicPage] = useState(1);
  const topicPageSize = 5;

  const [recSearch, setRecSearch] = useState('');
  const [recTypeFilter, setRecTypeFilter] = useState('all');
  const [recSortBy, setRecSortBy] = useState('times_recommended');
  const [recPage, setRecPage] = useState(1);
  const recPageSize = 5;

  const fetchStats = async (range = rangeType, start = startDate, end = endDate, isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const params = { range_type: range };
      if (range === 'custom') {
        if (!start || !end) {
          setError('Vui lòng chọn đầy đủ ngày bắt đầu và ngày kết thúc');
          setLoading(false);
          setRefreshing(false);
          return;
        }
        params.start_date = start;
        params.end_date = end;
      }

      const data = await adminApi.getFullStatistics(params);
      setStats(data);
      if (data.filter_info) {
        if (!startDate) setStartDate(data.filter_info.start_date);
        if (!endDate) setEndDate(data.filter_info.end_date);
      }
    } catch (err) {
      console.error('Lỗi khi tải thống kê:', err);
      const msg = err.response?.data?.detail || 'Không thể tải dữ liệu thống kê từ máy chủ. Vui lòng thử lại sau.';
      setError(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats('30d');
  }, []);

  const handleRangeChange = (type) => {
    setRangeType(type);
    setTopicPage(1);
    setRecPage(1);
    if (type === 'custom') {
      setCustomOpen(true);
    } else {
      setCustomOpen(false);
      fetchStats(type, '', '');
    }
  };

  const handleApplyCustom = (e) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      setError('Vui lòng nhập cả ngày bắt đầu và kết thúc');
      return;
    }
    setRangeType('custom');
    setTopicPage(1);
    setRecPage(1);
    fetchStats('custom', startDate, endDate);
  };

  // Helper for topic sorting
  const sortedTopics = useMemo(() => {
    if (!stats?.topic_activities) return [];
    return [...stats.topic_activities].sort((a, b) => {
      let valA = a[topicSortField];
      let valB = b[topicSortField];
      if (valA === null || valA === undefined) valA = -1;
      if (valB === null || valB === undefined) valB = -1;
      if (typeof valA === 'string') {
        return topicSortDir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return topicSortDir === 'asc' ? valA - valB : valB - valA;
    });
  }, [stats?.topic_activities, topicSortField, topicSortDir]);

  const handleTopicSort = (field) => {
    setTopicPage(1);
    if (topicSortField === field) {
      setTopicSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setTopicSortField(field);
      setTopicSortDir('desc');
    }
  };

  const totalTopicPages = Math.ceil(sortedTopics.length / topicPageSize) || 1;
  const safeTopicPage = Math.min(topicPage, totalTopicPages);
  const paginatedTopics = useMemo(() => {
    const start = (safeTopicPage - 1) * topicPageSize;
    return sortedTopics.slice(start, start + topicPageSize);
  }, [sortedTopics, safeTopicPage]);

  // Helper for top recommendations filtering & sorting
  const filteredRecs = useMemo(() => {
    if (!stats?.top_recommendations) return [];
    let list = [...stats.top_recommendations];

    if (recTypeFilter !== 'all') {
      list = list.filter(item => item.content_type === recTypeFilter);
    }

    if (recSearch.trim()) {
      const q = recSearch.toLowerCase();
      list = list.filter(item => 
        item.title?.toLowerCase().includes(q) || 
        item.topic_name?.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      if (recSortBy === 'times_recommended') return b.times_recommended - a.times_recommended;
      if (recSortBy === 'times_clicked') return b.times_clicked - a.times_clicked;
      if (recSortBy === 'ctr') return b.ctr - a.ctr;
      return 0;
    });

    return list;
  }, [stats?.top_recommendations, recTypeFilter, recSearch, recSortBy]);

  const totalRecPages = Math.ceil(filteredRecs.length / recPageSize) || 1;
  const safeRecPage = Math.min(recPage, totalRecPages);
  const paginatedRecs = useMemo(() => {
    const start = (safeRecPage - 1) * recPageSize;
    return filteredRecs.slice(start, start + recPageSize);
  }, [filteredRecs, safeRecPage]);

  const getVisiblePages = (current, total) => {
    if (total <= 5) {
      return Array.from({ length: total }, (_, idx) => idx + 1);
    }
    const pages = [1];
    if (current > 3) pages.push('ellipsis-left');
    const start = Math.max(2, current === total ? current - 2 : current - 1);
    const end = Math.min(total - 1, current === 1 ? current + 2 : current + 1);
    for (let p = start; p <= end; p += 1) {
      pages.push(p);
    }
    if (current < total - 2) pages.push('ellipsis-right');
    pages.push(total);
    return pages;
  };

  // Loading skeleton state
  if (loading && !stats) {
    return (
      <div className="pb-12 space-y-8 animate-pulse">
        {/* Title skeleton */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-2">
            <div className="h-8 w-64 bg-slate-200 rounded-lg"></div>
            <div className="h-4 w-96 bg-slate-200 rounded-md"></div>
          </div>
          <div className="h-10 w-80 bg-slate-200 rounded-xl"></div>
        </div>

        {/* 4 Cards skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 bg-slate-200 rounded-xl"></div>
                <div className="w-16 h-4 bg-slate-200 rounded"></div>
              </div>
              <div className="space-y-2">
                <div className="h-8 w-24 bg-slate-200 rounded"></div>
                <div className="h-4 w-36 bg-slate-200 rounded"></div>
              </div>
            </div>
          ))}
        </div>

        {/* Charts skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 h-80"></div>
          <div className="bg-white rounded-2xl p-6 border border-slate-200 h-80"></div>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !stats) {
    return (
      <div className="py-16 text-center max-w-lg mx-auto">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-200">
          <ExclamationTriangleIcon className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">Đã xảy ra lỗi khi tải thống kê</h3>
        <p className="text-slate-500 text-sm mb-6">{error}</p>
        <button
          onClick={() => fetchStats('30d')}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors shadow-sm"
        >
          <ArrowPathIcon className="w-4 h-4" />
          Thử tải lại
        </button>
      </div>
    );
  }

  // --- DATA PREPARATION ---
  const userStructureData = [
    { name: 'Học viên (hoạt động)', value: stats.users.active_students || 0, color: '#2563eb' },
    { name: 'Quản trị viên', value: stats.users.admins || 0, color: '#8b5cf6' },
    ...(stats.users.blocked > 0 ? [{ name: 'Tài khoản bị khóa', value: stats.users.blocked, color: '#ef4444' }] : [])
  ];
  const totalUsersWithRoles = (stats.users.active_students || 0) + (stats.users.admins || 0) + (stats.users.blocked || 0);
  const activeStudentRate = totalUsersWithRoles > 0 ? Math.round(((stats.users.active_students || 0) / totalUsersWithRoles) * 100) : 0;

  const perfData = [
    { 
      name: 'Tỷ lệ hoàn thành', 
      value: stats.performance.completion_rate !== null ? stats.performance.completion_rate : 0, 
      display: stats.performance.completion_rate !== null ? `${stats.performance.completion_rate}%` : 'Chưa có',
      fill: '#10b981' 
    },
    { 
      name: 'Điểm Quiz TB', 
      value: stats.performance.avg_quiz_score !== null ? stats.performance.avg_quiz_score : 0, 
      display: stats.performance.avg_quiz_score !== null ? `${stats.performance.avg_quiz_score}/100` : 'Chưa có',
      fill: '#f59e0b' 
    },
    { 
      name: 'Phiên làm Quiz', 
      value: stats.performance.quiz_attempt_rate !== null ? stats.performance.quiz_attempt_rate : 0, 
      display: stats.performance.quiz_attempt_rate !== null ? `${stats.performance.quiz_attempt_rate}%` : 'Chưa có',
      fill: '#8b5cf6' 
    },
    { 
      name: 'Truy cập tài liệu', 
      value: stats.performance.document_view_rate !== null ? stats.performance.document_view_rate : 0, 
      display: stats.performance.document_view_rate !== null ? `${stats.performance.document_view_rate}%` : 'Chưa có',
      fill: '#3b82f6' 
    },
  ];

  const contentDistData = [
    { name: 'Tài liệu đọc', value: stats.content_distribution.document || 0, color: '#3b82f6' },
    { name: 'Bài kiểm tra Quiz', value: stats.content_distribution.quiz || 0, color: '#f59e0b' },
    { name: 'Bộ Flashcard', value: stats.content_distribution.flashcard_set || 0, color: '#10b981' },
  ];
  const hasContentData = contentDistData.some(d => d.value > 0);

  // Content type label helper
  const getContentTypeBadge = (type) => {
    switch (type) {
      case 'document':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">Tài liệu</span>;
      case 'quiz':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">Quiz</span>;
      case 'flashcard_set':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">Flashcard</span>;
      case 'video':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-50 text-red-700 border border-red-200">Video</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700">{type}</span>;
    }
  };

  // Check if timeline has any data
  const hasTimelineData = stats.timeline && stats.timeline.some(t => t.sessions > 0 || t.quizzes > 0 || t.rec_clicks > 0);

  return (
    <div className="pb-16 max-w-7xl mx-auto space-y-8">
      {/* 1. HEADER & TIME FILTER BAR */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Thống kê hệ thống</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              DB Learning
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Báo cáo phân tích dữ liệu học tập, hiệu suất và đánh giá hiệu quả hệ thống gợi ý môn Cơ sở dữ liệu.
          </p>
          {stats.filter_info?.display_range && (
            <div className="flex items-center gap-1.5 mt-2 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200/80 px-3 py-1 rounded-lg w-fit">
              <CalendarDaysIcon className="w-4 h-4 text-blue-600" />
              <span>Khoảng thời gian đang áp dụng: <strong className="text-blue-700 font-semibold">{stats.filter_info.display_range}</strong></span>
            </div>
          )}
        </div>

        {/* Filter buttons */}
        <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto">
          <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200/60 shadow-inner">
            <button
              onClick={() => handleRangeChange('7d')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                rangeType === '7d' 
                  ? 'bg-white text-blue-600 shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              7 ngày qua
            </button>
            <button
              onClick={() => handleRangeChange('30d')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                rangeType === '30d' 
                  ? 'bg-white text-blue-600 shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              30 ngày qua
            </button>
            <button
              onClick={() => handleRangeChange('this_month')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                rangeType === 'this_month' 
                  ? 'bg-white text-blue-600 shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tháng này
            </button>
            <button
              onClick={() => handleRangeChange('custom')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                rangeType === 'custom' 
                  ? 'bg-white text-blue-600 shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tùy chọn
            </button>
          </div>

          <button
            onClick={() => fetchStats(rangeType, startDate, endDate, true)}
            disabled={refreshing}
            title="Làm mới dữ liệu"
            className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 rounded-xl transition-all"
          >
            <ArrowPathIcon className={`w-4 h-4 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Custom Date Range Picker Accordion */}
      {customOpen && (
        <form onSubmit={handleApplyCustom} className="bg-blue-50/70 border border-blue-200/80 rounded-2xl p-4 flex flex-wrap items-center gap-4 transition-all">
          <div className="flex items-center gap-2 text-sm text-blue-900 font-medium">
            <CalendarDaysIcon className="w-5 h-5 text-blue-600" />
            <span>Chọn khoảng thời gian tùy chỉnh:</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Từ ngày:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Đến ngày:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <button
            type="submit"
            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
          >
            Áp dụng bộ lọc
          </button>
        </form>
      )}

      {/* 2. OVERVIEW KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1: Tổng người dùng */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-xl bg-blue-100/70 flex items-center justify-center text-blue-600">
              <UsersIcon className="w-6 h-6" />
            </div>
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Hệ thống</span>
          </div>
          <div className="mt-4">
            <p className="text-sm font-medium text-slate-500">Tổng người dùng</p>
            <p className="text-3xl font-bold text-slate-900 mt-1">{stats.overview.total_users || 0}</p>
            <p className="text-xs text-slate-400 mt-1.5">
              Toàn hệ thống ({stats.users.students} Học viên · {stats.users.admins} Admin)
            </p>
          </div>
        </div>

        {/* Card 2: Người dùng hoạt động */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-xl bg-emerald-100/70 flex items-center justify-center text-emerald-600">
              <AcademicCapIcon className="w-6 h-6" />
            </div>
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Trong kỳ
            </span>
          </div>
          <div className="mt-4">
            <p className="text-sm font-medium text-slate-500">Người dùng hoạt động</p>
            <p className="text-3xl font-bold text-slate-900 mt-1">{stats.overview.active_users || 0}</p>
            <p className="text-xs text-slate-400 mt-1.5">
              Học viên có hoạt động học bài hoặc làm quiz trong kỳ
            </p>
          </div>
        </div>

        {/* Card 3: Tổng số nội dung */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-xl bg-violet-100/70 flex items-center justify-center text-violet-600">
              <DocumentDuplicateIcon className="w-6 h-6" />
            </div>
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Kho học liệu</span>
          </div>
          <div className="mt-4">
            <p className="text-sm font-medium text-slate-500">Tổng số nội dung</p>
            <p className="text-3xl font-bold text-slate-900 mt-1">{stats.overview.total_items || 0}</p>
            <p className="text-xs text-slate-400 mt-1.5">
              {stats.content_distribution.document} Tài liệu · {stats.content_distribution.quiz} Quiz · {stats.content_distribution.flashcard_set} Flashcard
            </p>
          </div>
        </div>

        {/* Card 4: Điểm Quiz TB */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-xl bg-amber-100/70 flex items-center justify-center text-amber-600">
              <ChartBarIcon className="w-6 h-6" />
            </div>
            <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              Thang 100
            </span>
          </div>
          <div className="mt-4">
            <p className="text-sm font-medium text-slate-500">Điểm Quiz trung bình</p>
            <p className="text-3xl font-bold text-slate-900 mt-1">
              {stats.overview.avg_quiz_score !== null ? `${stats.overview.avg_quiz_score}` : 'Chưa có'}
            </p>
            <p className="text-xs text-slate-400 mt-1.5">
              {stats.overview.avg_quiz_score !== null ? 'Tính trên các kết quả nộp bài trong kỳ' : 'Không có bài làm quiz trong khoảng này'}
            </p>
          </div>
        </div>
      </div>

      {/* 3 & 4. ROW: USER STRUCTURE & LEARNING PERFORMANCE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Biểu đồ cơ cấu người dùng */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-800">Cơ cấu Người dùng</h2>
              <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                Tổng: {totalUsersWithRoles} tài khoản
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">Tỷ lệ phân chia theo vai trò và trạng thái hoạt động tài khoản.</p>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={userStructureData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {userStructureData.map((entry, index) => (
                    <Cell key={`role-cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value, name) => [`${value} tài khoản`, name]}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center border-t border-slate-100 pt-4">
            <div className="p-2 bg-blue-50/50 rounded-xl">
              <p className="text-xs text-slate-500">Học viên hoạt động</p>
              <p className="text-lg font-bold text-blue-600 mt-0.5">{stats.users.active_students || 0} ({activeStudentRate}%)</p>
            </div>
            <div className="p-2 bg-purple-50/50 rounded-xl">
              <p className="text-xs text-slate-500">Quản trị viên</p>
              <p className="text-lg font-bold text-purple-600 mt-0.5">{stats.users.admins || 0}</p>
            </div>
            <div className="p-2 bg-red-50/50 rounded-xl">
              <p className="text-xs text-slate-500">Tài khoản bị khóa</p>
              <p className="text-lg font-bold text-red-500 mt-0.5">{stats.users.blocked || 0}</p>
            </div>
          </div>
        </div>

        {/* Biểu đồ hiệu suất học tập */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-800">Chỉ số Hiệu suất Học tập</h2>
              <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                {stats.performance.total_sessions} phiên học
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">Đo lường mức độ hoàn tất bài học, điểm số và loại hình hoạt động được sinh viên lựa chọn.</p>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={perfData}
                margin={{ top: 20, right: 20, left: -10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} domain={[0, 100]} />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  formatter={(val, name, item) => [item.payload.display, item.payload.name]}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={48}>
                  {perfData.map((entry, index) => (
                    <Cell key={`perf-cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 block"></span>
              Đã hoàn thành: <strong>{stats.performance.completed_sessions}</strong> / {stats.performance.total_sessions} phiên
            </span>
            <span>Thang đo chuẩn hóa: <strong>0 - 100</strong></span>
          </div>
        </div>
      </div>

      {/* 5 & 6. ROW: CONTENT DISTRIBUTION & RECOMMENDATION EFFECTIVENESS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Phân bố nội dung học tập */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-800">Phân bố Nội dung Học tập</h2>
              <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                {stats.overview.total_items || 0} nội dung
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">Cơ cấu bài học và tài liệu được biên soạn phục vụ học phần Cơ sở dữ liệu.</p>
          </div>

          {!hasContentData ? (
            <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">
              Chưa có nội dung nào trong hệ thống.
            </div>
          ) : (
            <div className="h-[240px] w-full flex items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={contentDistData}
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    innerRadius={45}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {contentDistData.map((entry, index) => (
                      <Cell key={`content-cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value, name) => [`${value} mục`, name]}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="middle" align="right" layout="vertical" iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="mt-4 grid grid-cols-3 gap-3 text-center border-t border-slate-100 pt-3 text-xs">
            <div className="bg-blue-50/50 py-2.5 px-2 rounded-xl border border-blue-100/60">
              <p className="text-slate-500 font-medium">Tài liệu đọc</p>
              <p className="font-bold text-blue-600 text-base mt-0.5">{stats.content_distribution.document || 0}</p>
            </div>
            <div className="bg-amber-50/50 py-2.5 px-2 rounded-xl border border-amber-100/60">
              <p className="text-slate-500 font-medium">Bài kiểm tra Quiz</p>
              <p className="font-bold text-amber-600 text-base mt-0.5">{stats.content_distribution.quiz || 0}</p>
            </div>
            <div className="bg-emerald-50/50 py-2.5 px-2 rounded-xl border border-emerald-100/60">
              <p className="text-slate-500 font-medium">Bộ Flashcard</p>
              <p className="font-bold text-emerald-600 text-base mt-0.5">{stats.content_distribution.flashcard_set || 0}</p>
            </div>
          </div>
        </div>

        {/* Hiệu quả hệ thống gợi ý AI */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <SparklesIcon className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-800">Hiệu quả Hệ thống Gợi ý (AI)</h2>
              </div>
              <span className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200/80 px-2.5 py-1 rounded-full">
                Cá nhân hóa lộ trình
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Đánh giá độ tương tác của sinh viên với các nội dung do thuật toán đề xuất dựa trên năng lực.
            </p>
          </div>

          <div className="space-y-4">
            {/* 2 stat boxes */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-4">
                <p className="text-xs font-medium text-slate-500">Lượt đề xuất đã sinh</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{stats.recommendations.total}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Phân phối đến sinh viên</p>
              </div>
              <div className="bg-blue-50/60 border border-blue-200/60 rounded-xl p-4">
                <p className="text-xs font-medium text-blue-700">Lượt nhấp vào gợi ý</p>
                <p className="text-2xl font-bold text-blue-700 mt-1">{stats.recommendations.clicked}</p>
                <p className="text-[11px] text-blue-500 mt-0.5">Sinh viên chọn học</p>
              </div>
            </div>

            {/* CTR Progress Bar */}
            <div className="bg-slate-50/70 rounded-xl p-3.5 border border-slate-200/60">
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-xs font-semibold text-slate-700">Tỷ lệ tương tác nhấp (CTR)</span>
                <span className="text-sm font-bold text-emerald-600">
                  {stats.recommendations.click_rate !== null ? `${stats.recommendations.click_rate}%` : 'Chưa đủ dữ liệu'}
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${stats.recommendations.click_rate || 0}%` }}
                ></div>
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Công thức: (Lượt nhấp / Lượt đề xuất) × 100%
              </p>
            </div>

            {/* Completion metrics */}
            <div className="flex items-center justify-between p-3.5 bg-slate-50/70 rounded-xl border border-slate-200/60">
              <div>
                <p className="text-xs font-semibold text-slate-700">Hoàn thành nội dung từ gợi ý</p>
                <p className="text-[11px] text-slate-400">Sinh viên hoàn thành phiên học sau khi nhấp</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-slate-900">{stats.recommendations.completed} lượt</p>
                <p className="text-xs font-medium text-emerald-600">
                  {stats.recommendations.completion_rate !== null ? `${stats.recommendations.completion_rate}% hoàn tất` : 'Chưa có lượt hoàn thành'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500">
            <InformationCircleIcon className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <span>
              {stats.recommendations.tracking_note}
            </span>
          </div>
        </div>
      </div>

      {/* 7. ROW: ACTIVITY TREND CHART */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Biểu đồ Xu hướng Hoạt động</h2>
            <p className="text-xs text-slate-400 mt-0.5">Số lượng phiên học, lượt kiểm tra và tương tác gợi ý diễn ra theo từng ngày.</p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <span className="flex items-center gap-1.5 text-blue-600">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 block"></span>
              Phiên học bài
            </span>
            <span className="flex items-center gap-1.5 text-amber-600">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 block"></span>
              Làm Quiz
            </span>
            <span className="flex items-center gap-1.5 text-emerald-600">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block"></span>
              Nhấp gợi ý
            </span>
          </div>
        </div>

        {!hasTimelineData ? (
          <div className="h-[280px] flex flex-col items-center justify-center text-slate-400 text-sm">
            <CalendarDaysIcon className="w-10 h-10 text-slate-300 mb-2" />
            <p>Không có hoạt động học tập nào trong khoảng thời gian đã chọn.</p>
            <p className="text-xs text-slate-400 mt-1">Hãy thử mở rộng bộ lọc thời gian để xem các chuỗi hoạt động trước đó.</p>
          </div>
        ) : (
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.timeline} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSessions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0}/>
                  </linearGradient>
                  <linearGradient id="colorQuizzes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0}/>
                  </linearGradient>
                  <linearGradient id="colorClicks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="display_date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 11, fill: '#64748b' }} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 11, fill: '#64748b' }} 
                  allowDecimals={false}
                />
                <Tooltip 
                  formatter={(value, name) => {
                    if (name === 'sessions') return [`${value} phiên`, 'Học bài'];
                    if (name === 'quizzes') return [`${value} bài`, 'Làm Quiz'];
                    if (name === 'rec_clicks') return [`${value} lượt`, 'Nhấp gợi ý'];
                    return [value, name];
                  }}
                  labelFormatter={(label) => `Ngày ${label}`}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="sessions" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorSessions)" />
                <Area type="monotone" dataKey="quizzes" stroke="#f59e0b" strokeWidth={2} fillOpacity={1} fill="url(#colorQuizzes)" />
                <Area type="monotone" dataKey="rec_clicks" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorClicks)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 8. ROW: ACTIVITY BY TOPIC */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 overflow-hidden">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Hoạt động theo Chủ đề Cơ sở Dữ liệu</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Phân tích phân bố học tập và kết quả bài kiểm tra theo {sortedTopics.length} chủ đề chuyên môn.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>Nhấn vào tiêu đề cột để sắp xếp</span>
            {totalTopicPages > 1 && (
              <span className="font-semibold text-blue-700 bg-blue-50 border border-blue-200/80 px-2.5 py-1 rounded-full">
                Trang {safeTopicPage} / {totalTopicPages}
              </span>
            )}
          </div>
        </div>

        <div className="overflow-x-auto -mx-6 px-6">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th 
                  onClick={() => handleTopicSort('name')}
                  className="pb-3 cursor-pointer hover:text-blue-600 transition-colors"
                >
                  Tên chủ đề {topicSortField === 'name' ? (topicSortDir === 'asc' ? '↑' : '↓') : ''}
                </th>
                <th 
                  onClick={() => handleTopicSort('item_count')}
                  className="pb-3 text-center cursor-pointer hover:text-blue-600 transition-colors"
                >
                  Số nội dung {topicSortField === 'item_count' ? (topicSortDir === 'asc' ? '↑' : '↓') : ''}
                </th>
                <th 
                  onClick={() => handleTopicSort('sessions')}
                  className="pb-3 text-center cursor-pointer hover:text-blue-600 transition-colors"
                >
                  Lượt học {topicSortField === 'sessions' ? (topicSortDir === 'asc' ? '↑' : '↓') : ''}
                </th>
                <th 
                  onClick={() => handleTopicSort('quiz_count')}
                  className="pb-3 text-center cursor-pointer hover:text-blue-600 transition-colors"
                >
                  Lượt làm Quiz {topicSortField === 'quiz_count' ? (topicSortDir === 'asc' ? '↑' : '↓') : ''}
                </th>
                <th 
                  onClick={() => handleTopicSort('avg_quiz_score')}
                  className="pb-3 text-center cursor-pointer hover:text-blue-600 transition-colors"
                >
                  Điểm Quiz TB {topicSortField === 'avg_quiz_score' ? (topicSortDir === 'asc' ? '↑' : '↓') : ''}
                </th>
                <th 
                  onClick={() => handleTopicSort('completion_rate')}
                  className="pb-3 text-center cursor-pointer hover:text-blue-600 transition-colors"
                >
                  Tỷ lệ hoàn thành {topicSortField === 'completion_rate' ? (topicSortDir === 'asc' ? '↑' : '↓') : ''}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {paginatedTopics.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">
                    Chưa có dữ liệu chủ đề nào.
                  </td>
                </tr>
              ) : (
                paginatedTopics.map((topic, idx) => {
                  const globalTopicIdx = (safeTopicPage - 1) * topicPageSize + idx + 1;
                  return (
                  <tr key={topic.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pr-4 font-medium text-slate-800">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold flex items-center justify-center shrink-0">
                          {globalTopicIdx}
                        </span>
                        <span>{topic.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center text-slate-600 font-medium">
                      {topic.item_count}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                        {topic.sessions} lượt
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-slate-600">
                      {topic.quiz_count > 0 ? (
                        <span className="font-semibold text-slate-800">{topic.quiz_count}</span>
                      ) : (
                        <span className="text-slate-400 text-xs">0</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {topic.avg_quiz_score !== null ? (
                        <span className={`font-bold text-xs px-2 py-0.5 rounded ${
                          topic.avg_quiz_score >= 80 ? 'bg-emerald-100 text-emerald-800' :
                          topic.avg_quiz_score >= 60 ? 'bg-blue-100 text-blue-800' :
                          topic.avg_quiz_score >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {topic.avg_quiz_score}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="py-3.5 pl-4 text-center">
                      {topic.completion_rate !== null ? (
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-16 bg-slate-200 rounded-full h-1.5 overflow-hidden hidden sm:block">
                            <div 
                              className="bg-emerald-500 h-1.5 rounded-full" 
                              style={{ width: `${topic.completion_rate}%` }}
                            ></div>
                          </div>
                          <span className="font-semibold text-xs text-slate-700">{topic.completion_rate}%</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination for topics */}
        {totalTopicPages > 1 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 pt-4 mt-4">
            <span className="text-xs text-slate-500">
              Hiển thị {((safeTopicPage - 1) * topicPageSize) + 1}–{Math.min(safeTopicPage * topicPageSize, sortedTopics.length)} trong tổng số {sortedTopics.length} chủ đề
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setTopicPage(Math.max(safeTopicPage - 1, 1))}
                disabled={safeTopicPage === 1}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeftIcon className="w-3.5 h-3.5" />
                <span>Trước</span>
              </button>
              {getVisiblePages(safeTopicPage, totalTopicPages).map((pageItem) => (
                typeof pageItem === 'number' ? (
                  <button
                    key={`topic-page-${pageItem}`}
                    type="button"
                    onClick={() => setTopicPage(pageItem)}
                    className={`min-w-[30px] h-[30px] px-2 rounded-lg text-xs font-semibold transition-all ${
                      safeTopicPage === pageItem
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {pageItem}
                  </button>
                ) : (
                  <span key={`topic-${pageItem}`} className="px-1.5 text-xs text-slate-400 select-none">
                    …
                  </span>
                )
              ))}
              <button
                type="button"
                onClick={() => setTopicPage(Math.min(safeTopicPage + 1, totalTopicPages))}
                disabled={safeTopicPage === totalTopicPages}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <span>Sau</span>
                <ChevronRightIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 9. ROW: TOP RECOMMENDED ITEMS TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 overflow-hidden">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <SparklesIcon className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-800">Nội dung được Hệ thống Đề xuất Nhiều nhất</h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Danh sách chi tiết các tài liệu, quiz được thuật toán cá nhân hóa phân phối và hiệu quả nhấp học thực tế.
            </p>
          </div>

          {/* Search & Type filter */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-64">
              <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Tìm theo tên bài học..."
                value={recSearch}
                onChange={(e) => {
                  setRecSearch(e.target.value);
                  setRecPage(1);
                }}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={recTypeFilter}
              onChange={(e) => {
                setRecTypeFilter(e.target.value);
                setRecPage(1);
              }}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="all">Tất cả loại nội dung</option>
              <option value="document">Tài liệu đọc</option>
              <option value="quiz">Bài kiểm tra Quiz</option>
              <option value="flashcard_set">Bộ Flashcard</option>
            </select>

            <select
              value={recSortBy}
              onChange={(e) => {
                setRecSortBy(e.target.value);
                setRecPage(1);
              }}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="times_recommended">Đề xuất nhiều nhất</option>
              <option value="times_clicked">Lượt nhấp nhiều nhất</option>
              <option value="ctr">Tỷ lệ CTR cao nhất</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto -mx-6 px-6">
          <table className="w-full text-left border-collapse min-w-[750px]">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 w-12 text-center">#</th>
                <th className="pb-3">Tên nội dung</th>
                <th className="pb-3">Phân loại</th>
                <th className="pb-3">Chủ đề</th>
                <th className="pb-3 text-center">Lượt đề xuất</th>
                <th className="pb-3 text-center">Lượt nhấp</th>
                <th className="pb-3 text-center">Tỷ lệ CTR</th>
                <th className="pb-3 text-center">Lượt hoàn tất</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {paginatedRecs.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">
                    Không tìm thấy nội dung gợi ý nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                paginatedRecs.map((item, index) => {
                  const globalIdx = (safeRecPage - 1) * recPageSize + index + 1;
                  return (
                    <tr key={item.item_id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-2 text-center text-xs font-bold text-slate-400">
                        {globalIdx}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-800 max-w-xs">
                        <span className="line-clamp-1" title={item.title}>
                          {item.title}
                        </span>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        {getContentTypeBadge(item.content_type)}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500 whitespace-nowrap">
                        {item.topic_name}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-800">
                        {item.times_recommended}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                          item.times_clicked > 0 ? 'bg-blue-100 text-blue-800' : 'text-slate-400'
                        }`}>
                          {item.times_clicked}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`font-bold text-xs ${
                          item.ctr > 20 ? 'text-emerald-600' :
                          item.ctr > 0 ? 'text-blue-600' : 'text-slate-400'
                        }`}>
                          {item.ctr}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center text-xs text-slate-600">
                        {item.completed_count > 0 ? (
                          <span className="font-semibold text-emerald-600">{item.completed_count} lượt</span>
                        ) : (
                          <span className="text-slate-400">0</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalRecPages > 1 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 pt-4 mt-4">
            <span className="text-xs text-slate-500">
              Hiển thị {((safeRecPage - 1) * recPageSize) + 1}–{Math.min(safeRecPage * recPageSize, filteredRecs.length)} trong tổng số {filteredRecs.length} nội dung
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setRecPage(Math.max(safeRecPage - 1, 1))}
                disabled={safeRecPage === 1}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeftIcon className="w-3.5 h-3.5" />
                <span>Trước</span>
              </button>
              {getVisiblePages(safeRecPage, totalRecPages).map((pageItem) => (
                typeof pageItem === 'number' ? (
                  <button
                    key={`rec-page-${pageItem}`}
                    type="button"
                    onClick={() => setRecPage(pageItem)}
                    className={`min-w-[30px] h-[30px] px-2 rounded-lg text-xs font-semibold transition-all ${
                      safeRecPage === pageItem
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {pageItem}
                  </button>
                ) : (
                  <span key={`rec-${pageItem}`} className="px-1.5 text-xs text-slate-400 select-none">
                    …
                  </span>
                )
              ))}
              <button
                type="button"
                onClick={() => setRecPage(Math.min(safeRecPage + 1, totalRecPages))}
                disabled={safeRecPage === totalRecPages}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <span>Sau</span>
                <ChevronRightIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
