import React, { useState, useEffect, useMemo } from 'react';
import { reportApi } from '../../api/reportApi';
import { adminApi } from '../../api/adminApi';
import { 
  ArrowDownTrayIcon, 
  PrinterIcon,
  FunnelIcon,
  BookOpenIcon,
  CheckBadgeIcon,
  SparklesIcon,
  ClipboardDocumentListIcon,
  UsersIcon,
  CheckCircleIcon,
  ClockIcon,
  ChartBarIcon,
  AcademicCapIcon,
  CursorArrowRaysIcon,
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon,
  XMarkIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area, Legend, Cell
} from 'recharts';

export default function Reports() {
  const [activeTab, setActiveTab] = useState('activity');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState({ summary: {}, details: [] });
  const [topics, setTopics] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 8;
  
  // Filters
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    topicId: '',
    itemType: ''
  });

  // Local table search & filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal survey details
  const [selectedSurvey, setSelectedSurvey] = useState(null);

  useEffect(() => {
    adminApi.getTopics()
      .then(res => setTopics(res || []))
      .catch(console.error);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
    setSearchTerm('');
    fetchData();
  }, [activeTab, filters.topicId, filters.itemType]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (filters.startDate) params.start_date = filters.startDate;
      if (filters.endDate) params.end_date = filters.endDate;
      if (filters.topicId) params.topic_id = filters.topicId;
      if (filters.itemType) params.item_type = filters.itemType;

      let res;
      switch (activeTab) {
        case 'activity':
          res = await reportApi.getLearningActivity(params);
          break;
        case 'results':
          res = await reportApi.getLearningResults(params);
          break;
        case 'recommendations':
          res = await reportApi.getRecommendations(params);
          break;
        case 'surveys':
          res = await reportApi.getSurveys(params);
          break;
        default:
          break;
      }
      setData(res || { summary: {}, details: [] });
    } catch (err) {
      console.error('Lỗi tải báo cáo:', err);
      setError('Không thể tải dữ liệu báo cáo. Vui lòng thử lại sau.');
      setData({ summary: {}, details: [] });
    } finally {
      setLoading(false);
    }
  };

  const handleApplyDateFilter = (e) => {
    e.preventDefault();
    if (filters.startDate && filters.endDate && new Date(filters.startDate) > new Date(filters.endDate)) {
      alert('Ngày bắt đầu không được lớn hơn ngày kết thúc!');
      return;
    }
    fetchData();
  };

  const handleResetFilters = () => {
    setFilters({ startDate: '', endDate: '', topicId: '', itemType: '' });
  };

  // Export CSV with UTF-8 BOM
  const exportCSV = () => {
    if (!data.details || data.details.length === 0) {
      return alert('Không có dữ liệu để xuất!');
    }

    let csv = '';
    let headers = [];
    let rows = [];

    if (activeTab === 'activity') {
      headers = ['ID', 'Tên nội dung', 'Chủ đề', 'Loại nội dung', 'Lượt học', 'Lượt hoàn thành', 'Tỷ lệ hoàn thành (%)'];
      rows = data.details.map(d => [
        d.id,
        `"${(d.title || '').replace(/"/g, '""')}"`,
        `"${(d.topic || '').replace(/"/g, '""')}"`,
        d.type,
        d.views,
        d.completed,
        d.completion_rate
      ]);
    } else if (activeTab === 'results') {
      headers = ['Chủ đề', 'Số sinh viên', 'Số lượt làm', 'Tỷ lệ đạt (%)', 'Điểm trung bình'];
      rows = data.details.map(d => [
        `"${(d.topic || '').replace(/"/g, '""')}"`,
        d.students_count,
        d.attempts,
        d.pass_rate,
        d.avg_score
      ]);
    } else if (activeTab === 'recommendations') {
      headers = ['Mã gợi ý', 'Sinh viên', 'Nội dung đề xuất', 'Loại', 'Chủ đề', 'Điểm tương đồng', 'Trạng thái', 'Ngày tạo'];
      rows = data.details.map(d => [
        d.id,
        `"${(d.user_name || '').replace(/"/g, '""')}"`,
        `"${(d.item_title || '').replace(/"/g, '""')}"`,
        d.item_type,
        `"${(d.topic || '').replace(/"/g, '""')}"`,
        d.score,
        `"${d.interaction_status || (d.is_clicked ? 'Đã nhấp' : 'Chưa tương tác')}"`,
        `"${d.generated_at || ''}"`
      ]);
    } else if (activeTab === 'surveys') {
      headers = ['Mã khảo sát', 'Sinh viên', 'Điểm KT đầu vào', 'Đánh giá bản thân', 'Chủ đề quan tâm', 'Mục tiêu học tập', 'Ngày hoàn thành'];
      rows = data.details.map(d => [
        d.id,
        `"${(d.user_name || '').replace(/"/g, '""')}"`,
        d.knowledge_score,
        `"${(d.self_assessment || '').replace(/"/g, '""')}"`,
        `"${(d.interests || '').replace(/"/g, '""')}"`,
        `"${(d.goals || '').replace(/"/g, '""')}"`,
        `"${d.completed_at || ''}"`
      ]);
    }

    csv = headers.join(',') + '\n' + rows.map(r => r.join(',')).join('\n');
    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DBLearning_BaoCao_${activeTab}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Helper for content type badge
  const getContentTypeBadge = (type) => {
    switch (type) {
      case 'document':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">Tài liệu</span>;
      case 'quiz':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">Quiz</span>;
      case 'flashcard':
      case 'flashcard_set':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">Flashcard</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700">{type}</span>;
    }
  };

  // Filtered details based on search and status
  const filteredDetails = useMemo(() => {
    if (!data.details) return [];
    let list = [...data.details];

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      if (activeTab === 'activity') {
        list = list.filter(d => d.title?.toLowerCase().includes(q) || d.topic?.toLowerCase().includes(q));
      } else if (activeTab === 'results') {
        list = list.filter(d => d.topic?.toLowerCase().includes(q));
      } else if (activeTab === 'recommendations') {
        list = list.filter(d => d.user_name?.toLowerCase().includes(q) || d.item_title?.toLowerCase().includes(q) || d.topic?.toLowerCase().includes(q));
      } else if (activeTab === 'surveys') {
        list = list.filter(d => d.user_name?.toLowerCase().includes(q) || d.interests?.toLowerCase().includes(q));
      }
    }

    if (activeTab === 'recommendations' && statusFilter !== 'all') {
      list = list.filter(d => d.interaction_status === statusFilter);
    }

    return list;
  }, [data.details, searchTerm, statusFilter, activeTab]);

  const totalPages = Math.ceil(filteredDetails.length / ITEMS_PER_PAGE) || 1;
  const paginatedDetails = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredDetails.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredDetails, currentPage]);

  return (
    <div className="pb-16 max-w-7xl mx-auto space-y-6">
      {/* 1. HEADER & EXPORT ACTIONS */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Báo cáo hệ thống</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
              Quản trị DB Learning
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Phân tích số liệu hoạt động học tập, kết quả kiểm tra, hiệu quả thuật toán gợi ý và khảo sát đầu vào.
          </p>
        </div>
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button 
            onClick={exportCSV} 
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold rounded-xl transition-all border border-emerald-200 shadow-sm text-xs"
          >
            <ArrowDownTrayIcon className="w-4 h-4" />
            <span>Xuất Excel (CSV)</span>
          </button>
          <button 
            onClick={() => window.print()} 
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 text-slate-700 hover:bg-slate-100 font-semibold rounded-xl transition-all border border-slate-200 shadow-sm text-xs"
          >
            <PrinterIcon className="w-4 h-4 text-slate-600" />
            <span>In / Xuất PDF</span>
          </button>
        </div>
      </div>

      {/* 2. TAB NAVIGATION */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-1.5 flex gap-1.5 overflow-x-auto">
        <button 
          onClick={() => setActiveTab('activity')} 
          className={`flex-1 min-w-[160px] flex items-center justify-center gap-2 py-2.5 px-4 font-semibold text-xs rounded-xl transition-all ${
            activeTab === 'activity' 
              ? 'bg-blue-600 text-white shadow-sm' 
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <BookOpenIcon className="w-4 h-4" />
          <span>1. Hoạt động học tập</span>
        </button>
        <button 
          onClick={() => setActiveTab('results')} 
          className={`flex-1 min-w-[160px] flex items-center justify-center gap-2 py-2.5 px-4 font-semibold text-xs rounded-xl transition-all ${
            activeTab === 'results' 
              ? 'bg-blue-600 text-white shadow-sm' 
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <CheckBadgeIcon className="w-4 h-4" />
          <span>2. Kết quả học tập</span>
        </button>
        <button 
          onClick={() => setActiveTab('recommendations')} 
          className={`flex-1 min-w-[160px] flex items-center justify-center gap-2 py-2.5 px-4 font-semibold text-xs rounded-xl transition-all ${
            activeTab === 'recommendations' 
              ? 'bg-purple-600 text-white shadow-sm' 
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <SparklesIcon className="w-4 h-4" />
          <span>3. Hệ thống gợi ý</span>
        </button>
        <button 
          onClick={() => setActiveTab('surveys')} 
          className={`flex-1 min-w-[160px] flex items-center justify-center gap-2 py-2.5 px-4 font-semibold text-xs rounded-xl transition-all ${
            activeTab === 'surveys' 
              ? 'bg-emerald-600 text-white shadow-sm' 
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <ClipboardDocumentListIcon className="w-4 h-4" />
          <span>4. Khảo sát đầu vào</span>
        </button>
      </div>

      {/* 3. FILTER BAR */}
      <form onSubmit={handleApplyDateFilter} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 flex flex-wrap items-center gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-600 font-semibold shrink-0 mr-1">
          <FunnelIcon className="w-4 h-4 text-blue-600" />
          <span>Bộ lọc:</span>
        </div>
        
        <div className="flex items-center gap-1.5">
          <span className="text-slate-400 font-medium">Từ ngày:</span>
          <input 
            type="date" 
            className="px-2.5 py-1.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 text-slate-800" 
            value={filters.startDate}
            onChange={e => setFilters({...filters, startDate: e.target.value})}
          />
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-400 font-medium">Đến ngày:</span>
          <input 
            type="date" 
            className="px-2.5 py-1.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 text-slate-800" 
            value={filters.endDate}
            onChange={e => setFilters({...filters, endDate: e.target.value})}
          />
        </div>

        {/* Topic filter for Tab 1 & Tab 2 */}
        {(activeTab === 'activity' || activeTab === 'results') && (
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-medium">Chủ đề:</span>
            <select 
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg outline-none bg-slate-50 text-slate-800 focus:ring-2 focus:ring-blue-500 font-medium max-w-[200px]"
              value={filters.topicId}
              onChange={e => setFilters({...filters, topicId: e.target.value})}
            >
              <option value="">Tất cả chủ đề</option>
              {topics.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Content Type filter for Tab 1 */}
        {activeTab === 'activity' && (
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-medium">Loại học liệu:</span>
            <select 
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg outline-none bg-slate-50 text-slate-800 focus:ring-2 focus:ring-blue-500 font-medium"
              value={filters.itemType}
              onChange={e => setFilters({...filters, itemType: e.target.value})}
            >
              <option value="">Tất cả</option>
              <option value="document">Tài liệu đọc</option>
              <option value="quiz">Bài kiểm tra Quiz</option>
              <option value="flashcard_set">Bộ Flashcard</option>
            </select>
          </div>
        )}

        <div className="flex items-center gap-2 ml-auto">
          <button 
            type="submit" 
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors shadow-sm"
          >
            Áp dụng
          </button>
          <button 
            type="button" 
            onClick={handleResetFilters} 
            className="px-3 py-1.5 text-slate-500 hover:text-slate-700 font-medium hover:bg-slate-50 rounded-lg transition-colors"
          >
            Đặt lại
          </button>
        </div>
      </form>

      {/* 4. MAIN CONTENT AREA */}
      <div>
        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200 h-28"></div>
              ))}
            </div>
            <div className="bg-white rounded-2xl p-6 border border-slate-200 h-72"></div>
          </div>
        ) : error ? (
          <div className="py-12 text-center bg-white rounded-2xl border border-slate-200 p-8">
            <ExclamationTriangleIcon className="w-10 h-10 text-red-500 mx-auto mb-2" />
            <p className="text-slate-700 font-semibold mb-4">{error}</p>
            <button 
              onClick={fetchData} 
              className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-blue-700 shadow-sm"
            >
              Thử tải lại
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            
            {/* ================= TAB 1: HOẠT ĐỘNG HỌC TẬP ================= */}
            {activeTab === 'activity' && (
              <>
                {/* 4 KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-blue-100/70 flex items-center justify-center text-blue-600">
                        <BookOpenIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-slate-400">Phiên học</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tổng lượt học</p>
                      <p className="text-3xl font-bold text-slate-900 mt-1">{data.summary.total_views || 0}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Lượt bắt đầu phiên học bài</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-emerald-100/70 flex items-center justify-center text-emerald-600">
                        <CheckCircleIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">Hoàn tất</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Lượt hoàn thành</p>
                      <p className="text-3xl font-bold text-emerald-600 mt-1">{data.summary.total_completed || 0}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Phiên học đạt trạng thái completed</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-purple-100/70 flex items-center justify-center text-purple-600">
                        <ChartBarIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">Tỷ lệ</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tỷ lệ hoàn thành</p>
                      <p className="text-3xl font-bold text-purple-600 mt-1">{data.summary.completion_rate || 0}%</p>
                      <p className="text-[11px] text-slate-400 mt-1">Lượt hoàn thành / Tổng lượt học</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-amber-100/70 flex items-center justify-center text-amber-600">
                        <UsersIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">Học viên</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Học viên hoạt động</p>
                      <p className="text-3xl font-bold text-amber-600 mt-1">{data.summary.active_students || 0}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Học viên duy nhất có phiên học</p>
                    </div>
                  </div>
                </div>

                {/* Charts Row: Trend & Topics */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Xu hướng hoạt động */}
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Xu hướng Hoạt động Học tập</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Số lượt học và lượt hoàn thành ghi nhận theo từng ngày.</p>
                    </div>

                    <div className="h-[260px] w-full mt-4">
                      {data.timeline && data.timeline.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={data.timeline} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                            <defs>
                              <linearGradient id="actViews" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0}/>
                              </linearGradient>
                              <linearGradient id="actComp" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="display_date" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                            <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                            <Area type="monotone" dataKey="views" name="Lượt học" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#actViews)" />
                            <Area type="monotone" dataKey="completed" name="Hoàn thành" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#actComp)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                          Chưa có dữ liệu xu hướng trong khoảng thời gian này.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Hoạt động theo chủ đề */}
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Hoạt động theo Chủ đề</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Xếp hạng các chủ đề có nhiều lượt học và tương tác nhất.</p>
                    </div>

                    <div className="h-[260px] w-full mt-4">
                      {data.topic_activities && data.topic_activities.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={data.topic_activities.slice(0, 5)} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                            <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                            <YAxis type="category" dataKey="topic_name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} width={120} />
                            <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                            <Bar dataKey="views" name="Lượt học" fill="#3b82f6" radius={[0, 6, 6, 0]} maxBarSize={20} />
                            <Bar dataKey="completed" name="Hoàn thành" fill="#10b981" radius={[0, 6, 6, 0]} maxBarSize={20} />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                          Chưa có dữ liệu chủ đề.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Table: Content details */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 overflow-hidden">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Chi tiết Học liệu</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Thống kê chi tiết từng bài học, tài liệu và bộ flashcard.</p>
                    </div>
                    <div className="relative w-full sm:w-64">
                      <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input 
                        type="text" 
                        placeholder="Tìm bài học, chủ đề..." 
                        value={searchTerm} 
                        onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                        className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto -mx-6 px-6">
                    <table className="w-full text-left border-collapse min-w-[700px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                          <th className="pb-3 w-10 text-center">#</th>
                          <th className="pb-3">Tên nội dung</th>
                          <th className="pb-3">Chủ đề</th>
                          <th className="pb-3">Loại</th>
                          <th className="pb-3 text-center">Lượt học</th>
                          <th className="pb-3 text-center">Hoàn thành</th>
                          <th className="pb-3 text-center">Tỷ lệ hoàn thành</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {paginatedDetails.length === 0 ? (
                          <tr>
                            <td colSpan="7" className="py-8 text-center text-slate-400">
                              Không tìm thấy nội dung học tập nào phù hợp.
                            </td>
                          </tr>
                        ) : (
                          paginatedDetails.map((item, idx) => {
                            const globalIdx = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1;
                            return (
                              <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3 px-2 text-center text-slate-400 font-bold">{globalIdx}</td>
                                <td className="py-3 pr-4 font-semibold text-slate-800 max-w-xs">
                                  <span className="line-clamp-1" title={item.title}>{item.title}</span>
                                </td>
                                <td className="py-3 pr-4 text-slate-600">{item.topic}</td>
                                <td className="py-3 pr-4 whitespace-nowrap">{getContentTypeBadge(item.type)}</td>
                                <td className="py-3 px-4 text-center font-bold text-slate-800">{item.views}</td>
                                <td className="py-3 px-4 text-center font-bold text-emerald-600">{item.completed}</td>
                                <td className="py-3 px-4 text-center">
                                  <div className="flex items-center justify-center gap-2">
                                    <div className="w-16 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                      <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${Math.min(item.completion_rate, 100)}%` }}></div>
                                    </div>
                                    <span className="font-semibold text-slate-700">{item.completion_rate}%</span>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-4 text-xs">
                      <span className="text-slate-400">
                        Hiển thị {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredDetails.length)} trong {filteredDetails.length} nội dung
                      </span>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                          disabled={currentPage === 1}
                          className="p-1.5 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-40"
                        >
                          <ChevronLeftIcon className="w-4 h-4" />
                        </button>
                        <span className="font-semibold text-slate-700">Trang {currentPage} / {totalPages}</span>
                        <button 
                          onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          className="p-1.5 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-40"
                        >
                          <ChevronRightIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ================= TAB 2: KẾT QUẢ HỌC TẬP ================= */}
            {activeTab === 'results' && (
              <>
                {/* 4 KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-blue-100/70 flex items-center justify-center text-blue-600">
                        <UsersIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-slate-400">Sinh viên</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">SV làm Quiz</p>
                      <p className="text-3xl font-bold text-slate-900 mt-1">{data.summary.total_students || 0}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Số sinh viên duy nhất đã nộp bài</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-purple-100/70 flex items-center justify-center text-purple-600">
                        <AcademicCapIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">Lượt làm</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Số lượt làm Quiz</p>
                      <p className="text-3xl font-bold text-purple-600 mt-1">{data.summary.total_attempts || 0}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Tổng số lượt nộp bài kiểm tra</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-emerald-100/70 flex items-center justify-center text-emerald-600">
                        <CheckBadgeIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">Tỷ lệ Đạt</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tỷ lệ Đạt (Pass)</p>
                      <p className="text-3xl font-bold text-emerald-600 mt-1">{data.summary.pass_rate || 0}%</p>
                      <p className="text-[11px] text-slate-400 mt-1">Lượt đạt điểm qua môn</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-amber-100/70 flex items-center justify-center text-amber-600">
                        <ChartBarIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">Thang 100</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Điểm trung bình</p>
                      <p className="text-3xl font-bold text-amber-600 mt-1">{data.summary.avg_score || 0}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Điểm TB toàn bộ bài nộp</p>
                    </div>
                  </div>
                </div>

                {/* Charts Row: Score Distribution & Topic Comparison */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Phân bố phổ điểm */}
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Phân bố Phổ điểm Quiz</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Số lượng bài làm rơi vào các khoảng điểm đánh giá.</p>
                    </div>

                    <div className="h-[260px] w-full mt-4">
                      {data.score_distribution && data.score_distribution.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={data.score_distribution} margin={{ top: 20, right: 20, left: -15, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="grade" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                            <Tooltip 
                              formatter={(val, name, item) => [`${val} bài`, item.payload.label]} 
                              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} 
                            />
                            <Bar dataKey="count" name="Số bài" radius={[6, 6, 0, 0]} maxBarSize={48}>
                              {data.score_distribution.map((entry, idx) => (
                                <Cell key={`cell-${idx}`} fill={entry.color} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                          Chưa có dữ liệu điểm số.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* So sánh theo chủ đề */}
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Điểm TB & Tỷ lệ Đạt theo Chủ đề</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Đánh giá mức độ nắm vững kiến thức theo từng chủ đề.</p>
                    </div>

                    <div className="h-[260px] w-full mt-4">
                      {data.details && data.details.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={data.details.slice(0, 5)} margin={{ top: 20, right: 20, left: -15, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="topic" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#64748b' }} interval={0} />
                            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} domain={[0, 100]} />
                            <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                            <Bar dataKey="avg_score" name="Điểm TB" fill="#f59e0b" radius={[6, 6, 0, 0]} maxBarSize={30} />
                            <Bar dataKey="pass_rate" name="Tỷ lệ Đạt (%)" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={30} />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                          Chưa có dữ liệu kết quả theo chủ đề.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Table: Topic Quiz Results */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 overflow-hidden">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Kết quả Tổng hợp theo Chủ đề</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Số lượng sinh viên, lượt làm bài và kết quả kiểm tra từng phần.</p>
                    </div>
                    <div className="relative w-full sm:w-64">
                      <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input 
                        type="text" 
                        placeholder="Tìm theo tên chủ đề..." 
                        value={searchTerm} 
                        onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                        className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto -mx-6 px-6">
                    <table className="w-full text-left border-collapse min-w-[650px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                          <th className="pb-3 w-10 text-center">#</th>
                          <th className="pb-3">Chủ đề</th>
                          <th className="pb-3 text-center">Số SV tham gia</th>
                          <th className="pb-3 text-center">Số lượt làm</th>
                          <th className="pb-3 text-center">Tỷ lệ Đạt</th>
                          <th className="pb-3 text-center">Điểm trung bình</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {paginatedDetails.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="py-8 text-center text-slate-400">
                              Chưa có dữ liệu kiểm tra cho chủ đề này.
                            </td>
                          </tr>
                        ) : (
                          paginatedDetails.map((row, idx) => {
                            const globalIdx = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1;
                            return (
                              <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3 px-2 text-center text-slate-400 font-bold">{globalIdx}</td>
                                <td className="py-3 pr-4 font-semibold text-slate-800">{row.topic}</td>
                                <td className="py-3 px-4 text-center font-bold text-slate-700">{row.students_count}</td>
                                <td className="py-3 px-4 text-center font-bold text-slate-800">{row.attempts}</td>
                                <td className="py-3 px-4 text-center">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                                    row.pass_rate >= 70 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                                    row.pass_rate >= 50 ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-red-50 text-red-700 border border-red-200'
                                  }`}>
                                    {row.pass_rate}%
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-center font-bold text-amber-600 text-sm">
                                  {row.avg_score}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-4 text-xs">
                      <span className="text-slate-400">
                        Hiển thị {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredDetails.length)} trong {filteredDetails.length} chủ đề
                      </span>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                          disabled={currentPage === 1}
                          className="p-1.5 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-40"
                        >
                          <ChevronLeftIcon className="w-4 h-4" />
                        </button>
                        <span className="font-semibold text-slate-700">Trang {currentPage} / {totalPages}</span>
                        <button 
                          onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          className="p-1.5 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-40"
                        >
                          <ChevronRightIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ================= TAB 3: HỆ THỐNG GỢI Ý ================= */}
            {activeTab === 'recommendations' && (
              <>
                {/* 4 KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-purple-100/70 flex items-center justify-center text-purple-600">
                        <SparklesIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">Đề xuất</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tổng lượt đề xuất</p>
                      <p className="text-3xl font-bold text-slate-900 mt-1">{data.summary.total_recs || 0}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Đã phân phối đến sinh viên</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-blue-100/70 flex items-center justify-center text-blue-600">
                        <CursorArrowRaysIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">Nhấp chọn</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Lượt nhấp gợi ý</p>
                      <p className="text-3xl font-bold text-blue-600 mt-1">{data.summary.clicked_recs || 0}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Sinh viên nhấn vào xem bài</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-emerald-100/70 flex items-center justify-center text-emerald-600">
                        <ChartBarIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">CTR</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tỷ lệ nhấp (CTR)</p>
                      <p className="text-3xl font-bold text-emerald-600 mt-1">{data.summary.click_rate || 0}%</p>
                      <p className="text-[11px] text-slate-400 mt-1">Tỷ lệ tương tác từ đề xuất</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-amber-100/70 flex items-center justify-center text-amber-600">
                        <CheckCircleIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">Cosine</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Độ tương đồng TB</p>
                      <p className="text-3xl font-bold text-amber-600 mt-1">{data.summary.avg_score || 0}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Điểm Cosine Similarity trung bình</p>
                    </div>
                  </div>
                </div>

                {/* Funnel & Tracking Notice */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-6">
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Quy trình Chuyển đổi từ Gợi ý AI</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Theo dõi từng giai đoạn học tập sau khi sinh viên nhận được đề xuất nội dung.</p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
                      <SparklesIcon className="w-4 h-4" />
                      <span>Cá nhân hóa theo năng lực</span>
                    </div>
                  </div>

                  {data.funnel && (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                        <p className="text-xs text-slate-500 font-medium">1. Đã đề xuất</p>
                        <p className="text-2xl font-bold text-slate-900 mt-1">{data.funnel.recommended}</p>
                        <p className="text-[11px] text-slate-400 mt-1">100% đề xuất sinh ra</p>
                      </div>
                      <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200/80">
                        <p className="text-xs text-blue-700 font-medium">2. Đã nhấp học</p>
                        <p className="text-2xl font-bold text-blue-700 mt-1">{data.funnel.clicked}</p>
                        <p className="text-[11px] text-blue-500 mt-1">{data.summary.click_rate}% chuyển đổi</p>
                      </div>
                      <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200/80">
                        <p className="text-xs text-purple-700 font-medium">3. Đang học</p>
                        <p className="text-2xl font-bold text-purple-700 mt-1">{data.funnel.started}</p>
                        <p className="text-[11px] text-purple-500 mt-1">Phiên học đã khởi tạo</p>
                      </div>
                      <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
                        <p className="text-xs text-emerald-700 font-medium">4. Đã hoàn tất</p>
                        <p className="text-2xl font-bold text-emerald-700 mt-1">{data.funnel.completed}</p>
                        <p className="text-[11px] text-emerald-500 mt-1">Hoàn thành toàn bộ bài</p>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
                    <InformationCircleIcon className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                    <span>
                      Dữ liệu phản ánh chính xác hành vi học tập thực tế. Điểm Cosine thể hiện độ tương đồng giữa hồ sơ năng lực của học viên và bài học, giúp cá nhân hóa đúng nhu cầu.
                    </span>
                  </div>
                </div>

                {/* Table: Recommendation details */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 overflow-hidden">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Danh sách Đề xuất Gần nhất</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Nhật ký chi tiết các gợi ý được phân phối cho sinh viên.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      <select 
                        value={statusFilter}
                        onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                        className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                      >
                        <option value="all">Tất cả trạng thái</option>
                        <option value="Đã nhấp">Đã nhấp</option>
                        <option value="Đang học">Đang học</option>
                        <option value="Đã hoàn thành">Đã hoàn thành</option>
                        <option value="Chưa tương tác">Chưa tương tác</option>
                      </select>
                      <div className="relative flex-1 sm:w-56">
                        <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input 
                          type="text" 
                          placeholder="Tìm SV, bài học..." 
                          value={searchTerm} 
                          onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                          className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto -mx-6 px-6">
                    <table className="w-full text-left border-collapse min-w-[700px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                          <th className="pb-3 w-10 text-center">#</th>
                          <th className="pb-3">Sinh viên</th>
                          <th className="pb-3">Nội dung đề xuất</th>
                          <th className="pb-3">Loại</th>
                          <th className="pb-3">Chủ đề</th>
                          <th className="pb-3 text-center">Độ tương đồng</th>
                          <th className="pb-3 text-center">Trạng thái</th>
                          <th className="pb-3 text-right">Ngày tạo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {paginatedDetails.length === 0 ? (
                          <tr>
                            <td colSpan="8" className="py-8 text-center text-slate-400">
                              Không tìm thấy bản ghi đề xuất nào phù hợp.
                            </td>
                          </tr>
                        ) : (
                          paginatedDetails.map((row, idx) => {
                            const globalIdx = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1;
                            return (
                              <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3 px-2 text-center text-slate-400 font-bold">{globalIdx}</td>
                                <td className="py-3 pr-4 font-semibold text-slate-900">{row.user_name}</td>
                                <td className="py-3 pr-4 font-medium text-slate-800 max-w-xs">
                                  <span className="line-clamp-1" title={row.item_title}>{row.item_title}</span>
                                </td>
                                <td className="py-3 pr-4 whitespace-nowrap">{getContentTypeBadge(row.item_type)}</td>
                                <td className="py-3 pr-4 text-slate-600 whitespace-nowrap">{row.topic}</td>
                                <td className="py-3 px-4 text-center font-bold text-purple-600">{row.score}</td>
                                <td className="py-3 px-4 text-center whitespace-nowrap">
                                  {row.interaction_status === 'Đã hoàn thành' ? (
                                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[11px] font-semibold rounded-full border border-emerald-200">Đã hoàn thành</span>
                                  ) : row.interaction_status === 'Đang học' ? (
                                    <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[11px] font-semibold rounded-full border border-blue-200">Đang học</span>
                                  ) : row.interaction_status === 'Đã nhấp' ? (
                                    <span className="px-2 py-0.5 bg-purple-100 text-purple-800 text-[11px] font-semibold rounded-full border border-purple-200">Đã nhấp</span>
                                  ) : (
                                    <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[11px] font-medium rounded-full">Chưa tương tác</span>
                                  )}
                                </td>
                                <td className="py-3 pl-4 text-right text-slate-400 whitespace-nowrap">{row.generated_at}</td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-4 text-xs">
                      <span className="text-slate-400">
                        Hiển thị {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredDetails.length)} trong {filteredDetails.length} gợi ý
                      </span>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                          disabled={currentPage === 1}
                          className="p-1.5 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-40"
                        >
                          <ChevronLeftIcon className="w-4 h-4" />
                        </button>
                        <span className="font-semibold text-slate-700">Trang {currentPage} / {totalPages}</span>
                        <button 
                          onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          className="p-1.5 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-40"
                        >
                          <ChevronRightIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ================= TAB 4: KHẢO SÁT ĐẦU VÀO ================= */}
            {activeTab === 'surveys' && (
              <>
                {/* 4 KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-blue-100/70 flex items-center justify-center text-blue-600">
                        <UsersIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-slate-400">Đối tượng</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tổng Sinh viên</p>
                      <p className="text-3xl font-bold text-slate-900 mt-1">{data.summary.total_users || 0}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Tổng học viên thuộc diện khảo sát</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-emerald-100/70 flex items-center justify-center text-emerald-600">
                        <CheckCircleIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">Hoàn thành</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Đã hoàn thành</p>
                      <p className="text-3xl font-bold text-emerald-600 mt-1">{data.summary.completed || 0}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Sinh viên đã nộp bài khảo sát</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-amber-100/70 flex items-center justify-center text-amber-600">
                        <ClockIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">Chưa làm</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Chưa hoàn thành</p>
                      <p className="text-3xl font-bold text-amber-600 mt-1">{data.summary.pending || 0}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Sinh viên chưa thực hiện khảo sát</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-purple-100/70 flex items-center justify-center text-purple-600">
                        <ChartBarIcon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-medium text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">Tỷ lệ</span>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tỷ lệ hoàn thành</p>
                      <p className="text-3xl font-bold text-purple-600 mt-1">{data.summary.completion_rate || 0}%</p>
                      <p className="text-[11px] text-slate-400 mt-1">Số đã nộp / Tổng số sinh viên</p>
                    </div>
                  </div>
                </div>

                {/* Charts Row: Knowledge Score & Topics of Interest */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Phân bố điểm kiểm tra đầu vào */}
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Điểm Kiểm tra Kiến thức Đầu vào</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Phân bố điểm đánh giá sơ bộ kiến thức môn CSDL (thang 0-3).</p>
                    </div>

                    <div className="h-[240px] w-full mt-4">
                      {data.knowledge_score_distribution && data.knowledge_score_distribution.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={data.knowledge_score_distribution} margin={{ top: 20, right: 20, left: -20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="score_label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                            <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                            <Bar dataKey="count" name="Số sinh viên" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={44} />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                          Chưa có dữ liệu điểm đầu vào.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Phân tích chủ đề quan tâm */}
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Chủ đề Sinh viên Quan tâm Nhất</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Nội dung sinh viên mong muốn tập trung cải thiện (từ khảo sát).</p>
                    </div>

                    <div className="h-[240px] w-full mt-4">
                      {data.interest_distribution && data.interest_distribution.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={data.interest_distribution} layout="vertical" margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                            <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                            <YAxis type="category" dataKey="topic" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} width={140} />
                            <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                            <Bar dataKey="count" name="Số sinh viên chọn" fill="#10b981" radius={[0, 6, 6, 0]} maxBarSize={24} />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                          Chưa có dữ liệu chủ đề quan tâm.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Table: Student Survey List */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 overflow-hidden">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Danh sách Khảo sát Sinh viên</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Chi tiết câu trả lời, mục tiêu học tập và điểm kiểm tra của từng sinh viên.</p>
                    </div>
                    <div className="relative w-full sm:w-64">
                      <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input 
                        type="text" 
                        placeholder="Tìm tên sinh viên..." 
                        value={searchTerm} 
                        onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                        className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto -mx-6 px-6">
                    <table className="w-full text-left border-collapse min-w-[750px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                          <th className="pb-3 w-10 text-center">#</th>
                          <th className="pb-3">Sinh viên</th>
                          <th className="pb-3 text-center">Điểm KT đầu vào</th>
                          <th className="pb-3">Đánh giá bản thân</th>
                          <th className="pb-3">Chủ đề quan tâm</th>
                          <th className="pb-3">Mục tiêu học tập</th>
                          <th className="pb-3 text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {paginatedDetails.length === 0 ? (
                          <tr>
                            <td colSpan="7" className="py-8 text-center text-slate-400">
                              Chưa có sinh viên nào hoàn thành khảo sát trong khoảng thời gian này.
                            </td>
                          </tr>
                        ) : (
                          paginatedDetails.map((row, idx) => {
                            const globalIdx = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1;
                            return (
                              <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3 px-2 text-center text-slate-400 font-bold">{globalIdx}</td>
                                <td className="py-3 pr-4 font-semibold text-slate-900">{row.user_name}</td>
                                <td className="py-3 px-4 text-center">
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800">
                                    {row.knowledge_score} / 3
                                  </span>
                                </td>
                                <td className="py-3 pr-4 text-slate-600 max-w-xs">
                                  <span className="line-clamp-1">{row.self_assessment}</span>
                                </td>
                                <td className="py-3 pr-4 text-slate-600 max-w-xs">
                                  <span className="line-clamp-1">{row.interests}</span>
                                </td>
                                <td className="py-3 pr-4 text-slate-600 max-w-xs">
                                  <span className="line-clamp-1">{row.goals}</span>
                                </td>
                                <td className="py-3 pl-4 text-right whitespace-nowrap">
                                  <button 
                                    onClick={() => setSelectedSurvey(row)}
                                    className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-lg transition-colors border border-blue-200"
                                  >
                                    Xem chi tiết
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-4 text-xs">
                      <span className="text-slate-400">
                        Hiển thị {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredDetails.length)} trong {filteredDetails.length} sinh viên
                      </span>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                          disabled={currentPage === 1}
                          className="p-1.5 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-40"
                        >
                          <ChevronLeftIcon className="w-4 h-4" />
                        </button>
                        <span className="font-semibold text-slate-700">Trang {currentPage} / {totalPages}</span>
                        <button 
                          onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          className="p-1.5 border border-slate-200 rounded-lg text-slate-600 disabled:opacity-40"
                        >
                          <ChevronRightIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

          </div>
        )}
      </div>

      {/* 5. MODAL CHI TIẾT KHẢO SÁT SINH VIÊN */}
      {selectedSurvey && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/50">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Chi tiết Khảo sát Đầu vào</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sinh viên: <strong className="text-blue-700 font-semibold">{selectedSurvey.user_name}</strong> · Nộp lúc: {selectedSurvey.completed_at || 'Không xác định'}
                </p>
              </div>
              <button 
                onClick={() => setSelectedSurvey(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="flex items-center justify-between p-4 bg-blue-50/60 rounded-xl border border-blue-200/70">
                <span className="text-xs font-semibold text-blue-900">Điểm kiểm tra kiến thức ban đầu:</span>
                <span className="text-lg font-bold text-blue-700">{selectedSurvey.knowledge_score} / 3 điểm</span>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Các câu hỏi & câu trả lời đã ghi nhận:</h4>
                {selectedSurvey.qa_list && selectedSurvey.qa_list.length > 0 ? (
                  selectedSurvey.qa_list.map((qa, i) => (
                    <div key={i} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                      <p className="text-xs font-semibold text-slate-800">
                        {i + 1}. {qa.question}
                      </p>
                      <p className="text-xs text-blue-600 font-medium pl-4 border-l-2 border-blue-500">
                        {qa.answer || 'Chưa trả lời'}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-500">
                    Không có danh sách câu hỏi chi tiết.
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                onClick={() => setSelectedSurvey(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-xl transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
