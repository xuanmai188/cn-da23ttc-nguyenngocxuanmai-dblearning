import axiosClient from './axiosClient';

export const communityApi = {
  // Mention search
  searchUsers: (q = '') => axiosClient.get(`/community/users/search?q=${encodeURIComponent(q)}`),

  // Study Groups
  getGroups: () => axiosClient.get('/community/groups'),
  createGroup: (data) => axiosClient.post('/community/groups', data),
  joinGroup: (groupId) => axiosClient.post(`/community/groups/${groupId}/join`),
  joinGroupByCode: (invite_code) => axiosClient.post('/community/groups/join-by-code', { invite_code }),
  leaveGroup: (groupId) => axiosClient.post(`/community/groups/${groupId}/leave`),
  getGroupDetail: (groupId) => axiosClient.get(`/community/groups/${groupId}`),
  inviteMember: (groupId, identifier) => axiosClient.post(`/community/groups/${groupId}/invite`, { identifier }),
  removeMember: (groupId, userId) => axiosClient.delete(`/community/groups/${groupId}/members/${userId}`),
  updateMemberRole: (groupId, userId, role) =>
    axiosClient.put(`/community/groups/${groupId}/members/${userId}/role`, { role }),
  postGroupMessage: (groupId, data) => axiosClient.post(`/community/groups/${groupId}/messages`, data),
  uploadGroupAttachment: (groupId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return axiosClient.post(`/community/groups/${groupId}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  // Forum
  getForumPosts: (params = {}) => {
    const sp = new URLSearchParams();
    if (params.topic_id) sp.set('topic_id', params.topic_id);
    if (params.search) sp.set('search', params.search);
    const qs = sp.toString();
    return axiosClient.get(qs ? `/community/forum/posts?${qs}` : '/community/forum/posts');
  },
  createForumPost: (data) => axiosClient.post('/community/forum/posts', data),
  getForumPostDetail: (postId) => axiosClient.get(`/community/forum/posts/${postId}`),
  addComment: (postId, data) => axiosClient.post(`/community/forum/posts/${postId}/comments`, data),
  toggleHelpful: (commentId) => axiosClient.post(`/community/forum/comments/${commentId}/helpful`),

  // Reports & Admin Moderation
  reportContent: (data) => axiosClient.post('/community/reports', data),
  adminGetReports: (status = '') =>
    axiosClient.get(status ? `/community/admin/reports?status=${status}` : '/community/admin/reports'),
  adminReviewReport: (reportId, data) => axiosClient.post(`/community/admin/reports/${reportId}/review`, data),

  // Peer Discovery, Friendships & Direct Messaging 1-1
  getConversations: (params = {}) => {
    const sp = new URLSearchParams();
    if (params.search) sp.set('search', params.search);
    if (params.unread_only) sp.set('unread_only', 'true');
    const qs = sp.toString();
    return axiosClient.get(qs ? `/community/conversations?${qs}` : '/community/conversations');
  },
  getPeerSuggestions: (search = '', limit = 12) => {
    const sp = new URLSearchParams();
    if (search) sp.set('search', search);
    sp.set('limit', String(limit));
    return axiosClient.get(`/community/peers/suggestions?${sp.toString()}`);
  },
  getFriendsOverview: () => axiosClient.get('/community/friends'),
  sendFriendRequest: (userId) => axiosClient.post(`/community/friends/request/${userId}`),
  respondFriendRequest: (friendshipId, action) =>
    axiosClient.post(`/community/friends/respond/${friendshipId}`, { action }),
  removeFriendOrCancel: (userId) => axiosClient.delete(`/community/friends/${userId}`),
  getDirectMessages: (peerId) => axiosClient.get(`/community/messages/${peerId}`),
  uploadDirectAttachment: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return axiosClient.post('/community/messages/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  sendDirectMessage: (peerId, payload) =>
    axiosClient.post(
      `/community/messages/${peerId}`,
      typeof payload === 'string' ? { content: payload } : payload
    ),
};
