import axiosClient from './axiosClient';

export const systemApi = {
  getHealth: () => axiosClient.get('/system/health'),
  getMetrics: () => axiosClient.get('/system/metrics'),
  getBackups: () => axiosClient.get('/system/backups'),
  createBackup: () => axiosClient.post('/system/backup'),
};
