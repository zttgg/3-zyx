/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_ext-api.js —— 扩展功能统一请求封装与页面工具
 * 覆盖：稍后再看、收藏夹、播放设置、投屏、合集、购物车、订单、商品、
 *       团购、直播间、字幕、模板、作品数据、互动消息、群聊、设置、钱包
 * 说明：所有请求都把「请求地址 / 请求体 / 响应 JSON」打印到控制台，便于答辩核对。
 * 作者：24001011029 赵雨欣
 */
(function (global) {
  'use strict';

  const TOKEN_KEY = 'douyin_session_token';

  function token() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (_) { return ''; }
  }

  async function request(path, options) {
    const opt = options || {};
    const method = opt.method || 'GET';
    const headers = { Accept: 'application/json' };
    if (token()) headers['X-Session-Token'] = token();
    if (opt.body !== undefined) headers['Content-Type'] = 'application/json';
    console.log('[扩展接口 请求]', method, path, opt.body || '');
    const resp = await fetch(path, {
      method,
      headers,
      body: opt.body === undefined ? undefined : JSON.stringify(opt.body)
    });
    let payload;
    try { payload = await resp.json(); } catch (_) { payload = { code: -1, msg: '服务器返回了无效 JSON', data: null }; }
    console.log('[扩展接口 响应]', path, payload);
    if (resp.status === 401) {
      try { localStorage.removeItem(TOKEN_KEY); } catch (_) {}
      console.warn('[扩展接口] 未登录或登录已过期，跳转登录页：', path);
      if (!/login\.html|register\.html/.test(location.pathname)) location.href = 'login.html';
    }
    if (!resp.ok || payload.code !== 0) {
      const err = new Error(payload.msg || ('请求失败（' + resp.status + '）'));
      err.code = payload.code;
      throw err;
    }
    return payload.data;
  }

  const get = (path) => request(path);
  const post = (path, body) => request(path, { method: 'POST', body: body || {} });
  const patch = (path, body) => request(path, { method: 'PATCH', body: body || {} });
  const put = (path, body) => request(path, { method: 'PUT', body: body || {} });
  const del = (path) => request(path, { method: 'DELETE' });

  const qs = (params) => {
    const search = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') search.set(k, v); });
    const text = search.toString();
    return text ? '?' + text : '';
  };

  const ExtApi = {
    tokenKey: TOKEN_KEY,
    request,
    /* 观看 */
    watchLater: {
      list: () => get('/api/watchlater'),
      add: (videoId, progress) => post('/api/watchlater', { videoId, progress: progress || 0 }),
      remove: (videoId) => del('/api/watchlater/' + encodeURIComponent(videoId)),
      clear: () => del('/api/watchlater')
    },
    favorites: {
      folders: () => get('/api/favorites/folders'),
      create: (body) => post('/api/favorites/folders', body),
      update: (id, body) => patch('/api/favorites/folders/' + id, body),
      remove: (id) => del('/api/favorites/folders/' + id),
      videos: (id) => get('/api/favorites/folders/' + id + '/videos'),
      addItem: (folderId, videoId) => post('/api/favorites/items', { folderId, videoId }),
      removeItem: (folderId, videoId) => del('/api/favorites/folders/' + folderId + '/items/' + videoId)
    },
    playback: {
      get: (videoId) => get('/api/playback/' + videoId),
      save: (videoId, body) => put('/api/playback/' + videoId, body)
    },
    cast: {
      devices: () => get('/api/cast/devices'),
      logs: () => get('/api/cast/logs'),
      add: (body) => post('/api/cast/logs', body)
    },
    collections: {
      list: (params) => get('/api/collections' + qs(params)),
      get: (id) => get('/api/collections/' + id)
    },
    cart: {
      list: () => get('/api/cart'),
      add: (productId, quantity) => post('/api/cart', { productId, quantity: quantity || 1 }),
      update: (id, body) => patch('/api/cart/' + id, body),
      remove: (id) => del('/api/cart/' + id),
      selectAll: (selected) => patch('/api/cart/select-all', { selected })
    },
    orders: {
      list: (status) => get('/api/orders' + qs({ status })),
      create: (body) => post('/api/orders', body),
      get: (id) => get('/api/orders/' + id),
      action: (id, action) => post('/api/orders/' + id + '/' + action)
    },
    products: {
      get: (id) => get('/api/products/' + id),
      review: (id, body) => post('/api/products/' + id + '/reviews', body)
    },
    groupbuy: {
      list: (params) => get('/api/groupbuy' + qs(params)),
      get: (id) => get('/api/groupbuy/' + id),
      buy: (id, quantity) => post('/api/groupbuy/' + id + '/orders', { quantity: quantity || 1 }),
      orders: () => get('/api/groupbuy-orders')
    },
    live: {
      gifts: () => get('/api/live/gifts'),
      room: (id) => get('/api/live/rooms/' + id),
      messages: (id) => get('/api/live/rooms/' + id + '/messages'),
      send: (id, content) => post('/api/live/rooms/' + id + '/messages', { content }),
      gift: (id, giftId, count) => post('/api/live/rooms/' + id + '/gifts', { giftId, count: count || 1 })
    },
    creator: {
      subtitle: (videoId) => get('/api/creator/subtitles/' + videoId),
      saveSubtitle: (videoId, body) => post('/api/creator/subtitles/' + videoId, body),
      templates: (params) => get('/api/creator/templates' + qs(params)),
      useTemplate: (id) => post('/api/creator/templates/' + id + '/use'),
      worksStats: () => get('/api/creator/works-stats')
    },
    /* 内容公共列表（音乐库 / 视频 / 商品 / 直播） */
    content: {
      music: (params) => get('/api/music' + qs(params)),
      videos: (params) => get('/api/videos' + qs(params)),
      products: (params) => get('/api/products' + qs(params)),
      lives: (params) => get('/api/lives' + qs(params))
    },
    me: {
      notifications: (type) => get('/api/me/notifications' + qs({ type })),
      readOne: (id) => patch('/api/me/notifications/' + id + '/read'),
      readAll: () => patch('/api/me/notifications/read-all'),
      groups: () => get('/api/me/groups'),
      group: (id) => get('/api/me/groups/' + id),
      sendGroup: (id, content) => post('/api/me/groups/' + id + '/messages', { content }),
      settings: () => get('/api/me/settings'),
      saveSettings: (body) => patch('/api/me/settings', body),
      wallet: () => get('/api/me/wallet'),
      recharge: (amount) => post('/api/me/wallet/recharge', { amount }),
      withdraw: (amount) => post('/api/me/wallet/withdraw', { amount })
    }
  };

  /* ---------------- 页面工具 ---------------- */
  const escape = (value) => String(value === undefined || value === null ? '' : value)
    .replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  const money = (value) => Number(value || 0).toFixed(2);

  const count = (value) => {
    const num = Number(value || 0);
    if (num >= 100000000) return (num / 100000000).toFixed(1) + '亿';
    if (num >= 10000) return (num / 10000).toFixed(1) + '万';
    return String(num);
  };

  let toastTimer = null;
  function toast(message) {
    let box = document.querySelector('[data-ext-toast]');
    if (!box) {
      box = document.createElement('div');
      box.className = 'zyx_x_toast';
      box.setAttribute('data-ext-toast', '');
      (document.querySelector('.zyx_phone') || document.body).appendChild(box);
    }
    box.textContent = message;
    box.classList.add('is_show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove('is_show'), 1800);
  }

  function openSheet(id) {
    const sheet = document.querySelector('[data-sheet="' + id + '"]');
    const mask = document.querySelector('[data-mask]');
    if (sheet) sheet.classList.add('is_open');
    if (mask) mask.classList.add('is_open');
  }
  function closeSheet() {
    document.querySelectorAll('[data-sheet]').forEach((el) => el.classList.remove('is_open'));
    const mask = document.querySelector('[data-mask]');
    if (mask) mask.classList.remove('is_open');
  }

  function timeAgo(value) {
    if (!value) return '';
    const time = new Date(String(value).replace(' ', 'T')).getTime();
    if (Number.isNaN(time)) return String(value).slice(0, 16);
    const diff = Date.now() - time;
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' 分钟前';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' 小时前';
    if (diff < 2592000000) return Math.floor(diff / 86400000) + ' 天前';
    return String(value).slice(0, 10);
  }

  const UI = { escape, money, count, toast, openSheet, closeSheet, timeAgo };

  global.ExtApi = ExtApi;
  global.ExtUI = UI;
})(window);
