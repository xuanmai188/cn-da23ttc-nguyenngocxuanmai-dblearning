import { useEffect, useState, useMemo } from 'react';
import { learningApi } from '../api/learningApi';
import { recommendationApi } from '../api/recommendationApi';
import { useParams, useNavigate, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';
import { 
  ArrowLeftIcon, 
  BookOpenIcon, 
  ClockIcon, 
  DocumentArrowDownIcon,
  ListBulletIcon,
  ArrowRightIcon,
  AcademicCapIcon,
  PlayCircleIcon,
  ArrowTopRightOnSquareIcon
} from '@heroicons/react/24/outline';
import { CheckCircleIcon as CheckCircleSolid } from '@heroicons/react/24/solid';
import { Breadcrumbs } from '../components/common/UIComponents';
import { getYoutubeEmbedUrl } from '../utils/youtube';

const LESSON_SANITIZE_SCHEMA = {
  ...defaultSchema,
  tagNames: Array.from(new Set([...(defaultSchema.tagNames || []), 'details', 'summary'])),
  attributes: {
    ...(defaultSchema.attributes || {}),
    '*': Array.from(new Set([...(defaultSchema.attributes?.['*'] || []), 'className'])),
  },
};

function normalizeLessonMarkdown(raw) {
  if (!raw) return '';
  // Chuẩn hóa khối <details>...</details> có chứa HTML thụt lề 4 khoảng trắng sau dòng trống
  // để CommonMark không hiểu nhầm các thẻ HTML là khối mã nguồn (<pre><code>).
  return raw.replace(/<details[\s\S]*?<\/details>/gi, (block) =>
    block
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .join('\n')
  );
}

export default function LearningItem() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isCompleting, setIsCompleting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);

  useEffect(() => {
    setIsDone(false);
    setAlreadyCompleted(false);
    setIsCompleting(false);
    const fetchItem = async () => {
      try {
        const data = await learningApi.getLearningItem(itemId);
        if (data) {
          if (data.content_type === 'quiz') {
            navigate('/quiz/' + data.id, { replace: true });
            return;
          }
          if (data.content_type === 'flashcard_set') {
            navigate('/flashcard/' + data.id, { replace: true });
            return;
          }
        }
        setItem(data);
        recommendationApi.trackItemClick(itemId).catch(() => {});
        const sess = await learningApi.startSession(itemId);
        setSession(sess);
        if (sess?.status === 'completed') {
          setIsDone(true);
          setAlreadyCompleted(true);
        }
      } catch (err) {
        console.error("Lỗi khi tải bài học:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
  }, [itemId, navigate]);

  // Compute YouTube embed URL if lesson has video_url
  const youtubeEmbedUrl = useMemo(
    () => getYoutubeEmbedUrl(item?.video_url),
    [item?.video_url]
  );

  const normalizedContentBody = useMemo(
    () => normalizeLessonMarkdown(item?.content_body),
    [item?.content_body]
  );

  // Extract table of contents from markdown headings
  const toc = useMemo(() => {
    if (!item?.content_body) return [];
    const lines = item.content_body.split('\n');
    const headings = [];
    lines.forEach((line) => {
      const match = line.match(/^(#{1,3})\s+(.+)$/);
      if (match) {
        headings.push({
          level: match[1].length,
          text: match[2].trim().replace(/\*|_|`/g, ''),
        });
      }
    });
    return headings;
  }, [item?.content_body]);

  const handleFinish = async () => {
    if (isCompleting) return;
    setIsCompleting(true);
    try {
      if (session) {
        await learningApi.endSession(session.id);
      }
      setIsDone(true);
      setTimeout(() => {
        if (item?.topic_id) {
          navigate('/topics/' + item.topic_id);
        } else {
          navigate('/topics');
        }
      }, 1200);
    } catch (err) {
      console.error(err);
      setIsCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-12 text-center text-slate-500 font-sans">
        <div className="w-10 h-10 border-3 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-3" />
        <p className="font-semibold text-slate-700">Đang tải nội dung bài học lý thuyết...</p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="pt-16 max-w-md mx-auto text-center p-6 font-sans">
        <div className="card-modern p-8 text-center">
          <BookOpenIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 mb-2">Không tìm thấy bài học</h2>
          <p className="text-slate-500 mb-6 text-sm">Học liệu này không tồn tại hoặc đã được chuyển sang chủ đề khác.</p>
          <button
            onClick={() => navigate('/topics')}
            className="btn-primary w-full"
          >
            Quay lại danh sách chủ đề
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 font-sans">
      {/* Breadcrumbs */}
      <Breadcrumbs
        items={[
          { label: 'Bảng điều khiển', href: '/dashboard' },
          { label: 'Chủ đề', href: '/topics' },
          { label: item.topic?.name || 'Chi tiết chủ đề', href: item.topic_id ? `/topics/${item.topic_id}` : '/topics' },
          { label: item.title },
        ]}
      />

      {/* Main 3-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Table of Contents & Navigation (Desktop 3 cols) */}
        <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-4 order-2 lg:order-1">
          <div className="card-modern p-5 bg-white">
            <div className="flex items-center gap-2 pb-3 mb-3 border-b border-slate-100 text-slate-900 font-bold text-sm">
              <ListBulletIcon className="w-4 h-4 text-primary-600" />
              <span>Mục lục bài học</span>
            </div>

            {toc.length > 0 ? (
              <nav className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {toc.map((heading, i) => (
                  <div
                    key={i}
                    className={`text-xs text-slate-600 hover:text-primary-600 py-1 transition-colors leading-relaxed ${
                      heading.level === 1 ? 'font-bold text-slate-800' : heading.level === 2 ? 'pl-2.5 font-medium' : 'pl-5 text-slate-400'
                    }`}
                  >
                    • {heading.text}
                  </div>
                ))}
              </nav>
            ) : (
              <p className="text-xs text-slate-400 italic">
                Bài học gồm toàn bộ lý thuyết và ví dụ thực hành liền mạch bên dưới.
              </p>
            )}

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Trạng thái phiên học:</span>
              {isDone ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircleSolid className="w-3.5 h-3.5 text-emerald-600" />
                  Đã hoàn thành
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-semibold text-primary-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-500 animate-pulse" />
                  Đang học
                </span>
              )}
            </div>
          </div>

          <Link
            to={item.topic_id ? `/topics/${item.topic_id}` : '/topics'}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-primary-600 p-2 transition-colors"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span>Quay lại chủ đề học tập</span>
          </Link>
        </aside>

        {/* Middle Column: Lesson Content (Desktop 6 cols) */}
        <div className="lg:col-span-6 space-y-6 order-1 lg:order-2">
          <article className="card-modern p-6 sm:p-10 bg-white shadow-xs">
            {/* Header info */}
            <div className="pb-6 mb-6 border-b border-slate-100">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-50 text-primary-700 border border-primary-100">
                  <BookOpenIcon className="w-3.5 h-3.5" /> Bài học lý thuyết
                </span>
                {youtubeEmbedUrl && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                    <PlayCircleIcon className="w-3.5 h-3.5" /> Có video hướng dẫn
                  </span>
                )}
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                  item.difficulty === 'advanced'
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : item.difficulty === 'intermediate'
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}>
                  {item.difficulty === 'advanced' ? 'Nâng cao' : item.difficulty === 'intermediate' ? 'Trung cấp' : 'Cơ bản'}
                </span>
                <span className="text-xs text-slate-400 font-medium flex items-center gap-1 ml-auto">
                  <ClockIcon className="w-3.5 h-3.5" />
                  Ước tính: ~{item.estimated_minutes || 15} phút
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
                {item.title}
              </h1>
              {item.description && (
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                  {item.description}
                </p>
              )}
            </div>

            {/* Embedded YouTube Instructional Video */}
            {youtubeEmbedUrl && (
              <div className="mb-8 rounded-2xl overflow-hidden border border-primary-200/80 bg-primary-50/40 shadow-xs">
                <div className="px-4 py-3 bg-primary-50/90 border-b border-primary-100 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-primary-600 text-white flex items-center justify-center shrink-0">
                      <PlayCircleIcon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-slate-900 leading-tight">
                        Video hướng dẫn bài học
                      </h2>
                      <p className="text-xs text-slate-500 truncate">
                        Xem trực tiếp bài giảng tiếng Việt minh họa cho nội dung bên dưới
                      </p>
                    </div>
                  </div>
                  <a
                    href={item.video_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:text-primary-800 bg-white px-2.5 py-1.5 rounded-lg border border-primary-200 hover:border-primary-300 transition-colors shrink-0"
                  >
                    <span>Mở trên YouTube</span>
                    <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="aspect-video w-full bg-slate-900">
                  <iframe
                    src={youtubeEmbedUrl}
                    title={`Video hướng dẫn: ${item.title}`}
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              </div>
            )}

            {/* Markdown Content */}
            <div className="prose prose-slate prose-headings:font-bold prose-headings:text-slate-900 prose-p:leading-relaxed prose-p:text-slate-700 prose-code:text-primary-700 prose-code:bg-primary-50/80 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:font-mono prose-code:before:content-none prose-code:after:content-none prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-table:border prose-table:border-slate-200 prose-th:bg-slate-50 prose-th:p-2.5 prose-td:p-2.5 [&_details]:rounded-2xl [&_details]:border [&_details]:border-slate-200 [&_details]:bg-slate-50/90 [&_details]:p-4 [&_details]:my-5 [&_summary]:font-bold [&_summary]:text-slate-800 [&_summary]:cursor-pointer [&_summary]:select-none max-w-none text-sm sm:text-base">
              {normalizedContentBody ? (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeRaw, [rehypeSanitize, LESSON_SANITIZE_SCHEMA]]}
                >
                  {normalizedContentBody}
                </ReactMarkdown>
              ) : (
                <div className="py-12 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <p>Nội dung bài học đang được hoàn thiện.</p>
                </div>
              )}
            </div>

            {/* Attached Reference File */}
            {item.content_url && (
              <div className="mt-8 p-5 rounded-2xl bg-primary-50/70 border border-primary-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white text-primary-600 flex items-center justify-center shrink-0 border border-primary-200 shadow-xs">
                    <DocumentArrowDownIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Tài liệu tham khảo đính kèm</h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Xem hoặc tải tài liệu gốc môn Cơ sở dữ liệu để tìm hiểu chi tiết hơn.
                    </p>
                  </div>
                </div>
                <a
                  href={"http://localhost:8000" + item.content_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary text-xs shrink-0 w-full sm:w-auto"
                >
                  Mở tài liệu PDF
                </a>
              </div>
            )}
          </article>
        </div>

        {/* Right Column: Progress & Completion Action (Desktop 3 cols) */}
        <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-4 order-3">
          <div className="card-modern p-5 bg-white space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AcademicCapIcon className="w-4 h-4 text-primary-600" />
              <span>Tiến độ học tập</span>
            </h3>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between font-semibold">
                <span className="text-slate-500">Trạng thái:</span>
                <span className={isDone ? 'text-emerald-700' : 'text-primary-700'}>
                  {isDone ? 'Đã hoàn thành' : 'Đang nghiên cứu'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Mức độ:</span>
                <span className="font-semibold text-slate-800">
                  {item.difficulty === 'advanced'
                    ? 'Nâng cao'
                    : item.difficulty === 'intermediate'
                    ? 'Trung cấp'
                    : 'Cơ bản'}
                </span>
              </div>
            </div>

            <button
              onClick={handleFinish}
              disabled={isCompleting || isDone}
              className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md ${
                isDone
                  ? 'bg-emerald-600 text-white cursor-default shadow-emerald-600/20'
                  : 'bg-primary-600 hover:bg-primary-700 text-white shadow-primary-600/20 hover:-translate-y-0.5'
              }`}
            >
              {isDone ? (
                <>
                  <CheckCircleSolid className="w-5 h-5 text-white" />
                  <span>{alreadyCompleted ? 'Bạn đã hoàn thành bài này' : 'Đã ghi nhận hoàn thành!'}</span>
                </>
              ) : isCompleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Đang lưu tiến độ...</span>
                </>
              ) : (
                <>
                  <span>Đánh dấu hoàn thành</span>
                  <ArrowRightIcon className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
