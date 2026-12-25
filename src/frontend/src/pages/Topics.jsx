import { useEffect, useState } from 'react';
import { learningApi } from '../api/learningApi';
import { recommendationApi } from '../api/recommendationApi';
import { Link } from 'react-router-dom';
import { 
  BookOpenIcon, 
  ArrowRightIcon, 
  AcademicCapIcon,
  CheckCircleIcon,
  MagnifyingGlassIcon,
  LockClosedIcon
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';

export default function Topics() {
  const [topics, setTopics] = useState([]);
  const [masteryMap, setMasteryMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const fetchTopics = async () => {
      try {
        const [data, detail] = await Promise.all([
          learningApi.getTopics(),
          recommendationApi.getProfileDetail().catch(() => null),
        ]);
        setTopics(data || []);
        const map = {};
        (detail?.topic_masteries || []).forEach((m) => {
          map[m.topic_id] = m;
        });
        setMasteryMap(map);
      } catch (err) {
        console.error("Lỗi khi tải danh sách chủ đề:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTopics();
  }, []);

  // Filter topics
  const filteredTopics = topics.filter((t) => {
    const matchesSearch = 
      t.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const isCompleted = t.total_items > 0 && t.completed_items >= t.total_items;
    const isInProgress = (t.completed_items || 0) > 0 && !isCompleted;

    if (statusFilter === 'completed') return matchesSearch && isCompleted;
    if (statusFilter === 'in_progress') return matchesSearch && isInProgress;
    if (statusFilter === 'not_started') return matchesSearch && (t.completed_items || 0) === 0;
    return matchesSearch;
  });

  // Calculate overall progress across all topics (1 decimal place, synced with /my-path and /study-plan)
  const totalAllItems = topics.reduce((acc, t) => acc + (t.total_items || 0), 0);
  const completedAllItems = topics.reduce((acc, t) => acc + (t.completed_items || 0), 0);
  const overallPercent = totalAllItems > 0 ? Number(((completedAllItems / totalAllItems) * 100).toFixed(1)) : 0;

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse font-sans">
        <div className="h-28 bg-slate-200/80 rounded-3xl"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-64 bg-slate-200/80 rounded-2xl"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16 font-sans">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-white border border-[#E2EAF4] p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-bold mb-2.5 border border-primary-100">
              <AcademicCapIcon className="w-4 h-4" />
              Chương trình Cơ sở dữ liệu đại học
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Chủ Đề Học Tập
            </h1>
            <p className="text-sm text-slate-500 mt-1 leading-relaxed">
              Khám phá toàn bộ hệ thống kiến thức từ mô hình dữ liệu, ngôn ngữ SQL đến tối ưu hóa truy vấn và giao dịch.
            </p>
          </div>

          {/* Progress Circular Pill */}
          {totalAllItems > 0 && (
            <div className="flex items-center gap-4 bg-[#F7FAFE] border border-[#E2EAF4] rounded-2xl p-4 shrink-0">
              <div className="relative w-16 h-16 flex items-center justify-center">
                <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-slate-200"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-primary-600 transition-all duration-700 ease-out"
                    strokeDasharray={`${overallPercent}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <span className="absolute font-black text-[11px] text-slate-800">
                  {overallPercent}%
                </span>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Tiến độ chung</p>
                <p className="text-sm font-extrabold text-slate-800">
                  {completedAllItems}/{totalAllItems} bài học
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Search and Filters Bar */}
        <div className="mt-6 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <MagnifyingGlassIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm chủ đề học tập..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-3.5 py-2 text-xs sm:text-sm bg-[#F7FAFE] border border-[#E2EAF4] rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 transition-all"
            />
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'all', label: 'Tất cả chủ đề' },
              { id: 'in_progress', label: 'Đang học' },
              { id: 'completed', label: 'Đã hoàn thành' },
              { id: 'not_started', label: 'Chưa bắt đầu' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-primary-600 text-white shadow-xs'
                    : 'bg-[#F7FAFE] text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-[#E2EAF4]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Topics Grid */}
      {filteredTopics.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTopics.map((topic, idx) => {
            const total = topic.total_items || 0;
            const completed = topic.completed_items || 0;
            const percent = total > 0 ? Number(((completed / total) * 100).toFixed(1)) : 0;
            const isFinished = total > 0 && completed >= total;
            const mastery = masteryMap[topic.id];
            const missingPrereqs = mastery && !mastery.prerequisites_met ? (mastery.missing_prerequisite_details || []) : [];

            return (
              <motion.div
                key={topic.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="card-interactive flex flex-col justify-between overflow-hidden"
              >
                <div className="p-6">
                  {/* Topic badge & icon */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center border border-primary-100 shrink-0">
                      <BookOpenIcon className="w-6 h-6" />
                    </div>
                    {isFinished ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircleIcon className="w-3.5 h-3.5" /> Hoàn thành
                      </span>
                    ) : completed > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-primary-50 text-primary-700 border border-primary-200">
                        {percent}% xong
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                        Chưa học
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 mb-2 leading-snug">
                    {topic.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed line-clamp-3 mb-4">
                    {topic.description || 'Chủ đề cung cấp các khái niệm trọng tâm, bài học lý thuyết và bài kiểm tra thực hành.'}
                  </p>

                  {missingPrereqs.length > 0 && (
                    <div className="mb-4 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                      <div className="flex items-center gap-1 font-bold mb-1">
                        <LockClosedIcon className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Cần hoàn thành trước:</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {missingPrereqs.map((pr) => (
                          <Link
                            key={pr.topic_id}
                            to={`/topics/${pr.topic_id}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-amber-300 font-bold text-primary-700 hover:bg-primary-50"
                          >
                            <span>{pr.topic_name}</span>
                            <ArrowRightIcon className="w-3 h-3" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Progress bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-500 font-semibold">
                      <span>Tiến độ học tập</span>
                      <span>{completed}/{total} bài học</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${isFinished ? 'bg-emerald-500' : 'bg-primary-600'}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Link */}
                <div className="px-6 py-3.5 bg-slate-50/70 border-t border-[#E2EAF4] flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-400">
                    {total} bài học & bài tập
                  </span>
                  <Link
                    to={`/topics/${topic.id}`}
                    className="inline-flex items-center text-xs font-bold text-primary-600 hover:text-primary-700 transition-colors"
                  >
                    <span>{isFinished ? 'Xem lại chủ đề' : completed > 0 ? 'Tiếp tục học' : 'Bắt đầu chủ đề'}</span>
                    <ArrowRightIcon className="w-3.5 h-3.5 ml-1" />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="card-modern p-12 text-center">
          <BookOpenIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 mb-1">Không tìm thấy chủ đề phù hợp</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto mb-5">
            Không có chủ đề nào khớp với từ khóa tìm kiếm hoặc bộ lọc hiện tại của bạn.
          </p>
          <button
            onClick={() => { setSearchTerm(''); setStatusFilter('all'); }}
            className="btn-secondary text-xs"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      )}
    </div>
  );
}
