/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_live-room.js —— 直播间：房间信息、弹幕轮询、送礼物、点赞动画
 * 接口：/api/live/rooms/:id、/messages、/gifts，/api/live/gifts
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, count, toast, openSheet, closeSheet, money } = ExtUI;
  const liveId = Number(new URLSearchParams(location.search).get('id') || 1);
  const msgBox = document.querySelector('[data-messages]');
  const giftBox = document.querySelector('[data-gifts]');
  const state = { gifts: [], selectedGift: null, count: 1, viewerBase: 0, liked: false };

  function renderMessages(list) {
    msgBox.innerHTML = list.map((item) => {
      const isGift = item.type === 'gift';
      const prefix = isGift ? '🎁' : item.type === 'join' ? '👋' : '';
      return `<div><span class="zyx_x_bubble ${isGift ? 'is_gift' : ''}"><b>${escape(item.user_name)}</b>${prefix}${escape(item.content)}</span></div>`;
    }).join('');
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  async function loadMessages() {
    try {
      const data = await ExtApi.live.messages(liveId);
      renderMessages(data.list || []);
    } catch (error) {
      console.error('[直播] 弹幕加载失败', error);
    }
  }

  async function loadRoom() {
    try {
      const room = await ExtApi.live.room(liveId);
      document.querySelector('[data-cover]').src = room.cover;
      document.querySelector('[data-avatar]').src = 'images/avatar0' + ((liveId % 3) + 1) + '.png';
      document.querySelector('[data-anchor]').textContent = room.anchor;
      document.querySelector('[data-title]').textContent = room.title;
      document.querySelector('[data-tags]').innerHTML = (room.tags || []).map((t) => `#${escape(t)}`).join(' ');
      state.viewerBase = Number(room.viewers) || 0;
      document.querySelector('[data-viewers]').textContent = count(state.viewerBase) + ' 人在看';
      const giftTotal = (room.gifts || []).reduce((n, g) => n + Number(g.amount || 0), 0);
      document.querySelector('[data-gift-summary]').textContent = giftTotal
        ? `礼物榜 ${money(giftTotal)} 元`
        : '还没有人送礼，来当第一个';
      document.title = room.title + ' - 直播间 | 24001011029 赵雨欣';
    } catch (error) {
      toast(error.message);
    }
  }

  async function loadGifts() {
    try {
      const data = await ExtApi.live.gifts();
      state.gifts = data.list || [];
      giftBox.innerHTML = state.gifts.map((gift, index) => `
        <button class="zyx_x_gift ${index === 0 ? 'is_active' : ''}" type="button" data-gift="${gift.id}" data-price="${gift.price}">
          <span>${gift.icon}</span>
          <span>${escape(gift.name)}</span>
          <span class="zyx_x_muted">${gift.price} 抖币</span>
        </button>`).join('');
      state.selectedGift = state.gifts[0] || null;
    } catch (error) {
      toast(error.message);
    }
  }

  giftBox.addEventListener('click', (event) => {
    const button = event.target.closest('[data-gift]');
    if (!button) return;
    giftBox.querySelectorAll('.zyx_x_gift').forEach((el) => el.classList.remove('is_active'));
    button.classList.add('is_active');
    state.selectedGift = state.gifts.find((g) => Number(g.id) === Number(button.getAttribute('data-gift'))) || null;
  });

  document.querySelector('[data-open-gift]').addEventListener('click', () => openSheet('gift'));
  document.querySelector('[data-gift-cancel]').addEventListener('click', closeSheet);
  document.querySelector('[data-mask]').addEventListener('click', closeSheet);

  document.querySelector('[data-gift-send]').addEventListener('click', async () => {
    if (!state.selectedGift) return toast('请先选择礼物');
    try {
      const result = await ExtApi.live.gift(liveId, state.selectedGift.id, state.count);
      closeSheet();
      toast(`已送出 ${result.giftName} ×${result.count}，余额 ${money(result.balance)} 元`);
      floatGift(state.selectedGift.icon);
      loadMessages();
      loadRoom();
    } catch (error) {
      toast(error.message);
    }
  });

  function floatGift(icon) {
    const span = document.createElement('span');
    span.className = 'zyx_x_gift_float';
    span.textContent = icon;
    document.querySelector('.zyx_phone').appendChild(span);
    setTimeout(() => span.remove(), 1700);
  }

  async function send() {
    const input = document.querySelector('[data-input]');
    const content = input.value.trim();
    if (!content) return toast('说点什么再发送吧');
    try {
      await ExtApi.live.send(liveId, content);
      input.value = '';
      loadMessages();
    } catch (error) {
      toast(error.message);
    }
  }
  document.querySelector('[data-send]').addEventListener('click', send);
  document.querySelector('[data-input]').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') send();
  });

  document.querySelector('[data-like]').addEventListener('click', (event) => {
    state.liked = !state.liked;
    event.currentTarget.textContent = state.liked ? '♥ 已点赞' : '♥ 点赞';
    toast(state.liked ? '已为主播点赞' : '已取消点赞');
    floatGift('💗');
  });

  loadRoom();
  loadGifts();
  loadMessages();
  setInterval(loadMessages, 12000);
})();
