import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

const getStoredToken = () =>
  localStorage.getItem('lfd_token') || sessionStorage.getItem('lfd_token');

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnreadCount = useCallback(async () => {
    if (!getStoredToken()) {
      setUnreadCount(0);
      return;
    }
    try {
      const { data } = await api.get('/notifications');
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore transient polling failures
    }
  }, []);

  const loadUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      await fetchUnreadCount();
    } catch {
      localStorage.removeItem('lfd_token');
      sessionStorage.removeItem('lfd_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [fetchUnreadCount]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const persistToken = (token, rememberMe = true) => {
    localStorage.removeItem('lfd_token');
    sessionStorage.removeItem('lfd_token');
    if (rememberMe) {
      localStorage.setItem('lfd_token', token);
    } else {
      sessionStorage.setItem('lfd_token', token);
    }
  };

  const login = async (identifier, password, rememberMe = true) => {
    const { data } = await api.post('/auth/login', { identifier, password });
    persistToken(data.token, rememberMe);
    setUser(data.user);
    await fetchUnreadCount();
    return data.user;
  };

  const adminLogin = async (email, password) => {
    const { data } = await api.post('/auth/admin/login', { email, password });
    persistToken(data.token, true);
    setUser(data.user);
    await fetchUnreadCount();
    return data.user;
  };

  const adminRegister = async (payload) => {
    const { data } = await api.post('/auth/admin/register', payload);
    persistToken(data.token, true);
    setUser(data.user);
    await fetchUnreadCount();
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    persistToken(data.token, true);
    setUser(data.user);
    await fetchUnreadCount();
    return data.user;
  };

  const logout = () => {
    api.post('/auth/logout').catch(() => {});
    localStorage.removeItem('lfd_token');
    sessionStorage.removeItem('lfd_token');
    setUser(null);
    setUnreadCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadCount,
        setUnreadCount,
        fetchUnreadCount,
        refreshUser: loadUser,
        login,
        adminLogin,
        adminRegister,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
