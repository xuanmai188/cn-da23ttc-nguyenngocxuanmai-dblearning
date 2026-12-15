import { useEffect, useState, useRef } from 'react';
import { communityApi } from '../../api/communityApi';
import { useAuth } from '../../context/AuthContext';
import {
  XMarkIcon,
  MinusIcon,
  PaperAirplaneIcon,
  PhotoIcon,
  PaperClipIcon,
  DocumentArrowDownIcon,
} from '@heroicons/react/24/outline';

import { resolveStaticUrl, parseUtcDate } from '../../utils/chatHelpers';

export default function FloatingChatWidget({ peer, onClose, onMessagesRead }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const bottomRef = useRef(null);

  const peerId = peer?.peer_id || peer?.user_id;

  const loadMessages = async (silent = false) => {
    if (!peerId) return;
    if (!silent) setLoading(true);
    try {
      const data = await communityApi.getDirectMessages(peerId);
      setMessages(data || []);
      if (onMessagesRead) onMessagesRead();
    } catch (err) {
      if (!silent) console.error('Lỗi tải tin nhắn:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!peerId) return;
    setMinimized(false);
    setAttachment(null);
    setText('');
    setErrorMsg('');
    loadMessages(false);

    const interval = setInterval(() => {
      loadMessages(true);
    }, 4000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peerId]);

  useEffect(() => {
    if (!minimized) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, minimized]);

  if (!peer || !peerId) return null;

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const uploaded = await communityApi.uploadDirectAttachment(file);
      setAttachment(uploaded);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Không thể tải tệp lên (tối đa 5MB).');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!text.trim() && !attachment) || sending || uploading) return;
    setSending(true);
    setErrorMsg('');
    try {
      const sent = await communityApi.sendDirectMessage(peerId, {
        content: text.trim(),
        attachment_url: attachment?.attachment_url || null,
        attachment_name: attachment?.attachment_name || null,
        attachment_type: attachment?.attachment_type || null,
      });
      setMessages((prev) => [...prev, sent]);
      setText('');
      setAttachment(null);
      if (onMessagesRead) onMessagesRead();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Không thể gửi tin nhắn.');
    } finally {
      setSending(false);
    }
  };

  const peerInitial = (peer.full_name || 'U').split(' ').pop().charAt(0).toUpperCase();

  return (
    <div className="fixed bottom-0 right-3 sm:right-6 z-50 w-[335px] sm:w-[365px] bg-white rounded-t-2xl shadow-2xl border border-[#DCE6F5] flex flex-col overflow-hidden font-sans">
      {/* Messenger-style Header */}
      <div
        onClick={() => minimized && setMinimized(false)}
        className="px-3.5 py-2.5 bg-white border-b border-[#E2EAF4] flex items-center justify-between gap-2 cursor-pointer select-none shadow-2xs"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative shrink-0">
            {peer.avatar_url ? (
              <img
                src={resolveStaticUrl(peer.avatar_url)}
                alt={peer.full_name}
                className="w-9 h-9 rounded-full object-cover border border-slate-200"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-primary-600 text-white font-bold text-xs flex items-center justify-center">
                {peerInitial}
              </div>
            )}
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 truncate leading-tight">{peer.full_name}</h3>
            <p className="text-[11px] text-emerald-600 font-medium truncate">Đang kết nối • @{peer.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMinimized((v) => !v);
            }}
            className="p-1.5 rounded-full text-primary-600 hover:bg-primary-50 transition-colors"
            title={minimized ? 'Mở rộng khung chat' : 'Thu gọn'}
          >
            <MinusIcon className="w-4 h-4 stroke-2" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="p-1.5 rounded-full text-primary-600 hover:bg-rose-50 hover:text-rose-600 transition-colors"
            title="Đóng đoạn chat"
          >
            <XMarkIcon className="w-4 h-4 stroke-2" />
          </button>
        </div>
      </div>

      {/* Body & Input (ẩn khi thu gọn) */}
      {!minimized && (
        <>
          <div className="h-[340px] overflow-y-auto px-3.5 py-3 space-y-2 bg-white">
            {loading ? (
              <p className="text-xs text-slate-400 text-center py-12">Đang tải đoạn chat...</p>
            ) : messages.length > 0 ? (
              messages.map((m, idx) => {
                const isMe = m.sender_id === user?.id;
                const prev = idx > 0 ? messages[idx - 1] : null;
                const curDate = parseUtcDate(m.created_at);
                const prevDate = prev ? parseUtcDate(prev.created_at) : null;
                const showTimeDivider = !prevDate || curDate - prevDate > 15 * 60 * 1000;

                const fileUrl = resolveStaticUrl(m.attachment_url);
                const isImage =
                  m.attachment_type === 'image' ||
                  (m.attachment_url && /\.(png|jpe?g|gif|webp)$/i.test(m.attachment_url));

                return (
                  <div key={m.id}>
                    {showTimeDivider && (
                      <div className="text-center my-2.5">
                        <span className="text-[10px] font-medium text-slate-400">
                          {curDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}{' '}
                          {curDate.toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                    )}

                    <div className={`flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}>
                      {!isMe && (
                        <div className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 font-bold text-[10px] flex items-center justify-center shrink-0 mb-0.5 overflow-hidden">
                          {peer.avatar_url ? (
                            <img src={resolveStaticUrl(peer.avatar_url)} alt="" className="w-full h-full object-cover" />
                          ) : (
                            peerInitial
                          )}
                        </div>
                      )}

                      <div
                        className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-[13px] leading-relaxed space-y-1.5 ${
                          isMe
                            ? 'bg-primary-600 text-white rounded-br-sm'
                            : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                        }`}
                      >
                        {m.attachment_url && isImage && (
                          <a href={fileUrl} target="_blank" rel="noreferrer" className="block">
                            <img
                              src={fileUrl}
                              alt={m.attachment_name || 'Hình ảnh'}
                              className="max-h-48 w-auto rounded-xl object-cover hover:opacity-95 transition-opacity"
                            />
                          </a>
                        )}

                        {m.attachment_url && !isImage && (
                          <a
                            href={fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-semibold ${
                              isMe
                                ? 'bg-white/15 border-white/25 text-white hover:bg-white/25'
                                : 'bg-white border-slate-200 text-primary-700 hover:bg-primary-50'
                            }`}
                          >
                            <DocumentArrowDownIcon className="w-4 h-4 shrink-0" />
                            <span className="truncate">{m.attachment_name || 'Tải tệp đính kèm'}</span>
                          </a>
                        )}

                        {m.content && <p className="whitespace-pre-line break-words">{m.content}</p>}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12 px-4">
                <div className="w-12 h-12 rounded-full bg-primary-50 text-primary-600 font-bold text-base flex items-center justify-center mx-auto mb-2.5">
                  {peerInitial}
                </div>
                <p className="text-sm font-bold text-slate-800">{peer.full_name}</p>
                <p className="text-xs text-slate-400 mt-1">
                  Bắt đầu trao đổi bài tập, gửi hình ảnh hoặc tài liệu học Cơ sở dữ liệu cùng nhau!
                </p>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Preview & Input Bar */}
          <form onSubmit={handleSend} className="p-2.5 border-t border-[#E2EAF4] bg-white space-y-2">
            {errorMsg && <p className="text-[11px] text-rose-600 font-semibold px-1">{errorMsg}</p>}
            {uploading && <p className="text-[11px] text-primary-600 font-semibold px-1">Đang tải tệp lên...</p>}

            {attachment && (
              <div className="flex items-center justify-between gap-2 bg-[#F7FAFE] border border-primary-200 rounded-xl p-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  {attachment.attachment_type === 'image' ? (
                    <img
                      src={resolveStaticUrl(attachment.attachment_url)}
                      alt={attachment.attachment_name}
                      className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                      <PaperClipIcon className="w-4 h-4" />
                    </div>
                  )}
                  <p className="text-xs font-semibold text-slate-700 truncate">{attachment.attachment_name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  className="p-1 rounded-full text-slate-400 hover:text-rose-600"
                >
                  <XMarkIcon className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <label
                className="cursor-pointer p-1.5 rounded-full text-primary-600 hover:bg-primary-50 transition-colors"
                title="Gửi hình ảnh"
              >
                <PhotoIcon className="w-5 h-5" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  disabled={uploading}
                  onChange={handleFileSelect}
                />
              </label>

              <label
                className="cursor-pointer p-1.5 rounded-full text-primary-600 hover:bg-primary-50 transition-colors"
                title="Đính kèm tệp tài liệu"
              >
                <PaperClipIcon className="w-5 h-5" />
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.sql,.zip,.png,.jpg,.jpeg,.webp"
                  className="hidden"
                  disabled={uploading}
                  onChange={handleFileSelect}
                />
              </label>

              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Tin nhắn..."
                className="flex-1 rounded-full bg-slate-100 px-3.5 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:outline-none border border-transparent focus:border-primary-300"
              />

              <button
                type="submit"
                disabled={sending || uploading || (!text.trim() && !attachment)}
                className="p-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white disabled:opacity-40 transition-colors shrink-0"
                title="Gửi tin nhắn"
              >
                <PaperAirplaneIcon className="w-4 h-4" />
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
