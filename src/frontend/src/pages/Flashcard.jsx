import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { quizApi } from '../api/quizApi';
import { learningApi } from '../api/learningApi';
import { recommendationApi } from '../api/recommendationApi';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  XMarkIcon, 
  ChevronLeftIcon, 
  ChevronRightIcon, 
  ArrowPathIcon,
  CheckIcon,
  CheckCircleIcon,
  ArrowUturnLeftIcon,
  AcademicCapIcon
} from '@heroicons/react/24/outline';

export default function Flashcard() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const [flashcards, setFlashcards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [session, setSession] = useState(null);
  const [topicId, setTopicId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFinished, setIsFinished] = useState(false);

  // Statistics & Interaction Logging
  const [sessionResults, setSessionResults] = useState({}); // { [flashcardId]: { result, responseTimeMs } }
  const [cardStartTime, setCardStartTime] = useState(Date.now());
  const loggedCardsRef = useRef(new Set()); // track logged flashcard ids in current round

  useEffect(() => {
    const fetchData = async () => {
      try {
        const item = await learningApi.getLearningItem(itemId);
        recommendationApi.trackItemClick(itemId).catch(() => {});
        setTopicId(item.topic_id);
        const cards = await quizApi.getFlashcards(itemId);
        setFlashcards(cards);
        const sess = await learningApi.startSession(itemId);
        setSession(sess);
        setCardStartTime(Date.now());
      } catch (err) {
        console.error("Error fetching flashcards", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [itemId]);

  // Reset timer on card change
  useEffect(() => {
    setCardStartTime(Date.now());
    setIsFlipped(false);
  }, [currentIndex]);

  const handleFinish = async () => {
    if (session) {
      try {
        await learningApi.endSession(session.id);
      } catch (err) {
        console.error("Error ending session", err);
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
    setIsFinished(false);
    setSessionResults({});
    loggedCardsRef.current = new Set();
    setCardStartTime(Date.now());
  };

  const recordAnswer = async (result) => {
    const currentCard = flashcards[currentIndex];
    if (!currentCard) return;

    const responseTimeMs = Math.max(100, Date.now() - cardStartTime);

    // Save to state for session summary
    setSessionResults(prev => ({
      ...prev,
      [currentCard.id]: { result, responseTimeMs }
    }));
    loggedCardsRef.current.add(currentCard.id);

    // Call Backend API to log interaction into flashcard_logs
    try {
      await quizApi.logFlashcard(currentCard.id, result, responseTimeMs);
    } catch (err) {
      console.error("Failed to log flashcard interaction:", err);
    }

    // Move to next card or finish deck
    if (currentIndex < flashcards.length - 1) {
      setIsFlipped(false);
      setTimeout(() => {
        setCurrentIndex(c => c + 1);
      }, 150);
    } else {
      setIsFinished(true);
    }
  };

  const nextCard = () => {
    const currentCard = flashcards[currentIndex];
    // If user skipped without rating, log as skipped
    if (currentCard && !loggedCardsRef.current.has(currentCard.id)) {
      const responseTimeMs = Math.max(100, Date.now() - cardStartTime);
      quizApi.logFlashcard(currentCard.id, 'skipped', responseTimeMs).catch(() => {});
      loggedCardsRef.current.add(currentCard.id);
    }

    if (currentIndex < flashcards.length - 1) {
      setIsFlipped(false);
      setTimeout(() => setCurrentIndex(c => c + 1), 150);
    } else {
      setIsFinished(true);
    }
  };

  const prevCard = () => {
    if (currentIndex > 0) {
      setIsFlipped(false);
      setTimeout(() => setCurrentIndex(c => c - 1), 150);
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-950 text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-500"></div>
          <p className="text-gray-400 text-sm">Đang tải flashcards...</p>
        </div>
      </div>
    );
  }

  if (!flashcards.length) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-gray-950 text-white p-4">
        <p className="text-xl mb-4 text-gray-300">Không có thẻ nào trong bộ này</p>
        <button onClick={() => navigate(-1)} className="px-5 py-2.5 bg-gray-800 hover:bg-gray-700 rounded-xl text-sm font-medium">
          Quay lại
        </button>
      </div>
    );
  }

  // Summary Screen when completed
  if (isFinished) {
    const correctCount = Object.values(sessionResults).filter(r => r.result === 'correct').length;
    const incorrectCount = Object.values(sessionResults).filter(r => r.result === 'incorrect').length;
    const scorePercent = flashcards.length > 0 ? Math.round((correctCount / flashcards.length) * 100) : 0;

    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-lg bg-gray-900 border border-gray-800 rounded-3xl p-8 sm:p-10 shadow-2xl text-center">
          <div className="w-20 h-20 mx-auto mb-6 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center border-2 border-emerald-500/20">
            <CheckCircleIcon className="w-12 h-12" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-2">
            Hoàn thành bộ Flashcard!
          </h2>
          <p className="text-gray-400 text-sm mb-8">
            Hệ thống đã ghi nhận đầy đủ kết quả ghi nhớ và thời gian phản hồi của bạn.
          </p>

          <div className="grid grid-cols-3 gap-3 mb-8">
            <div className="bg-gray-800/60 border border-gray-700/50 rounded-2xl p-4">
              <div className="text-2xl font-bold text-emerald-400">{correctCount}</div>
              <div className="text-xs text-gray-400 mt-1">Đã nhớ</div>
            </div>
            <div className="bg-gray-800/60 border border-gray-700/50 rounded-2xl p-4">
              <div className="text-2xl font-bold text-rose-400">{incorrectCount}</div>
              <div className="text-xs text-gray-400 mt-1">Chưa nhớ</div>
            </div>
            <div className="bg-gray-800/60 border border-gray-700/50 rounded-2xl p-4">
              <div className="text-2xl font-bold text-blue-400">{scorePercent}%</div>
              <div className="text-xs text-gray-400 mt-1">Tỷ lệ nhớ</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleRestart}
              className="flex-1 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-white font-medium text-sm transition-colors border border-gray-700"
            >
              <ArrowUturnLeftIcon className="w-4 h-4" />
              Ôn lại từ đầu
            </button>
            <button
              onClick={handleFinish}
              className="flex-1 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-medium text-sm shadow-lg shadow-primary-600/30 transition-colors"
            >
              <CheckIcon className="w-4 h-4" />
              Lưu & Thoát
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentCard = flashcards[currentIndex];

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-4">
      {/* Close button */}
      <button 
        onClick={handleFinish} 
        className="absolute top-6 right-6 text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-800 transition-colors"
        title="Thoát phiên học"
      >
        <XMarkIcon className="h-7 w-7" />
      </button>

      <div className="w-full max-w-2xl">
        {/* Top Info */}
        <div className="text-gray-400 text-sm font-medium mb-3 flex justify-between items-center px-1">
          <div className="flex items-center gap-2">
            <AcademicCapIcon className="w-5 h-5 text-primary-400" />
            <span>Học Flashcards</span>
          </div>
          <span className="font-semibold text-gray-300">
            {currentIndex + 1} / {flashcards.length}
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-gray-800 h-2 rounded-full mb-8 overflow-hidden">
          <div
            className="bg-primary-500 h-full rounded-full transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / flashcards.length) * 100}%` }}
          />
        </div>

        {/* Card Component */}
        <div className="relative w-full aspect-[4/3] perspective-1000 mb-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex + (isFlipped ? '-back' : '-front')}
              initial={{ rotateX: isFlipped ? -90 : 90, opacity: 0 }}
              animate={{ rotateX: 0, opacity: 1 }}
              exit={{ rotateX: isFlipped ? 90 : -90, opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setIsFlipped(!isFlipped)}
              className="absolute inset-0 w-full h-full bg-white rounded-3xl shadow-2xl cursor-pointer flex flex-col items-center justify-center p-8 sm:p-12 text-center select-none border border-gray-100"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Badge side */}
              <div className="absolute top-6 left-6">
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                  isFlipped ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                }`}>
                  {isFlipped ? 'Câu trả lời / Giải nghĩa' : 'Thuật ngữ / Câu hỏi'}
                </span>
              </div>

              {/* Flip icon */}
              <button 
                onClick={(e) => { e.stopPropagation(); setIsFlipped(!isFlipped); }}
                className="absolute top-6 right-6 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                title="Lật thẻ"
              >
                <ArrowPathIcon className="h-5 w-5" />
              </button>

              {/* Content */}
              <div className="my-auto max-w-xl">
                <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-800 leading-snug">
                  {isFlipped ? currentCard.answer : currentCard.question}
                </h2>
              </div>

              <p className="text-gray-400 text-xs sm:text-sm font-medium mt-auto pt-4 flex items-center gap-1.5">
                <ArrowPathIcon className="w-3.5 h-3.5" />
                <span>Nhấp chuột vào thẻ để lật {isFlipped ? 'lại câu hỏi' : 'xem đáp án'}</span>
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Action Controls & Memory Rating Buttons */}
        <div className="space-y-4">
          {/* Rating Buttons: Hiện khi học viên lật thẻ */}
          {isFlipped ? (
            <div className="grid grid-cols-2 gap-4 animate-fade-in">
              <button
                onClick={() => recordAnswer('incorrect')}
                className="flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-rose-600/90 hover:bg-rose-600 text-white font-semibold text-sm sm:text-base shadow-lg shadow-rose-600/20 active:scale-98 transition-all"
              >
                <XMarkIcon className="w-5 h-5 stroke-[2.5]" />
                <span>Chưa nhớ (Cần ôn lại)</span>
              </button>

              <button
                onClick={() => recordAnswer('correct')}
                className="flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-emerald-600/90 hover:bg-emerald-600 text-white font-semibold text-sm sm:text-base shadow-lg shadow-emerald-600/20 active:scale-98 transition-all"
              >
                <CheckIcon className="w-5 h-5 stroke-[2.5]" />
                <span>Đã nhớ (Thuộc bài)</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center">
              <button
                onClick={() => setIsFlipped(true)}
                className="w-full sm:w-auto px-10 py-3.5 rounded-2xl bg-primary-600 hover:bg-primary-500 text-white font-semibold text-base shadow-lg shadow-primary-600/25 active:scale-98 transition-all flex items-center justify-center gap-2"
              >
                <ArrowPathIcon className="w-5 h-5" />
                <span>Lật thẻ xem đáp án</span>
              </button>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="flex items-center justify-between px-2 pt-2">
            <button
              onClick={prevCard}
              disabled={currentIndex === 0}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 border border-gray-800 text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-800 transition-colors text-sm"
            >
              <ChevronLeftIcon className="h-4 w-4" />
              <span>Thẻ trước</span>
            </button>

            <button
              onClick={nextCard}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 border border-gray-800 text-gray-300 hover:bg-gray-800 transition-colors text-sm"
            >
              <span>{currentIndex === flashcards.length - 1 ? 'Kết thúc' : 'Bỏ qua / Thẻ tiếp'}</span>
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
