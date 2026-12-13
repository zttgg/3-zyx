/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_message.js —— 消息页私信会话点击进入聊天窗口
 */
(function () {
  'use strict';

  const zyxConversations = document.querySelectorAll('[data-zyx-chat-user]');

  zyxConversations.forEach(function (zyxItem) {
    if (zyxItem.dataset.zyxChatType === 'group') {
      zyxItem.href = 'zyx_group-chat.html';
      return;
    }

    const zyxUser = encodeURIComponent(zyxItem.dataset.zyxChatUser);
    const zyxAvatar = encodeURIComponent(zyxItem.dataset.zyxChatAvatar || 'images/avatar01.png');
    zyxItem.href = `zyx_chat.html?user=${zyxUser}&avatar=${zyxAvatar}`;
  });
})();
