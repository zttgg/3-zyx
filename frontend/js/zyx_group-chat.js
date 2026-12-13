/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_group-chat.js —— 群聊：群列表、进入群聊、发送群消息
 * 接口：GET /api/me/groups、GET /api/me/groups/:id、POST /api/me/groups/:id/messages
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, toast, timeAgo } = ExtUI;
  const listView = document.querySelector('[data-list-view]');
  const chatView = document.querySelector('[data-chat-view]');
  const groupsBox = document.querySelector('[data-groups]');
  const msgBox = document.querySelector('[data-messages]');
  const summary = document.querySelector('[data-summary]');
  const titleLabel = document.querySelector('[data-title]');
  const membersLabel = document.querySelector('[data-members]');
  const id = Number(new URLSearchParams(location.search).get('id') || 0);
  const state = { groupId: id || null, group: null };

  function renderGroups(list) {
    summary.textContent = `共 ${list.length} 个群聊`;
    groupsBox.innerHTML = list.map((group) => `
      <a class="zyx_x_card" href="zyx_group-chat.html?id=${group.id}">
        <div class="zyx_x_row">
          <img class="zyx_x_thumb" src="${escape(group.avatar)}" alt="${escape(group.name)}" style="width:48px;height:48px;border-radius:14px" loading="lazy">
          <div class="zyx_x_grow">
            <div class="zyx_x_row_between">
              <p class="zyx_x_strong">${escape(group.name)}</p>
              <span class="zyx_x_muted">${timeAgo(group.last_time)}</span>
            </div>
            <p class="zyx_x_muted zyx_x_ellipsis">${group.last_user ? escape(group.last_user) + '：' : ''}${escape(group.last_message || group.description)}</p>
            <p class="zyx_x_muted">${group.member_count} 人</p>
          </div>
        </div>
      </a>`).join('');
  }

  function renderMessages(messages) {
    msgBox.innerHTML = messages.map((item) => {
      const mine = item.user_name === '赵雨欣';
      return `
        <div style="display:flex;justify-content:${mine ? 'flex-end' : 'flex-start'};margin-bottom:8px">
          <span class="zyx_x_bubble" style="max-width:76%;${mine ? 'background:linear-gradient(90deg,#FE2C55,#FF6B8A);' : ''}">
            ${mine ? '' : `<b>${escape(item.user_name)}</b>`}${escape(item.content)}
          </span>
        </div>`;
    }).join('');
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  async function loadGroups() {
    try {
      const data = await ExtApi.me.groups();
      renderGroups(data.list || []);
    } catch (error) {
      summary.textContent = '读取失败：' + error.message;
      toast(error.message);
    }
  }

  async function loadGroup() {
    try {
      const group = await ExtApi.me.group(state.groupId);
      state.group = group;
      listView.hidden = true;
      chatView.hidden = false;
      titleLabel.textContent = group.name;
      membersLabel.textContent = group.member_count + ' 人';
      document.title = group.name + ' - 群聊 | 24001011029 赵雨欣';
      renderMessages(group.messages || []);
    } catch (error) {
      toast(error.message);
      location.assign('zyx_group-chat.html');
    }
  }

  async function send() {
    const input = document.querySelector('[data-input]');
    const content = input.value.trim();
    if (!content) return toast('先输入内容再发送');
    try {
      await ExtApi.me.sendGroup(state.groupId, content);
      input.value = '';
      loadGroup();
    } catch (error) {
      toast(error.message);
    }
  }

  document.querySelector('[data-send]').addEventListener('click', send);
  document.querySelector('[data-input]').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') send();
  });

  if (state.groupId) loadGroup();
  else loadGroups();
})();
