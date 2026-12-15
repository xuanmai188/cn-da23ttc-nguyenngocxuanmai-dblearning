import { useEffect, useState } from 'react';
import { communityApi } from '../api/communityApi';
import { learningApi } from '../api/learningApi';
import { useAuth } from '../context/AuthContext';
import PeerConnectTab from '../components/community/PeerConnectTab';
import {
  ChatBubbleLeftRightIcon,
  UserGroupIcon,
  UsersIcon,
  PlusIcon,
  PaperAirplaneIcon,
  PaperClipIcon,
  FlagIcon,
  HandThumbUpIcon,
  CheckBadgeIcon,
  MagnifyingGlassIcon,
  ArrowLeftIcon,
  UserPlusIcon,
  TrashIcon,
  ShieldCheckIcon,
  KeyIcon,
} from '@heroicons/react/24/outline';

export default function Community() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('forum'); // forum | groups
  const [topics, setTopics] = useState([]);
  const [toast, setToast] = useState(null);

  // Forum state
  const [posts, setPosts] = useState([]);
  const [forumTopicId, setForumTopicId] = useState('');
  const [forumSearch, setForumSearch] = useState('');
  const [selectedPost, setSelectedPost] = useState(null);
  const [showNewPost, setShowNewPost] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostTopic, setNewPostTopic] = useState('');
  const [commentText, setCommentText] = useState('');
  const [mentionSuggestions, setMentionSuggestions] = useState([]);

  // Study Group state
  const [groups, setGroups] = useState([]);
  const [friendsOverview, setFriendsOverview] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupTopic, setNewGroupTopic] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [inviteIdentifier, setInviteIdentifier] = useState('');
  const [msgText, setMsgText] = useState('');
  const [msgType, setMsgType] = useState('message');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [attachedFile, setAttachedFile] = useState(null);

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchForumPosts = async (tid = forumTopicId, q = forumSearch) => {
    try {
      const data = await communityApi.getForumPosts({ topic_id: tid || undefined, search: q || undefined });
      setPosts(data || []);
    } catch (err) {
      console.error('Lỗi tải bài viết diễn đàn:', err);
    }
  };

  const fetchGroups = async () => {
    try {
      const data = await communityApi.getGroups();
      setGroups(data || []);
    } catch (err) {
      console.error('Lỗi tải danh sách nhóm học tập:', err);
    }
  };

  const fetchFriendsOverview = async () => {
    try {
      const data = await communityApi.getFriendsOverview();
      setFriendsOverview(data);
    } catch (err) {
      console.error('Lỗi tải thông tin bạn học:', err);
    }
  };

  useEffect(() => {
    learningApi.getTopics().then((d) => setTopics(d || [])).catch(() => {});
    fetchForumPosts();
    fetchGroups();
    fetchFriendsOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Mention autocomplete (@handle) ---
  const handleMentionInput = async (val, setter) => {
    setter(val);
    const match = val.match(/@([A-Za-z0-9_.-]{1,30})$/);
    if (match) {
      try {
        const users = await communityApi.searchUsers(match[1]);
        setMentionSuggestions(users || []);
      } catch {
        setMentionSuggestions([]);
      }
    } else {
      setMentionSuggestions([]);
    }
  };

  const insertMention = (handle, currentText, setter) => {
    const replaced = currentText.replace(/@([A-Za-z0-9_.-]{1,30})$/, `@${handle} `);
    setter(replaced);
    setMentionSuggestions([]);
  };

  // --- Forum Actions ---
  const handleCreatePost = async (e) => {
    e.preventDefault();
    try {
      await communityApi.createForumPost({
        title: newPostTitle,
        content: newPostContent,
        topic_id: newPostTopic ? Number(newPostTopic) : null,
      });
      setNewPostTitle('');
      setNewPostContent('');
      setNewPostTopic('');
      setShowNewPost(false);
      showToast('success', 'Đã đăng câu hỏi lên diễn đàn!');
      fetchForumPosts();
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể đăng bài viết.');
    }
  };

  const handleOpenPost = async (postId) => {
    try {
      const detail = await communityApi.getForumPostDetail(postId);
      setSelectedPost(detail);
    } catch (err) {
      showToast('error', 'Không thể mở chi tiết bài viết.');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !selectedPost) return;
    try {
      await communityApi.addComment(selectedPost.id, { content: commentText });
      setCommentText('');
      setMentionSuggestions([]);
      const detail = await communityApi.getForumPostDetail(selectedPost.id);
      setSelectedPost(detail);
      fetchForumPosts();
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể gửi bình luận.');
    }
  };

  const handleToggleHelpful = async (commentId) => {
    try {
      await communityApi.toggleHelpful(commentId);
      if (selectedPost) {
        const detail = await communityApi.getForumPostDetail(selectedPost.id);
        setSelectedPost(detail);
      }
    } catch {
      showToast('error', 'Không thể cập nhật đánh giá hữu ích.');
    }
  };

  const handleReport = async (targetType, targetId) => {
    const reason = window.prompt('Nhập lý do báo cáo nội dung vi phạm hoặc spam (tối thiểu 5 ký tự):');
    if (!reason || reason.trim().length < 5) return;
    try {
      await communityApi.reportContent({ target_type: targetType, target_id: targetId, reason: reason.trim() });
      showToast('success', 'Đã gửi báo cáo vi phạm tới Quản trị viên.');
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể gửi báo cáo.');
    }
  };

  // --- Study Group Actions ---
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    try {
      const created = await communityApi.createGroup({
        name: newGroupName,
        description: newGroupDesc,
        topic_id: newGroupTopic ? Number(newGroupTopic) : null,
        is_public: true,
      });
      setNewGroupName('');
      setNewGroupDesc('');
      setNewGroupTopic('');
      setShowNewGroup(false);
      showToast('success', `Đã tạo nhóm học tập "${created.name}"!`);
      await fetchGroups();
      handleOpenGroup(created.id);
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể tạo nhóm.');
    }
  };

  const handleJoinByCode = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    try {
      const res = await communityApi.joinGroupByCode(joinCode.trim());
      setJoinCode('');
      showToast('success', res.message || 'Tham gia nhóm thành công!');
      await fetchGroups();
      if (res.group_id) handleOpenGroup(res.group_id);
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Mã mời không hợp lệ.');
    }
  };

  const handleJoinGroup = async (groupId) => {
    try {
      await communityApi.joinGroup(groupId);
      showToast('success', 'Đã tham gia nhóm học tập!');
      await fetchGroups();
      handleOpenGroup(groupId);
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể tham gia nhóm.');
    }
  };

  const handleOpenGroup = async (groupId) => {
    try {
      const detail = await communityApi.getGroupDetail(groupId);
      setSelectedGroup(detail);
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể mở nhóm học tập.');
    }
  };

  const handleUploadAttachment = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedGroup) return;
    setUploadingFile(true);
    try {
      const res = await communityApi.uploadGroupAttachment(selectedGroup.id, file);
      setAttachedFile(res);
      setMsgType('resource');
      showToast('success', `Đã đính kèm tệp "${res.attachment_name}"`);
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Lỗi tải tệp lên (tối đa 5MB).');
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const handleSendGroupMessage = async (e) => {
    e.preventDefault();
    if (!msgText.trim() && !attachedFile) return;
    try {
      await communityApi.postGroupMessage(selectedGroup.id, {
        content: msgText.trim() || `Chia sẻ tài liệu: ${attachedFile?.attachment_name}`,
        message_type: msgType,
        attachment_url: attachedFile?.attachment_url || null,
        attachment_name: attachedFile?.attachment_name || null,
      });
      setMsgText('');
      setAttachedFile(null);
      setMsgType('message');
      setMentionSuggestions([]);
      handleOpenGroup(selectedGroup.id);
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể gửi tin nhắn.');
    }
  };

  const handleInviteMember = async (e) => {
    e.preventDefault();
    if (!inviteIdentifier.trim() || !selectedGroup) return;
    try {
      const res = await communityApi.inviteMember(selectedGroup.id, inviteIdentifier.trim());
      setInviteIdentifier('');
      showToast('success', `Đã thêm ${res.full_name} vào nhóm!`);
      handleOpenGroup(selectedGroup.id);
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể mời thành viên.');
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm('Xóa thành viên này khỏi nhóm?')) return;
    try {
      await communityApi.removeMember(selectedGroup.id, memberId);
      handleOpenGroup(selectedGroup.id);
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể xóa thành viên.');
    }
  };

  const handlePromoteLeader = async (memberId) => {
    try {
      await communityApi.updateMemberRole(selectedGroup.id, memberId, 'leader');
      showToast('success', 'Đã cấp quyền trưởng nhóm!');
      handleOpenGroup(selectedGroup.id);
    } catch (err) {
      showToast('error', err.response?.data?.detail || 'Không thể phân quyền.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-16 font-sans">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-primary-600 via-primary-700 to-sky-600 p-7 text-white shadow-lg shadow-primary-600/15 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-2 border border-white/20">
            <ChatBubbleLeftRightIcon className="w-4 h-4" />
            Không gian thảo luận &amp; Học nhóm môn Cơ sở dữ liệu
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-1.5">
            Cộng Đồng &amp; Nhóm Học Tập
          </h1>
          <p className="text-primary-100 text-sm max-w-2xl">
            Kết nối bạn học cùng trình độ, nhắn tin trao đổi trực tiếp, đặt câu hỏi theo chủ đề và lập nhóm học tập cùng nhau.
          </p>
        </div>

        {friendsOverview && (
          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-white/15 px-4 py-2.5 rounded-2xl border border-white/20 text-center">
              <span className="block text-xl font-extrabold">{friendsOverview.total_community_students}</span>
              <span className="text-[11px] text-primary-100 font-semibold">Học viên cùng hệ thống</span>
            </div>
            <div className="bg-white/15 px-4 py-2.5 rounded-2xl border border-white/20 text-center">
              <span className="block text-xl font-extrabold">{friendsOverview.friends?.length || 0}</span>
              <span className="text-[11px] text-primary-100 font-semibold">Bạn học đã kết nối</span>
            </div>
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`p-3.5 rounded-2xl border text-sm font-semibold ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white border border-[#E2EAF4] rounded-2xl p-1.5 flex flex-wrap gap-1.5 shadow-xs">
        <button
          onClick={() => {
            setActiveTab('forum');
            setSelectedGroup(null);
          }}
          className={`flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'forum' ? 'bg-primary-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ChatBubbleLeftRightIcon className="w-4 h-4" />
          Diễn đàn hỏi đáp ({posts.length})
        </button>
        <button
          onClick={() => {
            setActiveTab('groups');
            setSelectedPost(null);
          }}
          className={`flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'groups' ? 'bg-primary-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <UserGroupIcon className="w-4 h-4" />
          Nhóm học tập ({groups.length})
        </button>
        <button
          onClick={() => {
            setActiveTab('peers');
            setSelectedPost(null);
            setSelectedGroup(null);
          }}
          className={`flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all relative ${
            activeTab === 'peers' ? 'bg-primary-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <UsersIcon className="w-4 h-4" />
          Bạn học &amp; Kết nối
          {(friendsOverview?.incoming_requests?.length || 0) > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold">
              {friendsOverview.incoming_requests.length}
            </span>
          )}
        </button>
      </div>

      {/* ================= TAB 1: DIỄN ĐÀN (Mục 26-29) ================= */}
      {activeTab === 'forum' && !selectedPost && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="card-modern p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
              <div className="relative flex-1">
                <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={forumSearch}
                  onChange={(e) => {
                    setForumSearch(e.target.value);
                    fetchForumPosts(forumTopicId, e.target.value);
                  }}
                  placeholder="Tìm kiếm câu hỏi SQL, chuẩn hóa, khóa ngoại..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2EAF4] bg-[#F7FAFE] text-sm focus:bg-white focus:border-primary-500 focus:outline-none"
                />
              </div>
              <select
                value={forumTopicId}
                onChange={(e) => {
                  setForumTopicId(e.target.value);
                  fetchForumPosts(e.target.value, forumSearch);
                }}
                className="rounded-xl border border-[#E2EAF4] bg-[#F7FAFE] px-3 py-2 text-sm text-slate-700 focus:bg-white focus:outline-none"
              >
                <option value="">Tất cả chủ đề</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={() => setShowNewPost((v) => !v)}
              className="btn-primary inline-flex items-center justify-center gap-1.5 text-xs font-bold px-4 py-2.5"
            >
              <PlusIcon className="w-4 h-4" />
              Đặt câu hỏi mới
            </button>
          </div>

          {/* New Post Form */}
          {showNewPost && (
            <form onSubmit={handleCreatePost} className="card-modern p-5 space-y-3 border-primary-200">
              <h3 className="text-sm font-bold text-slate-900">Tạo chủ đề thảo luận mới</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  minLength={5}
                  value={newPostTitle}
                  onChange={(e) => setNewPostTitle(e.target.value)}
                  placeholder="Tiêu đề câu hỏi (ví dụ: Sự khác nhau giữa 3NF và BCNF?)"
                  className="sm:col-span-2 rounded-xl border border-[#E2EAF4] px-3.5 py-2 text-sm focus:border-primary-500 focus:outline-none"
                />
                <select
                  value={newPostTopic}
                  onChange={(e) => setNewPostTopic(e.target.value)}
                  className="rounded-xl border border-[#E2EAF4] px-3 py-2 text-sm text-slate-700"
                >
                  <option value="">Chủ đề chung</option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={4}
                required
                minLength={10}
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
                placeholder="Mô tả chi tiết câu hỏi hoặc đoạn truy vấn SQL bạn đang gặp khó khăn..."
                className="w-full rounded-xl border border-[#E2EAF4] px-3.5 py-2.5 text-sm focus:border-primary-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewPost(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  Hủy
                </button>
                <button type="submit" className="btn-primary text-xs px-5 py-2">
                  Đăng câu hỏi
                </button>
              </div>
            </form>
          )}

          {/* Post List */}
          <div className="space-y-3">
            {posts.length > 0 ? (
              posts.map((p) => (
                <div
                  key={p.id}
                  onClick={() => handleOpenPost(p.id)}
                  className="card-modern p-5 cursor-pointer hover:border-primary-300 hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 border border-primary-100">
                        {p.topic_name}
                      </span>
                      {p.is_resolved && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckBadgeIcon className="w-3.5 h-3.5" /> Đã có lời giải hữu ích
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">
                      {new Date(p.created_at).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mb-1">{p.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 mb-3">{p.content}</p>
                  <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-100">
                    <span>
                      Đăng bởi <strong className="text-slate-700">{p.author_name}</strong>
                    </span>
                    <div className="flex items-center gap-4">
                      <span>{p.comments_count} bình luận</span>
                      <span>{p.views_count} lượt xem</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="card-modern p-10 text-center">
                <p className="text-sm font-semibold text-slate-600 mb-1">Chưa có câu hỏi nào trong diễn đàn.</p>
                <p className="text-xs text-slate-400">Hãy là người đầu tiên đặt câu hỏi thảo luận về Cơ sở dữ liệu!</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* FORUM POST DETAIL & COMMENTS (Mục 27, 28, 29) */}
      {activeTab === 'forum' && selectedPost && (
        <div className="space-y-4">
          <button
            onClick={() => setSelectedPost(null)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-700 hover:underline"
          >
            <ArrowLeftIcon className="w-4 h-4" /> Quay lại danh sách diễn đàn
          </button>

          <div className="card-modern p-6">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 border border-primary-100">
                    {selectedPost.topic_name}
                  </span>
                  {selectedPost.is_resolved && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckBadgeIcon className="w-4 h-4" /> Đã giải quyết
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-extrabold text-slate-900">{selectedPost.title}</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Đăng bởi <strong className="text-slate-700">{selectedPost.author_name}</strong> •{' '}
                  {new Date(selectedPost.created_at).toLocaleString('vi-VN')}
                </p>
              </div>
              <button
                onClick={() => handleReport('forum_post', selectedPost.id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-rose-600"
                title="Báo cáo bài viết vi phạm"
              >
                <FlagIcon className="w-4 h-4" /> Báo cáo
              </button>
            </div>
            <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed pt-3 border-t border-slate-100">
              {selectedPost.content}
            </p>
          </div>

          {/* Comment Box with @mention */}
          <form onSubmit={handleAddComment} className="card-modern p-5 space-y-3 relative">
            <label className="block text-xs font-bold text-slate-700">
              Viết câu trả lời / bình luận (gõ <span className="text-primary-600">@tên</span> để gắn thẻ người học)
            </label>
            <textarea
              rows={3}
              required
              value={commentText}
              onChange={(e) => handleMentionInput(e.target.value, setCommentText)}
              placeholder="Chia sẻ lời giải hoặc gợi ý của bạn..."
              className="w-full rounded-xl border border-[#E2EAF4] px-3.5 py-2.5 text-sm focus:border-primary-500 focus:outline-none"
            />
            {mentionSuggestions.length > 0 && (
              <div className="bg-white border border-primary-200 rounded-xl shadow-md p-1.5 space-y-1 max-w-xs">
                {mentionSuggestions.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => insertMention(u.email, commentText, setCommentText)}
                    className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-primary-50 text-xs flex items-center justify-between"
                  >
                    <span className="font-bold text-slate-800">{u.full_name}</span>
                    <span className="text-slate-400">@{u.email}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="flex justify-end">
              <button type="submit" className="btn-primary text-xs px-5 py-2 inline-flex items-center gap-1.5">
                <PaperAirplaneIcon className="w-4 h-4" /> Gửi bình luận
              </button>
            </div>
          </form>

          {/* Comments List */}
          <div className="space-y-3">
            {selectedPost.comments?.map((c) => (
              <div
                key={c.id}
                className={`card-modern p-4 ${c.is_helpful ? 'border-emerald-300 bg-emerald-50/30' : ''}`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{c.author_name}</span>
                    <span className="text-xs text-slate-400">@{c.author_email}</span>
                    {c.is_helpful && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        <CheckBadgeIcon className="w-3.5 h-3.5" /> Câu trả lời hữu ích
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {new Date(c.created_at).toLocaleString('vi-VN')}
                  </span>
                </div>
                <p className="text-sm text-slate-700 whitespace-pre-line mb-3">{c.content}</p>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    onClick={() => handleToggleHelpful(c.id)}
                    className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-lg border transition-colors ${
                      c.user_voted_helpful
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700'
                    }`}
                  >
                    <HandThumbUpIcon className="w-3.5 h-3.5" />
                    Hữu ích ({c.helpful_count})
                  </button>
                  <button
                    onClick={() => handleReport('forum_comment', c.id)}
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600"
                  >
                    <FlagIcon className="w-3.5 h-3.5" /> Báo cáo
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 2: NHÓM HỌC TẬP (Mục 23, 24, 25) ================= */}
      {activeTab === 'groups' && !selectedGroup && (
        <div className="space-y-4">
          <div className="card-modern p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <form onSubmit={handleJoinByCode} className="flex gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <KeyIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="Nhập mã mời nhóm (VD: A1B2C3D4)"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2EAF4] bg-[#F7FAFE] text-sm uppercase focus:bg-white focus:border-primary-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold"
              >
                Tham gia
              </button>
            </form>
            <button
              onClick={() => setShowNewGroup((v) => !v)}
              className="btn-primary inline-flex items-center justify-center gap-1.5 text-xs font-bold px-4 py-2.5"
            >
              <PlusIcon className="w-4 h-4" /> Tạo nhóm học tập
            </button>
          </div>

          {showNewGroup && (
            <form onSubmit={handleCreateGroup} className="card-modern p-5 space-y-3 border-primary-200">
              <h3 className="text-sm font-bold text-slate-900">Tạo nhóm học tập mới</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  minLength={3}
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Tên nhóm (VD: Ôn thi SQL Nâng cao K22)"
                  className="rounded-xl border border-[#E2EAF4] px-3.5 py-2 text-sm focus:border-primary-500 focus:outline-none"
                />
                <select
                  value={newGroupTopic}
                  onChange={(e) => setNewGroupTopic(e.target.value)}
                  className="rounded-xl border border-[#E2EAF4] px-3 py-2 text-sm text-slate-700"
                >
                  <option value="">Tất cả chủ đề CSDL</option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                value={newGroupDesc}
                onChange={(e) => setNewGroupDesc(e.target.value)}
                placeholder="Mô tả mục tiêu học tập của nhóm..."
                className="w-full rounded-xl border border-[#E2EAF4] px-3.5 py-2 text-sm focus:border-primary-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewGroup(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  Hủy
                </button>
                <button type="submit" className="btn-primary text-xs px-5 py-2">
                  Tạo nhóm
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.length > 0 ? (
              groups.map((g) => (
                <div key={g.id} className="card-modern p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 border border-primary-100">
                        {g.topic_name || 'Cơ sở dữ liệu'}
                      </span>
                      <span className="text-xs font-semibold text-slate-400">{g.member_count} thành viên</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mb-1">{g.name}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {g.description || 'Nhóm cùng học tập, trao đổi bài tập và chia sẻ tài liệu.'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <span className="text-[11px] font-mono text-slate-400">Mã: {g.invite_code}</span>
                    {g.is_member ? (
                      <button
                        onClick={() => handleOpenGroup(g.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold"
                      >
                        Vào phòng nhóm
                      </button>
                    ) : (
                      <button
                        onClick={() => handleJoinGroup(g.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-primary-50 hover:bg-primary-100 text-primary-700 text-xs font-bold"
                      >
                        Tham gia nhóm
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="md:col-span-2 lg:col-span-3 card-modern p-10 text-center">
                <p className="text-sm font-semibold text-slate-600 mb-1">Chưa có nhóm học tập nào.</p>
                <p className="text-xs text-slate-400">Hãy tạo nhóm đầu tiên và mời bạn bè cùng học Cơ sở dữ liệu!</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STUDY GROUP ROOM (Mục 24 & 25) */}
      {activeTab === 'groups' && selectedGroup && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSelectedGroup(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-700 hover:underline"
            >
              <ArrowLeftIcon className="w-4 h-4" /> Quay lại danh sách nhóm
            </button>
            <span className="text-xs font-mono bg-white px-3 py-1 rounded-lg border border-[#E2EAF4] text-slate-600">
              Mã mời: <strong>{selectedGroup.invite_code}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Group Chat & Resource Sharing */}
            <div className="lg:col-span-2 card-modern flex flex-col h-[560px] overflow-hidden">
              <div className="p-4 border-b border-[#E2EAF4] bg-[#F7FAFE]">
                <h2 className="text-base font-bold text-slate-900">{selectedGroup.name}</h2>
                <p className="text-xs text-slate-500">{selectedGroup.description || 'Phòng trao đổi nhóm học tập'}</p>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
                {selectedGroup.messages?.length > 0 ? (
                  selectedGroup.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3.5 rounded-2xl border max-w-[85%] ${
                        m.user_id === user?.id
                          ? 'ml-auto bg-[#EAF4FF] border-primary-200'
                          : 'bg-slate-50 border-slate-200/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-1">
                        <span className="text-xs font-bold text-slate-900">{m.author_name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-400">
                            {new Date(m.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {m.user_id !== user?.id && (
                            <button
                              onClick={() => handleReport('group_message', m.id)}
                              className="text-slate-400 hover:text-rose-600"
                              title="Báo cáo tin nhắn"
                            >
                              <FlagIcon className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-slate-700 whitespace-pre-line">{m.content}</p>
                      {m.attachment_url && (
                        <a
                          href={m.attachment_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-primary-700 bg-white px-3 py-1.5 rounded-lg border border-primary-200 hover:bg-primary-50"
                        >
                          <PaperClipIcon className="w-3.5 h-3.5" />
                          {m.attachment_name || 'Tải tài liệu đính kèm'}
                        </a>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 text-center py-12">
                    Chưa có tin nhắn nào. Hãy gửi lời chào hoặc câu hỏi đầu tiên cho nhóm!
                  </p>
                )}
              </div>

              <form onSubmit={handleSendGroupMessage} className="p-3.5 border-t border-[#E2EAF4] bg-[#F7FAFE] space-y-2">
                {attachedFile && (
                  <div className="flex items-center justify-between text-xs bg-primary-50 text-primary-800 px-3 py-1.5 rounded-lg border border-primary-200">
                    <span>Đính kèm: {attachedFile.attachment_name}</span>
                    <button type="button" onClick={() => setAttachedFile(null)} className="font-bold text-rose-600">
                      Bỏ
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer p-2 rounded-xl border border-[#E2EAF4] bg-white text-slate-600 hover:text-primary-600">
                    <PaperClipIcon className="w-5 h-5" />
                    <input
                      type="file"
                      className="hidden"
                      disabled={uploadingFile}
                      onChange={handleUploadAttachment}
                    />
                  </label>
                  <input
                    type="text"
                    value={msgText}
                    onChange={(e) => handleMentionInput(e.target.value, setMsgText)}
                    placeholder="Nhập tin nhắn, câu hỏi hoặc @tên thành viên..."
                    className="flex-1 rounded-xl border border-[#E2EAF4] bg-white px-3.5 py-2 text-sm focus:border-primary-500 focus:outline-none"
                  />
                  <button type="submit" className="btn-primary px-4 py-2 text-xs inline-flex items-center gap-1">
                    <PaperAirplaneIcon className="w-4 h-4" /> Gửi
                  </button>
                </div>
              </form>
            </div>

            {/* Members Management Panel (Mục 24) */}
            <div className="card-modern p-5 space-y-4 h-fit">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Thành viên ({selectedGroup.members?.length || 0})
                </h3>
                {selectedGroup.my_role === 'leader' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    Bạn là Trưởng nhóm
                  </span>
                )}
              </div>

              {selectedGroup.my_role === 'leader' && (
                <form onSubmit={handleInviteMember} className="flex gap-2">
                  <input
                    type="text"
                    value={inviteIdentifier}
                    onChange={(e) => setInviteIdentifier(e.target.value)}
                    placeholder="Tên đăng nhập / Email SV..."
                    className="flex-1 rounded-xl border border-[#E2EAF4] px-3 py-1.5 text-xs focus:border-primary-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <UserPlusIcon className="w-3.5 h-3.5" /> Mời
                  </button>
                </form>
              )}

              <div className="divide-y divide-slate-100">
                {selectedGroup.members?.map((mem) => (
                  <div key={mem.user_id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{mem.full_name}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        @{mem.email} • {mem.role === 'leader' ? 'Trưởng nhóm' : 'Thành viên'}
                      </p>
                    </div>
                    {selectedGroup.my_role === 'leader' && mem.user_id !== user?.id && (
                      <div className="flex items-center gap-1 shrink-0">
                        {mem.role !== 'leader' && (
                          <button
                            onClick={() => handlePromoteLeader(mem.user_id)}
                            title="Cấp quyền trưởng nhóm"
                            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                          >
                            <ShieldCheckIcon className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleRemoveMember(mem.user_id)}
                          title="Xóa khỏi nhóm"
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 3: BẠN HỌC & KẾT NỐI ================= */}
      {activeTab === 'peers' && (
        <PeerConnectTab
          friendsOverview={friendsOverview}
          onRefreshOverview={fetchFriendsOverview}
          onOpenChat={(peer) => {
            window.dispatchEvent(new CustomEvent('open-direct-chat', { detail: peer }));
          }}
          showToast={showToast}
        />
      )}
    </div>
  );
}
