/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_chat.js —— 私信聊天窗口：会话资料、消息持久化与模拟回复
 */
(function () {
  'use strict';

  const zyxParams = new URLSearchParams(location.search);
  const zyxUser = zyxParams.get('user') || '爱吃辣的小李';
  const zyxAvatar = zyxParams.get('avatar') || 'images/avatar02.png';
  const zyxSelf = localStorage.getItem('zyx_user_id') || 'zyx_guest';
  localStorage.setItem('zyx_user_id', zyxSelf);
  const zyxTitle = document.querySelector('[data-zyx-chat-title]');
  const zyxAvatars = document.querySelectorAll('[data-zyx-chat-avatar]');
  const zyxList = document.querySelector('[data-zyx-chat-list]');
  const zyxInput = document.querySelector('[data-zyx-chat-input]');
  const zyxSend = document.querySelector('[data-zyx-chat-send]');
  const zyxReplies = ['收到啦，一会儿回你～', '哈哈，这个主意不错！', '好呀，到时候见', '我先看看，晚点告诉你。'];

  document.title = zyxUser + ' · 私信 - 抖音';
  if (zyxTitle) zyxTitle.textContent = zyxUser;
  zyxAvatars.forEach(function (zyxImg) { zyxImg.src = zyxAvatar; });

  function zyxRequest(zyxPath, zyxOptions) {
    return fetch('/api/community' + zyxPath, Object.assign({
      headers: { 'Content-Type': 'application/json', 'x-zyx-user': zyxSelf, 'x-session-token': (function () { try { return localStorage.getItem('douyin_session_token') || ''; } catch (_) { return ''; } })() }
    }, zyxOptions || {})).then(function (zyxResponse) { return zyxResponse.json().catch(function () { return { code: -1, msg: '服务器返回了无效 JSON', data: null }; }); });
  }

  function zyxScrollBottom() {
    if (zyxList) zyxList.scrollTop = zyxList.scrollHeight;
  }

  function zyxAppendBubble(zyxRole, zyxText) {
    if (!zyxList) return;
    const zyxRow = document.createElement('div');
    zyxRow.className = 'zyx_chat_row ' + (zyxRole === 'me' ? 'zyx_chat_row_right' : 'zyx_chat_row_left');
    const zyxBubble = document.createElement('div');
    zyxBubble.className = 'zyx_chat_bubble';
    zyxBubble.textContent = zyxText;
    if (zyxRole === 'me') {
      const zyxMe = document.createElement('span');
      zyxMe.className = 'zyx_chat_me';
      zyxMe.textContent = '我';
      zyxRow.appendChild(zyxBubble);
      zyxRow.appendChild(zyxMe);
    } else {
      const zyxImg = document.createElement('img');
      zyxImg.className = 'zyx_chat_avatar';
      zyxImg.src = zyxAvatar;
      zyxImg.alt = '对方头像';
      zyxRow.appendChild(zyxImg);
      zyxRow.appendChild(zyxBubble);
    }
    zyxList.appendChild(zyxRow);
    zyxScrollBottom();
  }

  function zyxLoadMessages() {
    zyxRequest('/messages?withUser=' + encodeURIComponent(zyxUser))
      .then(function (zyxResult) {
        if (zyxResult.code !== 0 || !zyxResult.data.length) return;
        const zyxTime = document.createElement('p');
        zyxTime.className = 'zyx_chat_time';
        zyxTime.textContent = '历史消息';
        zyxList.innerHTML = '';
        zyxList.appendChild(zyxTime);
        zyxResult.data.forEach(function (zyxMessage) {
          zyxAppendBubble(zyxMessage.from === zyxSelf ? 'me' : 'other', zyxMessage.content);
        });
      })
      .catch(function (zyxError) { console.error('[私信] 历史消息加载失败：', zyxError); });
  }

  function zyxSendMessage() {
    if (!zyxInput) return;
    const zyxText = zyxInput.value.trim();
    if (!zyxText) {
      zyxInput.focus();
      return;
    }
    zyxRequest('/messages', {
      method: 'POST',
      body: JSON.stringify({ to: zyxUser, content: zyxText })
    }).then(function (zyxResult) {
      if (zyxResult.code === 4010) {
        alert('请先登录后发送私信');
        return;
      }
      if (zyxResult.code === 0) {
        zyxAppendBubble('me', zyxText);
        zyxInput.value = '';
        console.log('[私信发送]', zyxUser, zyxText);
        window.setTimeout(function () {
          const zyxReply = zyxReplies[Math.floor(Math.random() * zyxReplies.length)];
          zyxAppendBubble('other', zyxReply);
        }, 900);
      }
    });
  }

  if (zyxSend) zyxSend.addEventListener('click', zyxSendMessage);
  if (zyxInput) {
    zyxInput.addEventListener('keydown', function (zyxEvent) {
      if (zyxEvent.key === 'Enter') {
        zyxEvent.preventDefault();
        zyxSendMessage();
      }
    });
  }

  zyxLoadMessages();
  zyxScrollBottom();
})();
