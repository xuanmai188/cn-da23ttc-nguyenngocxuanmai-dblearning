import { useState } from 'react';
import GamificationConfigPanel from '../../components/admin/GamificationConfigPanel';
import SystemMonitorPanel from '../../components/admin/SystemMonitorPanel';
import { 
  AdjustmentsHorizontalIcon, 
  ServerStackIcon, 
  CheckCircleIcon,
  CpuChipIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';

export default function AdminSettings() {
  const [topicWeight, setTopicWeight] = useState(50);
  const [tfidfWeight, setTfidfWeight] = useState(30);
  const [diffWeight, setDiffWeight] = useState(20);
  const [passScore, setPassScore] = useState(60);
  const [minSessionDuration, setMinSessionDuration] = useState(30);
  const [maxRecCount, setMaxRecCount] = useState(6);
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    if (topicWeight + tfidfWeight + diffWeight !== 100) {
      alert("Tổng 3 trọng số (Chủ đề + TF-IDF + Cấp độ) phải bằng đúng 100%!");
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleReset = () => {
    setTopicWeight(50);
    setTfidfWeight(30);
    setDiffWeight(20);
    setPassScore(60);
    setMinSessionDuration(30);
    setMaxRecCount(6);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <AdjustmentsHorizontalIcon className="h-7 w-7 text-primary-600" />
          Cài đặt &amp; Tham số Hệ thống
        </h1>
        <p className="text-slate-500 mt-1">
          Cấu hình tham số thuật toán gợi ý học tập, kiểm soát phiên học và thông tin môi trường.
        </p>
      </div>

      {saved && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center">
          <CheckCircleIcon className="h-5 w-5 text-emerald-600 mr-2 flex-shrink-0" />
          <span>Cấu hình hệ thống đã được lưu thành công!</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Recommendation Engine Parameters */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <CpuChipIcon className="h-6 w-6 text-primary-600" />
            <h2 className="text-lg font-bold text-slate-800">
              Tham số Thuật toán Gợi ý (Đề xuất nội dung)
            </h2>
          </div>

          <p className="text-sm text-slate-600">
            Hệ thống kết hợp ba chiều đặc trưng để tính điểm tương đồng Cosine giữa người học và học liệu:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Trọng số Chủ đề (Topic Weight)
              </label>
              <div className="flex items-center gap-2">
                <input 
                  type="number"
                  min="0"
                  max="100"
                  value={topicWeight}
                  onChange={(e) => setTopicWeight(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 font-bold focus:ring-2 focus:ring-primary-500"
                />
                <span className="font-bold text-slate-500">%</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">Độ lệch chủ đề &amp; mức độ tinh thông</p>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Trọng số TF-IDF (Keywords Weight)
              </label>
              <div className="flex items-center gap-2">
                <input 
                  type="number"
                  min="0"
                  max="100"
                  value={tfidfWeight}
                  onChange={(e) => setTfidfWeight(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 font-bold focus:ring-2 focus:ring-primary-500"
                />
                <span className="font-bold text-slate-500">%</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">Đặc trưng ngữ nghĩa từ vựng chuyên môn</p>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Trọng số Cấp độ (Difficulty Weight)
              </label>
              <div className="flex items-center gap-2">
                <input 
                  type="number"
                  min="0"
                  max="100"
                  value={diffWeight}
                  onChange={(e) => setDiffWeight(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 font-bold focus:ring-2 focus:ring-primary-500"
                />
                <span className="font-bold text-slate-500">%</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">Beginner / Intermediate / Advanced</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Điểm Đạt Quiz để tính hoàn thành (Pass Score)
              </label>
              <div className="flex items-center gap-2">
                <input 
                  type="number"
                  min="1"
                  max="100"
                  value={passScore}
                  onChange={(e) => setPassScore(Number(e.target.value))}
                  className="w-32 px-3 py-2 border border-slate-300 rounded-lg text-slate-900 font-bold focus:ring-2 focus:ring-primary-500"
                />
                <span className="font-bold text-slate-500">/ 100 điểm</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Dưới mức này hệ thống sẽ tự động xếp vào diện Ôn tập Bổ trợ (Remedial)</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Số lượng bài học gợi ý trên Trang chủ
              </label>
              <div className="flex items-center gap-2">
                <input 
                  type="number"
                  min="3"
                  max="12"
                  value={maxRecCount}
                  onChange={(e) => setMaxRecCount(Number(e.target.value))}
                  className="w-32 px-3 py-2 border border-slate-300 rounded-lg text-slate-900 font-bold focus:ring-2 focus:ring-primary-500"
                />
                <span className="font-bold text-slate-500">bài học</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Khuyến nghị: 6 bài để đảm bảo tốc độ tải và trải nghiệm học viên</p>
            </div>
          </div>
        </div>

        {/* Learning Session Parameters */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <ShieldCheckIcon className="h-6 w-6 text-emerald-600" />
            <h2 className="text-lg font-bold text-slate-800">
              Kiểm soát Phiên học &amp; Chống số liệu ảo
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Thời lượng tối thiểu ghi nhận lượt học (Duration Threshold)
              </label>
              <div className="flex items-center gap-2">
                <input 
                  type="number"
                  min="5"
                  max="300"
                  value={minSessionDuration}
                  onChange={(e) => setMinSessionDuration(Number(e.target.value))}
                  className="w-32 px-3 py-2 border border-slate-300 rounded-lg text-slate-900 font-bold focus:ring-2 focus:ring-primary-500"
                />
                <span className="font-bold text-slate-500">giây</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Học dưới mức này sẽ không được tính thời gian vào tổng giờ học</p>
            </div>

            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-3">
                <input 
                  type="checkbox" 
                  id="antiSpam" 
                  defaultChecked 
                  className="h-4 w-4 text-primary-600 rounded border-slate-300"
                />
                <label htmlFor="antiSpam" className="text-sm font-semibold text-slate-800">
                  Cơ chế Upsert bảo toàn Clicks khi làm mới gợi ý
                </label>
              </div>
              <p className="text-xs text-slate-500 mt-1 ml-7">
                Giữ nguyên trạng thái đã tương tác của học viên khi hệ thống tái tính toán gợi ý mới.
              </p>
            </div>
          </div>
        </div>

        {/* System Environment Specs */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <ServerStackIcon className="h-6 w-6 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-800">
              Thông tin Kiến trúc &amp; Môi trường Chạy
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-700">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Hệ quản trị CSDL:</span>
              <span className="font-mono font-semibold">MySQL 8.0 (InnoDB, utf8mb4)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Backend API:</span>
              <span className="font-mono font-semibold">FastAPI 0.109, Python 3.11</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Frontend Client:</span>
              <span className="font-mono font-semibold">React 18, Vite, TailwindCSS</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">ORM &amp; Database Layer:</span>
              <span className="font-mono font-semibold">SQLAlchemy 2.0 (Full Cascade)</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-colors"
          >
            Đặt lại mặc định
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold shadow-sm shadow-primary-600/25 active:scale-[0.98] transition-all"
          >
            Lưu Cấu hình
          </button>
        </div>
      </form>

      {/* Gamification Configuration Panel (Mục 40) */}
      <GamificationConfigPanel />

      {/* System Monitoring, Resources & Backup Panel (Mục 35, 37, 38) */}
      <SystemMonitorPanel />
    </div>
  );
}
