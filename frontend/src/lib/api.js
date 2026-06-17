import axios from 'axios';
import { API_URL } from './env.js';

const ACCESS_KEY = 'cc.accessToken';
const REFRESH_KEY = 'cc.refreshToken';

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY);
}
export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY);
}
export function setTokens({ accessToken, refreshToken }) {
  if (accessToken) localStorage.setItem(ACCESS_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
}
export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (!original || original._retry) return Promise.reject(error);

    const isAuth401 = error.response?.status === 401;
    const refreshToken = getRefreshToken();
    const isRefreshCall = original.url?.includes('/auth/refresh');

    if (!isAuth401 || !refreshToken || isRefreshCall) {
      return Promise.reject(error);
    }

    original._retry = true;
    try {
      refreshing = refreshing || axios.post(`${API_URL}/auth/refresh`, { refreshToken });
      const { data } = await refreshing;
      setTokens(data);
      refreshing = null;
      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(original);
    } catch (refreshErr) {
      refreshing = null;
      clearTokens();
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
      return Promise.reject(refreshErr);
    }
  }
);

export default api;
