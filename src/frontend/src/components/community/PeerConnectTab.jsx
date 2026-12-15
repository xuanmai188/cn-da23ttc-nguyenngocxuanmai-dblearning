import { useEffect, useState } from 'react';
import { communityApi } from '../../api/communityApi';
import {
  MagnifyingGlassIcon,
  UserPlusIcon,
  UserMinusIcon,
  ChatBubbleOvalLeftEllipsisIcon,
  CheckIcon,
  XMarkIcon,
  SparklesIcon,
  UsersIcon,
  CheckCircleIcon,
  InboxArrowDownIcon,
  PaperAirplaneIcon,
} from '@heroicons/react/24/outline';

const DIFF_BADGE = {
  beginner: { label: 'Cơ bản', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  intermediate: { label: 'Trung cấp', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  advanced: { label: 'Nâng cao', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export default function PeerConnectTab({ friendsOverview, onRefreshOverview, onOpenChat, showToast }) {
  const [subTab, setSubTab] = useState('suggestions'); // suggestions | friends | incoming | outgoing
  const [peers, setPeers] = useState([]);
  const [search, setSearch] = useState('');
  const [loadingPeers, setLoadingPeers] = useState(true);

  const fetchPeers = async (q = search) => {
    setLoadingPeers(true);
    try {
      const data = await communityApi.getPeerSuggestions(q.trim(), 12);
      setPeers(data || []);
    } catch (err) {
      console.error('Lỗi tải gợi ý bạn học:', err);
    } finally {
      setLoadingPeers(false);
    }
  };

  useEffect(() => {
    if (onRefreshOverview) {
      onRefreshOverview();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPeers(search);
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const handleSendFriendRequest = async (peer) => {
    try {
      const res = await communityApi.sendFriendRequest(peer.user_id);
      showToast('success', res.message || `Đã gửi lời mời kết bạn tới ${peer.full_name}`);
      fetchPeers(search);
      onRefreshOverview();
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể gửi lời mời kết bạn.');
    }
  };

  const handleRespond = async (friendshipId, action) => {
    try {
      await communityApi.respondFriendRequest(friendshipId, action);
      showToast('success', action === 'accept' ? 'Đã chấp nhận lời mời kết bạn!' : 'Đã từ chối lời mời.');
      fetchPeers(search);
      onRefreshOverview();
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể xử lý lời mời.');
    }
  };

  const handleRemoveOrCancel = async (userId, isCancel = false) => {
    const msg = isCancel ? 'Thu hồi lời mời kết bạn này?' : 'Bạn có chắc muốn hủy kết bạn với học viên này?';
    if (!window.confirm(msg)) return;
    try {
      await communityApi.removeFriendOrCancel(userId);
      showToast('success', isCancel ? 'Đã thu hồi lời mời kết bạn.' : 'Đã hủy kết bạn.');
      fetchPeers(search);
      onRefreshOverview();
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể thực hiện thao tác.');
    }
  };

  const incoming = friendsOverview?.incoming_requests || [];
  const outgoing = friendsOverview?.outgoing_requests || [];
  const friends = friendsOverview?.friends || [];

  return (
    <div className="space-y-5">
      {/* 4 Sub-tabs luôn hiển thị rõ ràng */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => setSubTab('suggestions')}
          className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${
            subTab === 'suggestions'
              ? 'bg-[#EAF4FF] border-primary-300 text-primary-800 shadow-xs'
              : 'bg-white border-[#E2EAF4] text-slate-600 hover:border-slate-300'
          }`}
        >
          <SparklesIcon className="w-5 h-5 shrink-0 text-primary-600" />
          <div>
            <span className="block text-xs font-bold">Gợi ý bạn học</span>
            <span className="text-[11px] opacity-75">Tìm &amp; kết nối</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('friends')}
          className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${
            subTab === 'friends'
              ? 'bg-[#EAF4FF] border-primary-300 text-primary-800 shadow-xs'
              : 'bg-white border-[#E2EAF4] text-slate-600 hover:border-slate-300'
          }`}
        >
          <UsersIcon className="w-5 h-5 shrink-0 text-emerald-600" />
          <div>
            <span className="block text-xs font-bold">Bạn học của tôi</span>
            <span className="text-[11px] font-extrabold text-emerald-700">{friends.length} bạn bè</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('incoming')}
          className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${
            subTab === 'incoming'
              ? 'bg-[#EAF4FF] border-primary-300 text-primary-800 shadow-xs'
              : 'bg-white border-[#E2EAF4] text-slate-600 hover:border-slate-300'
          }`}
        >
          <InboxArrowDownIcon className="w-5 h-5 shrink-0 text-amber-600" />
          <div>
            <span className="block text-xs font-bold">Lời mời kết bạn</span>
            <span className="text-[11px] font-extrabold text-amber-700">{incoming.length} đang chờ</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('outgoing')}
          className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${
            subTab === 'outgoing'
              ? 'bg-[#EAF4FF] border-primary-300 text-primary-800 shadow-xs'
              : 'bg-white border-[#E2EAF4] text-slate-600 hover:border-slate-300'
          }`}
        >
          <PaperAirplaneIcon className="w-5 h-5 shrink-0 text-sky-600" />
          <div>
            <span className="block text-xs font-bold">Đã gửi lời mời</span>
            <span className="text-[11px] font-extrabold text-sky-700">{outgoing.length} lời mời</span>
          </div>
        </button>
      </div>

      {/* SUB-TAB 1: GỢI Ý BẠN HỌC */}
      {subTab === 'suggestions' && (
        <div className="card-modern p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Gợi ý bạn học cùng môn Cơ sở dữ liệu</h3>
              <p className="text-xs text-slate-500">
                Gợi ý các sinh viên có cùng trình độ hoặc cùng chủ đề quan tâm để giao lưu và hỗ trợ lẫn nhau
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm bạn học theo tên hoặc @tài_khoản..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2EAF4] bg-[#F7FAFE] text-xs focus:bg-white focus:border-primary-500 focus:outline-none"
              />
            </div>
          </div>

          {loadingPeers ? (
            <div className="py-10 text-center text-xs text-slate-500">Đang tìm kiếm bạn học phù hợp...</div>
          ) : peers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {peers.map((p) => {
                const diff = DIFF_BADGE[p.preferred_difficulty] || DIFF_BADGE.beginner;
                return (
                  <div
                    key={p.user_id}
                    className="p-4 rounded-2xl border border-[#E2EAF4] bg-white hover:border-primary-200 hover:shadow-sm transition-all flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 font-bold text-sm flex items-center justify-center shrink-0">
                            {(p.full_name || 'U').split(' ').pop().charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-slate-900 truncate">{p.full_name}</h4>
                            <p className="text-[11px] text-slate-400 truncate">@{p.email}</p>
                          </div>
                        </div>
                        <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${diff.cls}`}>
                          {diff.label}
                        </span>
                      </div>

                      <p className="text-xs text-primary-800 bg-[#EAF4FF]/70 border border-primary-100 rounded-lg px-2.5 py-1.5 mb-2">
                        {p.match_reason}
                      </p>

                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>Đã học: <strong>{p.total_items_completed} bài</strong></span>
                        <span>Quiz TB: <strong>{p.avg_quiz_score}đ</strong></span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2.5 border-t border-slate-100">
                      {p.friendship_status === 'friends' ? (
                        <span className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                          <CheckCircleIcon className="w-4 h-4" /> Bạn học
                        </span>
                      ) : p.friendship_status === 'pending_sent' ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveOrCancel(p.user_id, true)}
                          className="flex-1 text-center py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-xs font-semibold transition-colors"
                          title="Bấm để thu hồi lời mời"
                        >
                          Đã gửi lời mời ×
                        </button>
                      ) : p.friendship_status === 'pending_received' ? (
                        <button
                          onClick={() => handleRespond(p.friendship_id, 'accept')}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          <CheckIcon className="w-3.5 h-3.5" /> Đồng ý kết bạn
                        </button>
                      ) : (
                        <button
                          onClick={() => handleSendFriendRequest(p)}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold"
                        >
                          <UserPlusIcon className="w-3.5 h-3.5" /> Kết bạn
                        </button>
                      )}

                      <button
                        onClick={() => onOpenChat(p)}
                        className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl border border-[#E2EAF4] bg-white hover:bg-primary-50 hover:border-primary-300 text-slate-700 hover:text-primary-700 text-xs font-bold transition-colors"
                      >
                        <ChatBubbleOvalLeftEllipsisIcon className="w-4 h-4" /> Nhắn tin
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 text-center py-8">
              Không tìm thấy bạn học nào khớp với từ khóa &ldquo;{search}&rdquo;.
            </p>
          )}
        </div>
      )}

      {/* SUB-TAB 2: DANH SÁCH BẠN HỌC CỦA TÔI */}
      {subTab === 'friends' && (
        <div className="card-modern p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Danh sách bạn học đã kết nối ({friends.length})</h3>
            <p className="text-xs text-slate-500">Những người bạn đã chấp nhận lời mời kết bạn cùng học Cơ sở dữ liệu</p>
          </div>

          {friends.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {friends.map((fr) => {
                const diff = DIFF_BADGE[fr.preferred_difficulty] || DIFF_BADGE.beginner;
                return (
                  <div
                    key={fr.user_id}
                    className="p-4 rounded-2xl border border-[#E2EAF4] bg-[#F7FAFE]/60 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 font-bold text-sm flex items-center justify-center shrink-0">
                          {(fr.full_name || 'U').split(' ').pop().charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{fr.full_name}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            @{fr.email} • {fr.total_items_completed} bài
                          </p>
                        </div>
                      </div>
                      <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${diff.cls}`}>
                        {diff.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70">
                      <button
                        onClick={() => onOpenChat(fr)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold"
                      >
                        <ChatBubbleOvalLeftEllipsisIcon className="w-4 h-4" /> Nhắn tin
                      </button>
                      <button
                        onClick={() => handleRemoveOrCancel(fr.user_id, false)}
                        className="p-1.5 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-rose-600 hover:border-rose-200"
                        title="Hủy kết bạn"
                      >
                        <UserMinusIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center space-y-2">
              <UsersIcon className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">Bạn chưa có bạn học nào trong danh sách.</p>
              <p className="text-xs text-slate-400">
                Hãy chuyển sang mục <strong>Gợi ý bạn học</strong> để kết bạn hoặc đợi bạn học chấp nhận lời mời của bạn.
              </p>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: LỜI MỜI KẾT BẠN ĐẾN */}
      {subTab === 'incoming' && (
        <div className="card-modern p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Lời mời kết bạn gửi đến bạn ({incoming.length})</h3>
            <p className="text-xs text-slate-500">Chấp nhận để thêm vào danh sách bạn học và bắt đầu trao đổi bài tập</p>
          </div>

          {incoming.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {incoming.map((req) => (
                <div
                  key={req.friendship_id}
                  className="p-4 rounded-2xl border border-amber-200/80 bg-amber-50/40 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{req.full_name}</p>
                    <p className="text-xs text-slate-500 truncate">@{req.email}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleRespond(req.friendship_id, 'accept')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold"
                    >
                      <CheckIcon className="w-3.5 h-3.5" /> Chấp nhận
                    </button>
                    <button
                      onClick={() => handleRespond(req.friendship_id, 'reject')}
                      className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-rose-600 text-xs font-bold"
                    >
                      Từ chối
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-slate-600">Hiện không có lời mời kết bạn nào đang chờ.</p>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 4: ĐÃ GỬI LỜI MỜI */}
      {subTab === 'outgoing' && (
        <div className="card-modern p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Lời mời kết bạn bạn đã gửi ({outgoing.length})</h3>
            <p className="text-xs text-slate-500">Đang chờ học viên kia xác nhận; bạn có thể thu hồi lời mời bất cứ lúc nào</p>
          </div>

          {outgoing.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {outgoing.map((req) => (
                <div
                  key={req.friendship_id}
                  className="p-4 rounded-2xl border border-[#E2EAF4] bg-[#F7FAFE]/70 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{req.full_name}</p>
                    <p className="text-xs text-slate-500 truncate">@{req.email}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onOpenChat(req)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-[#E2EAF4] text-primary-700 hover:bg-primary-50 text-xs font-bold"
                    >
                      Nhắn tin
                    </button>
                    <button
                      onClick={() => handleRemoveOrCancel(req.user_id, true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                    >
                      <XMarkIcon className="w-3.5 h-3.5" /> Hủy lời mời
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-slate-600">Bạn chưa gửi lời mời kết bạn nào đang chờ xác nhận.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
