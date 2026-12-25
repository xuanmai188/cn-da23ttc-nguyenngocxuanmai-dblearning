import { useEffect, useState } from 'react';
import { learningApi } from '../api/learningApi';
import { recommendationApi } from '../api/recommendationApi';
import { useParams, Link } from 'react-router-dom';
import { 
  DocumentTextIcon, 
  QuestionMarkCircleIcon, 
  RectangleStackIcon, 
  ArrowLeftIcon,
  ArrowRightIcon,
  ClockIcon,
  AcademicCapIcon,
  LockClosedIcon
} from '@heroicons/react/24/outline';
import { CheckCircleIcon } from '@heroicons/react/24/solid';
import { Breadcrumbs } from '../components/common/UIComponents';

export default function TopicDetail() {
  const { topicId } = useParams();
  const [topic, setTopic] = useState(null);
  const [completedItems, setCompletedItems] = useState([]);
  const [topicMastery, setTopicMastery] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTopic = async () => {
      setLoading(true);
      try {
        const [data, comp, detail] = await Promise.all([
          learningApi.getTopicDetails(topicId),
          learningApi.getCompletedItems().catch(() => []),
          recommendationApi.getProfileDetail().catch(() => null),
        ]);
        setTopic(data);
        setCompletedItems(comp || []);
        const masteries = detail?.topic_masteries || [];
        const matched = masteries.find((m) => Number(m.topic_id) === Number(topicId)) || null;
        setTopicMastery(matched);
      } catch (err) {
        console.error("Lỗi khi tải chi tiết chủ đề:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTopic();
  }, [topicId]);

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto animate-pulse font-sans">
        <div className="h-4 bg-slate-200 rounded w-48"></div>
        <div className="h-40 bg-slate-200/80 rounded-3xl"></div>
        <div className="space-y-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-28 bg-slate-200/80 rounded-2xl"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="max-w-md mx-auto text-center py-16 font-sans">
        <div className="card-modern p-8">
          <AcademicCapIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 mb-2">Không tìm thấy chủ đề</h2>
          <p className="text-sm text-slate-500 mb-6">Chủ đề này không tồn tại hoặc đã bị tạm ẩn.</p>
          <Link to="/topics" className="btn-primary">
            Quay lại danh sách chủ đề
          </Link>
        </div>
      </div>
    );
  }

  const getItemBadge = (type) => {
    if (type === 'document') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-50 text-primary-700 border border-primary-200">
          <DocumentTextIcon className="w-3.5 h-3.5" /> Lý thuyết
        </span>
      );
    }
    if (type === 'quiz') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <QuestionMarkCircleIcon className="w-3.5 h-3.5" /> Bài kiểm tra
        </span>
      );
    }
    if (type === 'flashcard_set') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">
          <RectangleStackIcon className="w-3.5 h-3.5" /> Thẻ ghi nhớ
        </span>
      );
    }
    return null;
  };

  const getUrl = (item) => {
    if (item.content_type === 'quiz') return `/quiz/${item.id}`;
    if (item.content_type === 'flashcard_set') return `/flashcard/${item.id}`;
    return `/learning/${item.id}`;
  };

  const items = topic.items || [];
  const completedCount = items.filter(i => completedItems.includes(i.id)).length;
  const percent = items.length > 0 ? Number(((completedCount / items.length) * 100).toFixed(1)) : 0;
  const missingPrereqs = topicMastery?.missing_prerequisite_details || [];
  const hasUnmetPrereq = Boolean(topicMastery && !topicMastery.prerequisites_met && missingPrereqs.length > 0);
  const firstMissingPrereq = missingPrereqs[0] || null;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16 font-sans">
      {/* Breadcrumb Navigation */}
      <Breadcrumbs
        items={[
          { label: 'Bảng điều khiển', href: '/dashboard' },
          { label: 'Chủ đề học tập', href: '/topics' },
          { label: topic.name },
        ]}
      />

      {/* Topic Overview Card */}
      <div className="card-modern p-6 sm:p-8 bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-bold mb-2.5 border border-primary-100">
              <AcademicCapIcon className="w-3.5 h-3.5" />
              Chủ đề môn học
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {topic.name}
            </h1>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed max-w-2xl">
              {topic.description || 'Chủ đề cung cấp các khái niệm trọng tâm, bài học lý thuyết và bài kiểm tra thực hành.'}
            </p>
          </div>

          <div className="sm:text-right shrink-0">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Hoàn thành</span>
            <span className="text-2xl font-black text-slate-900">
              {completedCount}/{items.length}
            </span>
            <div className="w-28 h-2 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
              <div 
                className="h-full bg-primary-600 rounded-full transition-all duration-500" 
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Prerequisite Guidance Banner (Synchronized with /my-path) */}
      {hasUnmetPrereq && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <LockClosedIcon className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h2 className="text-sm sm:text-base font-bold text-amber-950">
                Chủ đề này có điều kiện kiến thức tiên quyết chưa hoàn thành
              </h2>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                Bạn vẫn có thể học các bài lý thuyết nền tảng bên dưới. Riêng các bài <strong>Nâng cao</strong> và <strong>Bài kiểm tra Quiz</strong> sẽ tự động mở khóa sau khi hoàn thành chủ đề tiên quyết:
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 pl-0 sm:pl-12">
            {missingPrereqs.map((pr) => (
              <div
                key={pr.topic_id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white border border-amber-200 rounded-xl p-3.5"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900">{pr.topic_name}</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {pr.completed_items}/{pr.total_items} bài • Thành thạo {pr.mastery_percent}%
                    </span>
                  </div>
                  {pr.requirement_hint && (
                    <p className="text-xs text-slate-600 mt-1">{pr.requirement_hint}</p>
                  )}
                </div>
                <Link
                  to={`/topics/${pr.topic_id}`}
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-primary-600 hover:bg-primary-700 text-white shadow-xs transition-colors"
                >
                  <span>Học ngay: {pr.topic_name}</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lesson List Header */}
      <div className="flex items-center justify-between pt-2">
        <h2 className="text-lg font-bold text-slate-900">
          Danh sách nội dung học tập ({items.length} bài)
        </h2>
        <Link
          to="/topics"
          className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-primary-600 transition-colors"
        >
          <ArrowLeftIcon className="w-3.5 h-3.5 mr-1" />
          Quay lại danh sách
        </Link>
      </div>

      {/* Lessons List */}
      <div className="space-y-3.5">
        {items.map((item, index) => {
          const isDone = completedItems.includes(item.id);
          const isLocked = !isDone && hasUnmetPrereq && (item.difficulty === 'advanced' || item.content_type === 'quiz');

          return (
            <div
              key={item.id}
              className={`card-interactive p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                isDone
                  ? 'border-emerald-200/80 bg-emerald-50/20'
                  : isLocked
                  ? 'border-amber-200/80 bg-slate-50/80 opacity-95'
                  : ''
              }`}
            >
              <div className="flex items-start gap-3.5 flex-1 min-w-0">
                <span className={`w-8 h-8 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${
                  isDone 
                    ? 'bg-emerald-100 text-emerald-700' 
                    : isLocked
                    ? 'bg-amber-100 text-amber-700 border border-amber-200'
                    : 'bg-primary-50 text-primary-700 border border-primary-100'
                }`}>
                  {isDone ? (
                    <CheckCircleIcon className="w-5 h-5 text-emerald-600" />
                  ) : isLocked ? (
                    <LockClosedIcon className="w-4 h-4 text-amber-700" />
                  ) : (
                    index + 1
                  )}
                </span>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    {getItemBadge(item.content_type)}
                    {isLocked && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                        <LockClosedIcon className="w-3 h-3" /> Chưa mở khóa
                      </span>
                    )}
                    {item.video_url && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200">
                        Video hướng dẫn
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
                    <span className="text-xs text-slate-400 flex items-center gap-1 font-medium ml-auto sm:ml-0">
                      <ClockIcon className="w-3.5 h-3.5" />
                      ~{item.estimated_minutes || 15} phút
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 line-clamp-1 mt-0.5">
                    {isLocked && firstMissingPrereq
                      ? `Cần hoàn thành trước chủ đề: ${missingPrereqs.map((p) => p.topic_name).join(', ')}`
                      : item.description}
                  </p>
                </div>
              </div>

              <div className="shrink-0 self-end sm:self-center">
                {isLocked && firstMissingPrereq ? (
                  <Link
                    to={`/topics/${firstMissingPrereq.topic_id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 transition-colors"
                  >
                    <span>Học: {firstMissingPrereq.topic_name}</span>
                    <ArrowRightIcon className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <Link
                    to={getUrl(item)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      isDone
                        ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        : 'bg-primary-600 hover:bg-primary-700 text-white shadow-xs'
                    }`}
                  >
                    <span>{isDone ? 'Xem lại bài' : 'Bắt đầu học'}</span>
                    <ArrowRightIcon className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
