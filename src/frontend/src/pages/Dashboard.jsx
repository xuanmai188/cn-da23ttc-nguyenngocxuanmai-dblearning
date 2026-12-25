import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { recommendationApi } from '../api/recommendationApi';
import { studyPlanApi } from '../api/studyPlanApi';
import OnboardingModal from '../components/OnboardingModal';
import { Link } from 'react-router-dom';
import {
  FireIcon,
  ChartBarIcon,
  StarIcon,
  ArrowRightIcon,
  BookOpenIcon,
  SparklesIcon,
  RectangleStackIcon,
  ClipboardDocumentCheckIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  LockClosedIcon,
  AcademicCapIcon,
  CalendarDaysIcon,
  TrophyIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';

const RECS_PER_PAGE = 6;

const STATUS_STYLE = {
  mastered: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    bar: 'bg-emerald-500',
  },
  in_progress: {
    badge: 'bg-primary-50 text-primary-700 border-primary-200',
    bar: 'bg-primary-600',
  },
  weak: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    bar: 'bg-amber-500',
  },
  not_started: {
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    bar: 'bg-slate-300',
  },
};

export default function Dashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileDetail, setProfileDetail] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [recPage, setRecPage] = useState(1);
  const [popularItems, setPopularItems] = useState([]);
  const [studyPlan, setStudyPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshingRecs, setRefreshingRecs] = useState(false);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [profData, detailData, recData, popData, planData] = await Promise.all([
        recommendationApi.getProfile(),
        recommendationApi.getProfileDetail().catch(() => null),
        recommendationApi.getRecommendations(false),
        recommendationApi.getPopularItems(6).catch(() => ({ items: [] })),
        studyPlanApi.getStudyPlan().catch(() => null),
      ]);
      setProfile(profData);
      setProfileDetail(detailData);
      setRecommendations(recData.recommendations || []);
      setRecPage(1);
      setPopularItems(popData?.items || []);
      setStudyPlan(planData);
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu trang tổng quan:', err);
      setError('Không thể tải dữ liệu trang tổng quan. Vui lòng kiểm tra kết nối mạng và thử lại.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRefreshRecommendations = async () => {
    setRefreshingRecs(true);
    try {
      const [recData, detailData] = await Promise.all([
        recommendationApi.getRecommendations(true),
        recommendationApi.getProfileDetail().catch(() => null),
      ]);
      setRecommendations(recData.recommendations || []);
      setRecPage(1);
      if (detailData) {
        setProfileDetail(detailData);
        if (detailData.profile) setProfile(detailData.profile);
      }
    } catch (err) {
      console.error('Lỗi khi làm mới đề xuất:', err);
    } finally {
      setRefreshingRecs(false);
    }
  };

  const handleOnboardingComplete = () => {
    fetchData();
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 bg-slate-200/80 rounded-3xl"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="h-32 bg-slate-200/80 rounded-2xl"></div>
          <div className="h-32 bg-slate-200/80 rounded-2xl"></div>
          <div className="h-32 bg-slate-200/80 rounded-2xl"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
          <div className="h-64 bg-slate-200/80 rounded-2xl"></div>
          <div className="h-64 bg-slate-200/80 rounded-2xl"></div>
          <div className="h-64 bg-slate-200/80 rounded-2xl"></div>
        </div>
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
          <button onClick={fetchData} className="btn-primary">
            Thử tải lại dữ liệu
          </button>
        </div>
      </div>
    );
  }

  const topicMasteries = profileDetail?.topic_masteries || [];
  const masterySummary = profileDetail?.summary || null;

  // Derived real personalization insights from profile + topicMasteries + studyPlan
  const strongestTopic = [...topicMasteries]
    .filter((t) => (t.mastery_percent || 0) > 0)
    .sort((a, b) => (b.mastery_percent || 0) - (a.mastery_percent || 0))[0] || null;

  const priorityTopic =
    topicMasteries.find((t) => t.status === 'weak') ||
    topicMasteries.find((t) => t.status === 'in_progress') ||
    topicMasteries.find((t) => t.status === 'not_started') ||
    null;

  const difficultyLabel =
    profile?.preferred_difficulty === 'advanced'
      ? 'Nâng cao'
      : profile?.preferred_difficulty === 'intermediate'
      ? 'Trung cấp'
      : 'Cơ bản';

  const pace = studyPlan?.pace || null;
  const paceBadgeClass =
    pace?.status === 'at_risk'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : pace?.status === 'behind'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : pace?.status === 'ahead' || pace?.status === 'completed'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : 'bg-primary-50 text-primary-700 border-primary-200';

  return (
    <div className="space-y-8 font-sans">
      {/* Onboarding trigger */}
      {profile && profile.is_onboarded === false && profile.total_items_completed === 0 && (
        <OnboardingModal onComplete={handleOnboardingComplete} />
      )}

      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary-600 via-primary-700 to-sky-600 p-8 text-white shadow-lg shadow-primary-600/15">
        <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative z-10 max-w-3xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold text-white mb-3 border border-white/20">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Hệ thống học tập cá nhân hóa môn Cơ sở dữ liệu
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
            Chào mừng trở lại, {user?.full_name || 'Học viên'}!
          </h1>
          <p className="text-primary-100 text-sm sm:text-base leading-relaxed max-w-2xl mb-6">
            Hệ thống phân tích năng lực theo từng chủ đề, xét thứ tự kiến thức tiên quyết và tự động sắp xếp nội dung phù hợp với tiến độ của bạn.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/topics"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-primary-700 hover:bg-primary-50 text-xs sm:text-sm font-bold shadow-xs transition-all hover:-translate-y-0.5"
            >
              <BookOpenIcon className="w-4 h-4 text-primary-600" />
              Khám phá bài học theo chủ đề
            </Link>
            <Link
              to="/my-path"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-semibold border border-white/20 transition-all"
            >
              Quản lý lộ trình &amp; Hồ sơ năng lực
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="card-modern p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/70 flex items-center justify-center shrink-0">
            <StarIcon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Điểm Quiz trung bình</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
              {profile?.avg_quiz_score ? Number(profile.avg_quiz_score).toFixed(1) : '0.0'}
              <span className="text-xs font-semibold text-slate-400 ml-1">/ 100đ</span>
            </p>
          </div>
        </div>

        <div className="card-modern p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 border border-teal-200/70 flex items-center justify-center shrink-0">
            <ChartBarIcon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Nội dung hoàn thành</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
              {profile?.total_items_completed || 0}
              <span className="text-xs font-semibold text-slate-400 ml-1">bài học</span>
            </p>
          </div>
        </div>

        <div className="card-modern p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200/70 flex items-center justify-center shrink-0">
            <FireIcon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Chuỗi học tập</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
              {profile?.learning_streak ?? 0}
              <span className="text-xs font-semibold text-slate-400 ml-1">ngày liên tiếp</span>
            </p>
          </div>
        </div>
      </div>

      {/* Personalization Profile Snapshot */}
      <div className="card-modern p-6 bg-gradient-to-br from-white via-white to-[#EAF4FF]/50 border-primary-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-600 text-white flex items-center justify-center shadow-xs">
              <SparklesIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Hồ sơ cá nhân hóa dành riêng cho {user?.full_name || 'bạn'}
              </h2>
              <p className="text-xs text-slate-500">
                Tự động cập nhật từ khảo sát đầu vào, điểm Quiz và lịch sử học để điều chỉnh lộ trình riêng biệt
              </p>
            </div>
          </div>
          <Link
            to="/my-path?tab=profile"
            className="text-xs font-bold text-primary-600 hover:text-primary-700 inline-flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Chi tiết hồ sơ năng lực</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* 1. Mức độ & Thời lượng */}
          <div className="p-4 rounded-2xl bg-white border border-[#E2EAF4]">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Trình độ định hướng</span>
              <AcademicCapIcon className="w-4 h-4 text-primary-600" />
            </div>
            <p className="text-base font-extrabold text-primary-700">{difficultyLabel}</p>
            <p className="text-xs text-slate-500 mt-1">
              Tích lũy <strong className="text-slate-700">{(profile?.total_study_hours ?? 0).toFixed(1)} giờ</strong> • {profile?.total_quizzes_taken ?? 0} lượt Quiz
            </p>
          </div>

          {/* 2. Chủ đề thế mạnh */}
          <div className="p-4 rounded-2xl bg-white border border-[#E2EAF4]">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Chủ đề thế mạnh</span>
              <TrophyIcon className="w-4 h-4 text-emerald-600" />
            </div>
            {strongestTopic ? (
              <>
                <p className="text-sm font-extrabold text-slate-900 line-clamp-1" title={strongestTopic.topic_name}>
                  {strongestTopic.topic_name}
                </p>
                <p className="text-xs text-emerald-700 font-semibold mt-1">
                  Thành thạo {strongestTopic.mastery_percent}% ({strongestTopic.status_label})
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-500 mt-1">Hoàn thành bài học đầu tiên để xác định thế mạnh</p>
            )}
          </div>

          {/* 3. Chủ đề ưu tiên cải thiện */}
          <div className="p-4 rounded-2xl bg-white border border-[#E2EAF4]">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Ưu tiên củng cố</span>
              <ExclamationTriangleIcon className="w-4 h-4 text-amber-500" />
            </div>
            {priorityTopic ? (
              <>
                <p className="text-sm font-extrabold text-slate-900 line-clamp-1" title={priorityTopic.topic_name}>
                  {priorityTopic.topic_name}
                </p>
                <p className="text-xs text-amber-700 font-semibold mt-1">
                  {priorityTopic.status === 'weak'
                    ? `Cần ôn tập lại (${priorityTopic.mastery_percent}%)`
                    : `Đang học (${priorityTopic.mastery_percent}%)`}
                </p>
              </>
            ) : (
              <p className="text-xs text-emerald-700 font-semibold mt-1">Bạn đã nắm vững toàn bộ chủ đề!</p>
            )}
          </div>

          {/* 4. Kế hoạch học tập cá nhân */}
          <Link
            to="/study-plan"
            className="p-4 rounded-2xl bg-white border border-[#E2EAF4] hover:border-primary-300 transition-colors block"
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Kế hoạch cá nhân</span>
              <CalendarDaysIcon className="w-4 h-4 text-primary-600" />
            </div>
            {pace ? (
              <>
                <span className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full border ${paceBadgeClass}`}>
                  {pace.status_label}
                </span>
                <p className="text-xs text-slate-500 mt-1.5">
                  Quỹ học <strong className="text-slate-700">{studyPlan.hours_per_week}h/tuần</strong> • Còn {pace.remaining_days} ngày
                </p>
              </>
            ) : (
              <p className="text-xs text-primary-600 font-semibold mt-1">Thiết lập lịch học cá nhân →</p>
            )}
          </Link>
        </div>
      </div>

      {/* Topic Competency / Mastery Overview (Mục 2) */}
      {topicMasteries.length > 0 && (
        <div className="card-modern p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary-50 text-primary-700 border border-primary-100 flex items-center justify-center">
                <AcademicCapIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Năng lực theo chủ đề</h2>
                <p className="text-xs text-slate-500">
                  Tổng hợp từ bài học, Flashcard và điểm Quiz để nhận diện chủ đề đã vững hoặc cần ôn tập
                </p>
              </div>
            </div>

            {masterySummary && (
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Đã nắm vững: {masterySummary.mastered_count}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-primary-50 text-primary-700 border border-primary-200">
                  Đang học: {masterySummary.in_progress_count}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  Cần ôn tập: {masterySummary.weak_count}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  Chưa học: {masterySummary.not_started_count}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {topicMasteries.map((tm) => {
              const style = STATUS_STYLE[tm.status] || STATUS_STYLE.not_started;
              return (
                <Link
                  key={tm.topic_id}
                  to={`/topics/${tm.topic_id}`}
                  className="group p-4 rounded-2xl border border-[#E2EAF4] bg-[#F7FAFE]/60 hover:bg-white hover:border-primary-200 hover:shadow-sm transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-primary-700 transition-colors line-clamp-1">
                        {tm.topic_name}
                      </h3>
                      <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${style.badge}`}>
                        {tm.status_label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                      <span>Mức độ nắm vững</span>
                      <span className="font-bold text-slate-700">{tm.mastery_percent}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden mb-3">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                        style={{ width: `${Math.max(tm.mastery_percent, tm.status === 'not_started' ? 0 : 6)}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200/60">
                    <span>
                      Hoàn thành: <strong className="text-slate-700">{tm.completed_items}/{tm.total_items}</strong>
                    </span>
                    {tm.quiz_avg_score !== null && tm.quiz_avg_score !== undefined ? (
                      <span>
                        Quiz: <strong className="text-slate-700">{tm.quiz_avg_score}đ</strong>
                      </span>
                    ) : !tm.prerequisites_met ? (
                      <span
                        className="inline-flex items-center gap-1 text-amber-700 font-semibold truncate max-w-[60%]"
                        title={
                          tm.missing_prerequisites?.length > 0
                            ? `Cần hoàn thành trước: ${tm.missing_prerequisites.join(', ')}`
                            : 'Cần hoàn thành chủ đề tiên quyết'
                        }
                      >
                        <LockClosedIcon className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          Cần: {tm.missing_prerequisites?.[0] || 'tiên quyết'}
                        </span>
                      </span>
                    ) : (
                      <span className="text-primary-600 font-semibold group-hover:underline">Học ngay →</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Recommendations Section */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center font-bold">
              <SparklesIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Nội dung đề xuất phù hợp với bạn
              </h2>
              <p className="text-xs text-slate-500">
                Mô hình Lai (Hybrid): Lọc nội dung (CBF) + Lọc cộng tác giữa các học viên (CF) + Lọc phổ biến
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <button
              onClick={handleRefreshRecommendations}
              disabled={refreshingRecs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-[#E2EAF4] text-slate-700 hover:border-primary-300 hover:text-primary-700 transition-colors disabled:opacity-50"
            >
              <ArrowPathIcon className={`w-3.5 h-3.5 ${refreshingRecs ? 'animate-spin' : ''}`} />
              {refreshingRecs ? 'Đang cập nhật...' : 'Làm mới gợi ý'}
            </button>
            <Link
              to="/my-path?tab=recommendations"
              className="text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1"
            >
              <span>Xem tất cả đề xuất &amp; hiệu quả</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {recommendations.length > 0 ? (() => {
          const totalRecPages = Math.max(1, Math.ceil(recommendations.length / RECS_PER_PAGE));
          const safeRecPage = Math.min(recPage, totalRecPages);
          const recStartIdx = (safeRecPage - 1) * RECS_PER_PAGE;
          const paginatedRecs = recommendations.slice(recStartIdx, recStartIdx + RECS_PER_PAGE);

          return (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedRecs.map((rec, idx) => {
              const isReview = rec.rec_type === 'review' || rec.rec_type === 'remedial';
              const isPath = rec.rec_type === 'path';
              const breakdown = rec.score_breakdown || {};
              const matchPercent = breakdown.match_percent;

              return (
                <motion.div
                  key={`${safeRecPage}-${rec.id}`}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="card-interactive flex flex-col justify-between overflow-hidden"
                >
                  <div className="p-6">
                    {/* Tags row */}
                    <div className="flex justify-between items-center gap-2 mb-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-50 text-primary-700 border border-primary-100">
                          {rec.item?.content_type === 'document' ? (
                            <>
                              <BookOpenIcon className="w-3.5 h-3.5" /> Lý thuyết
                            </>
                          ) : rec.item?.content_type === 'quiz' ? (
                            <>
                              <ClipboardDocumentCheckIcon className="w-3.5 h-3.5" /> Kiểm tra
                            </>
                          ) : (
                            <>
                              <RectangleStackIcon className="w-3.5 h-3.5" /> Thẻ ghi nhớ
                            </>
                          )}
                        </span>

                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            rec.item?.difficulty === 'advanced'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : rec.item?.difficulty === 'intermediate'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {rec.item?.difficulty === 'advanced'
                            ? 'Nâng cao'
                            : rec.item?.difficulty === 'intermediate'
                            ? 'Trung cấp'
                            : 'Cơ bản'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {matchPercent && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200">
                            {matchPercent}% phù hợp
                          </span>
                        )}
                        <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                          <ClockIcon className="w-3.5 h-3.5" />
                          {rec.item?.estimated_minutes ? `${rec.item.estimated_minutes}p` : '15p'}
                        </span>
                      </div>
                    </div>

                    <h3 className="font-bold text-slate-900 text-base mb-1.5 line-clamp-2 leading-snug">
                      {rec.item?.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 leading-relaxed mb-3">
                      {rec.item?.description || 'Nội dung cốt lõi của môn học Cơ sở dữ liệu.'}
                    </p>

                    {/* Explainable Reason Box (Mục 3) */}
                    {rec.reason && (
                      <div
                        className={`p-3 rounded-xl text-xs leading-relaxed border ${
                          isReview
                            ? 'bg-amber-50/80 text-amber-900 border-amber-200'
                            : isPath
                            ? 'bg-sky-50/80 text-sky-900 border-sky-200'
                            : 'bg-[#EAF4FF]/70 text-[#172B4D] border-primary-100'
                        }`}
                      >
                        <div className="flex items-start gap-1.5">
                          <CheckCircleIcon className="w-4 h-4 shrink-0 mt-0.5 text-primary-600" />
                          <span>
                            <strong className="font-semibold">Lý do đề xuất: </strong>
                            {rec.reason}
                          </span>
                        </div>
                        {Array.isArray(breakdown.factors) && breakdown.factors.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {breakdown.factors.map((f, fIdx) => (
                              <span
                                key={fIdx}
                                className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white/80 text-slate-600 border border-slate-200/80"
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                        )}
                        {breakdown.cbf_score !== undefined && (
                          <div className="mt-2 pt-2 border-t border-slate-200/60 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-medium text-slate-600">
                            <span>
                              Nội dung (CBF): <strong className="text-primary-700">{Math.round((breakdown.cbf_score || 0) * 100)}%</strong>
                            </span>
                            <span>
                              Cộng tác (CF): <strong className="text-teal-700">{Math.round((breakdown.cf_score || 0) * 100)}%</strong>
                            </span>
                            <span>
                              Phổ biến: <strong className="text-amber-700">{Math.round((breakdown.pop_score || 0) * 100)}%</strong>
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Card Action footer */}
                  <div className="px-6 py-4 bg-slate-50/70 border-t border-[#E2EAF4] flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">
                      {rec.item?.topic?.name || 'Môn Cơ sở dữ liệu'}
                    </span>
                    <Link
                      to={
                        rec.item?.content_type === 'quiz'
                          ? `/quiz/${rec.item?.id}`
                          : rec.item?.content_type === 'flashcard_set'
                          ? `/flashcard/${rec.item?.id}`
                          : `/learning/${rec.item?.id}`
                      }
                      onClick={() => {
                        if (rec.id) {
                          recommendationApi.trackClick(rec.id).catch(() => {});
                        }
                      }}
                      className="inline-flex items-center text-xs font-bold text-primary-600 hover:text-primary-700 transition-colors"
                    >
                      <span>{isReview ? 'Ôn tập ngay' : 'Bắt đầu học'}</span>
                      <ArrowRightIcon className="h-3.5 w-3.5 ml-1" />
                    </Link>
                  </div>
                </motion.div>
              );
            })}
              </div>

              {totalRecPages > 1 && (
                <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#E2EAF4]">
                  <p className="text-xs font-medium text-slate-500">
                    Hiển thị{' '}
                    <strong className="text-slate-700">
                      {recStartIdx + 1}–{Math.min(recStartIdx + RECS_PER_PAGE, recommendations.length)}
                    </strong>{' '}
                    trên tổng <strong className="text-slate-700">{recommendations.length}</strong> nội dung đề xuất
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRecPage((p) => Math.max(1, p - 1))}
                      disabled={safeRecPage === 1}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-[#E2EAF4] text-slate-700 hover:border-primary-300 hover:text-primary-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronLeftIcon className="w-3.5 h-3.5" />
                      Trước
                    </button>
                    {Array.from({ length: totalRecPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setRecPage(pageNum)}
                        className={`w-8 h-8 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          pageNum === safeRecPage
                            ? 'bg-primary-600 text-white shadow-xs'
                            : 'bg-white border border-[#E2EAF4] text-slate-600 hover:border-primary-300 hover:text-primary-700'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setRecPage((p) => Math.min(totalRecPages, p + 1))}
                      disabled={safeRecPage === totalRecPages}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-[#E2EAF4] text-slate-700 hover:border-primary-300 hover:text-primary-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      Sau
                      <ChevronRightIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          );
        })() : (
          <div className="card-modern p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center mx-auto mb-3">
              <SparklesIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">Chưa có đề xuất học tập</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
              Hãy bắt đầu khám phá một chủ đề học tập hoặc hoàn thành khảo sát đầu vào để hệ thống phân tích và đề xuất bài học phù hợp nhất.
            </p>
            <Link to="/topics" className="btn-primary">
              Khám phá danh sách chủ đề
            </Link>
          </div>
        )}
      </div>

      {/* Popularity-Based Filtering Section (Lọc phổ biến) */}
      {popularItems.length > 0 && (
        <div className="card-modern p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-200/70 flex items-center justify-center">
                <FireIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Học liệu phổ biến được ôn luyện nhiều nhất
                </h2>
                <p className="text-xs text-slate-500">
                  Lọc theo độ phổ biến (Popularity-Based) dựa trên tổng lượt hoàn thành bài học, làm Quiz và ôn Flashcard
                </p>
              </div>
            </div>
            <Link to="/topics" className="text-xs font-semibold text-primary-600 hover:text-primary-700 self-start sm:self-auto">
              Xem tất cả chủ đề →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {popularItems.map((pop, idx) => (
              <Link
                key={pop.item_id}
                to={
                  pop.content_type === 'quiz'
                    ? `/quiz/${pop.item_id}`
                    : pop.content_type === 'flashcard_set'
                    ? `/flashcard/${pop.item_id}`
                    : `/learning/${pop.item_id}`
                }
                className="group p-4 rounded-2xl border border-[#E2EAF4] bg-[#F7FAFE]/60 hover:bg-white hover:border-primary-200 hover:shadow-sm transition-all flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      Top #{idx + 1} Phổ biến
                    </span>
                    <span className="text-[11px] font-bold text-primary-700">
                      {pop.practice_count} lượt ôn luyện
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-primary-700 line-clamp-2 mb-1">
                    {pop.title}
                  </h3>
                  <p className="text-xs text-slate-500">{pop.topic_name}</p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-200/60">
                  <span>{pop.estimated_minutes} phút • {pop.view_count} lượt xem</span>
                  <span className="font-bold text-primary-600 group-hover:underline">Học ngay →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
