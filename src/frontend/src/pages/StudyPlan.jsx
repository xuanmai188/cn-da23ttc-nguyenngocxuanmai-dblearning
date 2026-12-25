import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { studyPlanApi } from '../api/studyPlanApi';
import {
  CalendarDaysIcon,
  ClockIcon,
  AdjustmentsHorizontalIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  SparklesIcon,
  BookOpenIcon,
  RectangleStackIcon,
  ClipboardDocumentCheckIcon,
  ArrowRightIcon,
  BoltIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';

const PACE_STYLE = {
  completed: {
    banner: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: CheckCircleIcon,
  },
  ahead: {
    banner: 'bg-teal-50 border-teal-200 text-teal-900',
    badge: 'bg-teal-100 text-teal-800 border-teal-200',
    icon: SparklesIcon,
  },
  on_track: {
    banner: 'bg-[#EAF4FF] border-primary-200 text-[#172B4D]',
    badge: 'bg-primary-100 text-primary-800 border-primary-200',
    icon: CheckCircleIcon,
  },
  behind: {
    banner: 'bg-amber-50 border-amber-200 text-amber-900',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: ClockIcon,
  },
  at_risk: {
    banner: 'bg-rose-50 border-rose-200 text-rose-900',
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    icon: ExclamationTriangleIcon,
  },
};

export default function StudyPlan() {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rebalancing, setRebalancing] = useState(false);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Form state
  const [hoursPerWeek, setHoursPerWeek] = useState(4);
  const [studyDaysPerWeek, setStudyDaysPerWeek] = useState(4);
  const [planMode, setPlanMode] = useState('weekly');
  const [targetDate, setTargetDate] = useState('');

  const syncForm = useCallback((data) => {
    if (!data) return;
    setHoursPerWeek(data.hours_per_week ?? 4);
    setStudyDaysPerWeek(data.study_days_per_week ?? 4);
    setPlanMode(data.plan_mode ?? 'weekly');
    if (data.target_end_date) {
      setTargetDate(String(data.target_end_date).slice(0, 10));
    }
  }, []);

  const fetchPlan = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await studyPlanApi.getStudyPlan();
      setPlan(data);
      syncForm(data);
    } catch (err) {
      console.error('Lỗi khi tải kế hoạch học tập:', err);
      setError('Không thể tải kế hoạch học tập cá nhân. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  }, [syncForm]);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  const handleSavePlan = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        hours_per_week: Number(hoursPerWeek),
        study_days_per_week: Number(studyDaysPerWeek),
        plan_mode: planMode,
        target_end_date: targetDate ? new Date(`${targetDate}T23:59:59`).toISOString() : null,
      };
      const updated = await studyPlanApi.updateStudyPlan(payload);
      setPlan(updated);
      syncForm(updated);
      setFeedback({ type: 'success', text: 'Đã cập nhật kế hoạch học tập cá nhân và phân bổ lại lịch học!' });
    } catch (err) {
      console.error('Lỗi khi lưu kế hoạch:', err);
      setFeedback({ type: 'error', text: 'Không thể lưu thay đổi kế hoạch. Vui lòng kiểm tra lại giá trị nhập.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRebalance = async () => {
    setRebalancing(true);
    setFeedback(null);
    try {
      const updated = await studyPlanApi.rebalanceStudyPlan();
      setPlan(updated);
      syncForm(updated);
      setFeedback({ type: 'success', text: 'Hệ thống đã tự động phân bổ lại lộ trình và ngày mục tiêu phù hợp với tiến độ hiện tại!' });
    } catch (err) {
      console.error('Lỗi khi phân bổ lại kế hoạch:', err);
      setFeedback({ type: 'error', text: 'Không thể phân bổ lại kế hoạch lúc này.' });
    } finally {
      setRebalancing(false);
    }
  };

  const getItemRoute = (item) => {
    if (item.content_type === 'quiz') return `/quiz/${item.item_id}`;
    if (item.content_type === 'flashcard_set') return `/flashcard/${item.item_id}`;
    return `/learning/${item.item_id}`;
  };

  const getTypeIcon = (type) => {
    if (type === 'quiz') return <ClipboardDocumentCheckIcon className="w-4 h-4 text-amber-600" />;
    if (type === 'flashcard_set') return <RectangleStackIcon className="w-4 h-4 text-sky-600" />;
    return <BookOpenIcon className="w-4 h-4 text-primary-600" />;
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 max-w-xl mx-auto space-y-4 font-sans">
        <div className="w-10 h-10 border-3 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto" />
        <p className="font-semibold text-slate-700">Đang tính toán thời lượng khóa học và lập kế hoạch cá nhân...</p>
      </div>
    );
  }

  if (error || !plan) {
    return (
      <div className="pt-12 max-w-xl mx-auto text-center font-sans">
        <div className="bg-white border border-rose-200 rounded-3xl p-8 shadow-sm">
          <ExclamationTriangleIcon className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 mb-2">Không tải được kế hoạch</h2>
          <p className="text-sm text-slate-500 mb-6">{error}</p>
          <button onClick={fetchPlan} className="btn-primary">
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  const pace = plan.pace;
  const paceStyle = PACE_STYLE[pace.status] || PACE_STYLE.on_track;
  const PaceIcon = paceStyle.icon;
  const totalCourseItems = (plan.topic_durations || []).reduce((acc, td) => acc + (td.total_items || 0), 0);
  const completedCourseItems = (plan.topic_durations || []).reduce((acc, td) => acc + (td.completed_items || 0), 0);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-16 font-sans">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary-600 via-primary-700 to-sky-600 p-7 sm:p-8 text-white shadow-lg shadow-primary-600/15">
        <div className="pointer-events-none absolute -right-12 -bottom-12 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold mb-3 border border-white/20">
              <CalendarDaysIcon className="w-4 h-4" />
              Quản lý thời lượng &amp; Kế hoạch học cá nhân
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
              Kế Hoạch Học Tập Môn Cơ Sở Dữ Liệu
            </h1>
            <p className="text-primary-100 text-sm leading-relaxed">
              Chủ động phân bổ thời gian học theo ngày, tuần hoặc tháng; so sánh tiến độ thực tế với dự kiến và điều chỉnh linh hoạt khi học sớm hoặc học chậm.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
            <div className="bg-white/15 px-4 py-3 rounded-2xl border border-white/20 backdrop-blur-sm">
              <span className="block text-[11px] font-semibold text-primary-100 uppercase">Tổng thời lượng</span>
              <span className="text-xl font-extrabold">{plan.total_course_hours} giờ</span>
              <span className="block text-[11px] text-primary-200">{plan.total_course_minutes} phút</span>
            </div>
            <div className="bg-white/15 px-4 py-3 rounded-2xl border border-white/20 backdrop-blur-sm">
              <span className="block text-[11px] font-semibold text-primary-100 uppercase">Còn lại</span>
              <span className="text-xl font-extrabold">{plan.remaining_hours} giờ</span>
              <span className="block text-[11px] text-primary-200">~{plan.estimated_weeks_to_finish} tuần</span>
            </div>
            <div className="bg-white/15 px-4 py-3 rounded-2xl border border-white/20 backdrop-blur-sm col-span-2 sm:col-span-1">
              <span className="block text-[11px] font-semibold text-primary-100 uppercase">Mục tiêu hoàn thành</span>
              <span className="text-lg font-extrabold">
                {new Date(plan.target_end_date).toLocaleDateString('vi-VN')}
              </span>
              <span className="block text-[11px] text-primary-200">Còn {pace.remaining_days} ngày</span>
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-sm font-semibold flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)} className="text-xs underline">
            Đóng
          </button>
        </div>
      )}

      {/* Pace Comparison & Smart Action Banner (Mục 12, 13, 14, 15) */}
      <div className={`rounded-2xl border p-5 sm:p-6 ${paceStyle.banner}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center shrink-0 shadow-xs">
              <PaceIcon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h2 className="text-base font-bold">Theo dõi tiến độ thực tế vs dự kiến</h2>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${paceStyle.badge}`}>
                  {pace.status_label} ({pace.delta_percent >= 0 ? `+${pace.delta_percent}` : `${pace.delta_percent}`} điểm %)
                </span>
              </div>
              <p className="text-xs sm:text-sm opacity-90 leading-relaxed">{pace.message}</p>
            </div>
          </div>

          {(pace.action_type === 'rebalance' || pace.action_type === 'alert') && (
            <button
              onClick={handleRebalance}
              disabled={rebalancing}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-60"
            >
              <ArrowPathIcon className={`w-4 h-4 ${rebalancing ? 'animate-spin' : ''}`} />
              {rebalancing ? 'Đang phân bổ lại...' : 'Phân bổ lại kế hoạch'}
            </button>
          )}
        </div>

        {/* Dual Progress Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white/75 rounded-xl p-4 border border-white/60">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <span>Tiến độ thực tế của bạn</span>
              <span className="font-extrabold text-primary-700">
                {pace.actual_progress_percent}% ({completedCourseItems}/{totalCourseItems} học liệu)
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-primary-600 transition-all duration-500"
                style={{ width: `${pace.actual_progress_percent}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              Đã hoàn thành {plan.completed_minutes}/{plan.total_course_minutes} phút thời lượng khóa học
            </p>
          </div>
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <span>Tiến độ dự kiến theo thời gian</span>
              <span className="font-extrabold text-slate-700">{pace.expected_progress_percent}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-slate-500 transition-all duration-500"
                style={{ width: `${pace.expected_progress_percent}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              Kế hoạch từ {new Date(plan.start_date).toLocaleDateString('vi-VN')} đến {new Date(plan.target_end_date).toLocaleDateString('vi-VN')} • Chênh lệch = Thực tế − Dự kiến ({pace.delta_percent >= 0 ? `+${pace.delta_percent}` : pace.delta_percent} điểm %)
            </p>
          </div>
        </div>

        {/* Ahead of schedule: Advanced Suggestions (Mục 13) */}
        {pace.status === 'ahead' && pace.advanced_suggestions?.length > 0 && (
          <div className="mt-4 pt-4 border-t border-teal-200/70">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-800 mb-2.5 flex items-center gap-1.5">
              <BoltIcon className="w-4 h-4" />
              Đề xuất thử thách nâng cao dành cho người vượt tiến độ
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {pace.advanced_suggestions.map((adv) => (
                <Link
                  key={adv.item_id}
                  to={getItemRoute(adv)}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white hover:bg-teal-50/50 border border-teal-200/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{adv.title}</p>
                    <p className="text-[11px] text-slate-500">{adv.topic_name} • {adv.estimated_minutes} phút</p>
                  </div>
                  <ArrowRightIcon className="w-4 h-4 text-teal-700 shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: Configuration Form + Allocated Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Study Plan Settings Form (Mục 11) */}
        <div className="card-modern p-6 h-fit">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">
              <AdjustmentsHorizontalIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Thiết lập quỹ thời gian</h2>
              <p className="text-[11px] text-slate-500">Tùy chỉnh lịch học theo thời gian rảnh của bạn</p>
            </div>
          </div>

          <form onSubmit={handleSavePlan} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Thời gian học mỗi tuần: <span className="text-primary-600">{hoursPerWeek} giờ/tuần</span>
              </label>
              <input
                type="range"
                min="1"
                max="20"
                step="0.5"
                value={hoursPerWeek}
                onChange={(e) => setHoursPerWeek(parseFloat(e.target.value))}
                className="w-full accent-primary-600"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                <span>1 giờ</span>
                <span>10 giờ</span>
                <span>20 giờ</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Số buổi học mỗi tuần
              </label>
              <select
                value={studyDaysPerWeek}
                onChange={(e) => setStudyDaysPerWeek(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E2EAF4] bg-[#F7FAFE] px-3 py-2 text-sm text-slate-800 focus:border-primary-500 focus:bg-white focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <option key={d} value={d}>
                    {d} buổi / tuần
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Chế độ phân bổ lịch học
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { value: 'daily', label: 'Theo buổi' },
                  { value: 'weekly', label: 'Theo tuần' },
                  { value: 'monthly', label: 'Theo tháng' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPlanMode(opt.value)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all ${
                      planMode === opt.value
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'bg-white text-slate-600 border-[#E2EAF4] hover:border-primary-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Ngày mục tiêu hoàn thành
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-xl border border-[#E2EAF4] bg-[#F7FAFE] px-3 py-2 text-sm text-slate-800 focus:border-primary-500 focus:bg-white focus:outline-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Cần tối thiểu ~<strong>{pace.required_hours_per_week} giờ/tuần</strong> để kịp ngày mục tiêu.
              </p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full btn-primary py-2.5 text-sm font-bold disabled:opacity-60"
            >
              {saving ? 'Đang lưu kế hoạch...' : 'Lưu & Tạo lịch học'}
            </button>
          </form>
        </div>

        {/* Right: Allocated Schedule Buckets (Mục 11) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Lịch học cá nhân hóa dự kiến</h2>
              <p className="text-xs text-slate-500">
                Phân bổ tự động các bài học chưa hoàn thành theo đúng thứ tự kiến thức môn Cơ sở dữ liệu
              </p>
            </div>
          </div>

          {plan.schedule.length > 0 ? (
            <div className="space-y-4">
              {plan.schedule.map((bucket, idx) => (
                <motion.div
                  key={bucket.bucket_index}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.04, 0.25) }}
                  className="card-modern overflow-hidden"
                >
                  <div className="px-5 py-3.5 bg-[#F7FAFE] border-b border-[#E2EAF4] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2.5 py-1 rounded-lg bg-primary-600 text-white text-xs font-extrabold">
                        {bucket.label}
                      </span>
                      <span className="text-xs font-semibold text-slate-600">{bucket.date_range}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 font-semibold">
                      <span>{bucket.item_count} bài học</span>
                      <span className="inline-flex items-center gap-1 text-primary-700">
                        <ClockIcon className="w-3.5 h-3.5" />
                        {bucket.total_minutes} phút
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {bucket.items.map((it) => (
                      <div
                        key={it.item_id}
                        className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                            {getTypeIcon(it.content_type)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">{it.title}</p>
                            <p className="text-xs text-slate-500">
                              {it.topic_name} • {it.estimated_minutes} phút
                              {it.status === 'in_progress' && (
                                <span className="ml-2 text-primary-600 font-semibold">• Đang học dở</span>
                              )}
                            </p>
                          </div>
                        </div>

                        <Link
                          to={getItemRoute(it)}
                          className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-primary-700 bg-primary-50 hover:bg-primary-100 transition-colors"
                        >
                          {it.status === 'in_progress' ? 'Tiếp tục' : 'Học ngay'}
                          <ArrowRightIcon className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="card-modern p-10 text-center">
              <CheckCircleIcon className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900 mb-1">Bạn đã hoàn thành toàn bộ lịch học!</h3>
              <p className="text-xs text-slate-500">Hãy ôn tập lại các bộ Quiz hoặc Flashcard để củng cố kiến thức nhé.</p>
            </div>
          )}
        </div>
      </div>

      {/* Topic Duration Breakdown Table (Mục 10) */}
      <div className="card-modern p-6">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">
            <ChartBarIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Thời lượng &amp; Khối lượng từng chủ đề</h2>
            <p className="text-xs text-slate-500">
              Tổng hợp thời gian dự kiến và khối lượng bài học (Tài liệu, Flashcard, Quiz) của toàn bộ khóa học
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2EAF4] text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 pr-4">Chủ đề</th>
                <th className="py-3 px-3 text-center">Khối lượng nội dung</th>
                <th className="py-3 px-3 text-right">Thời lượng dự kiến</th>
                <th className="py-3 px-3 text-right">Còn lại</th>
                <th className="py-3 pl-4 w-44">Tiến độ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {plan.topic_durations.map((td) => (
                <tr key={td.topic_id} className="hover:bg-[#F7FAFE]/70 transition-colors">
                  <td className="py-3.5 pr-4">
                    <Link to={`/topics/${td.topic_id}`} className="font-bold text-slate-900 hover:text-primary-600">
                      {td.topic_name}
                    </Link>
                    <span className="block text-xs text-slate-400">
                      {td.completed_items}/{td.total_items} học liệu đã xong
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <div className="inline-flex items-center gap-1.5 flex-wrap justify-center text-[11px] font-semibold">
                      <span className="px-2 py-0.5 rounded-md bg-primary-50 text-primary-700">{td.document_count} bài</span>
                      <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700">{td.flashcard_count} thẻ</span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700">{td.quiz_count} quiz</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-right font-semibold text-slate-700">
                    {td.estimated_minutes} phút
                  </td>
                  <td className="py-3.5 px-3 text-right text-slate-500">
                    {td.remaining_minutes} phút
                  </td>
                  <td className="py-3.5 pl-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${td.progress_percent >= 100 ? 'bg-emerald-500' : 'bg-primary-600'}`}
                          style={{ width: `${td.progress_percent}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-700 w-12 text-right">{td.progress_percent}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
