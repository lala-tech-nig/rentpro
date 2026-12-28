(function () {
  const { API_BASE } = window.RENTPRO_CONFIG;

  const storage = {
    getAccess: () => localStorage.getItem('rp_access_token') || '',
    getRefresh: () => localStorage.getItem('rp_refresh_token') || '',
    setTokens: (access, refresh) => {
      if (access) localStorage.setItem('rp_access_token', access);
      if (refresh) localStorage.setItem('rp_refresh_token', refresh);
    },
    clear: () => {
      localStorage.removeItem('rp_access_token');
      localStorage.removeItem('rp_refresh_token');
      localStorage.removeItem('rp_user');
    },
    getUser: () => {
      try {
        return JSON.parse(localStorage.getItem('rp_user') || 'null');
      } catch {
        return null;
      }
    },
    setUser: (user) => {
      if (user) localStorage.setItem('rp_user', JSON.stringify(user));
    },
  };

  let refreshPromise = null;

  async function tryRefresh() {
    const refreshToken = storage.getRefresh();
    if (!refreshToken) return false;
    if (!refreshPromise) {
      refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ refreshToken, device: 'web' }),
      })
        .then(async (r) => {
          const data = await r.json().catch(() => ({}));
          if (r.ok && data.accessToken) {
            storage.setTokens(data.accessToken, data.refreshToken);
            storage.setUser(data.user);
            return true;
          }
          storage.clear();
          return false;
        })
        .catch(() => false)
        .finally(() => {
          refreshPromise = null;
        });
    }
    return refreshPromise;
  }

  async function request(path, options = {}, retried = false) {
    const headers = new Headers(options.headers || {});
    const isForm = options.body instanceof FormData;
    if (!isForm && options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const token = storage.getAccess();
    if (token) headers.set('Authorization', `Bearer ${token}`);

    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: 'include',
      body: isForm ? options.body : options.body ? JSON.stringify(options.body) : undefined,
    });

    const data = await res.json().catch(() => ({ success: false, message: 'Unexpected server response' }));

    if (res.status === 401 && data.code === 'TOKEN_EXPIRED' && !retried) {
      const ok = await tryRefresh();
      if (ok) return request(path, options, true);
    }

    if (!res.ok) {
      const err = new Error(data.message || `Request failed (${res.status})`);
      err.status = res.status;
      err.code = data.code;
      err.data = data;
      throw err;
    }
    return data;
  }

  window.API = {
    storage,
    get: (p) => request(p, { method: 'GET' }),
    post: (p, body) => request(p, { method: 'POST', body }),
    put: (p, body) => request(p, { method: 'PUT', body }),
    patch: (p, body) => request(p, { method: 'PATCH', body }),
    del: (p) => request(p, { method: 'DELETE' }),
    upload: (p, formData) => request(p, { method: 'POST', body: formData }),
    tryRefresh,
  };
})();
