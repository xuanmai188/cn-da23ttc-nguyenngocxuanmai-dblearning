import { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/authApi';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const userData = await authApi.getMe();
          setUser(userData);
        } catch (error) {
          console.error("Failed to authenticate token", error);
          localStorage.removeItem('token');
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (username, password) => {
    const data = await authApi.login(username, password);
    localStorage.setItem('token', data.access_token || data.data?.access_token || data);
    const userData = await authApi.getMe();
    setUser(userData);
    return userData;
  };

  const loginWithGoogle = async (credential) => {
    const data = await authApi.loginGoogle(credential);
    localStorage.setItem('token', data.access_token || data.data?.access_token || data);
    const userData = await authApi.getMe();
    setUser(userData);
    return userData;
  };

  const register = async (userData) => {
    await authApi.register(userData);
    await login(userData.email, userData.password);
  };

  const refreshUser = async () => {
    try {
      const userData = await authApi.getMe();
      setUser(userData);
      return userData;
    } catch (e) {
      console.error("Failed to refresh user", e);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, loginWithGoogle, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);