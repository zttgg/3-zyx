/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_notifications.js —— 互动消息中心：分类筛选、未读标记、全部已读、跳转作品
 * 接口：GET /api/me/notifications、PATCH /api/me/notifications/:id/read、PATCH /api/me/notifications/read-all
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, toast, timeAgo } = ExtUI;
  const tabBox = document.querySelector('[data-tabs]');
  const listBox = document.querySelector('[data-list]');
  const emptyBox = document.querySelector('[data-empty]');
  const summary = document.querySelector('[data-summary]');
  const state = { type: 'all', list: [], counts: {}, unread: 0 };

  const TABS = [
    { key: 'all', label: '全部' },
    { key: 'like', label: '赞' },
    { key: 'comment', label: '评论' },
    { key: 'mention', label: '@我' },
    { key: 'follow', label: '关注' },
    { key: 'system', label: '系统' }
  ];
  const TYPE_ICON = { like: '♥', comment: '💬', mention: '@', follow: '＋', system: '🔔' };

  function renderTabs() {
    tabBox.innerHTML = TABS.map((tab) => {
      const info = state.counts[tab.key] || {};
      const unread = tab.key === 'all' ? state.unread : Number(info.unread || 0);
      return `<button class="zyx_x_tab ${state.type === tab.key ? 'is_active' : ''}" type="button" data-type="${tab.key}">
        ${tab.label}${unread ? `<span class="zyx_x_dot">${unread}</span>` : ''}
      </button>`;
    }).join('');
  }

  function renderList() {
    if (!state.list.length) {
      listBox.innerHTML = '';
      emptyBox.hidden = false;
      summary.textContent = '这一类暂时没有消息';
      return;
    }
    emptyBox.hidden = true;
    summary.textContent = `共 ${state.list.length} 条消息 · ${state.unread} 条未读`;
    listBox.innerHTML = state.list.map((item) => `
      <article class="zyx_x_card" data-id="${item.id}" data-video="${item.video_id || ''}" style="position:relative">
        <div class="zyx_x_row">
          <span style="flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:14px;background:rgba(254,44,85,.16);color:var(--dy-red)">${TYPE_ICON[item.type] || '🔔'}</span>
          <div class="zyx_x_grow">
            <p class="zyx_x_sub"><b>${escape(item.actor_name)}</b> ${escape(item.content)}</p>
            <p class="zyx_x_muted">${timeAgo(item.created_at)}</p>
          </div>
          ${item.is_read ? '' : '<span style="flex:none;width:7px;height:7px;border-radius:50%;background:var(--dy-red)"></span>'}
        </div>
      </article>`).join('');
  }

  async function load() {
    try {
      const data = await ExtApi.me.notifications(state.type);
      state.list = data.list || [];
      state.counts = data.counts || {};
      state.unread = data.unread || 0;
      renderTabs();
      renderList();
    } catch (error) {
      summary.textContent = '读取失败：' + error.message;
      toast(error.message);
    }
  }

  tabBox.addEventListener('click', (event) => {
    const button = event.target.closest('[data-type]');
    if (!button) return;
    state.type = button.getAttribute('data-type');
    load();
  });

  listBox.addEventListener('click', async (event) => {
    const card = event.target.closest('[data-id]');
    if (!card) return;
    const id = card.getAttribute('data-id');
    const videoId = card.getAttribute('data-video');
    try {
      await ExtApi.me.readOne(id);
      if (videoId) return location.assign('detail.html?id=' + videoId);
      load();
    } catch (error) {
      toast(error.message);
    }
  });

  document.querySelector('[data-read-all]').addEventListener('click', async () => {
    try {
      const result = await ExtApi.me.readAll();
      toast(`已把 ${result.updated} 条消息标记为已读`);
      load();
    } catch (error) {
      toast(error.message);
    }
  });

  load();
})();
