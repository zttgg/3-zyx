/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_fullstack-api.js —— 账号、作品与后台接口封装
 * 作者：24001011029 赵雨欣；时间：2026-12-04
 */
(function () {
  'use strict';
  const TOKEN_KEY = 'douyin_session_token';
  const safeLog = (value) => JSON.parse(JSON.stringify(value, (key, item) => /password|token|secret/i.test(key) ? '[已隐藏]' : item));
  async function request(path, options = {}) {
    const method = options.method || 'GET';
    const headers = { Accept: 'application/json', ...(options.headers || {}) };
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) headers['X-Session-Token'] = token;
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    const requestInfo = { method, path, body: options.body || null };
    console.log('[Douyin API 请求]', safeLog(requestInfo));
    const response = await fetch(path, { ...options, method, headers, body: options.body === undefined ? undefined : JSON.stringify(options.body) });
    let payload;
    try { payload = await response.json(); } catch (_) { payload = { code: -1, msg: '服务器返回了无效 JSON', data: null }; }
    console.log('[Douyin API 响应]', safeLog({ status: response.status, path, payload }));
    if (!response.ok || payload.code !== 0) {
      if (response.status === 401 && path.startsWith('/api/admin/')) localStorage.removeItem(TOKEN_KEY);
      throw new Error(payload.msg || `请求失败（${response.status}）`);
    }
    return payload.data;
  }
  window.DouyinApi = {
    tokenKey: TOKEN_KEY,
    request,
    me: () => request('/api/auth/me'),
    updateMe: (body) => request('/api/auth/me', { method: 'PATCH', body }),
    changePassword: (body) => request('/api/auth/password', { method: 'PATCH', body }),
    uploadProfileImage: (type, dataUrl) => request('/api/auth/upload', { method: 'POST', body: { type, dataUrl } }),
    login: (body) => request('/api/auth/login', { method: 'POST', body }),
    register: (body) => request('/api/auth/register', { method: 'POST', body }),
    categories: () => request('/api/categories'),
    videos: (params = {}) => request(`/api/videos?${new URLSearchParams(params)}`),
    searchVideos: (params = {}) => request(`/api/videos/search?${new URLSearchParams(params)}`),
    video: (id) => request(`/api/videos/${encodeURIComponent(id)}`),
    admin: {
      stats: () => request('/api/admin/stats'),
      list: (entity, params = {}) => request(`/api/admin/${entity}?${new URLSearchParams(params)}`),
      create: (entity, body) => request(`/api/admin/${entity}`, { method: 'POST', body }),
      update: (entity, id, body) => request(`/api/admin/${entity}/${id}`, { method: 'PATCH', body }),
      remove: (entity, id) => request(`/api/admin/${entity}/${id}`, { method: 'DELETE' })
    }
  };
})();
