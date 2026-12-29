import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import {
  FireIcon,
  UsersIcon,
  DocumentMagnifyingGlassIcon,
  SparklesIcon,
  ArrowPathIcon,
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon,
  LockClosedIcon,
  InformationCircleIcon,
  AcademicCapIcon,
  TagIcon,
  ChartBarIcon,
  ArrowRightIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

const VALID_TABS = ['popular', 'collaborative', 'content'];
const ITEMS_PER_PAGE = 8;

const CONTENT_TYPE_LABELS = {
  document: { label: 'Lý thuyết', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  quiz: { label: 'Quiz', cls: 'bg-violet-50 text-violet-700 border-violet-200' },
  flashcard_set: { label: 'Flashcard', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  video: { label: 'Video', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const DIFFICULTY_LABELS = {
  beginner: { label: 'Cơ bản', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  intermediate: { label: 'Trung cấp', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  advanced: { label: 'Nâng cao', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
};

const CBF_STATUS_META = {
  review_weak: { label: 'Ưu tiên ôn chủ đề yếu', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  eligible: { label: 'Đủ điều kiện gợi ý', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  filtered_completed: { label: 'Đã hoàn thành', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  filtered_prereq: { label: 'Khóa tiên quyết', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  filtered_pedagogy: { label: 'Chờ học nền tảng', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
};

function PaginationBar({ currentPage, totalPages, totalItems, pageSize, onPageChange }) {
  if (totalItems === 0) return null;
  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-3.5 border-t border-slate-100 bg-slate-50/50">
      <p className="text-xs text-slate-500">
        Hiển thị <span className="font-semibold text-slate-800">{start}–{end}</span> trên tổng số{' '}
        <span className="font-semibold text-slate-800">{totalItems}</span> mục
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeftIcon className="w-3.5 h-3.5" />
            Trước
          </button>
          <span className="px-3 py-1.5 text-xs font-bold text-primary-700 bg-primary-50 border border-primary-200 rounded-lg">
            Trang {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Sau
            <ChevronRightIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

function StudentPickerPanel({
  presets,
  students,
  selectedUserId,
  onSelectStudent,
  selectedStudentSummary,
  accentColor = 'indigo',
}) {
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students.slice(0, 12);
    return students
      .filter(
        (s) =>
          (s.full_name || '').toLowerCase().includes(q) ||
          (s.email || '').toLowerCase().includes(q) ||
          String(s.user_id).includes(q)
      )
      .slice(0, 15);
  }, [students, query]);

  const badgeTone =
    accentColor === 'emerald'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : 'border-indigo-200 bg-indigo-50 text-indigo-700';

  const activeChip =
    accentColor === 'emerald'
      ? 'border-emerald-500 bg-emerald-600 text-white shadow-sm'
      : 'border-indigo-500 bg-indigo-600 text-white shadow-sm';

  return (
    <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <AcademicCapIcon className="w-4 h-4 text-primary-600" />
          Chọn học viên ({students.length})
        </h3>

        {/* Searchable Student Lookup */}
        <div className="relative w-full lg:w-80">
          <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => setDropdownOpen(true)}
            onBlur={() => setTimeout(() => setDropdownOpen(false), 180)}
            onChange={(e) => {
              setQuery(e.target.value);
              setDropdownOpen(true);
            }}
            placeholder="Tra cứu học viên theo tên, email, #ID..."
            className="w-full pl-9 pr-8 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 focus:bg-white transition-all"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Xóa từ khóa tìm kiếm"
            >
              <XMarkIcon className="w-3.5 h-3.5" />
            </button>
          )}
          {dropdownOpen && (
            <div className="absolute right-0 left-0 mt-1.5 bg-white border border-[#E2EAF4] rounded-xl shadow-lg z-30 max-h-64 overflow-y-auto divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <div className="px-3.5 py-4 text-xs text-slate-400 text-center">
                  Không tìm thấy học viên phù hợp
                </div>
              ) : (
                filteredStudents.map((st) => {
                  const isSelected = st.user_id === selectedUserId;
                  return (
                    <button
                      key={st.user_id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onSelectStudent(st.user_id);
                        setQuery('');
                        setDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors cursor-pointer ${
                        isSelected ? 'bg-primary-50/60' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">
                          #{st.user_id} • {st.full_name}
                          {!st.is_active && (
                            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] rounded bg-rose-100 text-rose-700 font-semibold">
                              Khóa
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">{st.email}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[11px] font-bold text-slate-700 block">
                          Quiz {st.avg_quiz_score}đ
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {st.total_items_completed}/60 bài
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quick Demo Presets */}
      {presets.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {presets.map((p) => {
            const isActive = p.user_id === selectedUserId;
            return (
              <button
                key={p.user_id}
                type="button"
                onClick={() => onSelectStudent(p.user_id)}
                className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  isActive
                    ? activeChip
                    : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-primary-300 text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      isActive ? 'bg-white/20 text-white border-white/30' : badgeTone
                    }`}
                  >
                    {p.badge}
                  </span>
                  <span className={`text-[10px] font-semibold ${isActive ? 'text-white/85' : 'text-slate-400'}`}>
                    ID #{p.user_id}
                  </span>
                </div>
                <p className={`text-xs font-bold mt-2 truncate ${isActive ? 'text-white' : 'text-slate-900'}`}>
                  {p.full_name}
                </p>
                <div className={`flex items-center gap-2 mt-1.5 text-[11px] font-semibold ${isActive ? 'text-white/90' : 'text-slate-500'}`}>
                  <span>Quiz TB: {p.avg_quiz_score}đ</span>
                  <span>•</span>
                  <span>{p.total_items_completed}/60 bài</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Student Banner */}
      {selectedStudentSummary && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-600 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
              {(selectedStudentSummary.full_name || 'S').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-bold text-slate-900">
                  {selectedStudentSummary.full_name}
                </p>
                <span className="text-xs font-mono text-slate-400">#{selectedStudentSummary.user_id}</span>
                {(() => {
                  const dm = DIFFICULTY_LABELS[selectedStudentSummary.preferred_difficulty] || DIFFICULTY_LABELS.beginner;
                  return (
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${dm.cls}`}>
                      Trình độ: {dm.label}
                    </span>
                  );
                })()}
              </div>
              <p className="text-xs text-slate-500 truncate">{selectedStudentSummary.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="text-center px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="block text-[10px] font-semibold text-slate-400 uppercase">Điểm TB Quiz</span>
              <span className="font-bold text-slate-900">{selectedStudentSummary.avg_quiz_score} / 100</span>
            </div>
            <div className="text-center px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="block text-[10px] font-semibold text-slate-400 uppercase">Đã hoàn thành</span>
              <span className="font-bold text-slate-900">{selectedStudentSummary.total_items_completed} / 60 bài</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RecommendationFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = VALID_TABS.includes(tabParam) ? tabParam : 'popular';

  const [studentsMeta, setStudentsMeta] = useState({
    presets: [],
    cf_presets: [],
    students: [],
    total_students: 0,
  });
  const [selectedUserId, setSelectedUserId] = useState(null);

  const [popData, setPopData] = useState(null);
  const [cfData, setCfData] = useState(null);
  const [cbfData, setCbfData] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Local filters & pagination
  const [popSearch, setPopSearch] = useState('');
  const [popTopic, setPopTopic] = useState('');
  const [popType, setPopType] = useState('');
  const [popPage, setPopPage] = useState(1);

  const [cfOnlyNew, setCfOnlyNew] = useState(true);
  const [cfSearch, setCfSearch] = useState('');
  const [cfPage, setCfPage] = useState(1);
  const [expandedNeighborId, setExpandedNeighborId] = useState(null);

  const [cbfSearch, setCbfSearch] = useState('');
  const [cbfTopic, setCbfTopic] = useState('');
  const [cbfStatus, setCbfStatus] = useState('all');
  const [cbfPage, setCbfPage] = useState(1);

  const handleTabChange = (nextTab) => {
    setSearchParams({ tab: nextTab });
  };

  // Load student directory + demo presets once
  useEffect(() => {
    let mounted = true;
    adminApi
      .getRecommendationStudents()
      .then((res) => {
        if (!mounted || !res) return;
        const cfPresets = res.cf_presets || res.presets || [];
        setStudentsMeta({
          presets: res.presets || [],
          cf_presets: cfPresets,
          students: res.students || [],
          total_students: res.total_students || 0,
        });
        setSelectedUserId((prev) => {
          if (prev) return prev;
          if (cfPresets.length > 0) return cfPresets[0].user_id;
          if (res.students && res.students.length > 0) return res.students[0].user_id;
          return null;
        });
      })
      .catch((err) => {
        console.error('Lỗi tải danh sách học viên:', err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Lọc cộng tác chỉ áp dụng cho học viên đã có lịch sử tương tác trong ma trận User x Item
  const cfEligibleStudents = useMemo(
    () => (studentsMeta.students || []).filter((s) => s.has_interactions),
    [studentsMeta.students]
  );

  // Khi chuyển sang tab Lọc cộng tác, nếu đang chọn học viên mới (0 tương tác) -> tự động chuyển về học viên có lịch sử
  useEffect(() => {
    if (activeTab !== 'collaborative' || cfEligibleStudents.length === 0 || !selectedUserId) return;
    const isEligible = cfEligibleStudents.some((s) => s.user_id === selectedUserId);
    if (!isEligible) {
      const fallbackId =
        studentsMeta.cf_presets?.[0]?.user_id || cfEligibleStudents[0].user_id;
      setSelectedUserId(fallbackId);
    }
  }, [activeTab, selectedUserId, cfEligibleStudents, studentsMeta.cf_presets]);

  const fetchActiveTabData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === 'popular') {
        const res = await adminApi.getPopularityFilter();
        setPopData(res);
      } else if (activeTab === 'collaborative') {
        // Nếu đang chuyển từ học viên 0 tương tác sang tab CF, chờ effect tự chuyển sang học viên hợp lệ
        if (
          selectedUserId &&
          cfEligibleStudents.length > 0 &&
          !cfEligibleStudents.some((s) => s.user_id === selectedUserId)
        ) {
          return;
        }
        const params = selectedUserId ? { user_id: selectedUserId } : {};
        const res = await adminApi.getCollaborativeFilter(params);
        setCfData(res);
        if (!selectedUserId && res?.student?.user_id) {
          setSelectedUserId(res.student.user_id);
        }
      } else if (activeTab === 'content') {
        const params = selectedUserId ? { user_id: selectedUserId } : {};
        const res = await adminApi.getContentBasedFilter(params);
        setCbfData(res);
        if (!selectedUserId && res?.student?.user_id) {
          setSelectedUserId(res.student.user_id);
        }
      }
    } catch (err) {
      console.error('Lỗi tải dữ liệu bộ lọc đề xuất:', err);
      setError('Không thể tải dữ liệu phân tích thuật toán. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, selectedUserId, cfEligibleStudents]);

  useEffect(() => {
    fetchActiveTabData();
  }, [fetchActiveTabData]);

  // Reset sub-page on filter changes
  useEffect(() => {
    setPopPage(1);
  }, [popSearch, popTopic, popType]);

  useEffect(() => {
    setCfPage(1);
    setExpandedNeighborId(null);
  }, [selectedUserId, cfOnlyNew, cfSearch]);

  useEffect(() => {
    setCbfPage(1);
  }, [selectedUserId, cbfSearch, cbfTopic, cbfStatus]);

  // --- Filtered lists ---
  const filteredPopItems = useMemo(() => {
    const list = popData?.items || [];
    return list.filter((it) => {
      if (popTopic && String(it.topic_id) !== String(popTopic)) return false;
      if (popType && it.content_type !== popType) return false;
      if (popSearch.trim()) {
        const q = popSearch.trim().toLowerCase();
        if (
          !(it.title || '').toLowerCase().includes(q) &&
          !(it.topic_name || '').toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [popData, popTopic, popType, popSearch]);

  const popTotalPages = Math.max(1, Math.ceil(filteredPopItems.length / ITEMS_PER_PAGE));
  const paginatedPopItems = filteredPopItems.slice(
    (popPage - 1) * ITEMS_PER_PAGE,
    popPage * ITEMS_PER_PAGE
  );

  const filteredCfItems = useMemo(() => {
    const list = cfData?.recommended_items || [];
    return list.filter((it) => {
      if (cfOnlyNew && it.already_completed) return false;
      if (cfSearch.trim()) {
        const q = cfSearch.trim().toLowerCase();
        if (
          !(it.title || '').toLowerCase().includes(q) &&
          !(it.topic_name || '').toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [cfData, cfOnlyNew, cfSearch]);

  const cfTotalPages = Math.max(1, Math.ceil(filteredCfItems.length / ITEMS_PER_PAGE));
  const paginatedCfItems = filteredCfItems.slice(
    (cfPage - 1) * ITEMS_PER_PAGE,
    cfPage * ITEMS_PER_PAGE
  );

  const filteredCbfItems = useMemo(() => {
    const list = cbfData?.items || [];
    return list.filter((it) => {
      if (cbfTopic && String(it.topic_id) !== String(cbfTopic)) return false;
      if (cbfStatus === 'eligible_all') {
        if (!['eligible', 'review_weak'].includes(it.filter_status)) return false;
      } else if (cbfStatus === 'in_hybrid') {
        if (!it.in_hybrid_recs) return false;
      } else if (cbfStatus !== 'all') {
        if (it.filter_status !== cbfStatus) return false;
      }
      if (cbfSearch.trim()) {
        const q = cbfSearch.trim().toLowerCase();
        const kws = (it.keywords || []).join(' ').toLowerCase();
        if (
          !(it.title || '').toLowerCase().includes(q) &&
          !(it.topic_name || '').toLowerCase().includes(q) &&
          !kws.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [cbfData, cbfTopic, cbfStatus, cbfSearch]);

  const cbfTotalPages = Math.max(1, Math.ceil(filteredCbfItems.length / ITEMS_PER_PAGE));
  const paginatedCbfItems = filteredCbfItems.slice(
    (cbfPage - 1) * ITEMS_PER_PAGE,
    cbfPage * ITEMS_PER_PAGE
  );

  const top3Popular = (popData?.items || []).slice(0, 3);

  const tabMeta = [
    {
      id: 'popular',
      label: '1. Lọc phổ biến',
      sub: 'Popularity-Based (15%)',
      icon: FireIcon,
      activeCls: 'bg-amber-500 text-white shadow-sm shadow-amber-500/20',
    },
    {
      id: 'collaborative',
      label: '2. Lọc cộng tác',
      sub: 'User-Based CF (25%)',
      icon: UsersIcon,
      activeCls: 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20',
    },
    {
      id: 'content',
      label: '3. Lọc nội dung',
      sub: 'Content-Based CBF (60%)',
      icon: DocumentMagnifyingGlassIcon,
      activeCls: 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20',
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Bộ lọc Đề xuất Cá nhân hóa
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-primary-50 text-primary-700 border border-primary-200">
                <SparklesIcon className="w-3.5 h-3.5" />
                Mô hình Lai (Hybrid)
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1.5">
              <span className="font-semibold text-emerald-700">60% Lọc nội dung (CBF)</span> +{' '}
              <span className="font-semibold text-indigo-700">25% Lọc cộng tác (CF)</span> +{' '}
              <span className="font-semibold text-amber-700">15% Lọc phổ biến (Popularity)</span>
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={fetchActiveTabData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              <ArrowPathIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
          </div>
        </div>
      </div>

      {/* 3 Main Tabs */}
      <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-2 grid grid-cols-1 md:grid-cols-3 gap-2">
        {tabMeta.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center justify-center gap-3 px-4 py-3 rounded-xl text-left transition-all cursor-pointer ${
                isActive
                  ? tab.activeCls
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <div>
                <span className="block text-sm font-bold leading-tight">{tab.label}</span>
                <span className={`block text-[11px] mt-0.5 ${isActive ? 'text-white/85' : 'text-slate-400'}`}>
                  {tab.sub}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-sm text-rose-700 flex items-center gap-2.5">
          <ExclamationTriangleIcon className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ==================== TAB 1: LỌC PHỔ BIẾN ==================== */}
      {activeTab === 'popular' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Học liệu xếp hạng</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1.5">
                {popData?.summary?.total_items ?? '—'}
              </p>
              <p className="text-xs text-slate-500 mt-1">Toàn bộ học liệu đang hoạt động</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Lượt hoàn thành (×1.0)</p>
              <p className="text-2xl font-extrabold text-primary-700 mt-1.5">
                {popData?.summary?.total_completed ?? '—'}
              </p>
              <p className="text-xs text-slate-500 mt-1">Phiên học đạt trạng thái completed</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Ôn luyện Quiz & Flashcard</p>
              <p className="text-2xl font-extrabold text-amber-600 mt-1.5">
                {popData?.summary?.total_quiz_attempts ?? 0}{' '}
                <span className="text-sm font-semibold text-slate-400">Quiz</span> •{' '}
                {popData?.summary?.total_flashcard_logs ?? 0}{' '}
                <span className="text-sm font-semibold text-slate-400">FC</span>
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Cùng {popData?.summary?.total_views ?? 0} lượt xem tài liệu
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Mốc chuẩn hóa 100%</p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1.5">
                {popData?.summary?.max_raw_score ?? '—'}{' '}
                <span className="text-xs font-semibold text-slate-400">điểm thô</span>
              </p>
              <p className="text-xs text-slate-500 mt-1 truncate">
                Top 1: {popData?.summary?.top_item?.title || '—'}
              </p>
            </div>
          </div>

          {/* Top 3 Highlight */}
          {top3Popular.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {top3Popular.map((item, idx) => {
                const rankBadge =
                  idx === 0
                    ? 'bg-amber-500 text-white'
                    : idx === 1
                    ? 'bg-slate-500 text-white'
                    : 'bg-orange-500 text-white';
                const ct = CONTENT_TYPE_LABELS[item.content_type] || CONTENT_TYPE_LABELS.document;
                return (
                  <div
                    key={item.item_id}
                    className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${rankBadge}`}>
                          Top #{item.rank} Phổ biến
                        </span>
                        <span className="text-lg font-extrabold text-amber-600">
                          {item.popularity_percent}%
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mt-3 line-clamp-2">
                        {item.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${ct.cls}`}>
                          {ct.label}
                        </span>
                        <span className="text-[11px] text-slate-500 truncate">{item.topic_name}</span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-4 gap-1 text-center text-[11px]">
                      <div>
                        <span className="block font-bold text-slate-800">{item.completed_count}</span>
                        <span className="text-[10px] text-slate-400">Xong</span>
                      </div>
                      <div>
                        <span className="block font-bold text-slate-800">{item.quiz_count}</span>
                        <span className="text-[10px] text-slate-400">Quiz</span>
                      </div>
                      <div>
                        <span className="block font-bold text-slate-800">{item.flashcard_count}</span>
                        <span className="text-[10px] text-slate-400">FC</span>
                      </div>
                      <div>
                        <span className="block font-bold text-slate-800">{item.view_count}</span>
                        <span className="text-[10px] text-slate-400">Xem</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Filter & Table */}
          <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">
                Bảng xếp hạng học liệu phổ biến
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={popSearch}
                    onChange={(e) => setPopSearch(e.target.value)}
                    placeholder="Tìm tên bài học..."
                    className="pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:bg-white w-48"
                  />
                </div>
                <select
                  value={popTopic}
                  onChange={(e) => setPopTopic(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500"
                >
                  <option value="">Tất cả chủ đề</option>
                  {(popData?.topics || []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <select
                  value={popType}
                  onChange={(e) => setPopType(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500"
                >
                  <option value="">Tất cả loại</option>
                  <option value="document">Lý thuyết</option>
                  <option value="quiz">Quiz</option>
                  <option value="flashcard_set">Flashcard</option>
                </select>
                {(popSearch || popTopic || popType) && (
                  <button
                    type="button"
                    onClick={() => {
                      setPopSearch('');
                      setPopTopic('');
                      setPopType('');
                    }}
                    className="px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Đặt lại
                  </button>
                )}
              </div>
            </div>

            {loading && !popData ? (
              <div className="p-12 text-center text-sm text-slate-400">Đang tính toán độ phổ biến...</div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4 w-14 text-center">Hạng</th>
                        <th className="py-3 px-4">Học liệu & Chủ đề</th>
                        <th className="py-3 px-3 text-center">Hoàn thành<span className="block text-[9px] font-normal text-slate-400">(×1.0)</span></th>
                        <th className="py-3 px-3 text-center">Quiz<span className="block text-[9px] font-normal text-slate-400">(×0.8)</span></th>
                        <th className="py-3 px-3 text-center">Flashcard<span className="block text-[9px] font-normal text-slate-400">(×0.25, max 40)</span></th>
                        <th className="py-3 px-3 text-center">Lượt xem<span className="block text-[9px] font-normal text-slate-400">(×0.15, max 100)</span></th>
                        <th className="py-3 px-3 text-right">Điểm thô</th>
                        <th className="py-3 px-4 w-44">Độ phổ biến (S_pop)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {paginatedPopItems.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-400">
                            Không có học liệu nào khớp điều kiện lọc.
                          </td>
                        </tr>
                      ) : (
                        paginatedPopItems.map((item) => {
                          const ct = CONTENT_TYPE_LABELS[item.content_type] || CONTENT_TYPE_LABELS.document;
                          const dm = DIFFICULTY_LABELS[item.difficulty] || DIFFICULTY_LABELS.beginner;
                          return (
                            <tr key={item.item_id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3 px-4 text-center">
                                <span
                                  className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-extrabold ${
                                    item.rank <= 3
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  #{item.rank}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-bold text-slate-900">{item.title}</p>
                                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                  <span className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border ${ct.cls}`}>
                                    {ct.label}
                                  </span>
                                  <span className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border ${dm.cls}`}>
                                    {dm.label}
                                  </span>
                                  <span className="text-[11px] text-slate-500">{item.topic_name}</span>
                                </div>
                              </td>
                              <td className="py-3 px-3 text-center font-bold text-slate-800">
                                {item.completed_count}
                              </td>
                              <td className="py-3 px-3 text-center font-bold text-violet-700">
                                {item.quiz_count}
                              </td>
                              <td className="py-3 px-3 text-center font-semibold text-amber-700">
                                {item.flashcard_count}
                              </td>
                              <td className="py-3 px-3 text-center text-slate-600">
                                {item.view_count}
                              </td>
                              <td className="py-3 px-3 text-right font-mono font-bold text-slate-800">
                                {item.raw_score.toFixed(2)}
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center justify-between text-[11px] mb-1">
                                  <span className="font-extrabold text-amber-700">
                                    {item.popularity_percent}%
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {item.practice_count} lượt học
                                  </span>
                                </div>
                                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full"
                                    style={{ width: `${Math.max(4, item.popularity_percent)}%` }}
                                  />
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  currentPage={popPage}
                  totalPages={popTotalPages}
                  totalItems={filteredPopItems.length}
                  pageSize={ITEMS_PER_PAGE}
                  onPageChange={setPopPage}
                />
              </>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: LỌC CỘNG TÁC ==================== */}
      {activeTab === 'collaborative' && (
        <div className="space-y-6">
          {/* Student Picker (chỉ hiển thị các học viên có dữ liệu tương tác trong ma trận User x Item) */}
          <StudentPickerPanel
            presets={studentsMeta.cf_presets}
            students={cfEligibleStudents}
            selectedUserId={selectedUserId}
            onSelectStudent={(uid) => setSelectedUserId(uid)}
            selectedStudentSummary={cfData?.student}
            accentColor="indigo"
          />

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Ma trận User × Item</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1.5">
                {cfData?.matrix_stats?.total_users_in_matrix ?? '—'} × {cfData?.matrix_stats?.total_items ?? '—'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {cfData?.matrix_stats?.total_nonzero_entries ?? 0} ô có dữ liệu (mật độ{' '}
                {cfData?.matrix_stats?.matrix_density_percent ?? 0}%)
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Tương tác tài khoản này</p>
              <p className="text-2xl font-extrabold text-primary-700 mt-1.5">
                {cfData?.matrix_stats?.target_interactions_count ?? '—'}{' '}
                <span className="text-sm font-semibold text-slate-400">/ {cfData?.matrix_stats?.total_items ?? 60}</span>
              </p>
              <p className="text-xs text-slate-500 mt-1">Số học liệu có điểm R_u &gt; 0</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Láng giềng tương đồng</p>
              <p className="text-2xl font-extrabold text-indigo-600 mt-1.5">
                {cfData?.matrix_stats?.similar_users_count ?? 0}{' '}
                <span className="text-sm font-semibold text-slate-400">/ Top 10</span>
              </p>
              <p className="text-xs text-slate-500 mt-1">Ngưỡng lọc Cosine Sim &gt; 10%</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Độ tương đồng cao nhất</p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1.5">
                {cfData?.matrix_stats?.top_neighbor_sim_percent ?? 0}%
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {cfData?.matrix_stats?.new_candidates_count ?? 0} bài mới được nhóm bạn gợi ý
              </p>
            </div>
          </div>

          {loading && !cfData ? (
            <div className="bg-white rounded-2xl border border-[#E2EAF4] p-12 text-center text-sm text-slate-400">
              Đang tính ma trận tương đồng Cosine giữa các tài khoản...
            </div>
          ) : cfData && !cfData.matrix_stats?.has_cf ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-center gap-3">
              <InformationCircleIcon className="w-6 h-6 text-amber-600 shrink-0" />
              <div className="text-xs text-amber-900">
                <strong className="text-sm block">Chưa có dữ liệu tương tác cộng tác (0 láng giềng)</strong>
                <span>
                  Học viên <strong>{cfData.student?.full_name}</strong> hiện có 0 phiên tương tác — hệ thống tự động áp dụng chế độ dự phòng <strong>80% CBF + 20% Phổ biến</strong>.
                </span>
              </div>
            </div>
          ) : (
            <>
              {/* Section A: Top-K Neighbors Comparison */}
              <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-900">
                    Top {cfData?.neighbors?.length || 0} học viên tương đồng với{' '}
                    <span className="text-indigo-700">{cfData?.student?.full_name}</span>
                  </h3>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    Cosine Similarity &gt; 10%
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4 w-14 text-center">Hạng</th>
                        <th className="py-3 px-4">Tài khoản láng giềng</th>
                        <th className="py-3 px-3 text-center">Trình độ / Quiz TB</th>
                        <th className="py-3 px-4 w-44">Cosine Similarity</th>
                        <th className="py-3 px-3 text-center">Bài học chung</th>
                        <th className="py-3 px-3 text-center">Bài mới đóng góp</th>
                        <th className="py-3 px-4 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {(cfData?.neighbors || []).map((nb) => {
                        const dm = DIFFICULTY_LABELS[nb.preferred_difficulty] || DIFFICULTY_LABELS.beginner;
                        const isExpanded = expandedNeighborId === nb.user_id;
                        return (
                          <tr key={nb.user_id} className="hover:bg-slate-50/70 transition-colors align-top">
                            <td className="py-3 px-4 text-center">
                              <span
                                className={`inline-flex items-center justify-center w-7 h-7 rounded-lg font-extrabold ${
                                  nb.rank <= 3
                                    ? 'bg-indigo-100 text-indigo-800'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                #{nb.rank}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-bold text-slate-900">
                                {nb.full_name}{' '}
                                <span className="font-mono text-[11px] font-normal text-slate-400">
                                  #{nb.user_id}
                                </span>
                              </p>
                              <p className="text-[11px] text-slate-400">{nb.email}</p>
                              {isExpanded && (
                                <div className="mt-3 p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 space-y-2">
                                  <div>
                                    <p className="text-[11px] font-bold text-indigo-900">
                                      Bài học chung tiêu biểu ({nb.shared_items_count} bài):
                                    </p>
                                    <div className="mt-1 flex flex-wrap gap-1.5">
                                      {(nb.shared_items || []).map((si) => (
                                        <span
                                          key={si.item_id}
                                          className="px-2 py-0.5 rounded-lg bg-white border border-indigo-200 text-[10px] text-slate-700"
                                        >
                                          {si.title}{' '}
                                          <strong className="text-indigo-700">
                                            (u:{si.target_rating} | v:{si.neighbor_rating})
                                          </strong>
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                  {(nb.extra_items || []).length > 0 && (
                                    <div>
                                      <p className="text-[11px] font-bold text-emerald-900">
                                        Bài bạn này đã học nhưng {cfData?.student?.full_name} chưa học ({nb.extra_items_count} bài):
                                      </p>
                                      <div className="mt-1 flex flex-wrap gap-1.5">
                                        {nb.extra_items.map((ei) => (
                                          <span
                                            key={ei.item_id}
                                            className="px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[10px] text-emerald-800"
                                          >
                                            + {ei.title}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-full border ${dm.cls}`}>
                                {dm.label}
                              </span>
                              <span className="block text-[11px] font-bold text-slate-700 mt-1">
                                {nb.avg_quiz_score}đ • {nb.total_items_completed} bài
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="font-extrabold text-indigo-700">
                                  {nb.similarity_percent}%
                                </span>
                                <span className="font-mono text-[10px] text-slate-400">
                                  {nb.similarity.toFixed(4)}
                                </span>
                              </div>
                              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full"
                                  style={{ width: `${Math.max(6, nb.similarity_percent)}%` }}
                                />
                              </div>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold">
                                {nb.shared_items_count} bài
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold">
                                +{nb.extra_items_count} bài
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedNeighborId(isExpanded ? null : nb.user_id)
                                  }
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                                >
                                  {isExpanded ? 'Thu gọn' : 'Xem bài chung'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedUserId(nb.user_id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-[11px] font-semibold text-indigo-700 cursor-pointer"
                                  title="Chuyển sang phân tích tài khoản này"
                                >
                                  Đổi sang
                                  <ArrowRightIcon className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section B: CF Predicted Items */}
              <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Học liệu đề xuất từ nhóm học viên tương đồng (S_cf)
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-xl bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() => setCfOnlyNew(true)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          cfOnlyNew
                            ? 'bg-white text-indigo-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Chưa hoàn thành ({cfData?.matrix_stats?.new_candidates_count ?? 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCfOnlyNew(false)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          !cfOnlyNew
                            ? 'bg-white text-indigo-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Tất cả ({cfData?.matrix_stats?.total_cf_items ?? 0})
                      </button>
                    </div>
                    <div className="relative">
                      <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={cfSearch}
                        onChange={(e) => setCfSearch(e.target.value)}
                        placeholder="Lọc tên bài học..."
                        className="pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:bg-white w-44"
                      />
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4 w-14 text-center">Hạng</th>
                        <th className="py-3 px-4">Học liệu & Chủ đề</th>
                        <th className="py-3 px-4">Bạn học tương đồng ủng hộ</th>
                        <th className="py-3 px-4 w-40">Điểm Cộng tác (S_cf)</th>
                        <th className="py-3 px-4">Trạng thái & Hybrid</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {paginatedCfItems.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-slate-400">
                            Không có học liệu nào trong mục lọc này.
                          </td>
                        </tr>
                      ) : (
                        paginatedCfItems.map((item) => {
                          const ct = CONTENT_TYPE_LABELS[item.content_type] || CONTENT_TYPE_LABELS.document;
                          const dm = DIFFICULTY_LABELS[item.difficulty] || DIFFICULTY_LABELS.beginner;
                          return (
                            <tr key={item.item_id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3 px-4 text-center">
                                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 text-slate-700 font-bold">
                                  #{item.rank}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-bold text-slate-900">{item.title}</p>
                                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                  <span className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border ${ct.cls}`}>
                                    {ct.label}
                                  </span>
                                  <span className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border ${dm.cls}`}>
                                    {dm.label}
                                  </span>
                                  <span className="text-[11px] text-slate-500">{item.topic_name}</span>
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                                  <UsersIcon className="w-3 h-3" />
                                  {item.supporters_count} SV tương đồng
                                </span>
                                <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                                  {(item.supporters || [])
                                    .slice(0, 3)
                                    .map((s) => `${s.full_name} (${s.similarity_percent}%)`)
                                    .join(', ')}
                                  {item.supporters_count > 3 ? ` và +${item.supporters_count - 3} bạn khác` : ''}
                                </p>
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center justify-between text-[11px] mb-1">
                                  <span className="font-extrabold text-indigo-700">{item.cf_percent}%</span>
                                  <span className="font-mono text-[10px] text-slate-400">
                                    {item.cf_score.toFixed(4)}
                                  </span>
                                </div>
                                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full"
                                    style={{ width: `${Math.max(4, item.cf_percent)}%` }}
                                  />
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex flex-col gap-1 items-start">
                                  {item.already_completed ? (
                                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                                      SV đã hoàn thành
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      Ứng viên gợi ý mới
                                    </span>
                                  )}
                                  {item.in_hybrid_recs && (
                                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-primary-50 text-primary-700 border border-primary-200">
                                      Top #{item.hybrid_rank} Hybrid ({item.hybrid_match_percent}%)
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  currentPage={cfPage}
                  totalPages={cfTotalPages}
                  totalItems={filteredCfItems.length}
                  pageSize={ITEMS_PER_PAGE}
                  onPageChange={setCfPage}
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================== TAB 3: LỌC NỘI DUNG (CBF) ==================== */}
      {activeTab === 'content' && (
        <div className="space-y-6">
          {/* Student Picker */}
          <StudentPickerPanel
            presets={studentsMeta.presets}
            students={studentsMeta.students}
            selectedUserId={selectedUserId}
            onSelectStudent={(uid) => setSelectedUserId(uid)}
            selectedStudentSummary={cbfData?.student}
            accentColor="emerald"
          />

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Điểm CBF cao nhất / TB</p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1.5">
                {cbfData?.summary?.top_cbf_percent ?? 0}%{' '}
                <span className="text-sm font-semibold text-slate-400">
                  / TB {cbfData?.summary?.avg_cbf_percent ?? 0}%
                </span>
              </p>
              <p className="text-xs text-slate-500 mt-1">Độ tương đồng nội dung trên 60 học liệu</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Học liệu đủ điều kiện</p>
              <p className="text-2xl font-extrabold text-primary-700 mt-1.5">
                {cbfData?.summary?.eligible_count ?? 0}{' '}
                <span className="text-sm font-semibold text-slate-400">/ {cbfData?.summary?.total_items ?? 60}</span>
              </p>
              <p className="text-xs text-slate-500 mt-1">Vượt qua bộ lọc đã học &amp; tiên quyết</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Ưu tiên ôn chủ đề yếu</p>
              <p className="text-2xl font-extrabold text-rose-600 mt-1.5">
                {cbfData?.summary?.weak_review_count ?? 0}
              </p>
              <p className="text-xs text-slate-500 mt-1 truncate">
                {(cbfData?.user_vectors?.weak_topic_names || []).length > 0
                  ? cbfData.user_vectors.weak_topic_names.join(', ')
                  : 'Không có chủ đề dưới 60đ'}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Khóa theo tiên quyết</p>
              <p className="text-2xl font-extrabold text-amber-600 mt-1.5">
                {cbfData?.summary?.prereq_locked_count ?? 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">Bảo vệ lộ trình học đúng thứ tự</p>
            </div>
          </div>

          {loading && !cbfData ? (
            <div className="bg-white rounded-2xl border border-[#E2EAF4] p-12 text-center text-sm text-slate-400">
              Đang trích xuất vector hồ sơ người học và tính điểm CBF...
            </div>
          ) : (
            <>
              {/* Section A: User Feature Vectors */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                {/* 9-Topic Vector */}
                <div className="xl:col-span-2 bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <ChartBarIcon className="w-4 h-4 text-emerald-600" />
                      Vector Chủ đề (u_topic — 50%)
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(cbfData?.user_vectors?.topic_profile || []).map((tp) => (
                      <div
                        key={tp.topic_id}
                        className={`p-3 rounded-xl border text-xs ${
                          tp.is_weak_quiz
                            ? 'bg-rose-50/60 border-rose-200'
                            : !tp.prerequisites_met
                            ? 'bg-amber-50/50 border-amber-200'
                            : 'bg-slate-50/70 border-slate-200/80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <p className="font-bold text-slate-800 line-clamp-2 leading-snug">
                            {tp.topic_name}
                          </p>
                          {tp.is_weak_quiz ? (
                            <span className="shrink-0 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[9px] font-bold">
                              Yếu
                            </span>
                          ) : !tp.prerequisites_met ? (
                            <LockClosedIcon className="w-3.5 h-3.5 text-amber-600 shrink-0" title="Chưa đạt tiên quyết" />
                          ) : null}
                        </div>

                        <div className="mt-2.5 space-y-1">
                          <div className="flex justify-between text-[10px]">
                            <span className="text-slate-500">Nhu cầu (u_topic)</span>
                            <span className="font-mono font-bold text-emerald-700">
                              {tp.need_score.toFixed(2)}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-white rounded-full overflow-hidden border border-slate-200/60">
                            <div
                              className={`h-full rounded-full ${
                                tp.is_weak_quiz ? 'bg-rose-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.max(5, tp.need_percent)}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-[10px] text-slate-500 pt-0.5">
                            <span>Thành thạo: {tp.mastery_percent}%</span>
                            <span>{tp.quiz_score !== null ? `Quiz: ${tp.quiz_score}đ` : 'Chưa thi'}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Difficulty Prior + TF-IDF Keywords */}
                <div className="space-y-5">
                  {/* Difficulty Prior */}
                  <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
                    <h3 className="text-sm font-bold text-slate-900 mb-3">
                      Vector Độ khó (u_diff — 20%)
                    </h3>
                    <div className="space-y-2.5 text-xs">
                      {[
                        { key: 'beginner', label: 'Cơ bản', color: 'bg-emerald-500' },
                        { key: 'intermediate', label: 'Trung cấp', color: 'bg-sky-500' },
                        { key: 'advanced', label: 'Nâng cao', color: 'bg-purple-500' },
                      ].map((row) => {
                        const val = cbfData?.user_vectors?.diff_prior?.[row.key] ?? 0;
                        const pct = Math.round(val * 100);
                        return (
                          <div key={row.key}>
                            <div className="flex justify-between mb-1">
                              <span className="font-semibold text-slate-700">{row.label}</span>
                              <span className="font-mono font-bold text-slate-900">{pct}%</span>
                            </div>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* TF-IDF Keywords */}
                  <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs p-5">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 mb-3">
                      <TagIcon className="w-4 h-4 text-emerald-600" />
                      Từ khóa TF-IDF (u_tfidf — 30%)
                    </h3>
                    {(cbfData?.user_vectors?.top_user_keywords || []).length === 0 ? (
                      <p className="text-xs text-slate-400 italic">Chưa có vector từ khóa TF-IDF.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {cbfData.user_vectors.top_user_keywords.map((kw) => (
                          <span
                            key={kw.keyword}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold"
                          >
                            <span>{kw.keyword}</span>
                            <span className="font-mono text-[10px] text-emerald-600">
                              {kw.weight.toFixed(2)}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Section B: CBF Ranked Items Table */}
              <div className="bg-white rounded-2xl border border-[#E2EAF4] shadow-xs overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Bảng xếp hạng học liệu theo Lọc Nội dung (S_cbf)
                  </h3>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={cbfSearch}
                        onChange={(e) => setCbfSearch(e.target.value)}
                        placeholder="Tìm bài học, từ khóa..."
                        className="pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500 focus:bg-white w-44"
                      />
                    </div>
                    <select
                      value={cbfTopic}
                      onChange={(e) => setCbfTopic(e.target.value)}
                      className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500"
                    >
                      <option value="">Tất cả chủ đề</option>
                      {(cbfData?.topics || []).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={cbfStatus}
                      onChange={(e) => setCbfStatus(e.target.value)}
                      className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary-500"
                    >
                      <option value="all">Tất cả trạng thái</option>
                      <option value="in_hybrid">Đã vào Top Đề xuất Hybrid</option>
                      <option value="eligible_all">Đủ điều kiện &amp; Ôn chủ đề yếu</option>
                      <option value="review_weak">Ưu tiên ôn chủ đề yếu</option>
                      <option value="filtered_prereq">Bị khóa tiên quyết</option>
                      <option value="filtered_completed">Đã hoàn thành</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4 w-14 text-center">Hạng</th>
                        <th className="py-3 px-4">Học liệu &amp; Từ khóa trùng khớp</th>
                        <th className="py-3 px-3 text-center">Chủ đề<span className="block text-[9px] font-normal text-slate-400">(50%)</span></th>
                        <th className="py-3 px-3 text-center">TF-IDF<span className="block text-[9px] font-normal text-slate-400">(30%)</span></th>
                        <th className="py-3 px-3 text-center">Độ khó<span className="block text-[9px] font-normal text-slate-400">(20%)</span></th>
                        <th className="py-3 px-4 w-36">Tổng CBF</th>
                        <th className="py-3 px-4">Lọc sư phạm &amp; Hybrid</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {paginatedCbfItems.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-slate-400">
                            Không có học liệu nào khớp điều kiện lọc.
                          </td>
                        </tr>
                      ) : (
                        paginatedCbfItems.map((item) => {
                          const ct = CONTENT_TYPE_LABELS[item.content_type] || CONTENT_TYPE_LABELS.document;
                          const dm = DIFFICULTY_LABELS[item.difficulty] || DIFFICULTY_LABELS.beginner;
                          const sm = CBF_STATUS_META[item.filter_status] || CBF_STATUS_META.eligible;
                          return (
                            <tr key={item.item_id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3 px-4 text-center">
                                <span
                                  className={`inline-flex items-center justify-center w-7 h-7 rounded-lg font-extrabold ${
                                    item.rank <= 3
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  #{item.rank}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-bold text-slate-900">{item.title}</p>
                                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                  <span className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border ${ct.cls}`}>
                                    {ct.label}
                                  </span>
                                  <span className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border ${dm.cls}`}>
                                    {dm.label}
                                  </span>
                                  <span className="text-[11px] text-slate-500">{item.topic_name}</span>
                                </div>
                                {(item.matched_keywords || []).length > 0 && (
                                  <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                                    <span className="text-[10px] text-slate-400">Khớp từ khóa:</span>
                                    {item.matched_keywords.map((kw) => (
                                      <span
                                        key={kw}
                                        className="px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-medium"
                                      >
                                        {kw}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-3 text-center font-mono font-bold text-slate-800">
                                {Math.round(item.topic_sim * 100)}%
                              </td>
                              <td className="py-3 px-3 text-center font-mono font-bold text-teal-700">
                                {Math.round(item.tfidf_sim * 100)}%
                              </td>
                              <td className="py-3 px-3 text-center font-mono font-bold text-sky-700">
                                {Math.round(item.diff_sim * 100)}%
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center justify-between text-[11px] mb-1">
                                  <span className="font-extrabold text-emerald-700">
                                    {item.cbf_percent}%
                                  </span>
                                  <span className="font-mono text-[10px] text-slate-400">
                                    {item.cbf_score.toFixed(3)}
                                  </span>
                                </div>
                                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
                                    style={{ width: `${Math.max(4, item.cbf_percent)}%` }}
                                  />
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex flex-col gap-1 items-start">
                                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${sm.cls}`}>
                                    {sm.label}
                                  </span>
                                  {item.in_hybrid_recs && (
                                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-primary-50 text-primary-700 border border-primary-200">
                                      Top #{item.hybrid_rank} Hybrid ({item.hybrid_match_percent}%)
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  currentPage={cbfPage}
                  totalPages={cbfTotalPages}
                  totalItems={filteredCbfItems.length}
                  pageSize={ITEMS_PER_PAGE}
                  onPageChange={setCbfPage}
                />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
