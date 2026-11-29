import React, { useState } from 'react';
import SurveyResultModal from './SurveyResultModal';
import { EyeIcon } from '@heroicons/react/24/outline';

export default function ResultsTab({ results, stats, totalStudents }) {
  const [selectedResult, setSelectedResult] = useState(null);

  const totalCompleted = stats.total_completed || 0;
  const completionRate = totalStudents > 0 ? Math.round((totalCompleted / totalStudents) * 100) : 0;
  const notCompleted = totalStudents - totalCompleted;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-500">Tổng số sinh viên</p>
          <p className="text-2xl font-bold text-slate-900">{totalStudents}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-500">Đã hoàn thành</p>
          <p className="text-2xl font-bold text-emerald-600">{totalCompleted}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-500">Chưa hoàn thành</p>
          <p className="text-2xl font-bold text-amber-600">{notCompleted > 0 ? notCompleted : 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-500">Tỷ lệ hoàn thành</p>
          <p className="text-2xl font-bold text-blue-600">{completionRate}%</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold">
              <th className="px-6 py-4">Sinh viên</th>
              <th className="px-6 py-4">Trạng thái</th>
              <th className="px-6 py-4">Cấp độ khởi tạo</th>
              <th className="px-6 py-4">Điểm kiến thức</th>
              <th className="px-6 py-4">Thời gian hoàn thành</th>
              <th className="px-6 py-4 text-right">Chi tiết</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {results.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-6 py-8 text-center text-slate-500">
                  Chưa có sinh viên nào hoàn thành khảo sát.
                </td>
              </tr>
            ) : (
              results.map((r) => {
                const diff = (r.preferred_difficulty || 'beginner').toLowerCase();
                const diffLabel = diff === 'advanced' ? 'Nâng cao' : diff === 'intermediate' ? 'Trung cấp' : 'Cơ bản';
                const diffClass = diff === 'advanced' 
                  ? 'bg-rose-50 text-rose-700 border-rose-200' 
                  : diff === 'intermediate' 
                  ? 'bg-blue-50 text-blue-700 border-blue-200' 
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200';

                return (
                  <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {r.avatar_url ? (
                          <img 
                            src={r.avatar_url} 
                            alt={r.user_name} 
                            className="w-9 h-9 rounded-full object-cover border border-slate-200 shadow-xs"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-primary-100 text-primary-700 font-bold flex items-center justify-center text-sm shadow-xs">
                            {(r.user_name || '').split(' ').pop().charAt(0).toUpperCase() || 'S'}
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-slate-900">{r.user_name}</p>
                          <p className="text-xs text-slate-500 font-mono">{r.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        Hoàn thành
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider border ${diffClass}`}>
                        {diffLabel}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-800">
                      <span>{r.total_score || 0}</span>
                      <span className="text-xs font-normal text-slate-400">/{r.max_score || 3} điểm</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {new Date(r.completed_at).toLocaleString('vi-VN')}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => setSelectedResult(r)} 
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold text-primary-600 hover:text-primary-700 hover:bg-primary-50 transition-colors"
                      >
                        <EyeIcon className="w-4 h-4" />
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

      {/* Survey Result Detail Modal */}
      {selectedResult && (
        <SurveyResultModal 
          result={selectedResult} 
          onClose={() => setSelectedResult(null)} 
        />
      )}
    </div>
  );
}
