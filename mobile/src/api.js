import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Replace with your machine LAN IP when testing on a physical phone, or your deployed HTTPS domain.
const DEFAULT_HOST = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
export const API_HOST = DEFAULT_HOST;
export const API_BASE = `${DEFAULT_HOST}/api`;

const ACCESS_KEY = 'rentpro_access';
const REFRESH_KEY = 'rentpro_refresh';
const USER_KEY = 'rentpro_user';

export const tokenStorage = {
  async save(access, refresh, user) {
    if (access) await SecureStore.setItemAsync(ACCESS_KEY, access);
    if (refresh) await SecureStore.setItemAsync(REFRESH_KEY, refresh);
    if (user) await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  },
  async getAccess() {
    return (await SecureStore.getItemAsync(ACCESS_KEY)) || '';
  },
  async getRefresh() {
    return (await SecureStore.getItemAsync(REFRESH_KEY)) || '';
  },
  async getUser() {
    const raw = await SecureStore.getItemAsync(USER_KEY);
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  async clear() {
    await SecureStore.deleteItemAsync(ACCESS_KEY);
    await SecureStore.deleteItemAsync(REFRESH_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
  },
};

export function resolveMediaUrl(url) {
  if (!url) return 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=900&q=80';
  if (url.startsWith('http')) return url;
  return `${API_HOST}${url}`;
}

async function tryRefresh() {
  const refreshToken = await tokenStorage.getRefresh();
  if (!refreshToken) return false;
  try {
    const r = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken, device: `mobile-${Platform.OS}` }),
    });
    const data = await r.json();
    if (r.ok && data.accessToken) {
      await tokenStorage.save(data.accessToken, data.refreshToken, data.user);
      return true;
    }
    await tokenStorage.clear();
    return false;
  } catch {
    return false;
  }
}

async function request(path, options = {}, retried = false) {
  const access = await tokenStorage.getAccess();
  const isForm = options.body instanceof FormData;
  const headers = { ...(options.headers || {}) };
  if (!isForm && options.body) headers['Content-Type'] = 'application/json';
  if (access) headers.Authorization = `Bearer ${access}`;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: isForm ? options.body : options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({ success: false, message: 'Network response error' }));

  if (res.status === 401 && data.code === 'TOKEN_EXPIRED' && !retried) {
    const ok = await tryRefresh();
    if (ok) return request(path, options, true);
  }
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

export const api = {
  get: (p) => request(p, { method: 'GET' }),
  post: (p, body) => request(p, { method: 'POST', body }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  patch: (p, body) => request(p, { method: 'PATCH', body }),
  upload: (p, formData) => request(p, { method: 'POST', body: formData }),
  tryRefresh,
};
