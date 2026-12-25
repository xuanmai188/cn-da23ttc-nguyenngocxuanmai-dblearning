import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { quizApi } from '../api/quizApi';
import { learningApi } from '../api/learningApi';
import { recommendationApi } from '../api/recommendationApi';
import { motion } from 'framer-motion';
import { 
  XMarkIcon, 
  ClipboardDocumentListIcon, 
  CheckIcon,
  AcademicCapIcon,
  ArrowPathIcon,
  ChevronLeftIcon,
  ChevronRightIcon
} from '@heroicons/react/24/outline';

export default function Quiz() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const [quizInfo, setQuizInfo] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [session, setSession] = useState(null);
  const [topicId, setTopicId] = useState(null);
  
  // History state
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const item = await learningApi.getLearningItem(itemId);
        recommendationApi.trackItemClick(itemId).catch(() => {});
        setTopicId(item.topic_id);
        const data = await quizApi.getQuiz(itemId);
        setQuizInfo(data);
        setQuestions(data.questions || []);
        
        try {
          const hist = await quizApi.getQuizHistory(itemId);
          setHistory(hist || []);
          if (hist && hist.length === 0) {
            setShowHistory(false);
            const sess = await learningApi.startSession(itemId);
            setSession(sess);
          }
        } catch (e) {
          console.error("Không có lịch sử làm bài:", e);
          setShowHistory(false);
          const sess = await learningApi.startSession(itemId);
          setSession(sess);
        }
      } catch (err) {
        console.error("Lỗi khi tải bài kiểm tra:", err);
        setError("Không thể tải nội dung bài kiểm tra. Vui lòng thử lại sau.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [itemId]);

  const handleStartQuiz = async () => {
    setShowHistory(false);
    setAnswers({});
    setResult(null);
    try {
      const sess = await learningApi.startSession(itemId);
      setSession(sess);
    } catch (e) {
      console.warn("Lỗi khởi tạo phiên làm bài:", e);
    }
  };

  const handleSelect = (qId, optionIdx) => {
    if (result) return;
    setAnswers(prev => ({ ...prev, [qId]: optionIdx }));
  };

  const handleSubmit = async () => {
    try {
      const res = await quizApi.submitQuiz(itemId, answers);
      setResult(res);
      if (session && res?.is_passed) {
        await learningApi.endSession(session.id);
      }
    } catch (err) {
      console.error("Lỗi nộp bài:", err);
      alert("Nộp bài không thành công. Vui lòng kiểm tra kết nối mạng và thử lại!");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7FAFE] flex flex-col justify-center items-center text-slate-500 font-sans space-y-3">
        <div className="w-10 h-10 border-3 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-slate-700">Đang chuẩn bị câu hỏi trắc nghiệm...</p>
      </div>
    );
  }

  if (error || !quizInfo) {
    return (
      <div className="min-h-screen bg-[#F7FAFE] flex flex-col justify-center items-center p-4 font-sans text-center">
        <div className="card-modern p-8 max-w-md w-full">
          <AcademicCapIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900 mb-2">{error || "Không tìm thấy bài kiểm tra"}</h2>
          <p className="text-xs text-slate-500 mb-6">Bài kiểm tra không tồn tại hoặc đã bị tạm ẩn.</p>
          <button
            onClick={() => topicId ? navigate(`/topics/${topicId}`) : navigate('/topics')}
            className="btn-primary w-full"
          >
            Quay lại danh sách
          </button>
        </div>
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div className="min-h-screen bg-[#F7FAFE] flex flex-col justify-center items-center p-4 font-sans text-center">
        <div className="card-modern p-8 max-w-md w-full">
          <ClipboardDocumentListIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900 mb-2">Chưa có câu hỏi</h2>
          <p className="text-xs text-slate-500 mb-6">Bài kiểm tra này đang được cập nhật ngân hàng câu hỏi.</p>
          <button
            onClick={() => topicId ? navigate(`/topics/${topicId}`) : navigate('/topics')}
            className="btn-primary w-full"
          >
            Quay lại chủ đề
          </button>
        </div>
      </div>
    );
  }

  const totalPages = Math.ceil(history.length / itemsPerPage);
  const currentHistory = history.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // History Screen View
  if (showHistory) {
    return (
      <div className="min-h-screen bg-[#F7FAFE] flex flex-col items-center justify-center p-4 font-sans">
        <div className="bg-white rounded-3xl shadow-xl border border-[#E2EAF4] max-w-2xl w-full p-6 sm:p-8 relative">
          <button 
            onClick={() => topicId ? navigate(`/topics/${topicId}`) : navigate('/topics')} 
            className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            title="Đóng"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
          
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center shrink-0 border border-primary-100">
              <ClipboardDocumentListIcon className="h-6 w-6" />
            </div>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-50 text-primary-700 border border-primary-200 mb-1">
                Lịch sử đánh giá năng lực
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">{quizInfo?.title}</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Bạn đã thực hiện {history.length} lần thi trắc nghiệm này</p>
            </div>
          </div>
          
          <div className="overflow-x-auto rounded-2xl border border-[#E2EAF4]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-[#E2EAF4] text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Lần thi</th>
                  <th className="py-3 px-4">Điểm số</th>
                  <th className="py-3 px-4">Đánh giá</th>
                  <th className="py-3 px-4">Thời gian nộp bài</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentHistory.map((h, i) => (
                  <tr key={h.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900 text-xs">
                      Lần {history.length - ((currentPage - 1) * itemsPerPage + i)}
                    </td>
                    <td className="py-3 px-4 font-black text-primary-600">
                      {h.score} <span className="text-xs text-slate-400 font-normal">/ 100</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        h.is_passed ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {h.is_passed ? 'ĐẠT YÊU CẦU' : 'CHƯA ĐẠT'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {new Date(h.taken_at + (!h.taken_at.endsWith('Z') ? 'Z' : '')).toLocaleDateString('vi-VN')} {new Date(h.taken_at + (!h.taken_at.endsWith('Z') ? 'Z' : '')).toLocaleTimeString('vi-VN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-4 text-xs">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-[#E2EAF4] hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeftIcon className="w-4 h-4" />
              </button>
              <span className="font-semibold text-slate-600">Trang {currentPage} / {totalPages}</span>
              <button 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-[#E2EAF4] hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRightIcon className="w-4 h-4" />
              </button>
            </div>
          )}
          
          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
            <button
              onClick={() => topicId ? navigate(`/topics/${topicId}`) : navigate('/topics')}
              className="btn-secondary text-xs"
            >
              Quay lại chủ đề
            </button>
            <button
              onClick={handleStartQuiz}
              className="btn-primary text-xs"
            >
              {history.length > 0 ? "Bắt đầu làm lại bài kiểm tra" : "Bắt đầu làm bài thi"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const isAllAnswered = answeredCount >= questions.length;

  return (
    <div className="min-h-screen bg-[#F7FAFE] flex flex-col font-sans text-slate-800">
      {/* Top Header */}
      <header className="bg-white border-b border-[#E2EAF4] h-16 flex items-center justify-between px-4 sm:px-8 sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center border border-primary-100 shrink-0">
            <ClipboardDocumentListIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              {quizInfo?.title || 'Bài kiểm tra trắc nghiệm'}
            </h1>
            <p className="text-xs text-slate-400">
              Đã trả lời {answeredCount} / {questions.length} câu hỏi
            </p>
          </div>
        </div>

        <button 
          onClick={() => topicId ? navigate(`/topics/${topicId}`) : navigate('/topics')}
          className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          title="Thoát kiểm tra"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>
      </header>

      {/* Main Quiz Body */}
      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6 pb-40">
        {result && (
          <motion.div 
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-modern p-6 sm:p-8 text-center border-t-4 border-t-emerald-500 bg-white"
          >
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 mb-2">
              Hoàn thành bài làm
            </span>
            <h2 className="text-xl font-bold text-slate-900 mb-1">Kết quả bài kiểm tra</h2>
            <div className="text-4xl sm:text-5xl font-black text-primary-600 my-3">
              {result.score} <span className="text-lg text-slate-400 font-semibold">/ 100 điểm</span>
            </div>
            <p className="text-sm font-semibold text-slate-600">
              Trả lời đúng {result.details?.filter(d => d.is_correct).length} / {questions.length} câu hỏi
            </p>
          </motion.div>
        )}

        {/* Questions list */}
        {questions.map((q, idx) => {
          let qResult = null;
          if (result && result.details) {
            qResult = result.details.find(d => d.question_id === q.id);
          }

          return (
            <div key={q.id} className="card-modern p-5 sm:p-7 bg-white">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-4 flex items-start gap-2.5 leading-snug">
                <span className="w-7 h-7 rounded-lg bg-primary-100 text-primary-700 text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="flex-1 pt-0.5">{q.content}</span>
              </h3>
              
              <div className="space-y-2.5">
                {q.options.map((opt, optIdx) => {
                  const isSelected = answers[q.id] === optIdx;
                  let optStyle = "border-[#E2EAF4] hover:border-primary-300 hover:bg-slate-50";
                  
                  if (isSelected) {
                    optStyle = "border-primary-500 bg-primary-50/70 text-primary-900 font-semibold shadow-xs";
                  }
                  
                  if (result && qResult) {
                    if (qResult.correct_option === optIdx) {
                      optStyle = "border-emerald-500 bg-emerald-50 text-emerald-900 font-bold ring-2 ring-emerald-400";
                    } else if (isSelected && !qResult.is_correct) {
                      optStyle = "border-rose-400 bg-rose-50 text-rose-900 font-semibold";
                    } else {
                      optStyle = "border-[#E2EAF4] opacity-50";
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() => handleSelect(q.id, optIdx)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all text-xs sm:text-sm flex items-center gap-3 cursor-pointer ${optStyle}`}
                    >
                      <span className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span className="flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>
              
              {result && qResult && (
                <div className={`mt-4 p-3.5 rounded-xl text-xs leading-relaxed border ${
                  qResult.is_correct 
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}>
                  <p className="font-bold mb-0.5">{qResult.is_correct ? '✓ Chính xác!' : '✕ Chưa chính xác'}</p>
                  <p>{qResult.explanation || 'Không có giải thích chi tiết cho câu hỏi này.'}</p>
                </div>
              )}
            </div>
          );
        })}

        {/* Floating Bottom Action Bar before submitting */}
        {!result && (
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#E2EAF4] p-4 shadow-lg z-20">
            <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
              <div className="text-xs font-semibold text-slate-500">
                <span>Tiến độ: </span>
                <span className="text-primary-700 font-bold">{answeredCount}</span> / {questions.length} câu hỏi
              </div>
              <button
                onClick={handleSubmit}
                disabled={!isAllAnswered}
                className="btn-primary text-xs sm:text-sm disabled:opacity-50"
              >
                <CheckIcon className="w-4 h-4 mr-1" />
                Nộp bài kiểm tra
              </button>
            </div>
          </div>
        )}
        
        {/* Actions after result */}
        {result && (
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => { window.scrollTo({ top: 0, behavior: 'smooth' }); handleStartQuiz(); }}
              className="btn-primary text-xs w-full sm:w-auto"
            >
              <ArrowPathIcon className="w-4 h-4 mr-1" />
              Làm lại bài thi
            </button>
            <button
              onClick={() => {
                setShowHistory(true);
                quizApi.getQuizHistory(itemId).then(h => {
                  setHistory(h || []);
                  setCurrentPage(1);
                }).catch(e => console.error(e));
              }}
              className="btn-secondary text-xs w-full sm:w-auto"
            >
              Xem lịch sử các lần thi
            </button>
            <button
              onClick={() => topicId ? navigate(`/topics/${topicId}`) : navigate('/topics')}
              className="btn-secondary text-xs w-full sm:w-auto"
            >
              Quay lại danh sách bài học
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
