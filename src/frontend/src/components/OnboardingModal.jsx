import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { recommendationApi } from '../api/recommendationApi';
import { AcademicCapIcon, CheckCircleIcon, SparklesIcon } from '@heroicons/react/24/outline';

export default function OnboardingModal({ onComplete }) {
  const [survey, setSurvey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    fetchActiveSurvey();
  }, []);

  const fetchActiveSurvey = async () => {
    try {
      const data = await recommendationApi.getActiveSurvey();
      setSurvey(data);
    } catch (err) {
      console.error("Lỗi lấy khảo sát:", err);
      if (err.response?.status === 404) {
        await recommendationApi.skipOnboarding().catch(() => {});
        onComplete();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (questionId, optionId, isMultiple) => {
    setValidationError('');
    setAnswers(prev => {
      const current = prev[questionId] || [];
      if (isMultiple) {
        if (current.includes(optionId)) {
          return { ...prev, [questionId]: current.filter(id => id !== optionId) };
        } else {
          return { ...prev, [questionId]: [...current, optionId] };
        }
      } else {
        return { ...prev, [questionId]: [optionId] };
      }
    });
  };

  const handleTextChange = (questionId, text) => {
    setValidationError('');
    setAnswers(prev => ({ ...prev, [questionId]: text }));
  };

  const handleSubmit = async () => {
    if (!survey) return;
    setValidationError('');
    
    // Validate required questions
    for (const q of survey.questions) {
      if (q.is_required) {
        const ans = answers[q.id];
        if (!ans || (Array.isArray(ans) && ans.length === 0) || (typeof ans === 'string' && ans.trim() === '')) {
          setValidationError(`Vui lòng trả lời câu hỏi: "${q.content}"`);
          return;
        }
      }
    }

    setSubmitting(true);
    
    // Format payload
    const formattedAnswers = Object.keys(answers).map(qId => {
      const q = survey.questions.find(x => x.id === parseInt(qId));
      const ans = answers[qId];
      if (q?.question_type === 'text') {
        return { question_id: parseInt(qId), option_ids: [], text_value: ans };
      } else {
        return { question_id: parseInt(qId), option_ids: ans, text_value: null };
      }
    });

    try {
      await recommendationApi.submitSurvey(survey.id, { answers: formattedAnswers });
      onComplete();
    } catch (err) {
      console.error(err);
      setValidationError("Đã xảy ra lỗi khi lưu kết quả khảo sát. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs font-sans">
        <div className="bg-white p-6 rounded-2xl shadow-xl border border-[#E2EAF4] flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm font-semibold text-slate-700">Đang chuẩn bị bài khảo sát...</span>
        </div>
      </div>
    );
  }

  if (!survey) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 py-8 overflow-y-auto font-sans">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.25 }}
        className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 max-w-3xl w-full my-auto border border-[#E2EAF4]"
      >
        {/* Header */}
        <div className="flex items-start gap-4 pb-6 border-b border-slate-100">
          <div className="w-12 h-12 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center shrink-0 border border-primary-100">
            <SparklesIcon className="w-7 h-7" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 text-xs font-bold mb-1 border border-primary-200">
              <AcademicCapIcon className="w-3.5 h-3.5" />
              Khảo sát nhu cầu học tập
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {survey.title}
            </h2>
            {survey.description && (
              <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
                {survey.description}
              </p>
            )}
          </div>
        </div>

        {validationError && (
          <div className="mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl">
            {validationError}
          </div>
        )}

        {/* Questions Body */}
        <div className="space-y-6 mt-6 max-h-[60vh] overflow-y-auto pr-2">
          {survey.questions.map((q, index) => {
            const isMultiple = q.question_type === 'multiple_choice';
            const currentAns = answers[q.id] || [];

            return (
              <div key={q.id} className="p-5 rounded-2xl bg-[#F7FAFE] border border-[#E2EAF4]">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-3.5 flex items-start gap-2">
                  <span className="w-6 h-6 rounded-lg bg-primary-100 text-primary-700 text-xs flex items-center justify-center shrink-0 mt-0.5 font-extrabold">
                    {index + 1}
                  </span>
                  <span className="flex-1">
                    {q.content}
                    {q.is_required && <span className="text-rose-500 ml-1 font-bold">*</span>}
                    {isMultiple && (
                      <span className="block text-xs font-normal text-slate-400 mt-0.5">
                        (Có thể chọn nhiều phương án)
                      </span>
                    )}
                  </span>
                </h3>
                
                {q.question_type === 'text' ? (
                  <textarea
                    className="w-full border border-[#E2EAF4] rounded-xl p-3 text-sm bg-white text-slate-900 outline-none focus:ring-2 focus:ring-primary-100 focus:border-primary-500 transition-all placeholder-slate-400"
                    rows={3}
                    placeholder="Nhập câu trả lời của bạn tại đây..."
                    value={answers[q.id] || ''}
                    onChange={e => handleTextChange(q.id, e.target.value)}
                  />
                ) : (
                  <div className={`grid gap-2.5 ${q.options.length > 4 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                    {q.options.map(opt => {
                      const isSelected = Array.isArray(currentAns) && currentAns.includes(opt.id);
                      return (
                        <div 
                          key={opt.id}
                          onClick={() => handleSelectOption(q.id, opt.id, isMultiple)}
                          className={`cursor-pointer rounded-xl p-3.5 border transition-all flex items-center gap-3 ${
                            isSelected 
                              ? 'border-primary-500 bg-primary-50/70 shadow-xs' 
                              : 'border-[#E2EAF4] bg-white hover:border-primary-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className={`w-4 h-4 shrink-0 flex items-center justify-center border transition-colors ${
                            isMultiple ? 'rounded' : 'rounded-full'
                          } ${
                            isSelected ? 'border-primary-600 bg-primary-600 text-white' : 'border-slate-300 bg-white'
                          }`}>
                            {isSelected && (
                              isMultiple ? (
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              ) : (
                                <div className="w-1.5 h-1.5 rounded-full bg-white" />
                              )
                            )}
                          </div>
                          <span className={`text-xs sm:text-sm font-semibold select-none ${isSelected ? 'text-primary-900' : 'text-slate-700'}`}>
                            {opt.content}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6 pt-5 border-t border-slate-100">
          <p className="text-xs text-slate-400 text-center sm:text-left">
            * Dữ liệu khảo sát giúp thuật toán gợi ý học liệu phù hợp nhất với bạn
          </p>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl font-semibold text-white bg-primary-600 hover:bg-primary-700 transition-all shadow-md shadow-primary-600/20 hover:shadow-lg disabled:opacity-60 text-sm cursor-pointer flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Đang xử lý kết quả...</span>
              </>
            ) : (
              <>
                <CheckCircleIcon className="w-4 h-4" />
                <span>Hoàn tất khảo sát & Nhận gợi ý</span>
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
