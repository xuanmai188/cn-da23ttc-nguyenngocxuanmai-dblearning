import axiosClient from './axiosClient';

export const authApi = {
  login: (username, password) => {
    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);
    
    return axiosClient.post('/auth/login', formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
  },

  loginGoogle: (credential) => {
    return axiosClient.post('/auth/google', { credential });
  },
  
  register: (data) => {
    return axiosClient.post('/auth/register', data);
  },
  
  getMe: () => {
    return axiosClient.get('/auth/me');
  },

  updateProfile: (data) => {
    return axiosClient.put('/auth/me', data);
  },

  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return axiosClient.post('/auth/avatar/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  deleteAvatar: () => {
    return axiosClient.delete('/auth/avatar');
  },

  forgotPassword: (email) => {
    return axiosClient.post('/auth/forgot-password', { email });
  },

  resetPassword: (token, new_password) => {
    return axiosClient.post('/auth/reset-password', { token, new_password });
  }
};
