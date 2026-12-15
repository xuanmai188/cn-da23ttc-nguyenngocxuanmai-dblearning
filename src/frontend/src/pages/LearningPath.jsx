import { useEffect, useState } from 'react';
import { recommendationApi } from '../api/recommendationApi';
import {
  MapIcon,
  SparklesIcon,
  ArrowRightIcon,
  ExclamationTriangleIcon,
  BookOpenIcon,
  RectangleStackIcon,
  ClipboardDocumentCheckIcon,
  CheckCircleIcon,
  ClockIcon,
  LockClosedIcon,
  AcademicCapIcon,
  ChartBarIcon,
  ArrowPathIcon,
  PlayCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';

const VALID_TABS = ['path', 'recommendations', 'profile'];
const TOPICS_PER_PAGE = 4;
const HISTORY_PER_PAGE = 5;

const STATUS_BADGES = {
  mastered: { label: 'Đã nắm vững', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', bar: 'bg-emerald-500' },
  in_progress: { label: 'Đang học', cls: 'bg-primary-50 text-primary-700 border-primary-200', bar: 'bg-primary-600' },
  weak: { label: 'Cần ôn tập', cls: 'bg-amber-50 text-amber-800 border-amber-200', bar: 'bg-amber-500' },
  not_started: { label: 'Chưa học', cls: 'bg-slate-100 text-slate-600 border-slate-200', bar: 'bg-slate-300' },
};

export default function LearningPath() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = VALID_TABS.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'path';
  const [activeTab, setActiveTab] = useState(initialTab); // path | recommendations | profile
  const [pathFilter, setPathFilter] = useState('next'); // in_progress | next | completed | locked
  const [topicPage, setTopicPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && VALID_TABS.includes(paramTab)) {
      setActiveTab(paramTab);
    } else if (!paramTab) {
      setActiveTab('path');
    }
  }, [searchParams]);

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    setSearchParams(nextTab === 'path' ? {} : { tab: nextTab }, { replace: true });
  };

  const [recommendations, setRecommendations] = useState([]);
  const [profileDetail, setProfileDetail] = useState(null);
  const [learningPath, setLearningPath] = useState(null);
  const [evaluation, setEvaluation] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchData = async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const [detailData, recData, pathData, evalData] = await Promise.all([
        recommendationApi.getProfileDetail(),
        recommendationApi.getRecommendations(forceRefresh),
        recommendationApi.getLearningPath(),
        recommendationApi.getEvaluation().catch(() => null),
      ]);
      setProfileDetail(detailData);
      setRecommendations(recData.recommendations || []);
      setLearningPath(pathData);
      setEvaluation(evalData);

      // Nếu có bài đang học dở, ưu tiên mở nhóm Đang học lần đầu
      if (!forceRefresh && pathData?.in_progress_count > 0) {
        setPathFilter('in_progress');
      }
    } catch (err) {
      console.error('Lỗi khi tải lộ trình học tập:', err);
      setError('Không thể tải lộ trình học tập. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData(false);
  }, []);

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 max-w-xl mx-auto space-y-4 font-sans">
        <div className="w-10 h-10 border-3 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto"></div>
        <p className="font-semibold text-slate-700">Đang tổng hợp lộ trình và hồ sơ năng lực học tập...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pt-12 max-w-xl mx-auto text-center font-sans">
        <div className="bg-white border border-rose-200 rounded-3xl p-8 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4 border border-rose-100">
            <ExclamationTriangleIcon className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">Đã xảy ra sự cố</h2>
          <p className="text-slate-500 mb-6 text-sm">{error}</p>
          <button onClick={() => fetchData(false)} className="btn-primary">
            Thử tải lại lộ trình
          </button>
        </div>
      </div>
    );
  }

  const profile = profileDetail?.profile;
  const topicMasteries = profileDetail?.topic_masteries || [];
  const recentActivities = profileDetail?.recent_activities || [];

  const totalTopicPages = Math.max(1, Math.ceil(topicMasteries.length / TOPICS_PER_PAGE));
  const safeTopicPage = Math.min(topicPage, totalTopicPages);
  const topicStartIdx = (safeTopicPage - 1) * TOPICS_PER_PAGE;
  const paginatedTopicMasteries = topicMasteries.slice(topicStartIdx, topicStartIdx + TOPICS_PER_PAGE);

  const totalHistoryPages = Math.max(1, Math.ceil(recentActivities.length / HISTORY_PER_PAGE));
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const historyStartIdx = (safeHistoryPage - 1) * HISTORY_PER_PAGE;
  const paginatedHistory = recentActivities.slice(historyStartIdx, historyStartIdx + HISTORY_PER_PAGE);

  const getItemRoute = (itemId, contentType) => {
    if (!itemId) return '/dashboard';
    if (contentType === 'quiz') return `/quiz/${itemId}`;
    if (contentType === 'flashcard_set') return `/flashcard/${itemId}`;
    return `/learning/${itemId}`;
  };

  const getContentTypeBadge = (type) => {
    switch (type) {
      case 'quiz':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            <ClipboardDocumentCheckIcon className="w-3.5 h-3.5" /> Bài kiểm tra
          </span>
        );
      case 'flashcard_set':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-sky-50 text-sky-700 border border-sky-200">
            <RectangleStackIcon className="w-3.5 h-3.5" /> Thẻ ghi nhớ
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-primary-50 text-primary-700 border border-primary-200">
            <BookOpenIcon className="w-3.5 h-3.5" /> Bài học lý thuyết
          </span>
        );
    }
  };

  const getDifficultyBadge = (diff) => (
    <span
      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${diff === 'advanced'
          ? 'bg-rose-50 text-rose-700 border border-rose-200'
          : diff === 'intermediate'
            ? 'bg-blue-50 text-blue-700 border border-blue-200'
            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        }`}
    >
      {diff === 'advanced' ? 'Nâng cao' : diff === 'intermediate' ? 'Trung cấp' : 'Cơ bản'}
    </span>
  );

  const currentPathList =
    pathFilter === 'in_progress'
      ? learningPath?.in_progress_items || []
      : pathFilter === 'completed'
        ? learningPath?.completed_items || []
        : pathFilter === 'locked'
          ? learningPath?.locked_items || []
          : learningPath?.next_items || [];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 font-sans">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary-600 via-primary-700 to-sky-600 p-7 sm:p-8 text-white shadow-lg shadow-primary-600/15">
        <div className="pointer-events-none absolute -right-12 -bottom-12 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold mb-3 border border-white/20">
              <MapIcon className="w-4 h-4" />
              Lộ trình &amp; Hồ sơ năng lực cá nhân hóa
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
              Hành Trình Học Tập Của Bạn
            </h1>
            <p className="text-primary-100 text-sm leading-relaxed">
              Theo dõi nội dung đã học, đang học, các bước tiếp theo theo đúng thứ tự kiến thức tiên quyết và đánh giá năng lực từng chủ đề.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="bg-white/15 px-3.5 py-2 rounded-xl backdrop-blur-sm border border-white/20">
                <span className="block text-primary-200 text-[11px] font-semibold uppercase">Mức độ định hướng</span>
                <span className="font-extrabold text-sm uppercase">
                  {profile?.preferred_difficulty === 'advanced'
                    ? 'Nâng cao'
                    : profile?.preferred_difficulty === 'intermediate'
                      ? 'Trung cấp'
                      : 'Cơ bản'}
                </span>
              </div>
              <div className="bg-white/15 px-3.5 py-2 rounded-xl backdrop-blur-sm border border-white/20">
                <span className="block text-primary-200 text-[11px] font-semibold uppercase">Điểm TB Quiz</span>
                <span className="font-extrabold text-sm">
                  {profile?.avg_quiz_score ? profile.avg_quiz_score.toFixed(1) : 0} / 100đ
                </span>
              </div>
              <div className="bg-white/15 px-3.5 py-2 rounded-xl backdrop-blur-sm border border-white/20">
                <span className="block text-primary-200 text-[11px] font-semibold uppercase">Tiến độ lộ trình</span>
                <span className="font-extrabold text-sm">
                  {learningPath?.progress_percent ?? 0}% ({learningPath?.completed_count ?? 0}/{learningPath?.total_items ?? 0})
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="self-start lg:self-center inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-primary-700 hover:bg-primary-50 text-xs font-bold shadow-sm transition-all disabled:opacity-60"
          >
            <ArrowPathIcon className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Đang cập nhật...' : 'Cập nhật lại đề xuất'}
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border border-[#E2EAF4] rounded-2xl p-1.5 flex flex-wrap gap-1.5 shadow-xs">
        <button
          onClick={() => handleTabChange('path')}
          className={`flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'path'
              ? 'bg-primary-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
        >
          <MapIcon className="w-4 h-4" />
          Quản lý lộ trình
        </button>
        <button
          onClick={() => handleTabChange('recommendations')}
          className={`flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'recommendations'
              ? 'bg-primary-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
        >
          <SparklesIcon className="w-4 h-4" />
          Đề xuất thông minh ({recommendations.length})
        </button>
        <button
          onClick={() => handleTabChange('profile')}
          className={`flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${activeTab === 'profile'
              ? 'bg-primary-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
        >
          <AcademicCapIcon className="w-4 h-4" />
          Hồ sơ năng lực &amp; Lịch sử
        </button>
      </div>

      {/* TAB 1: QUẢN LÝ LỘ TRÌNH HỌC (MỤC 6 & 7) */}
      {activeTab === 'path' && learningPath && (
        <div className="space-y-6">
          {/* Progress Summary Bar */}
          <div className="card-modern p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
              <h2 className="text-sm font-bold text-slate-900">{learningPath.title}</h2>
              <span className="text-xs font-bold text-primary-700">
                Hoàn thành {learningPath.completed_count}/{learningPath.total_items} học liệu ({learningPath.progress_percent}%)
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden mb-4">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary-600 to-teal-500 transition-all duration-500"
                style={{ width: `${learningPath.progress_percent}%` }}
              />
            </div>

            {/* Filter Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { key: 'in_progress', label: 'Đang học', count: learningPath.in_progress_count, color: 'text-primary-700' },
                { key: 'next', label: 'Tiếp theo', count: learningPath.next_count, color: 'text-sky-700' },
                { key: 'completed', label: 'Đã hoàn thành', count: learningPath.completed_count, color: 'text-emerald-700' },
                { key: 'locked', label: 'Chưa mở khóa', count: learningPath.locked_count, color: 'text-amber-700' },
              ].map((pill) => (
                <button
                  key={pill.key}
                  onClick={() => setPathFilter(pill.key)}
                  className={`p-3 rounded-xl border text-left transition-all ${pathFilter === pill.key
                      ? 'bg-[#EAF4FF] border-primary-300 shadow-xs'
                      : 'bg-white border-[#E2EAF4] hover:border-slate-300'
                    }`}
                >
                  <span className="block text-xs font-semibold text-slate-500">{pill.label}</span>
                  <span className={`text-lg font-extrabold ${pill.color}`}>{pill.count}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Step List */}
          <div className="space-y-4">
            {currentPathList.length > 0 ? (
              currentPathList.map((step, idx) => {
                const isLocked = step.status === 'locked';
                const isCompleted = step.status === 'completed';
                const isInProgress = step.status === 'in_progress';

                return (
                  <motion.div
                    key={`${step.status}-${step.item_id}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(idx * 0.03, 0.3) }}
                    className={`card-modern p-5 transition-all ${isLocked ? 'bg-slate-50/70 opacity-90' : 'hover:border-primary-200 hover:shadow-md'
                      }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700">
                          {step.topic_name}
                        </span>
                        {getContentTypeBadge(step.content_type)}
                        {getDifficultyBadge(step.difficulty)}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400">
                        {step.quiz_score !== null && step.quiz_score !== undefined && (
                          <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            Điểm cao nhất: {step.quiz_score}đ
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <ClockIcon className="w-3.5 h-3.5" />
                          {step.estimated_minutes} phút
                        </span>
                      </div>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 mb-1">{step.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-500 mb-3 line-clamp-2">
                      {step.description || 'Nội dung kiến thức thuộc chương trình Cơ sở dữ liệu.'}
                    </p>

                    {isLocked && (step.missing_prerequisite_details?.length > 0 || step.missing_prerequisites?.length > 0) && (
                      <div className="mb-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                        <div className="flex items-start gap-2">
                          <LockClosedIcon className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                          <div className="space-y-1.5 flex-1">
                            <p className="font-bold text-amber-950">
                              Chưa mở khóa — Cần hoàn thành chủ đề tiên quyết trước:
                            </p>
                            {step.missing_prerequisite_details?.length > 0 ? (
                              <ul className="space-y-1.5">
                                {step.missing_prerequisite_details.map((pr) => (
                                  <li
                                    key={pr.topic_id}
                                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 bg-white/80 border border-amber-200/80 rounded-lg px-2.5 py-2"
                                  >
                                    <div>
                                      <Link
                                        to={`/topics/${pr.topic_id}`}
                                        className="font-bold text-primary-700 hover:text-primary-800 hover:underline"
                                      >
                                        {pr.topic_name}
                                      </Link>
                                      <span className="ml-2 text-[11px] text-slate-500">
                                        ({pr.completed_items}/{pr.total_items} bài • {pr.mastery_percent}%)
                                      </span>
                                      {pr.requirement_hint && (
                                        <p className="text-[11px] text-amber-800 mt-0.5">{pr.requirement_hint}</p>
                                      )}
                                    </div>
                                    <Link
                                      to={`/topics/${pr.topic_id}`}
                                      className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-primary-700 hover:text-primary-800 bg-primary-50 px-2.5 py-1 rounded-md border border-primary-200"
                                    >
                                      Mở chủ đề <ArrowRightIcon className="w-3 h-3" />
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p>{step.missing_prerequisites.join(', ')}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {!isLocked && step.reason && (
                      <div className="mb-3 p-2.5 rounded-xl bg-[#EAF4FF]/70 border border-primary-100 text-xs text-[#172B4D]">
                        <strong className="font-semibold text-primary-800">Đề xuất: </strong>
                        {step.reason}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
                      <div className="text-xs font-semibold">
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircleIcon className="w-4 h-4" /> Đã hoàn thành
                          </span>
                        ) : isInProgress ? (
                          <span className="inline-flex items-center gap-1 text-primary-700">
                            <PlayCircleIcon className="w-4 h-4" /> Đang học ({Math.round((step.completion_rate || 0) * 100)}%)
                          </span>
                        ) : isLocked ? (
                          <span className="inline-flex items-center gap-1 text-amber-700">
                            <LockClosedIcon className="w-4 h-4" /> Chưa đủ điều kiện tiên quyết
                          </span>
                        ) : (
                          <span className="text-slate-500">Sẵn sàng học</span>
                        )}
                      </div>

                      {!isLocked ? (
                        <Link
                          to={getItemRoute(step.item_id, step.content_type)}
                          onClick={() => {
                            if (step.rec_id) recommendationApi.trackClick(step.rec_id).catch(() => { });
                          }}
                          className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${isCompleted
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                              : 'bg-primary-600 hover:bg-primary-700 text-white shadow-xs'
                            }`}
                        >
                          <span>{isCompleted ? 'Ôn lại' : isInProgress ? 'Tiếp tục học' : 'Bắt đầu học'}</span>
                          <ArrowRightIcon className="w-3.5 h-3.5" />
                        </Link>
                      ) : (
                        <Link
                          to={
                            step.missing_prerequisite_details?.[0]?.topic_id
                              ? `/topics/${step.missing_prerequisite_details[0].topic_id}`
                              : '/topics'
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-100 text-amber-900 hover:bg-amber-200 transition-colors"
                        >
                          <span>
                            {step.missing_prerequisite_details?.[0]?.topic_name
                              ? `Học ngay: ${step.missing_prerequisite_details[0].topic_name}`
                              : 'Học chủ đề tiên quyết'}
                          </span>
                          <ArrowRightIcon className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="card-modern p-10 text-center">
                <p className="text-sm font-semibold text-slate-600 mb-2">
                  Chưa có học liệu nào trong mục này.
                </p>
                <p className="text-xs text-slate-400">
                  Hãy chuyển sang nhóm khác hoặc bắt đầu học một chủ đề mới.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ĐỀ XUẤT THÔNG MINH & ĐÁNH GIÁ HIỆU QUẢ (MỤC 3 & 8) */}
      {activeTab === 'recommendations' && (
        <div className="space-y-6">
          {/* Recommendation Effectiveness Evaluation Card (Mục 8) */}
          {evaluation && (
            <div className="card-modern p-5">
              <div className="flex items-center gap-2 mb-4">
                <ChartBarIcon className="w-5 h-5 text-primary-600" />
                <h2 className="text-sm font-bold text-slate-900">Hiệu quả đề xuất của bạn</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-[#F7FAFE] border border-[#E2EAF4]">
                  <span className="block text-[11px] font-semibold text-slate-500">Tỷ lệ tương tác (CTR)</span>
                  <span className="text-lg font-extrabold text-primary-700">{evaluation.ctr_percent}%</span>
                  <span className="block text-[10px] text-slate-400">
                    {evaluation.clicked_count}/{evaluation.total_recommendations} bài đã mở
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F7FAFE] border border-[#E2EAF4]">
                  <span className="block text-[11px] font-semibold text-slate-500">Hoàn thành sau đề xuất</span>
                  <span className="text-lg font-extrabold text-teal-600">{evaluation.completion_rate_percent}%</span>
                  <span className="block text-[10px] text-slate-400">
                    {evaluation.completed_after_rec_count} bài đã xong
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F7FAFE] border border-[#E2EAF4]">
                  <span className="block text-[11px] font-semibold text-slate-500">Chủ đề yếu cải thiện</span>
                  <span className="text-lg font-extrabold text-emerald-600">{evaluation.reviewed_topics_improved}</span>
                  <span className="block text-[10px] text-slate-400">chủ đề tăng điểm Quiz</span>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F7FAFE] border border-[#E2EAF4]">
                  <span className="block text-[11px] font-semibold text-slate-500">Mức tăng điểm TB</span>
                  <span className="text-lg font-extrabold text-amber-600">
                    {evaluation.avg_quiz_improvement !== null ? `+${evaluation.avg_quiz_improvement}đ` : '—'}
                  </span>
                  <span className="block text-[10px] text-slate-400">sau khi ôn tập lại</span>
                </div>
              </div>
            </div>
          )}

          {/* Timeline Recommendations */}
          <div className="relative">
            <div className="absolute left-6 sm:left-8 top-4 bottom-4 w-0.5 bg-primary-100" />
            <div className="space-y-5">
              {recommendations.length > 0 ? (
                recommendations.map((rec, index) => {
                  const isReview = rec.rec_type === 'review' || rec.rec_type === 'remedial';
                  const breakdown = rec.score_breakdown || {};

                  return (
                    <motion.div
                      key={rec.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.04 }}
                      className="relative pl-14 sm:pl-20 pr-2"
                    >
                      <div
                        className={`absolute left-3.5 sm:left-5.5 top-6 -mt-3 h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-white border-3 flex items-center justify-center shadow-xs ${isReview ? 'border-amber-500' : 'border-primary-600'
                          }`}
                      >
                        <div className={`h-2 w-2 rounded-full ${isReview ? 'bg-amber-500' : 'bg-primary-600'}`} />
                      </div>

                      <div className="card-modern p-5 sm:p-6 hover:border-primary-200 hover:shadow-md transition-all">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700">
                              Ưu tiên #{index + 1}
                            </span>
                            {getContentTypeBadge(rec.item?.content_type)}
                            {getDifficultyBadge(rec.item?.difficulty)}
                            {breakdown.match_percent && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                                Phù hợp {breakdown.match_percent}%
                              </span>
                            )}
                          </div>
                          <span className="flex items-center gap-1 text-xs text-slate-400">
                            <ClockIcon className="w-3.5 h-3.5" />
                            {rec.item?.estimated_minutes ? `${rec.item.estimated_minutes} phút` : '15 phút'}
                          </span>
                        </div>

                        <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-1.5 leading-snug">
                          {rec.item?.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-500 mb-3 leading-relaxed">
                          {rec.item?.description || 'Nội dung kiến thức cốt lõi môn Cơ sở dữ liệu.'}
                        </p>

                        {/* Explainable Reason & Factors */}
                        {rec.reason && (
                          <div
                            className={`p-3.5 rounded-xl mb-4 text-xs border ${isReview
                                ? 'bg-amber-50/80 text-amber-900 border-amber-200'
                                : 'bg-[#EAF4FF]/70 text-[#172B4D] border-primary-100'
                              }`}
                          >
                            <p className="leading-relaxed">
                              <strong>Vì sao đề xuất bài này: </strong>
                              {rec.reason}
                            </p>
                            {breakdown.cbf_score !== undefined ? (
                              <div className="mt-2 pt-2 border-t border-slate-200/60 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600">
                                <span>
                                  Lọc nội dung (CBF): <strong>{Math.round((breakdown.cbf_score || 0) * 100)}%</strong>
                                </span>
                                <span>
                                  Lọc cộng tác (CF): <strong>{Math.round((breakdown.cf_score || 0) * 100)}%</strong>
                                  {breakdown.similar_users_count > 0 && ` (${breakdown.similar_users_count} SV tương đồng)`}
                                </span>
                                <span>
                                  Độ phổ biến (Pop): <strong>{Math.round((breakdown.pop_score || 0) * 100)}%</strong>
                                  {breakdown.popularity_learners > 0 && ` (${breakdown.popularity_learners} lượt học)`}
                                </span>
                              </div>
                            ) : breakdown.topic_sim !== undefined ? (
                              <div className="mt-2 pt-2 border-t border-slate-200/60 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600">
                                <span>Độ khớp chủ đề: <strong>{Math.round((breakdown.topic_sim || 0) * 100)}%</strong></span>
                                <span>Liên kết từ khóa: <strong>{Math.round((breakdown.tfidf_sim || 0) * 100)}%</strong></span>
                                <span>Độ phù hợp cấp độ: <strong>{Math.round((breakdown.diff_sim || 0) * 100)}%</strong></span>
                              </div>
                            ) : null}
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
                          <span className="text-xs font-semibold text-slate-400">
                            {rec.item?.topic?.name || 'Môn Cơ sở dữ liệu'}
                          </span>
                          <Link
                            to={getItemRoute(rec.item?.id, rec.item?.content_type)}
                            onClick={() => {
                              if (rec.id) recommendationApi.trackClick(rec.id).catch(() => { });
                            }}
                            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${isReview
                                ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-xs'
                                : 'bg-primary-600 hover:bg-primary-700 text-white shadow-xs'
                              }`}
                          >
                            <span>{isReview ? 'Ôn tập ngay' : 'Bắt đầu học'}</span>
                            <ArrowRightIcon className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              ) : (
                <div className="card-modern p-10 text-center ml-12 sm:ml-16">
                  <p className="text-sm font-semibold text-slate-700 mb-3">Chưa có đề xuất nào.</p>
                  <Link to="/topics" className="btn-primary">
                    Xem danh sách chủ đề
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: HỒ SƠ NĂNG LỰC & LỊCH SỬ HỌC TẬP (MỤC 1 & 2) */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          {/* Topic Mastery Grid */}
          <div className="card-modern p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 mb-1">Phân tích năng lực theo từng chủ đề</h2>
                <p className="text-xs text-slate-500">
                  Dữ liệu tổng hợp từ điểm Quiz (60%), tiến độ hoàn thành học liệu (30%) và độ chính xác Flashcard (10%).
                </p>
              </div>
              {topicMasteries.length > TOPICS_PER_PAGE && (
                <span className="text-xs font-semibold text-slate-500 bg-[#F7FAFE] border border-[#E2EAF4] px-3 py-1 rounded-full self-start sm:self-auto shrink-0">
                  Trang {safeTopicPage} / {totalTopicPages}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paginatedTopicMasteries.map((tm) => {
                const st = STATUS_BADGES[tm.status] || STATUS_BADGES.not_started;
                return (
                  <div
                    key={tm.topic_id}
                    className="p-4 rounded-2xl border border-[#E2EAF4] bg-[#F7FAFE]/60 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <Link
                          to={`/topics/${tm.topic_id}`}
                          className="text-sm font-bold text-slate-900 hover:text-primary-700"
                        >
                          {tm.topic_name}
                        </Link>
                        <span className={`shrink-0 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${st.cls}`}>
                          {tm.status_label}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span>Độ thành thạo</span>
                        <span className="font-bold text-slate-800">{tm.mastery_percent}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden mb-3">
                        <div
                          className={`h-full rounded-full ${st.bar}`}
                          style={{ width: `${Math.max(tm.mastery_percent, tm.status === 'not_started' ? 0 : 6)}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-600">
                        <div className="bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/70">
                          <span className="block text-slate-400">Học liệu</span>
                          <strong>{tm.completed_items}/{tm.total_items}</strong>
                        </div>
                        <div className="bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/70">
                          <span className="block text-slate-400">Quiz TB</span>
                          <strong>{tm.quiz_avg_score !== null ? `${tm.quiz_avg_score}đ` : '—'}</strong>
                        </div>
                        <div className="bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/70">
                          <span className="block text-slate-400">Flashcard</span>
                          <strong>{tm.flashcard_accuracy !== null ? `${tm.flashcard_accuracy}%` : '—'}</strong>
                        </div>
                      </div>
                    </div>

                    {!tm.prerequisites_met && (tm.missing_prerequisite_details?.length > 0 || tm.missing_prerequisites?.length > 0) && (
                      <div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2 space-y-1">
                        <p className="font-bold">Chủ đề tiên quyết cần hoàn thành trước:</p>
                        {tm.missing_prerequisite_details?.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {tm.missing_prerequisite_details.map((pr) => (
                              <Link
                                key={pr.topic_id}
                                to={`/topics/${pr.topic_id}`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-amber-300 font-bold text-primary-700 hover:bg-primary-50"
                              >
                                <span>{pr.topic_name} ({pr.completed_items}/{pr.total_items})</span>
                                <ArrowRightIcon className="w-3 h-3" />
                              </Link>
                            ))}
                          </div>
                        ) : (
                          <p>{tm.missing_prerequisites.join(', ')}</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {topicMasteries.length > TOPICS_PER_PAGE && (
              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Hiển thị <strong className="text-slate-700">{topicStartIdx + 1}–{Math.min(topicStartIdx + TOPICS_PER_PAGE, topicMasteries.length)}</strong> trong <strong className="text-slate-700">{topicMasteries.length}</strong> chủ đề
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTopicPage((p) => Math.max(1, p - 1))}
                    disabled={safeTopicPage === 1}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E2EAF4] bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <ChevronLeftIcon className="w-3.5 h-3.5" />
                    <span>Trước</span>
                  </button>

                  {Array.from({ length: totalTopicPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setTopicPage(pageNum)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold transition-colors cursor-pointer ${pageNum === safeTopicPage
                          ? 'bg-primary-600 text-white shadow-xs'
                          : 'bg-white border border-[#E2EAF4] text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setTopicPage((p) => Math.min(totalTopicPages, p + 1))}
                    disabled={safeTopicPage === totalTopicPages}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E2EAF4] bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <span>Sau</span>
                    <ChevronRightIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Recent Learning History */}
          <div className="card-modern p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-bold text-slate-900">Lịch sử học tập &amp; kiểm tra gần đây</h2>
              {recentActivities.length > HISTORY_PER_PAGE && (
                <span className="text-xs font-semibold text-slate-500 bg-[#F7FAFE] border border-[#E2EAF4] px-3 py-1 rounded-full self-start sm:self-auto shrink-0">
                  Trang {safeHistoryPage} / {totalHistoryPages}
                </span>
              )}
            </div>
            {recentActivities.length > 0 ? (
              <>
                <div className="divide-y divide-slate-100">
                  {paginatedHistory.map((act, idx) => (
                    <div key={`${act.activity_type}-${act.item_id}-${historyStartIdx + idx}`} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{act.title}</p>
                        <p className="text-xs text-slate-500">
                          {act.topic_name} •{' '}
                          {act.activity_type === 'quiz'
                            ? 'Bài kiểm tra'
                            : act.activity_type === 'flashcard'
                              ? 'Thẻ ghi nhớ'
                              : 'Bài học lý thuyết'}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span
                          className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full border ${act.status === 'passed' || act.status === 'completed'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : act.status === 'failed'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-primary-50 text-primary-700 border-primary-200'
                            }`}
                        >
                          {act.activity_type === 'quiz'
                            ? `${act.score}đ (${act.status === 'passed' ? 'Đạt' : 'Chưa đạt'})`
                            : act.status === 'completed'
                              ? 'Hoàn thành'
                              : `Đang học (${act.score || 0}%)`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {recentActivities.length > HISTORY_PER_PAGE && (
                  <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      Hiển thị <strong className="text-slate-700">{historyStartIdx + 1}–{Math.min(historyStartIdx + HISTORY_PER_PAGE, recentActivities.length)}</strong> trong <strong className="text-slate-700">{recentActivities.length}</strong> hoạt động
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                        disabled={safeHistoryPage === 1}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E2EAF4] bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <ChevronLeftIcon className="w-3.5 h-3.5" />
                        <span>Trước</span>
                      </button>

                      {Array.from({ length: totalHistoryPages }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setHistoryPage(pageNum)}
                          className={`w-8 h-8 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            pageNum === safeHistoryPage
                              ? 'bg-primary-600 text-white shadow-xs'
                              : 'bg-white border border-[#E2EAF4] text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                        >
                          {pageNum}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => setHistoryPage((p) => Math.min(totalHistoryPages, p + 1))}
                        disabled={safeHistoryPage === totalHistoryPages}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E2EAF4] bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <span>Sau</span>
                        <ChevronRightIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-slate-500 text-center py-6">
                Bạn chưa có hoạt động học tập nào được ghi nhận. Hãy bắt đầu bài học đầu tiên!
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
