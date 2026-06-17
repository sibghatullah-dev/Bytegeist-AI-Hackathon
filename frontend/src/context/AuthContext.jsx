import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getAccessToken, setTokens, clearTokens } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
      clearTokens();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (getAccessToken()) fetchMe();
    else setLoading(false);

    const handleStorage = (e) => {
      if (e.key === 'cc.accessToken') {
        fetchMe();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [fetchMe]);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    if (data.twoFactorRequired) {
      return { twoFactorRequired: true, userId: data.userId, devOtp: data.devOtp };
    }
    setTokens(data);
    setUser(data.user);
    return { twoFactorRequired: false, user: data.user };
  }, []);

  const verifyTwoFactor = useCallback(async (userId, code) => {
    const { data } = await api.post('/auth/2fa/verify', { userId, code });
    setTokens(data);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  }, []);

  const verifyOtp = useCallback(async (email, code) => {
    const { data } = await api.post('/auth/verify-otp', { email, code });
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* ignore */
    }
    clearTokens();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async ({ name, phone }) => {
    const { data } = await api.patch('/auth/me', { name, phone });
    setUser(data.user);
    return data.user;
  }, []);

  const uploadPhoto = useCallback(async (file) => {
    const fd = new FormData();
    fd.append('photo', file);
    const { data } = await api.post('/auth/me/photo', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setUser((u) => (u ? { ...u, profilePhoto: data.profilePhoto } : u));
    return data.profilePhoto;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        verifyTwoFactor,
        register,
        verifyOtp,
        logout,
        refresh: fetchMe,
        updateProfile,
        uploadPhoto,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
