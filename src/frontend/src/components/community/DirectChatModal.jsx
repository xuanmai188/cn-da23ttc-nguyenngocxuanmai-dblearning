import { useEffect, useState, useRef } from 'react';
import { communityApi } from '../../api/communityApi';
import { useAuth } from '../../context/AuthContext';
import {
  XMarkIcon,
  PaperAirplaneIcon,
  PhotoIcon,
  PaperClipIcon,
  DocumentArrowDownIcon,
} from '@heroicons/react/24/outline';

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'http://localhost:8000';

const resolveStaticUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_ORIGIN}${url}`;
};

export default function DirectChatModal({ peer, onClose, showToast }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const loadMessages = async () => {
    if (!peer) return;
    setLoading(true);
    try {
      const data = await communityApi.getDirectMessages(peer.user_id);
      setMessages(data || []);
    } catch (err) {
      console.error('Lỗi tải tin nhắn:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMessages();
    setAttachment(null);
    setText('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peer?.user_id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!peer) return null;

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await communityApi.uploadDirectAttachment(file);
      setAttachment(uploaded);
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể tải tệp lên (tối đa 5MB).');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!text.trim() && !attachment) || sending || uploading) return;
    setSending(true);
    try {
      const sent = await communityApi.sendDirectMessage(peer.user_id, {
        content: text.trim(),
        attachment_url: attachment?.attachment_url || null,
        attachment_name: attachment?.attachment_name || null,
        attachment_type: attachment?.attachment_type || null,
      });
      setMessages((prev) => [...prev, sent]);
      setText('');
      setAttachment(null);
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể gửi tin nhắn.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 font-sans">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-[#E2EAF4] flex flex-col h-[560px] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#F7FAFE] border-b border-[#E2EAF4] flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-primary-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
              {(peer.full_name || 'U').split(' ').pop().charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">{peer.full_name}</h3>
              <p className="text-[11px] text-slate-500 truncate">@{peer.email} • Trao đổi học tập trực tiếp</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
            aria-label="Đóng hộp thoại nhắn tin"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-white">
          {loading ? (
            <p className="text-xs text-slate-400 text-center py-10">Đang tải cuộc trò chuyện...</p>
          ) : messages.length > 0 ? (
            messages.map((m) => {
              const isMe = m.sender_id === user?.id;
              const fileUrl = resolveStaticUrl(m.attachment_url);
              const isImage =
                m.attachment_type === 'image' ||
                (m.attachment_url && /\.(png|jpe?g|gif|webp)$/i.test(m.attachment_url));

              return (
                <div
                  key={m.id}
                  className={`max-w-[82%] p-3 rounded-2xl text-sm space-y-2 ${
                    isMe
                      ? 'ml-auto bg-primary-600 text-white rounded-br-md'
                      : 'bg-slate-100 text-slate-800 rounded-bl-md'
                  }`}
                >
                  {m.attachment_url && isImage && (
                    <a href={fileUrl} target="_blank" rel="noreferrer" className="block">
                      <img
                        src={fileUrl}
                        alt={m.attachment_name || 'Hình ảnh đính kèm'}
                        className="max-h-56 w-auto rounded-xl border border-white/20 object-cover hover:opacity-95 transition-opacity"
                      />
                    </a>
                  )}

                  {m.attachment_url && !isImage && (
                    <a
                      href={fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                        isMe
                          ? 'bg-white/15 border-white/25 text-white hover:bg-white/25'
                          : 'bg-white border-slate-200 text-primary-700 hover:bg-primary-50'
                      }`}
                    >
                      <DocumentArrowDownIcon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{m.attachment_name || 'Tải tệp đính kèm'}</span>
                    </a>
                  )}

                  {m.content && <p className="whitespace-pre-line leading-relaxed">{m.content}</p>}

                  <span className={`block text-[10px] ${isMe ? 'text-primary-100 text-right' : 'text-slate-400'}`}>
                    {new Date(m.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12">
              <p className="text-xs font-semibold text-slate-600">Chưa có tin nhắn nào với {peer.full_name}.</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Bạn có thể gửi tin nhắn, hình ảnh sơ đồ ERD hoặc tệp tài liệu SQL để trao đổi cùng nhau!
              </p>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Attachment Preview + Input Bar */}
        <form onSubmit={handleSend} className="p-3 border-t border-[#E2EAF4] bg-[#F7FAFE] space-y-2">
          {uploading && (
            <div className="text-xs text-primary-700 font-semibold px-2">Đang tải tệp đính kèm lên...</div>
          )}

          {attachment && (
            <div className="flex items-center justify-between gap-2 bg-white border border-primary-200 rounded-xl p-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {attachment.attachment_type === 'image' ? (
                  <img
                    src={resolveStaticUrl(attachment.attachment_url)}
                    alt={attachment.attachment_name}
                    className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                    <PaperClipIcon className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">{attachment.attachment_name}</p>
                  <p className="text-[10px] text-slate-400">
                    {attachment.attachment_type === 'image' ? 'Hình ảnh sẵn sàng gửi' : 'Tệp tài liệu sẵn sàng gửi'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                title="Bỏ tệp đính kèm"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <label
              className="cursor-pointer p-2 rounded-xl border border-[#E2EAF4] bg-white text-slate-600 hover:text-primary-600 hover:border-primary-300 transition-colors"
              title="Gửi hình ảnh (PNG, JPG, WEBP, GIF - tối đa 5MB)"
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
              className="cursor-pointer p-2 rounded-xl border border-[#E2EAF4] bg-white text-slate-600 hover:text-primary-600 hover:border-primary-300 transition-colors"
              title="Gửi tệp tài liệu (PDF, DOCX, SQL, TXT, ZIP - tối đa 5MB)"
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
              placeholder={`Nhắn tin cho ${peer.full_name}...`}
              className="flex-1 rounded-xl border border-[#E2EAF4] bg-white px-3.5 py-2 text-sm focus:border-primary-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || uploading || (!text.trim() && !attachment)}
              className="btn-primary px-4 py-2 text-xs inline-flex items-center gap-1 disabled:opacity-50"
            >
              <PaperAirplaneIcon className="w-4 h-4" /> Gửi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
