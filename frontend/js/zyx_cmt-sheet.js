/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_cmt-sheet.js —— 半屏评论面板：展开、关闭、发表评论
 * 接口：POST /api/community/comment（{ videoId, content }），写入后端评论存储
 * 说明：真机交互是「底部细条点击 → 面板从底部滑出 64% 高度」，此文件只负责这套动作。
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const sheet = document.querySelector('[data-cmt-sheet]');
  const mask = document.querySelector('[data-cmt-mask]');
  if (!sheet || !mask) return;

  const list = document.querySelector('[data-cmt-list]');
  const input = document.querySelector('[data-cmt-input]');
  const sendBtn = document.querySelector('[data-cmt-send]');
  const countLabel = document.querySelector('[data-cmt-count]');
  const video = document.querySelector('video[data-zyx-video]:not([hidden])');
  const videoId = (video && video.getAttribute('data-zyx-video-id')) || 1;

  function open() {
    sheet.classList.add('is_open');
    mask.classList.add('is_open');
    document.body.style.overflow = 'hidden';
    if (input) setTimeout(() => input.focus(), 260);
  }

  function close() {
    sheet.classList.remove('is_open');
    mask.classList.remove('is_open');
    document.body.style.overflow = '';
  }

  function bumpCount() {
    if (!countLabel) return;
    const matched = countLabel.textContent.match(/([\d.]+)(万?)/);
    if (!matched) return;
    let num = parseFloat(matched[1]);
    if (matched[2] === '万') {
      num = Math.round((num + 0.0001) * 10000) / 10000;
      countLabel.textContent = num.toFixed(4).replace(/0+$/, '') + ' 万条评论';
    } else {
      countLabel.textContent = (num + 1) + ' 条评论';
    }
  }

  document.querySelectorAll('[data-open-comments]').forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      open();
    });
  });

  document.querySelectorAll('[data-cmt-close]').forEach((btn) => btn.addEventListener('click', close));
  mask.addEventListener('click', close);
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') close(); });

  async function submit() {
    const content = (input.value || '').trim();
    if (!content) {
      input.focus();
      return;
    }
    sendBtn.disabled = true;
    try {
      const resp = await fetch('/api/community/comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'x-session-token': (function () { try { return localStorage.getItem('douyin_session_token') || ''; } catch (_) { return ''; } })() },
        body: JSON.stringify({ videoId, content })
      });
      const payload = await (resp.json().catch(function () { return { code: -1, msg: '服务器返回了无效 JSON', data: null }; }));
      console.log('[评论接口]', payload);
      if (payload.code === 4010) { alert('请先登录后再发表评论'); return; }
      if (payload.code !== 0) throw new Error(payload.msg || '评论失败');

      const item = document.createElement('div');
      item.className = 'zyx_cmt_item';
      item.innerHTML = `
        <span class="zyx_avatar zyx_avatar_sm"><img src="images/avatar06.png" alt="我的头像"></span>
        <div class="zyx_cmt_body">
          <p class="zyx_cmt_name">${payload.data && payload.data.user ? payload.data.user : '赵雨欣'}</p>
          <p class="zyx_cmt_text"></p>
          <p class="zyx_cmt_foot"><span>刚刚</span><span>回复</span></p>
        </div>`;
      item.querySelector('.zyx_cmt_text').textContent = content;
      list.insertBefore(item, list.firstChild);
      input.value = '';
      bumpCount();
      list.scrollTop = 0;
    } catch (error) {
      console.warn('[评论接口异常]', error.message);
      alert('评论发送失败：' + error.message);
    } finally {
      sendBtn.disabled = false;
    }
  }

  sendBtn.addEventListener('click', submit);
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter') submit(); });
})();
