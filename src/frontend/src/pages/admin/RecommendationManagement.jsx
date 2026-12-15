import { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import { 
  SparklesIcon, 
  ArrowPathIcon, 
  CursorArrowRaysIcon, 
  BookOpenIcon, 
  CheckCircleIcon,
  AcademicCapIcon,
  CpuChipIcon
} from '@heroicons/react/24/outline';

export default function RecommendationManagement() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const fetchOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getRecommendationsOverview();
      setData(res.data);
    } catch (err) {
      console.error("Failed to load recommendation overview:", err);
      setError("Không thể tải thông tin thống kê gợi ý. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const handleRecalculate = async () => {
    if (!window.confirm("Bạn có chắc chắn muốn tính toán lại hồ sơ và sinh lại gợi ý cho toàn bộ học viên?")) {
      return;
    }
    setRecalculating(true);
    setMessage(null);
    try {
      const res = await adminApi.recalculateRecommendations();
      setMessage(res.data.message || "Đã tái tính toán gợi ý thành công!");
      await fetchOverview();
    } catch (err) {
      console.error("Recalculate error:", err);
      alert("Đã xảy ra lỗi khi tính toán lại gợi ý.");
    } finally {
      setRecalculating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CpuChipIcon className="h-7 w-7 text-primary-600" />
            Quản lý Gợi ý Học tập Cá nhân hóa
          </h1>
          <p className="text-slate-500 mt-1">
            Thuật toán Lọc dựa trên Nội dung (Content-Based Filtering) &amp; Độ tương đồng Cosine kết hợp TF-IDF
          </p>
        </div>
        <button
          onClick={handleRecalculate}
          disabled={recalculating}
          className={`inline-flex items-center px-5 py-2.5 rounded-xl font-semibold text-white shadow-sm transition-all ${
            recalculating
              ? 'bg-primary-300 cursor-not-allowed'
              : 'bg-primary-600 hover:bg-primary-700 shadow-primary-600/25 active:scale-[0.98]'
          }`}
        >
          <ArrowPathIcon className={`h-5 w-5 mr-2 ${recalculating ? 'animate-spin' : ''}`} />
          {recalculating ? 'Đang tính toán...' : 'Tái tạo Gợi ý Toàn Hệ thống'}
        </button>
      </div>

      {message && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center">
          <CheckCircleIcon className="h-5 w-5 text-emerald-600 mr-2 flex-shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">Tổng số Gợi ý</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <SparklesIcon className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {loading ? '...' : (data?.total_recommendations || 0)}
          </div>
          <p className="text-xs text-slate-500 mt-1">Đã lưu trong CSDL</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">Lượt Click / Học</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <CursorArrowRaysIcon className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-600">
            {loading ? '...' : (data?.clicked_recommendations || 0)}
          </div>
          <p className="text-xs text-slate-500 mt-1">Học viên đã mở học bài</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">Tỷ lệ tương tác (CTR)</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <AcademicCapIcon className="h-5 w-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-blue-600">
            {loading ? '...' : `${data?.ctr || 0}%`}
          </div>
          <p className="text-xs text-slate-500 mt-1">Click Through Rate</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">Loại Gợi ý</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <BookOpenIcon className="h-5 w-5" />
            </div>
          </div>
          <div className="text-sm font-semibold text-slate-800 space-y-1">
            <div className="flex justify-between">
              <span>Nội dung:</span>
              <span className="font-bold">{data?.by_type?.content || 0}</span>
            </div>
            <div className="flex justify-between">
              <span>Bổ trợ (Remedial):</span>
              <span className="font-bold text-amber-600">{data?.by_type?.remedial || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Algorithm Blueprint Card */}
      <div className="bg-gradient-to-br from-primary-50 via-white to-sky-50 rounded-2xl p-6 border border-primary-100 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
          <CpuChipIcon className="h-5 w-5 text-primary-600" />
          Kiến trúc Thuật toán Gợi ý Cá nhân hóa
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="bg-white rounded-xl p-4 border border-primary-100 shadow-sm">
            <div className="text-primary-700 font-bold mb-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-primary-500"></span>
              1. Trọng số Chủ đề (50%)
            </div>
            <p className="text-slate-600 text-xs leading-relaxed">
              Biểu diễn vectơ đa chiều tương ứng danh mục chủ đề CSDL (tự động co giãn theo số chủ đề hệ thống quản lý), phản ánh trực tiếp mức độ tinh thông và nhu cầu học tập sư phạm.
            </p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-primary-100 shadow-sm">
            <div className="text-primary-700 font-bold mb-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-primary-500"></span>
              2. Ma trận TF-IDF (30%)
            </div>
            <p className="text-slate-600 text-xs leading-relaxed">
              Trích xuất 191 đặc trưng từ khóa ngữ nghĩa từ nội dung bài học, tính toán thông qua Scikit-Learn TfidfVectorizer.
            </p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-primary-100 shadow-sm">
            <div className="text-primary-700 font-bold mb-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-primary-500"></span>
              3. Cấp độ Độ khó (20%)
            </div>
            <p className="text-slate-600 text-xs leading-relaxed">
              Phân phối xác suất tiền định (Cơ bản 80%, Trung cấp 70%, Nâng cao 60%) dựa trên năng lực hiện tại của học viên.
            </p>
          </div>
        </div>
      </div>

      {/* Recent Recommendations Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">Danh sách Gợi ý Gần nhất</h3>
          <span className="text-xs text-slate-500">Hiển thị 20 bản ghi mới nhất</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-500">Đang tải dữ liệu gợi ý...</div>
        ) : data?.recent && data.recent.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold">Học viên</th>
                  <th className="py-3 px-4 font-semibold">Bài học được gợi ý</th>
                  <th className="py-3 px-4 font-semibold">Điểm tương đồng</th>
                  <th className="py-3 px-4 font-semibold">Phân loại</th>
                  <th className="py-3 px-4 font-semibold">Lý do sư phạm</th>
                  <th className="py-3 px-4 font-semibold">Trạng thái</th>
                  <th className="py-3 px-4 font-semibold">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {data.recent.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {rec.user_name}
                      <span className="block text-xs text-slate-400">ID #{rec.user_id}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 line-clamp-1">{rec.item_title}</div>
                      <span className="text-xs text-slate-400">Item #{rec.item_id}</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-indigo-600">
                      {rec.score}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                        rec.rec_type === 'remedial'
                          ? 'bg-amber-100 text-amber-800'
                          : rec.rec_type === 'cold_start'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-indigo-100 text-indigo-800'
                      }`}>
                        {rec.rec_type === 'remedial' ? '⚡ Ôn tập bổ trợ' : rec.rec_type === 'cold_start' ? '🌱 Khởi đầu' : '📘 Nội dung'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate" title={rec.reason}>
                      {rec.reason || '—'}
                    </td>
                    <td className="py-3 px-4">
                      {rec.is_clicked ? (
                        <span className="inline-flex items-center text-xs font-semibold text-emerald-600">
                          <CheckCircleIcon className="h-4 w-4 mr-1" />
                          Đã học
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Chưa mở</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {rec.generated_at || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-slate-500">Chưa có bản ghi gợi ý nào.</div>
        )}
      </div>
    </div>
  );
}
