import axiosClient from './axiosClient';

export const gamificationApi = {
  getMyGamification: () => axiosClient.get('/gamification/me'),
  getPointHistory: (limit = 40) => axiosClient.get(`/gamification/history?limit=${limit}`),
  getLeaderboard: (period = 'all_time', limit = 20) =>
    axiosClient.get(`/gamification/leaderboard?period=${period}&limit=${limit}`),
  // Admin Config (Mục 40)
  getAdminConfig: () => axiosClient.get('/gamification/admin/config'),
  updatePointRule: (ruleId, data) => axiosClient.put(`/gamification/admin/rules/${ruleId}`, data),
  updateBadge: (badgeId, data) => axiosClient.put(`/gamification/admin/badges/${badgeId}`, data),
};
