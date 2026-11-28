/* Authentication requests share the same origin and keep access tokens in memory. */
(function (root) {
  let token = null;
  let refreshInFlight = null;
  let refreshTimer = null;
  let currentUser = null;

  async function request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const response = await fetch(path, { ...options, headers, credentials: 'same-origin' });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(typeof data.detail === 'string' ? data.detail : '요청을 처리하지 못했어요.');
      error.status = response.status;
      error.code = data.code;
      error.details = data;
      throw error;
    }
    return data;
  }

  function acceptSession(data) {
    token = data.access_token;
    currentUser = data.user;
    clearTimeout(refreshTimer);
    if (!data.consent_required && Number.isFinite(data.expires_in)) {
      refreshTimer = setTimeout(() => { void root.MomentAuth.refresh().catch(() => {}); },
        Math.max(1000, (data.expires_in - 60) * 1000));
    }
    return data;
  }

  root.MomentAuth = {
    policies: () => request('/api/auth/consent-policies'),
    login: async (login_id, password) => acceptSession(await request('/api/auth/login', {
      method: 'POST', body: JSON.stringify({ login_id, password }),
    })),
    register: async (data) => acceptSession(await request('/api/auth/register', {
      method: 'POST', body: JSON.stringify(data),
    })),
    updateConsents: async (consents) => acceptSession(await request('/api/auth/consents', {
      method: 'PUT', body: JSON.stringify({ consents }),
    })),
    refresh: async () => {
      if (!refreshInFlight) {
        refreshInFlight = request('/api/auth/refresh', { method: 'POST' })
          .then(acceptSession).finally(() => { refreshInFlight = null; });
      }
      return refreshInFlight;
    },
    logout: async () => {
      try { return await request('/api/auth/logout', { method: 'POST' }); }
      finally { token = null; currentUser = null; clearTimeout(refreshTimer); }
    },
    me: () => request('/api/auth/me'),
    user: () => currentUser,
    request: async (path, options = {}) => {
      try { return await request(path, options); }
      catch (error) {
        if (error.status !== 401) throw error;
        await root.MomentAuth.refresh();
        return request(path, options);
      }
    },
  };
})(globalThis);
