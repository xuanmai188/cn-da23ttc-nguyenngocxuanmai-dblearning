import { useEffect, useState } from 'react';
import { gamificationApi } from '../../api/gamificationApi';
import { TrophyIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

export default function GamificationConfigPanel() {
  const [rules, setRules] = useState([]);
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savedMsg, setSavedMsg] = useState('');

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const data = await gamificationApi.getAdminConfig();
      setRules(data.rules || []);
      setBadges(data.badges || []);
    } catch (err) {
      console.error('Lỗi tải cấu hình Gamification:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSaveRule = async (rule) => {
    try {
      const updated = await gamificationApi.updatePointRule(rule.id, {
        points: Number(rule.points),
        is_active: rule.is_active,
      });
      setRules((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setSavedMsg(`Đã cập nhật quy tắc "${updated.title}" thành công!`);
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (err) {
      console.error('Lỗi cập nhật quy tắc:', err);
    }
  };

  const handleSaveBadge = async (badge) => {
    try {
      const updated = await gamificationApi.updateBadge(badge.id, {
        criteria_value: Number(badge.criteria_value),
        points_reward: Number(badge.points_reward),
        is_active: badge.is_active,
      });
      setBadges((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setSavedMsg(`Đã cập nhật danh hiệu "${updated.name}" thành công!`);
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (err) {
      console.error('Lỗi cập nhật danh hiệu:', err);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm text-sm text-slate-500">
        Đang tải cấu hình Điểm thưởng &amp; Danh hiệu...
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <TrophyIcon className="h-6 w-6 text-amber-500" />
          <div>
            <h2 className="text-lg font-bold text-slate-800">Cấu hình Điểm thưởng &amp; Danh hiệu (Gamification)</h2>
            <p className="text-xs text-slate-500">Điều chỉnh điểm XP và ngưỡng mở khóa danh hiệu trên toàn hệ thống</p>
          </div>
        </div>
        {savedMsg && (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            <CheckCircleIcon className="w-4 h-4" /> {savedMsg}
          </span>
        )}
      </div>

      {/* Point Rules */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Quy tắc cộng điểm thưởng</h3>
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {rules.map((r) => (
            <div key={r.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800">{r.title}</p>
                <p className="text-xs text-slate-500">{r.description}</p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <input
                  type="number"
                  min="0"
                  max="1000"
                  value={r.points}
                  onChange={(e) =>
                    setRules((prev) =>
                      prev.map((item) => (item.id === r.id ? { ...item, points: e.target.value } : item))
                    )
                  }
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-bold text-center text-slate-800"
                />
                <span className="text-xs font-semibold text-slate-500">XP</span>
                <button
                  type="button"
                  onClick={() => handleSaveRule(r)}
                  className="px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold transition-colors"
                >
                  Lưu
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Badges */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Cấu hình Danh hiệu</h3>
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {badges.map((b) => (
            <div key={b.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800">{b.name}</p>
                <p className="text-xs text-slate-500">{b.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <label className="text-[11px] text-slate-500">Ngưỡng:</label>
                <input
                  type="number"
                  min="1"
                  value={b.criteria_value}
                  onChange={(e) =>
                    setBadges((prev) =>
                      prev.map((item) => (item.id === b.id ? { ...item, criteria_value: e.target.value } : item))
                    )
                  }
                  className="w-20 px-2 py-1 rounded-lg border border-slate-300 text-xs font-bold text-center"
                />
                <label className="text-[11px] text-slate-500">Thưởng:</label>
                <input
                  type="number"
                  min="0"
                  value={b.points_reward}
                  onChange={(e) =>
                    setBadges((prev) =>
                      prev.map((item) => (item.id === b.id ? { ...item, points_reward: e.target.value } : item))
                    )
                  }
                  className="w-20 px-2 py-1 rounded-lg border border-slate-300 text-xs font-bold text-center"
                />
                <button
                  type="button"
                  onClick={() => handleSaveBadge(b)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition-colors"
                >
                  Lưu
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
