import { useEffect, useState } from 'react';
import { learningApi } from '../api/learningApi';
import { Link } from 'react-router-dom';
import { 
  BookOpenIcon, 
  CheckCircleIcon, 
  ArrowRightIcon, 
  SparklesIcon,
  AcademicCapIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { CheckCircleIcon as CheckCircleSolidIcon } from '@heroicons/react/24/solid';
import { motion } from 'framer-motion';

export default function Topics() {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTopics = async () => {
      try {
        const data = await learningApi.getTopics();
        setTopics(data);
      } catch (err) {
        console.error("Error fetching topics", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTopics();
  }, []);

  if (loading) {
    return (
      <div className="pt-6 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/4 mb-3"></div>
        <div className="h-4 bg-gray-200 rounded w-1/3 mb-8"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-80 bg-gray-100 rounded-2xl"></div>
          ))}
        </div>
      </div>
    );
  }

  // Calculate overall progress across all topics
  const totalAllItems = topics.reduce((acc, t) => acc + (t.total_items || 0), 0);
  const completedAllItems = topics.reduce((acc, t) => acc + (t.completed_items || 0), 0);
  const fullyCompletedTopicsCount = topics.filter(t => t.total_items > 0 && t.completed_items >= t.total_items).length;
  const overallPercent = totalAllItems > 0 ? Math.round((completedAllItems / totalAllItems) * 100) : 0;

  return (
    <div className="pt-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Chủ đề học tập</h1>
          <p className="text-gray-600 mt-1.5 text-base">
            Khám phá các chủ đề từ cơ bản đến nâng cao về Cơ sở Dữ liệu
          </p>
        </div>

        {/* Overall progress indicator badge */}
        {totalAllItems > 0 && (
          <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-sm flex items-center gap-4">
            <div className="relative w-12 h-12 flex items-center justify-center">
              <svg className="w-12 h-12 transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-gray-100"
                  strokeWidth="3.5"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-primary-600"
                  strokeDasharray={`${overallPercent}, 100`}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <span className="absolute text-xs font-bold text-gray-800">{overallPercent}%</span>
            </div>
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Tổng quan tiến độ</div>
              <div className="text-sm font-bold text-gray-900 mt-0.5">
                {completedAllItems}/{totalAllItems} bài • {fullyCompletedTopicsCount}/{topics.length} chủ đề xong
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Grid Topics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {topics.map((topic, idx) => {
          const total = topic.total_items || 0;
          const completed = topic.completed_items || 0;
          const percent = topic.progress_percent || 0;
          const isFinished = total > 0 && completed >= total;
          const isStarted = completed > 0 && !isFinished;

          return (
            <motion.div 
              key={topic.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`rounded-2xl transition-all duration-300 group overflow-hidden flex flex-col justify-between ${
                isFinished 
                  ? 'bg-white border-2 border-emerald-400 shadow-sm hover:shadow-xl ring-2 ring-emerald-100/60'
                  : isStarted
                  ? 'bg-white border border-blue-200 shadow-sm hover:shadow-lg'
                  : 'bg-white border border-gray-100 shadow-sm hover:shadow-md'
              }`}
            >
              {/* Card Header with Banner & Status Badge */}
              <div className="relative h-36 overflow-hidden">
                <div 
                  className={`w-full h-full flex items-center justify-center transition-transform duration-500 group-hover:scale-105 ${
                    isFinished
                      ? 'bg-gradient-to-br from-emerald-500 via-teal-600 to-green-600'
                      : isStarted
                      ? 'bg-gradient-to-br from-blue-600 via-indigo-600 to-primary-600'
                      : 'bg-gradient-to-br from-slate-600 via-slate-700 to-indigo-800'
                  }`}
                >
                  {/* Subtle Background Pattern */}
                  <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]"></div>
                  
                  {isFinished ? (
                    <div className="relative flex flex-col items-center">
                      <CheckCircleSolidIcon className="h-16 w-16 text-white drop-shadow-md" />
                    </div>
                  ) : (
                    <BookOpenIcon className="h-14 w-14 text-white/90 drop-shadow-sm" />
                  )}
                </div>

                {/* Status Badge on Top Right */}
                <div className="absolute top-3 right-3">
                  {isFinished ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white text-emerald-700 shadow-lg border border-emerald-100">
                      <CheckCircleSolidIcon className="w-4 h-4 text-emerald-500" />
                      <span>Đã hoàn thành</span>
                    </span>
                  ) : isStarted ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-white/95 text-blue-700 shadow-md backdrop-blur-sm">
                      <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                      <span>Đang học ({completed}/{total})</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-black/35 text-white backdrop-blur-sm">
                      <span>Chưa học</span>
                    </span>
                  )}
                </div>

                {/* Number of lessons tag on Bottom Left */}
                <div className="absolute bottom-3 left-3">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-black/40 text-white/95 backdrop-blur-sm">
                    <AcademicCapIcon className="w-3.5 h-3.5" />
                    <span>{total} bài học</span>
                  </span>
                </div>
              </div>
              
              {/* Card Body */}
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-primary-600 transition-colors line-clamp-1">
                    {topic.name}
                  </h2>
                  <p className="text-gray-500 text-sm line-clamp-2 mb-6 leading-relaxed">
                    {topic.description || 'Không có mô tả cho chủ đề này'}
                  </p>
                </div>

                {/* Progress Indicator Section */}
                <div className="mt-auto pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between text-xs font-semibold mb-2">
                    <span className="text-gray-500 flex items-center gap-1">
                      {isFinished ? (
                        <span className="text-emerald-600 flex items-center gap-1">
                          <SparklesIcon className="w-4 h-4" />
                          <span>Xuất sắc!</span>
                        </span>
                      ) : isStarted ? (
                        <span className="text-blue-600 flex items-center gap-1">
                          <ClockIcon className="w-3.5 h-3.5" />
                          <span>Đang tiếp diễn</span>
                        </span>
                      ) : (
                        <span>Tiến trình</span>
                      )}
                    </span>
                    
                    <span className={`font-bold ${
                      isFinished 
                        ? 'text-emerald-600' 
                        : isStarted 
                        ? 'text-blue-600' 
                        : 'text-gray-400'
                    }`}>
                      {completed}/{total} bài ({percent}%)
                    </span>
                  </div>

                  {/* Visual Progress Bar */}
                  <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden mb-5">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        isFinished 
                          ? 'bg-gradient-to-r from-emerald-500 to-green-500' 
                          : isStarted
                          ? 'bg-gradient-to-r from-blue-500 via-indigo-500 to-primary-600'
                          : 'bg-transparent'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  
                  {/* Action Link Button */}
                  <Link 
                    to={`/topics/${topic.id}`}
                    className={`flex items-center justify-center gap-2 w-full py-3 rounded-xl font-semibold text-sm transition-all duration-200 active:scale-[0.98] ${
                      isFinished
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                        : isStarted
                        ? 'bg-primary-600 text-white hover:bg-primary-700 shadow-md shadow-primary-600/20'
                        : 'bg-gray-100 text-gray-700 hover:bg-primary-50 hover:text-primary-700'
                    }`}
                  >
                    <span>
                      {isFinished 
                        ? 'Ôn tập lại chủ đề' 
                        : isStarted 
                        ? `Tiếp tục học (${completed}/${total})` 
                        : 'Bắt đầu học'}
                    </span>
                    <ArrowRightIcon className="w-4 h-4 stroke-[2.2]" />
                  </Link>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
