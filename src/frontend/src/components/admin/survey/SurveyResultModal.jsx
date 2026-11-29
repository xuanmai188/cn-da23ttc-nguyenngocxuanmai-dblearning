import React from 'react';
import { 
  XMarkIcon, 
  CheckCircleIcon, 
  AcademicCapIcon, 
  ClockIcon, 
  SparklesIcon,
  BookOpenIcon,
  CheckBadgeIcon
} from '@heroicons/react/24/outline';

export default function SurveyResultModal({ result, onClose }) {
  if (!result) return null;

  // Helper dịch loại câu hỏi sang tiếng Việt
  const getCategoryBadge = (cat) => {
    switch (cat) {
      case 'knowledge':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <CheckBadgeIcon className="w-3.5 h-3.5 text-blue-600" />
            Kiểm tra kiến thức
          </span>
        );
      case 'self_assessment':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <AcademicCapIcon className="w-3.5 h-3.5 text-emerald-600" />
            Tự đánh giá
          </span>
        );
      case 'interest':
      case 'goal':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <SparklesIcon className="w-3.5 h-3.5 text-amber-600" />
            Nhu cầu & Quan tâm
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            Khảo sát
          </span>
        );
    }
  };

  const difficulty = (result.preferred_difficulty || 'beginner').toLowerCase();
  const difficultyDisplay = 
    difficulty === 'advanced' ? 'Nâng cao' : 
    difficulty === 'intermediate' ? 'Trung cấp' : 'Cơ bản';

  const difficultyBadgeClass = 
    difficulty === 'advanced' ? 'bg-rose-50 text-rose-700 border-rose-200' : 
    difficulty === 'intermediate' ? 'bg-blue-50 text-blue-700 border-blue-200' : 
    'bg-emerald-50 text-emerald-700 border-emerald-200';

  return (
    <div 
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div 
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="bg-white/20 text-xs px-2.5 py-0.5 rounded-full font-bold tracking-wider uppercase text-blue-100">
              Chi tiết kết quả
            </span>
            <h2 className="text-lg font-bold">Khảo sát đầu vào sinh viên</h2>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 hover:bg-white/20 rounded-xl transition-colors text-white"
            title="Đóng"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
          
          {/* Sinh viên Profile Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                {result.avatar_url ? (
                  <img 
                    src={result.avatar_url} 
                    alt={result.user_name} 
                    className="w-14 h-14 rounded-full object-cover border-2 border-primary-200 shadow-sm"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-sm">
                    {(result.user_name || '').split(' ').pop().charAt(0).toUpperCase() || 'S'}
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{result.user_name}</h3>
                  <p className="text-xs text-slate-500 font-mono">{result.email}</p>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                      <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
                      {new Date(result.completed_at).toLocaleString('vi-VN')}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      ✓ Đã hoàn thành
                    </span>
                  </div>
                </div>
              </div>

              {/* Stats Counters */}
              <div className="flex items-center gap-3 self-end sm:self-center">
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-center">
                  <span className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Điểm kiến thức
                  </span>
                  <span className="text-2xl font-black text-blue-600">
                    {result.total_score || 0}
                    <span className="text-xs font-normal text-slate-400 ml-1">/{result.max_score || 3} điểm</span>
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-center">
                  <span className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Cấp độ khởi tạo
                  </span>
                  <span className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border ${difficultyBadgeClass}`}>
                    {difficultyDisplay}
                  </span>
                  {result.quiz_count > 0 && (
                    <span className="block text-[10px] text-slate-500 mt-0.5 font-medium">
                      Hiện tại: {result.current_difficulty === 'advanced' ? 'Nâng cao' : result.current_difficulty === 'intermediate' ? 'Trung cấp' : 'Cơ bản'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* List of Questions & Answers */}
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <BookOpenIcon className="w-4 h-4 text-indigo-600" />
                Nội dung câu trả lời ({result.answers ? result.answers.length : 0} câu)
              </h4>
              <span className="text-xs text-slate-400">Ghi nhận từ bài làm trực tiếp</span>
            </div>

            <div className="space-y-3.5">
              {(!result.answers || result.answers.length === 0) ? (
                <div className="bg-white rounded-xl p-8 text-center border border-slate-200 text-slate-500 text-sm">
                  Không tìm thấy chi tiết câu trả lời.
                </div>
              ) : (
                result.answers.map((ans, idx) => (
                  <div 
                    key={idx} 
                    className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:border-slate-300 transition-colors"
                  >
                    {/* Question Header */}
                    <div className="flex items-start justify-between gap-3 mb-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold flex-shrink-0">
                          {idx + 1}
                        </span>
                        {getCategoryBadge(ans.category)}
                        {ans.topic && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {ans.topic}
                          </span>
                        )}
                      </div>

                      {ans.score > 0 && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          +{ans.score} điểm
                        </span>
                      )}
                    </div>

                    {/* Question Content */}
                    <p className="text-sm font-semibold text-slate-800 mb-3 pl-8">
                      {ans.question}
                    </p>

                    {/* Selected Answer Box */}
                    <div className="ml-8 bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-start gap-2.5">
                      <CheckCircleIcon className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-0.5">
                          Sinh viên đã chọn:
                        </span>
                        <p className="text-sm font-medium text-slate-900 leading-relaxed">
                          {ans.answer || '(Chưa trả lời hoặc để trống)'}
                        </p>
                      </div>
                    </div>

                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="bg-white px-6 py-3.5 border-t border-slate-200 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm rounded-xl transition-colors"
          >
            Đóng
          </button>
        </div>

      </div>
    </div>
  );
}
