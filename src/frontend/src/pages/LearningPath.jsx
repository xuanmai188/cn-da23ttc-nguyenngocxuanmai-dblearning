import { useEffect, useState } from 'react';
import { recommendationApi } from '../api/recommendationApi';
import { MapIcon, SparklesIcon, ArrowRightIcon, ExclamationTriangleIcon, BookOpenIcon, AcademicCapIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

export default function LearningPath() {
  const [recommendations, setRecommendations] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [profData, recData] = await Promise.all([
        recommendationApi.getProfile(),
        recommendationApi.getRecommendations()
      ]);
      setProfile(profData);
      setRecommendations(recData.recommendations || []);
    } catch (err) {
      console.error("Error fetching learning path", err);
      setError("Không thể tạo lộ trình học tập. Vui lòng thử lại sau.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="p-12 text-center text-gray-500 max-w-xl mx-auto space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="font-medium">Đang tối ưu hóa lộ trình học tập cá nhân hóa...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pt-12 max-w-xl mx-auto text-center">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
            <ExclamationTriangleIcon className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Đã xảy ra sự cố</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={fetchData}
            className="inline-flex items-center px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors shadow-sm"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  const getItemRoute = (item) => {
    if (!item) return '/dashboard';
    if (item.content_type === 'quiz') return `/quiz/${item.id}`;
    if (item.content_type === 'flashcard_set') return `/flashcard/${item.id}`;
    return `/learning/${item.id}`;
  };

  const getContentTypeBadge = (type) => {
    switch (type) {
      case 'quiz':
        return <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-50 text-amber-700 border border-amber-200">📝 Bài kiểm tra</span>;
      case 'flashcard_set':
        return <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-purple-50 text-purple-700 border border-purple-200">🗂️ Flashcard</span>;
      default:
        return <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 border border-blue-200">📖 Lý thuyết</span>;
    }
  };

  return (
    <div className="max-w-5xl mx-auto pt-8 pb-20 space-y-8">
      {/* Banner */}
      <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-3xl font-bold mb-4 flex items-center">
            <MapIcon className="h-8 w-8 mr-3 text-indigo-200" />
            Lộ Trình Học Tập Cá Nhân Hóa
          </h1>
          <p className="text-indigo-100 max-w-2xl text-base leading-relaxed">
            {profile?.total_items_completed === 0 
              ? 'Dựa vào kết quả khảo sát đầu vào và thuật toán Content-Based Filtering & Cosine Similarity, hệ thống đã thiết lập các bước khởi đầu phù hợp nhất cho bạn.' 
              : 'Dựa vào lịch sử học tập và kết quả bài kiểm tra, hệ thống đã tự động điều chỉnh thứ tự bài học nhằm tối ưu hóa năng lực tiếp thu của bạn.'}
          </p>
          
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <div className="bg-white/10 px-4 py-2 rounded-lg backdrop-blur-sm border border-white/20">
              <span className="block text-indigo-200 text-xs">Cấp độ phù hợp</span>
              <span className="font-bold text-lg uppercase">{profile?.preferred_difficulty || 'Beginner'}</span>
            </div>
            <div className="bg-white/10 px-4 py-2 rounded-lg backdrop-blur-sm border border-white/20">
              <span className="block text-indigo-200 text-xs">Điểm TB Quiz</span>
              <span className="font-bold text-lg">{profile?.avg_quiz_score ? profile.avg_quiz_score.toFixed(1) : 0}%</span>
            </div>
            <div className="bg-white/10 px-4 py-2 rounded-lg backdrop-blur-sm border border-white/20">
              <span className="block text-indigo-200 text-xs">Bài đã hoàn thành</span>
              <span className="font-bold text-lg">{profile?.total_items_completed || 0} bài</span>
            </div>
          </div>
        </div>
        <SparklesIcon className="absolute -bottom-4 -right-4 h-48 w-48 text-white/5" />
      </div>

      {/* Roadmap Timeline */}
      <div className="relative">
        <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-indigo-100"></div>
        
        <div className="space-y-8">
          {recommendations.length > 0 ? (
            recommendations.map((rec, index) => {
              const isCompleted = rec.reason === 'completed_flag';
              const isReview = rec.rec_type === 'review' || rec.rec_type === 'remedial';
              const isInProgress = !isCompleted && !isReview && rec.is_clicked;

              return (
                <motion.div 
                  key={rec.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.08 }}
                  className="relative pl-24 pr-4"
                >
                  {/* Step Circle Indicator */}
                  <div className={`absolute left-6 top-1/2 -mt-4 h-8 w-8 rounded-full bg-white border-4 flex items-center justify-center shadow-md ${
                    isCompleted 
                      ? 'border-emerald-500' 
                      : isReview
                      ? 'border-amber-500'
                      : isInProgress 
                      ? 'border-blue-500' 
                      : 'border-indigo-600'
                  }`}>
                    <div className={`h-2.5 w-2.5 rounded-full ${
                      isCompleted 
                        ? 'bg-emerald-500' 
                        : isReview
                        ? 'bg-amber-500'
                        : isInProgress 
                        ? 'bg-blue-500' 
                        : 'bg-indigo-600'
                    }`}></div>
                  </div>
                  
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow relative overflow-hidden group">
                    <div className={`absolute top-0 left-0 w-1.5 h-full ${
                      isCompleted
                        ? 'bg-emerald-500'
                        : isReview 
                        ? 'bg-amber-500' 
                        : isInProgress
                        ? 'bg-blue-500'
                        : 'bg-indigo-600'
                    }`}></div>
                    
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="px-2.5 py-0.5 text-xs font-bold rounded-full uppercase tracking-wider bg-slate-100 text-slate-700">
                            Bước {index + 1}
                          </span>
                          {getContentTypeBadge(rec.item?.content_type)}
                          <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full uppercase tracking-wider ${
                            rec.item?.difficulty === 'advanced'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : rec.item?.difficulty === 'intermediate'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            {rec.item?.difficulty === 'advanced' ? 'Nâng cao' : rec.item?.difficulty === 'intermediate' ? 'Trung cấp' : 'Cơ bản'}
                          </span>
                          {rec.reason && (
                            <span className={`px-2.5 py-0.5 text-xs font-medium rounded-full border ${
                              isCompleted
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : isReview 
                                ? 'bg-amber-50 text-amber-800 border-amber-200' 
                                : 'bg-indigo-50 text-indigo-700 border-indigo-100'
                            }`}>
                              {isCompleted 
                                ? '✅ Đã hoàn thành' 
                                : isReview 
                                ? '⚡ ' + rec.reason 
                                : '✨ ' + rec.reason}
                            </span>
                          )}
                        </div>

                        <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors">
                          {rec.item?.title}
                        </h3>
                        <p className="text-gray-600 text-sm mb-4 leading-relaxed line-clamp-2">
                          {rec.item?.description}
                        </p>
                      </div>

                      <div className="flex md:flex-col items-center md:items-end justify-between gap-3">
                        <span className="text-xs font-medium px-3 py-1 bg-slate-50 text-slate-600 rounded-lg whitespace-nowrap border border-slate-100">
                          ~{rec.item?.estimated_minutes || 15} phút
                        </span>

                        <Link 
                          to={getItemRoute(rec.item)}
                          onClick={() => {
                            if (rec.id) {
                              recommendationApi.trackClick(rec.id).catch(() => {});
                            }
                          }}
                          className={`inline-flex items-center px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-sm ${
                            isCompleted
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                              : isInProgress
                              ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'
                              : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-600/30'
                          }`}
                        >
                          {isCompleted 
                            ? 'Xem lại bài học' 
                            : isInProgress 
                            ? 'Học tiếp' 
                            : 'Bắt đầu học ngay'}
                          <ArrowRightIcon className="ml-2 h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })
          ) : (
            <div className="pl-24">
              <div className="bg-white rounded-2xl p-8 text-center border border-dashed border-gray-300">
                <BookOpenIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-gray-900 mb-1">Chưa có đủ dữ liệu gợi ý</h3>
                <p className="text-gray-500 mb-6 text-sm">
                  Hãy hoàn thành bài khảo sát đầu vào hoặc làm bài học đầu tiên để hệ thống cá nhân hóa lộ trình cho bạn nhé!
                </p>
                <Link 
                  to="/topics" 
                  className="inline-flex items-center px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors"
                >
                  Khám phá danh sách chủ đề
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
