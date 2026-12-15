import axiosClient from './axiosClient';

export const studyPlanApi = {
  getStudyPlan: () => axiosClient.get('/study-plan'),
  updateStudyPlan: (data) => axiosClient.put('/study-plan', data),
  rebalanceStudyPlan: () => axiosClient.post('/study-plan/rebalance'),
  getNotifications: (limit = 20) => axiosClient.get(`/study-plan/notifications?limit=${limit}`),
  markNotificationRead: (id) => axiosClient.post(`/study-plan/notifications/${id}/read`),
  markAllNotificationsRead: () => axiosClient.post('/study-plan/notifications/read-all'),
};
