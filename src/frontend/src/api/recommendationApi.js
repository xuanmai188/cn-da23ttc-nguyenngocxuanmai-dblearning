import axiosClient from './axiosClient';

export const recommendationApi = {

  // Dynamic Survey
  getActiveSurvey: () => axiosClient.get('/survey/active'),
  skipOnboarding: () => axiosClient.post('/survey/skip'),
  submitSurvey: (surveyId, data) => axiosClient.post(`/survey/${surveyId}/submit`, data),

  getRecommendations: (forceRefresh = false) => axiosClient.get(forceRefresh ? '/recommendations/?force_refresh=true' : '/recommendations/'),
  getProfile: () => axiosClient.get('/recommendations/profile'),
  submitOnboarding: (data) => axiosClient.post('/recommendations/onboarding', data),
  trackClick: (recId) => axiosClient.post(`/recommendations/${recId}/click`),
  trackItemClick: (itemId) => axiosClient.post(`/recommendations/item/${itemId}/click`)
};
