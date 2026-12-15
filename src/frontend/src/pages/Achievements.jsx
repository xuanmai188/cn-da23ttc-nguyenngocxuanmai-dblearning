import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { gamificationApi } from '../api/gamificationApi';
import {
  TrophyIcon,
  StarIcon,
  FireIcon,
  SparklesIcon,
  ArrowTrendingUpIcon,
  ClockIcon,
  CheckCircleIcon,
  LockClosedIcon,
  ArrowRightIcon,
  ExclamationTriangleIcon,
  BoltIcon,
  AcademicCapIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';

const CATEGORY_LABEL = {
  achievement: 'Thành tích',
  improvement: 'Tiến bộ nổi bật',
  consistency: 'Kiên trì',
  mastery: 'Tinh thông',
};

export default function Achievements() {
  const [activeTab, setActiveTab] = useState('overview'); // overview | leaderboard | history
  const [period, setPeriod] = useState('all_time'); // all_time | monthly | weekly

  const [overview, setOverview] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [history, setHistory] = useState(null);

  const [loading, setLoading] = useState(true);
  const [loadingLb, setLoadingLb] = useState(false);
  const [error, setError] = useState(null);

  const fetchInitial = async () => {
    setLoading(true);
    setError(null);
    try {
      const [meData, lbData, histData] = await Promise.all([
        gamificationApi.getMyGamification(),
        gamificationApi.getLeaderboard('all_time', 20),
        gamificationApi.getPointHistory(40),
      ]);
      setOverview(meData);
      setLeaderboard(lbData);
      setHistory(histData);
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu thành tích:', err);
      setError('Không thể tải dữ liệu thành tích và bảng xếp hạng. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitial();
  }, []);

  const handleChangePeriod = async (nextPeriod) => {
    setPeriod(nextPeriod);
    setLoadingLb(true);
    try {
      const lbData = await gamificationApi.getLeaderboard(nextPeriod, 20);
      setLeaderboard(lbData);
    } catch (err) {
      console.error('Lỗi khi tải bảng xếp hạng:', err);
    } finally {
      setLoadingLb(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 max-w-xl mx-auto space-y-4 font-sans">
        <div className="w-10 h-10 border-3 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto" />
        <p className="font-semibold text-slate-700">Đang tổng hợp điểm thưởng, danh hiệu và bảng xếp hạng...</p>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="pt-12 max-w-xl mx-auto text-center font-sans">
        <div className="bg-white border border-rose-200 rounded-3xl p-8 shadow-sm">
          <ExclamationTriangleIcon className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 mb-2">Đã xảy ra sự cố</h2>
          <p className="text-sm text-slate-500 mb-6">{error}</p>
          <button onClick={fetchInitial} className="btn-primary">
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  const lvl = overview.level;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-16 font-sans">
      {/* Hero Banner: Level & XP */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary-600 via-primary-700 to-sky-600 p-7 sm:p-8 text-white shadow-lg shadow-primary-600/15">
        <div className="pointer-events-none absolute -right-12 -bottom-12 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold mb-3 border border-white/20">
              <TrophyIcon className="w-4 h-4" />
              Cấp độ {lvl.level} • {lvl.title}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
              {overview.total_points.toLocaleString('vi-VN')} Điểm Thưởng (XP)
            </h1>
            <p className="text-primary-100 text-sm leading-relaxed mb-4">
              {lvl.next_level_min
                ? `Còn ${lvl.points_to_next.toLocaleString('vi-VN')} XP nữa để lên Cấp độ ${lvl.level + 1}. Học đều đặn và cải thiện điểm Quiz để mở khóa thêm danh hiệu!`
                : 'Chúc mừng! Bạn đã đạt cấp độ cao nhất trong hệ thống học tập Cơ sở dữ liệu.'}
            </p>

            {/* Level Progress Bar */}
            <div className="max-w-md">
              <div className="flex justify-between text-xs font-semibold text-primary-100 mb-1.5">
                <span>Tiến độ cấp độ hiện tại</span>
                <span>{lvl.progress_percent}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-300 transition-all duration-500"
                  style={{ width: `${lvl.progress_percent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="bg-white/15 px-4 py-3 rounded-2xl border border-white/20 backdrop-blur-sm text-center">
              <span className="block text-[11px] font-semibold text-primary-100 uppercase">Xếp hạng</span>
              <span className="text-2xl font-extrabold">#{overview.rank_all_time}</span>
              <span className="block text-[10px] text-primary-200">/ {overview.total_students} SV</span>
            </div>
            <div className="bg-white/15 px-4 py-3 rounded-2xl border border-white/20 backdrop-blur-sm text-center">
              <span className="block text-[11px] font-semibold text-primary-100 uppercase">Danh hiệu</span>
              <span className="text-2xl font-extrabold">{overview.earned_badges_count}</span>
              <span className="block text-[10px] text-primary-200">/ {overview.total_badges_count}</span>
            </div>
            <div className="bg-white/15 px-4 py-3 rounded-2xl border border-white/20 backdrop-blur-sm text-center">
              <span className="block text-[11px] font-semibold text-primary-100 uppercase">Tuần này</span>
              <span className="text-2xl font-extrabold">+{overview.weekly_points}</span>
              <span className="block text-[10px] text-primary-200">XP</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border border-[#E2EAF4] rounded-2xl p-1.5 flex flex-wrap gap-1.5 shadow-xs">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'overview'
              ? 'bg-primary-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <SparklesIcon className="w-4 h-4" />
          Danh hiệu &amp; Mục tiêu nhỏ
        </button>
        <button
          onClick={() => setActiveTab('leaderboard')}
          className={`flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'leaderboard'
              ? 'bg-primary-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <TrophyIcon className="w-4 h-4" />
          Bảng xếp hạng
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'history'
              ? 'bg-primary-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <ClockIcon className="w-4 h-4" />
          Lịch sử điểm &amp; Quy tắc
        </button>
      </div>

      {/* TAB 1: DANH HIỆU, TIẾN BỘ & MỤC TIÊU NHỎ (MỤC 17, 19, 20) */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Micro Goals for encouraging learners (Mục 20) */}
          {overview.micro_goals?.length > 0 && (
            <div className="card-modern p-6">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center">
                  <BoltIcon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Mục tiêu nhỏ vừa sức dành cho bạn</h2>
                  <p className="text-xs text-slate-500">
                    Hoàn thành từng bước ngắn để củng cố kiến thức và nhận ngay điểm thưởng khích lệ
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {overview.micro_goals.map((mg) => (
                  <div
                    key={mg.id}
                    className="p-4 rounded-2xl border border-[#E2EAF4] bg-[#F7FAFE]/70 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                          {mg.tag}
                        </span>
                        <span className="text-xs font-extrabold text-amber-600">+{mg.reward_points} XP</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mb-1">{mg.title}</h3>
                      <p className="text-xs text-slate-500 leading-relaxed">{mg.description}</p>
                    </div>
                    <Link
                      to={mg.target_route}
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold transition-colors"
                    >
                      <span>Thực hiện ngay</span>
                      <ArrowRightIcon className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Improvement Highlights (Mục 19) */}
          {overview.improvements?.length > 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
              <div className="flex items-center gap-2 mb-3">
                <ArrowTrendingUpIcon className="w-5 h-5 text-emerald-700" />
                <h2 className="text-sm font-bold text-emerald-900">Ghi nhận sự tiến bộ nổi bật của bạn</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {overview.improvements.map((imp, idx) => (
                  <div key={idx} className="bg-white rounded-xl p-3.5 border border-emerald-200/80">
                    <p className="text-xs font-bold text-slate-900 mb-1">{imp.topic_name}</p>
                    <p className="text-xs text-slate-600">
                      Từ <strong>{imp.first_score}đ</strong> lên{' '}
                      <strong className="text-emerald-700">{imp.latest_score}đ</strong>{' '}
                      <span className="inline-block ml-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                        +{imp.improvement_delta}đ
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Badges Collection (Mục 17) */}
          <div className="card-modern p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">Bộ sưu tập Danh hiệu</h2>
                <p className="text-xs text-slate-500">
                  Đã đạt {overview.earned_badges_count}/{overview.total_badges_count} danh hiệu dựa trên thành tích &amp; sự tiến bộ thực tế
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {overview.badges.map((b, idx) => (
                <motion.div
                  key={b.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.04, 0.25) }}
                  className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                    b.earned
                      ? 'bg-white border-primary-200 shadow-xs'
                      : 'bg-slate-50/70 border-slate-200/80 opacity-75'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-xs"
                        style={{ backgroundColor: b.earned ? b.color : '#94a3b8' }}
                      >
                        {b.category === 'improvement' ? (
                          <ArrowTrendingUpIcon className="w-6 h-6" />
                        ) : b.category === 'consistency' ? (
                          <FireIcon className="w-6 h-6" />
                        ) : b.category === 'mastery' ? (
                          <AcademicCapIcon className="w-6 h-6" />
                        ) : (
                          <StarIcon className="w-6 h-6" />
                        )}
                      </div>
                      {b.earned ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircleIcon className="w-3.5 h-3.5" /> Đã đạt
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-600">
                          <LockClosedIcon className="w-3 h-3" /> Chưa mở
                        </span>
                      )}
                    </div>

                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {CATEGORY_LABEL[b.category] || 'Thành tích'}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5 mb-1">{b.name}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{b.description}</p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="font-bold text-amber-600">+{b.points_reward} XP</span>
                    {b.earned && b.awarded_at && (
                      <span className="text-slate-400">
                        {new Date(b.awarded_at).toLocaleDateString('vi-VN')}
                      </span>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BẢNG XẾP HẠNG (MỤC 22) */}
      {activeTab === 'leaderboard' && leaderboard && (
        <div className="card-modern p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Bảng xếp hạng học viên</h2>
              <p className="text-xs text-slate-500">
                Vinh danh cả thành tích tích lũy và những học viên có bước tiến bộ nổi bật
              </p>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80 self-start">
              {[
                { key: 'weekly', label: 'Tuần này' },
                { key: 'monthly', label: 'Tháng này' },
                { key: 'all_time', label: 'Toàn khóa' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => handleChangePeriod(opt.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    period === opt.key
                      ? 'bg-white text-primary-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {leaderboard.current_user_entry && (
            <div className="p-4 rounded-2xl bg-[#EAF4FF] border border-primary-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-primary-600 text-white font-extrabold text-sm flex items-center justify-center">
                  #{leaderboard.current_user_entry.rank}
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Vị trí của bạn ({leaderboard.current_user_entry.full_name})
                  </p>
                  <p className="text-xs text-slate-600">
                    Cấp {leaderboard.current_user_entry.level} • {leaderboard.current_user_entry.level_title} •{' '}
                    {leaderboard.current_user_entry.badges_count} danh hiệu
                  </p>
                </div>
              </div>
              <span className="text-base font-extrabold text-primary-700">
                {leaderboard.current_user_entry.points.toLocaleString('vi-VN')} XP
              </span>
            </div>
          )}

          {loadingLb ? (
            <div className="py-10 text-center text-sm text-slate-500">Đang tải bảng xếp hạng...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2EAF4] text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3 w-16">Hạng</th>
                    <th className="py-3 px-3">Học viên</th>
                    <th className="py-3 px-3">Cấp độ</th>
                    <th className="py-3 px-3 text-center">Danh hiệu</th>
                    <th className="py-3 pl-3 text-right">Điểm thưởng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {leaderboard.entries.map((e) => (
                    <tr
                      key={e.user_id}
                      className={e.is_current_user ? 'bg-[#EAF4FF]/60 font-semibold' : 'hover:bg-slate-50/70'}
                    >
                      <td className="py-3.5 pr-3">
                        <span
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg text-xs font-extrabold ${
                            e.rank === 1
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : e.rank === 2
                              ? 'bg-slate-200 text-slate-700 border border-slate-300'
                              : e.rank === 3
                              ? 'bg-orange-100 text-orange-800 border border-orange-300'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          #{e.rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {(e.full_name || 'U').split(' ').pop().charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">
                              {e.full_name}
                              {e.is_current_user && (
                                <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-600 text-white">
                                  Bạn
                                </span>
                              )}
                            </p>
                            {e.is_most_improved && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                                <ArrowTrendingUpIcon className="w-3 h-3" /> Tiến bộ nổi bật
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-600">
                        <span className="font-bold text-slate-800">Cấp {e.level}</span> • {e.level_title}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
                          <ShieldCheckIcon className="w-3.5 h-3.5" /> {e.badges_count}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 text-right font-extrabold text-primary-700">
                        {e.points.toLocaleString('vi-VN')} XP
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LỊCH SỬ ĐIỂM THƯỞNG & QUY TẮC (MỤC 16, 21) */}
      {activeTab === 'history' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card-modern p-6">
            <h2 className="text-base font-bold text-slate-900 mb-1">Lịch sử cộng điểm thưởng</h2>
            <p className="text-xs text-slate-500 mb-4">
              Ghi nhận minh bạch lý do, thời gian và hoạt động phát sinh điểm thưởng của bạn
            </p>

            {history?.transactions?.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {history.transactions.map((tx) => (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{tx.reason}</p>
                      <p className="text-xs text-slate-400">
                        {tx.created_at ? new Date(tx.created_at).toLocaleString('vi-VN') : ''}
                      </p>
                    </div>
                    <span className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold">
                      +{tx.points} XP
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-8">
                Chưa có giao dịch điểm thưởng nào. Hãy hoàn thành bài học đầu tiên!
              </p>
            )}
          </div>

          <div className="card-modern p-6 h-fit">
            <h2 className="text-base font-bold text-slate-900 mb-1">Quy định cộng điểm</h2>
            <p className="text-xs text-slate-500 mb-4">Mức điểm thưởng áp dụng trên toàn hệ thống</p>

            <div className="space-y-3">
              {overview.point_rules?.map((r) => (
                <div key={r.id} className="p-3 rounded-xl bg-[#F7FAFE] border border-[#E2EAF4]">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-xs font-bold text-slate-800">{r.title}</span>
                    <span className="text-xs font-extrabold text-primary-700">+{r.points} XP</span>
                  </div>
                  {r.description && <p className="text-[11px] text-slate-500">{r.description}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
