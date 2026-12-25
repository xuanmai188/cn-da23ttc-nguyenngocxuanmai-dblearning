import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { quizApi } from '../api/quizApi';
import { learningApi } from '../api/learningApi';
import { recommendationApi } from '../api/recommendationApi';
import { motion } from 'framer-motion';
import { 
  XMarkIcon, 
  ArrowPathIcon,
  CheckIcon,
  CheckCircleIcon,
  ArrowUturnLeftIcon,
  RectangleStackIcon
} from '@heroicons/react/24/outline';

export default function Flashcard() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const [flashcards, setFlashcards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [hasFlipped, setHasFlipped] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [session, setSession] = useState(null);
  const [topicId, setTopicId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFinished, setIsFinished] = useState(false);

  // Statistics & Interaction Logging
  const [sessionResults, setSessionResults] = useState({}); // { [flashcardId]: { result, responseTimeMs } }
  const [cardStartTime, setCardStartTime] = useState(Date.now());
  const loggedCardsRef = useRef(new Set());
  const sessionEndedRef = useRef(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const item = await learningApi.getLearningItem(itemId);
        recommendationApi.trackItemClick(itemId).catch(() => {});
        setTopicId(item.topic_id);
        const cards = await quizApi.getFlashcards(itemId);
        setFlashcards(cards || []);
        const sess = await learningApi.startSession(itemId);
        setSession(sess);
        setCardStartTime(Date.now());
      } catch (err) {
        console.error("Lỗi khi tải flashcards:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [itemId]);

  // Reset timer & flip state on card change
  useEffect(() => {
    setCardStartTime(Date.now());
    setIsFlipped(false);
    setHasFlipped(false);
    setIsSubmitting(false);
  }, [currentIndex]);

  const handleFlipCard = () => {
    if (isSubmitting) return;
    setIsFlipped((prev) => !prev);
    setHasFlipped(true);
  };

  const handleFinish = async () => {
    if (session && !sessionEndedRef.current) {
      sessionEndedRef.current = true;
      try {
        await learningApi.endSession(session.id);
      } catch (err) {
        console.error("Lỗi khi kết thúc phiên:", err);
      }
    }
    if (topicId) {
      navigate(`/topics/${topicId}`);
    } else {
      navigate('/topics');
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setHasFlipped(false);
    setIsSubmitting(false);
    setIsFinished(false);
    setSessionResults({});
    loggedCardsRef.current = new Set();
    setCardStartTime(Date.now());
  };

  const recordAnswer = async (result) => {
    if (!hasFlipped || isSubmitting) return;
    const currentCard = flashcards[currentIndex];
    if (!currentCard) return;

    setIsSubmitting(true);
    const responseTimeMs = Math.max(100, Date.now() - cardStartTime);

    setSessionResults(prev => ({
      ...prev,
      [currentCard.id]: { result, responseTimeMs }
    }));
    loggedCardsRef.current.add(currentCard.id);

    try {
      await quizApi.logFlashcard(currentCard.id, result, responseTimeMs);
    } catch (err) {
      console.error("Lỗi ghi nhận flashcard log:", err);
    }

    if (currentIndex < flashcards.length - 1) {
      setIsFlipped(false);
      setTimeout(() => {
        setCurrentIndex(c => c + 1);
      }, 220);
    } else {
      // Tự động ghi nhận hoàn thành bộ thẻ và cộng XP ngay khi xong thẻ cuối
      if (session && !sessionEndedRef.current) {
        sessionEndedRef.current = true;
        try {
          await learningApi.endSession(session.id);
        } catch (err) {
          console.error("Lỗi khi ghi nhận hoàn thành bộ thẻ:", err);
        }
      }
      setIsSubmitting(false);
      setIsFinished(true);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7FAFE] text-slate-700 font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
          <p className="text-slate-500 text-sm font-semibold">Đang chuẩn bị bộ thẻ ghi nhớ Flashcard...</p>
        </div>
      </div>
    );
  }

  if (!flashcards.length) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7FAFE] p-4 font-sans">
        <div className="card-modern p-8 max-w-sm w-full text-center">
          <RectangleStackIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900 mb-2">Chưa có thẻ ghi nhớ</h2>
          <p className="text-xs text-slate-500 mb-6">Bộ thẻ Flashcard này hiện đang được cập nhật nội dung.</p>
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

  // Summary Screen when completed
  if (isFinished) {
    const correctCount = Object.values(sessionResults).filter(r => r.result === 'correct').length;
    const incorrectCount = Object.values(sessionResults).filter(r => r.result === 'incorrect').length;
    const scorePercent = flashcards.length > 0 ? Math.round((correctCount / flashcards.length) * 100) : 0;

    return (
      <div className="min-h-screen bg-[#F7FAFE] flex flex-col items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md bg-white border border-[#E2EAF4] rounded-3xl p-8 shadow-xl text-center">
          <div className="w-16 h-16 mx-auto mb-5 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center border border-emerald-200">
            <CheckCircleIcon className="w-10 h-10" />
          </div>

          <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-primary-50 text-primary-700 border border-primary-200 mb-2">
            Đã hoàn thành lượt ôn tập
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mb-2">
            Tổng kết kết quả ghi nhớ
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mb-6 leading-relaxed">
            Hệ thống đã lưu lại độ chính xác và thời gian phản hồi để thuật toán sắp xếp lần ôn tập tối ưu tiếp theo.
          </p>

          <div className="grid grid-cols-3 gap-3 mb-8">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5">
              <div className="text-2xl font-black text-emerald-700">{correctCount}</div>
              <div className="text-xs font-bold text-emerald-800 mt-0.5">Đã nhớ tốt</div>
            </div>
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5">
              <div className="text-2xl font-black text-rose-700">{incorrectCount}</div>
              <div className="text-xs font-bold text-rose-800 mt-0.5">Cần xem lại</div>
            </div>
            <div className="bg-primary-50 border border-primary-200 rounded-2xl p-3.5">
              <div className="text-2xl font-black text-primary-700">{scorePercent}%</div>
              <div className="text-xs font-bold text-primary-800 mt-0.5">Tỷ lệ nhớ</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleRestart}
              className="flex-1 btn-secondary text-xs"
            >
              <ArrowUturnLeftIcon className="w-4 h-4 mr-1" />
              Ôn lại bộ thẻ
            </button>
            <button
              onClick={handleFinish}
              className="flex-1 btn-primary text-xs"
            >
              <CheckIcon className="w-4 h-4 mr-1" />
              Lưu & Quay lại
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentCard = flashcards[currentIndex];
  const progressPercent = Math.round(((currentIndex + 1) / flashcards.length) * 100);

  return (
    <div className="min-h-screen bg-[#F7FAFE] flex flex-col justify-between p-4 sm:p-6 font-sans">
      {/* Top Bar Navigation */}
      <header className="max-w-2xl w-full mx-auto flex items-center justify-between pb-4 border-b border-[#E2EAF4]">
        <div className="flex items-center gap-3">
          <button
            onClick={() => topicId ? navigate(`/topics/${topicId}`) : navigate('/topics')}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white border border-[#E2EAF4] transition-colors"
            title="Thoát ôn tập"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-sm font-bold text-slate-900">Ôn tập thẻ ghi nhớ (Flashcard)</h1>
            <p className="text-xs text-slate-400">Thẻ {currentIndex + 1} trên tổng số {flashcards.length}</p>
          </div>
        </div>

        {/* Progress pill */}
        <div className="flex items-center gap-2">
          <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary-600 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-xs font-bold text-slate-700">{progressPercent}%</span>
        </div>
      </header>

      {/* Main Flashcard Viewport */}
      <main className="max-w-2xl w-full mx-auto my-auto py-8">
        <div style={{ perspective: '1200px' }}>
          <motion.div
            onClick={handleFlipCard}
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative min-h-[320px] sm:min-h-[360px] w-full rounded-3xl cursor-pointer select-none"
          >
            {/* Front of card */}
            <div
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
              className="absolute inset-0 rounded-3xl bg-white border border-[#E2EAF4] shadow-xl hover:border-primary-300 hover:shadow-2xl transition-shadow p-8 sm:p-10 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-primary-50 text-primary-700 border border-primary-200">
                    Thuật ngữ / Câu hỏi
                  </span>
                  <span className="text-xs text-slate-400 font-medium">Nhấn chuột để lật thẻ</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-relaxed text-center py-8">
                  {currentCard?.question}
                </h3>
              </div>

              <div className="text-center text-xs text-slate-400 pt-4 border-t border-slate-100 flex items-center justify-center gap-1.5 font-medium">
                <ArrowPathIcon className="w-4 h-4 text-primary-500" />
                <span>Nhấn để xem câu trả lời / giải thích chi tiết</span>
              </div>
            </div>

            {/* Back of card (counter-rotated 180deg so text is never mirrored) */}
            <div
              style={{
                transform: 'rotateY(180deg)',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
              className="absolute inset-0 rounded-3xl bg-gradient-to-b from-primary-50/40 via-white to-white border border-primary-200 shadow-xl p-8 sm:p-10 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Đáp án &amp; Giải nghĩa
                  </span>
                  <span className="text-xs text-slate-400 font-medium">Nhấn để lật lại</span>
                </div>
                <p className="text-base sm:text-lg text-slate-800 leading-relaxed py-4 font-medium text-left">
                  {currentCard?.answer}
                </p>
              </div>

              <div className="text-center text-xs text-slate-500 pt-4 border-t border-slate-100 font-medium">
                Chọn đánh giá mức độ nhớ bên dưới để chuyển sang thẻ tiếp theo
              </div>
            </div>
          </motion.div>
        </div>

        {/* Rating Controls (Unlocked only after flipping the card) */}
        <div className="mt-8 flex flex-col items-center gap-3">
          {!hasFlipped && (
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <ArrowPathIcon className="w-4 h-4 text-primary-600" />
              <span>Hãy nhấn vào thẻ để lật xem đáp án trước khi đánh giá và chuyển thẻ</span>
            </p>
          )}

          <div className="flex items-center justify-center gap-3 w-full sm:w-auto">
            {!hasFlipped && (
              <button
                type="button"
                onClick={handleFlipCard}
                className="flex-1 sm:flex-initial px-5 py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs sm:text-sm transition-all hover:-translate-y-0.5 cursor-pointer shadow-md shadow-primary-600/20 inline-flex items-center justify-center gap-1.5"
              >
                <ArrowPathIcon className="w-4 h-4" />
                <span>Lật thẻ xem đáp án</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => recordAnswer('incorrect')}
              disabled={!hasFlipped || isSubmitting}
              className={`flex-1 sm:flex-initial px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all border ${
                hasFlipped && !isSubmitting
                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200 hover:-translate-y-0.5 cursor-pointer shadow-xs'
                  : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
              }`}
              title={!hasFlipped ? 'Vui lòng lật thẻ xem đáp án trước' : 'Đánh dấu chưa nhớ và chuyển thẻ'}
            >
              ✕ Chưa nhớ
            </button>
            <button
              type="button"
              onClick={() => recordAnswer('correct')}
              disabled={!hasFlipped || isSubmitting}
              className={`flex-1 sm:flex-initial px-6 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all ${
                hasFlipped && !isSubmitting
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white hover:-translate-y-0.5 cursor-pointer shadow-md shadow-emerald-600/25'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed opacity-70'
              }`}
              title={!hasFlipped ? 'Vui lòng lật thẻ xem đáp án trước' : 'Đánh dấu đã nhớ tốt và chuyển thẻ'}
            >
              ✓ Đã nhớ tốt
            </button>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-slate-400 py-2">
        Hệ thống cá nhân hóa lộ trình học tập Cơ sở dữ liệu • Flashcard Mode
      </footer>
    </div>
  );
}
