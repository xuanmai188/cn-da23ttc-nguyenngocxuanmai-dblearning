import { useEffect, useState } from 'react';
import { communityApi } from '../../api/communityApi';
import {
  ShieldExclamationIcon,
  EyeSlashIcon,
  CheckCircleIcon,
  FlagIcon,
} from '@heroicons/react/24/outline';

const TARGET_LABEL = {
  forum_post: 'Bài viết diễn đàn',
  forum_comment: 'Bình luận diễn đàn',
  group_message: 'Tin nhắn nhóm học',
};

const STATUS_BADGE = {
  pending: { label: 'Chờ kiểm duyệt', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  resolved_hidden: { label: 'Đã ẩn nội dung', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  dismissed: { label: 'Đã bỏ qua', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export default function CommunityModeration() {
  const [reports, setReports] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const fetchReports = async (st = statusFilter) => {
    setLoading(true);
    try {
      const data = await communityApi.adminGetReports(st === 'all' ? '' : st);
      setReports(data || []);
    } catch (err) {
      console.error('Lỗi tải danh sách báo cáo vi phạm:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports(statusFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleReview = async (reportId, action) => {
    try {
      await communityApi.adminReviewReport(reportId, {
        action,
        review_note: action === 'hide' ? 'Đã ẩn nội dung vi phạm/spam' : 'Nội dung không vi phạm quy định',
      });
      setNotice(action === 'hide' ? 'Đã ẩn nội dung vi phạm thành công.' : 'Đã đánh dấu bỏ qua báo cáo.');
      setTimeout(() => setNotice(''), 3000);
      fetchReports(statusFilter);
    } catch (err) {
      console.error('Lỗi xử lý báo cáo:', err);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldExclamationIcon className="w-7 h-7 text-primary-600" />
            Kiểm duyệt Nội dung Cộng đồng
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Tiếp nhận báo cáo vi phạm, xử lý spam trên diễn đàn và nhóm học tập sinh viên
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-white border border-[#E2EAF4] shadow-xs self-start">
          {[
            { key: 'pending', label: 'Chờ xử lý' },
            { key: 'resolved_hidden', label: 'Đã ẩn' },
            { key: 'dismissed', label: 'Đã bỏ qua' },
            { key: 'all', label: 'Tất cả' },
          ].map((opt) => (
            <button
              key={opt.key}
              onClick={() => setStatusFilter(opt.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                statusFilter === opt.key ? 'bg-primary-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="card-modern p-10 text-center text-sm text-slate-500">Đang tải danh sách báo cáo...</div>
      ) : reports.length > 0 ? (
        <div className="space-y-4">
          {reports.map((r) => {
            const st = STATUS_BADGE[r.status] || STATUS_BADGE.pending;
            return (
              <div key={r.id} className="card-modern p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 border border-primary-100">
                      {TARGET_LABEL[r.target_type] || r.target_type} #{r.target_id}
                    </span>
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(r.created_at).toLocaleString('vi-VN')}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-sm text-slate-700">
                  <p className="text-xs font-bold text-slate-500 mb-1">
                    Nội dung bị báo cáo (tác giả: {r.target_author}):
                  </p>
                  <p className="italic">&ldquo;{r.target_preview}&rdquo;</p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <p className="text-xs text-slate-600">
                    <FlagIcon className="w-4 h-4 inline mr-1 text-rose-500" />
                    <strong>Người báo cáo ({r.reporter_name}):</strong> {r.reason}
                  </p>

                  {r.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleReview(r.id, 'hide')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                      >
                        <EyeSlashIcon className="w-4 h-4" /> Ẩn nội dung vi phạm
                      </button>
                      <button
                        onClick={() => handleReview(r.id, 'dismiss')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                      >
                        <CheckCircleIcon className="w-4 h-4" /> Bỏ qua
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card-modern p-12 text-center">
          <CheckCircleIcon className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-800">Không có báo cáo vi phạm nào trong mục này.</p>
          <p className="text-xs text-slate-400 mt-1">Cộng đồng học tập hiện đang hoạt động lành mạnh.</p>
        </div>
      )}
    </div>
  );
}
