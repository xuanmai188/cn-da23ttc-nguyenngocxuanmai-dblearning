import { useEffect, useState } from 'react';
import { systemApi } from '../../api/systemApi';
import {
  CpuChipIcon,
  ServerStackIcon,
  ArrowPathIcon,
  CloudArrowDownIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';

export default function SystemMonitorPanel() {
  const [metrics, setMetrics] = useState(null);
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backingUp, setBackingUp] = useState(false);
  const [backupMsg, setBackupMsg] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [mData, bData] = await Promise.all([
        systemApi.getMetrics(),
        systemApi.getBackups(),
      ]);
      setMetrics(mData);
      setBackups(bData.backups || []);
    } catch (err) {
      console.error('Lỗi tải dữ liệu giám sát hệ thống:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleCreateBackup = async () => {
    setBackingUp(true);
    setBackupMsg('');
    try {
      const res = await systemApi.createBackup();
      setBackupMsg(`Đã tạo bản sao lưu ${res.filename} (${res.size_kb} KB) thành công!`);
      const bData = await systemApi.getBackups();
      setBackups(bData.backups || []);
    } catch (err) {
      console.error('Lỗi tạo bản sao lưu:', err);
      setBackupMsg('Không thể tạo bản sao lưu lúc này.');
    } finally {
      setBackingUp(false);
    }
  };

  if (loading || !metrics) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm text-sm text-slate-500">
        Đang tải thông số giám sát hiệu năng, tài nguyên máy chủ và sao lưu...
      </div>
    );
  }

  const res = metrics.resources || {};
  const perf = metrics.performance || {};
  const pool = metrics.db_pool || {};

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <CpuChipIcon className="w-6 h-6 text-primary-600" />
          <div>
            <h2 className="text-lg font-bold text-slate-800">Giám sát Hệ thống, Tài nguyên &amp; Sao lưu</h2>
            <p className="text-xs text-slate-500">
              Theo dõi tình trạng dịch vụ, độ trễ CSDL, tài nguyên máy chủ và quản lý sao lưu dữ liệu
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 self-start"
        >
          <ArrowPathIcon className="w-4 h-4" /> Làm mới số liệu
        </button>
      </div>

      {/* Service Health & Pool Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#F7FAFE] border border-[#E2EAF4]">
          <span className="block text-[11px] font-bold uppercase text-slate-400">Trạng thái dịch vụ</span>
          <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-extrabold text-emerald-700">
            {metrics.service_status === 'healthy' ? (
              <CheckCircleIcon className="w-5 h-5 text-emerald-500" />
            ) : (
              <ExclamationTriangleIcon className="w-5 h-5 text-amber-500" />
            )}
            {metrics.service_status === 'healthy' ? 'Hoạt động ổn định' : 'Cần kiểm tra'}
          </span>
          <span className="block text-[11px] text-slate-500 mt-0.5">Độ trễ DB: {metrics.db_latency_ms} ms</span>
        </div>

        <div className="p-4 rounded-xl bg-[#F7FAFE] border border-[#E2EAF4]">
          <span className="block text-[11px] font-bold uppercase text-slate-400">Hiệu năng API</span>
          <span className="block text-xl font-extrabold text-primary-700 mt-0.5">{perf.avg_latency_ms} ms</span>
          <span className="block text-[11px] text-slate-500">
            P95: {perf.p95_latency_ms} ms • {perf.total_requests} reqs
          </span>
        </div>

        <div className="p-4 rounded-xl bg-[#F7FAFE] border border-[#E2EAF4]">
          <span className="block text-[11px] font-bold uppercase text-slate-400">Tỷ lệ lỗi 5xx</span>
          <span className="block text-xl font-extrabold text-slate-900 mt-0.5">{perf.error_5xx_rate_percent}%</span>
          <span className="block text-[11px] text-slate-500">
            5xx: {perf.error_5xx} • 4xx: {perf.error_4xx}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-[#F7FAFE] border border-[#E2EAF4]">
          <span className="block text-[11px] font-bold uppercase text-slate-400">Phiên &amp; Kết nối DB</span>
          <span className="block text-xl font-extrabold text-teal-600 mt-0.5">{metrics.active_sessions} phiên</span>
          <span className="block text-[11px] text-slate-500">
            Pool: {pool.checked_out}/{pool.pool_size} đang dùng
          </span>
        </div>
      </div>

      {/* Server Resources Bars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-slate-200/80">
          <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
            <span>CPU ({res.cpu_cores} nhân)</span>
            <span>Load {res.cpu_load_1m} ({res.cpu_load_percent_est}%)</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-primary-600 rounded-full" style={{ width: `${Math.min(100, res.cpu_load_percent_est || 0)}%` }} />
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200/80">
          <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
            <span>Bộ nhớ RAM</span>
            <span>{res.ram_used_mb} / {res.ram_total_mb} MB ({res.ram_percent}%)</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-teal-500 rounded-full" style={{ width: `${Math.min(100, res.ram_percent || 0)}%` }} />
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200/80">
          <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
            <span>Dung lượng lưu trữ</span>
            <span>{res.disk_used_gb} / {res.disk_total_gb} GB ({res.disk_percent}%)</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-amber-500 rounded-full" style={{ width: `${Math.min(100, res.disk_percent || 0)}%` }} />
          </div>
        </div>
      </div>

      {/* Backup & Restore Section (Mục 37) */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ServerStackIcon className="w-5 h-5 text-primary-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-800">Sao lưu Dữ liệu Hệ thống (Snapshot)</h3>
              <p className="text-xs text-slate-500">Bảo vệ dữ liệu học tập và cho phép tải về dự phòng bất cứ lúc nào</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCreateBackup}
            disabled={backingUp}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold shadow-xs disabled:opacity-60 self-start"
          >
            <CloudArrowDownIcon className="w-4 h-4" />
            {backingUp ? 'Đang sao lưu...' : 'Tạo bản sao lưu ngay'}
          </button>
        </div>

        {backupMsg && (
          <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
            {backupMsg}
          </p>
        )}

        {backups.length > 0 ? (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {backups.slice(0, 6).map((b) => (
              <div key={b.filename} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs bg-white">
                <div>
                  <span className="font-mono font-bold text-slate-800">{b.filename}</span>
                  <span className="ml-2 text-slate-400">({b.size_kb} KB)</span>
                </div>
                <a
                  href={b.download_url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-primary-600 hover:underline"
                >
                  Tải về
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400">Chưa có bản sao lưu nào được tạo từ giao diện quản trị.</p>
        )}
      </div>
    </div>
  );
}
