/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_friends.js —— 朋友页：好友在线横排 + 朋友动态列表
 * 接口：GET /api/users（好友/推荐用户）、GET /api/videos（朋友动态）
 * 说明：抖音「朋友」页是熟人内容流，这里用后端用户表与作品表拼出同样的信息结构。
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, count } = ExtUI;
  const onlineBox = document.querySelector('[data-online]');
  const feedBox = document.querySelector('[data-feed]');

  function renderOnline(list) {
    if (!list.length) {
      onlineBox.innerHTML = '';
      return;
    }
    onlineBox.innerHTML = list.map((user) => `
      <a class="zyx_fr_person" href="profile.html">
        <img src="${escape(user.avatar || 'images/avatar01.png')}" alt="${escape(user.name)}">
        <p>${escape(user.name)}</p>
      </a>`).join('');
  }

  function timeAgo(value) {
    if (!value) return '';
    const time = new Date(String(value).replace(' ', 'T')).getTime();
    if (Number.isNaN(time)) return '';
    const diff = Date.now() - time;
    if (diff < 3600000) return Math.max(1, Math.floor(diff / 60000)) + ' 分钟前';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' 小时前';
    return Math.floor(diff / 86400000) + ' 天前';
  }

  function renderFeed(list) {
    if (!list.length) {
      feedBox.innerHTML = '<p class="zyx_x_muted" style="padding:8px 2px">朋友还没有新的动态</p>';
      return;
    }
    feedBox.innerHTML = list.map((video) => `
      <article class="zyx_fr_card">
        <div class="zyx_fr_head">
          <img src="${escape(video.avatar || 'images/avatar03.png')}" alt="${escape(video.author_name || '作者')}">
          <strong>${escape(video.author_name || '赵雨欣')}</strong>
          <span>${timeAgo(video.created_at)}</span>
        </div>
        <p class="zyx_fr_text">${escape(video.title || '')}</p>
        <a class="zyx_fr_cover" href="zyx_video.html">
          <img src="${escape(video.cover || 'images/cover01.png')}" alt="${escape(video.title || '作品封面')}" loading="lazy">
        </a>
        <div class="zyx_fr_acts">
          <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.3l-1.4-1.3C5.4 14.4 2 11.3 2 7.6 2 4.5 4.4 2 7.4 2c1.7 0 3.3.8 4.6 2.1C13.3 2.8 14.9 2 16.6 2 19.6 2 22 4.5 22 7.6c0 3.7-3.4 6.8-8.6 11.4L12 20.3z"/></svg>${count(video.likes)}</span>
          <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.4 9 9 0 0 1-3.8-.8L3 21l1.9-5a8.4 8.4 0 0 1-1-4A8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/></svg>${count(video.comments)}</span>
          <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 3.5l8 6.5-8 6.5v-4.1C7.4 12.7 4.6 15.3 3 19c0-6.3 3.4-10 10.5-10.7V3.5z"/></svg>${count(video.shares || 0)}</span>
        </div>
      </article>`).join('');
  }

  async function load() {
    try {
      const users = await ExtApi.request('/api/users?pageSize=8');
      renderOnline((users.list || []).slice(0, 8));
    } catch (error) {
      console.warn('[朋友页] 好友读取失败', error.message);
    }
    try {
      const videos = await ExtApi.content.videos({ pageSize: 6 });
      renderFeed(videos.list || []);
    } catch (error) {
      feedBox.innerHTML = '<p class="zyx_x_muted" style="padding:8px 2px">朋友动态读取失败：' + escape(error.message) + '</p>';
    }
  }

  load();
})();
