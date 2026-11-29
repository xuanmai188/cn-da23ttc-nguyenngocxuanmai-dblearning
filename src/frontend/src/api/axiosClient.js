import axios from 'axios';

const axiosClient = axios.create({
  baseURL: 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const detail = error.response?.data?.detail;
    // Phát hiện tài khoản bị khóa trên bất kỳ API nào
    if (
      detail === 'Tài khoản đã bị khóa' ||
      (typeof detail === 'string' && detail.toLowerCase().includes('tài khoản đã bị khóa'))
    ) {
      window.dispatchEvent(new CustomEvent('account-locked', { 
        detail: { message: detail } 
      }));
    } else if (error.response?.status === 401) {
      localStorage.removeItem('token');
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
