/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_player-extras.js —— 播放器扩展：倍速、清晰度、投屏、稍后再看、合集入口
 * 接口：GET/PUT /api/playback/:videoId、GET /api/cast/devices、POST /api/cast/logs、POST /api/watchlater
 * 说明：清晰度为播放偏好记录（课程项目只提供单一码率视频文件），倍速与断点会真实作用到 video 元素。
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  if (!window.ExtApi) return;
  const player = document.querySelector('[data-zyx-video-player]');
  if (!player) return;
  const { toast, openSheet, closeSheet, escape } = ExtUI;

  const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
  const QUALITIES = ['标清 540P', '高清 720P', '超清 1080P', '蓝光 2K'];
  const state = { videoId: 1, speed: 1, quality: QUALITIES[1], devices: [] };

  /* ---------- 控件条 ---------- */
  const bar = document.createElement('div');
  bar.className = 'zyx_x_player_bar';
  bar.innerHTML = `
    <button class="zyx_x_player_btn" type="button" data-speed>1.0×</button>
    <button class="zyx_x_player_btn" type="button" data-quality>高清 720P</button>
    <button class="zyx_x_player_btn" type="button" data-cast>投屏</button>
    <button class="zyx_x_player_btn" type="button" data-later>稍后再看</button>
    <a class="zyx_x_player_btn" href="zyx_collection.html">合集</a>`;
  player.appendChild(bar);

  const speedBtn = bar.querySelector('[data-speed]');
  const qualityBtn = bar.querySelector('[data-quality]');

  function currentVideo() {
    const list = Array.prototype.slice.call(player.querySelectorAll('video[data-zyx-video]'));
    return list.find((video) => !video.hidden && video.style.display !== 'none') || list[0];
  }

  function currentIndex() {
    const counter = document.querySelector('[data-zyx-video-counter]');
    const text = counter ? counter.textContent : '1/1';
    const index = Number(String(text).split('/')[0]);
    return Number.isFinite(index) && index > 0 ? index : 1;
  }

  function applySpeed() {
    const video = currentVideo();
    if (video) video.playbackRate = state.speed;
    speedBtn.textContent = state.speed.toFixed(2).replace(/0$/, '') + '×';
    qualityBtn.textContent = state.quality;
  }

  async function loadSettings() {
    state.videoId = currentIndex();
    try {
      const data = await ExtApi.playback.get(state.videoId);
      state.speed = Number(data.speed) || 1;
      state.quality = data.quality || QUALITIES[1];
      applySpeed();
      const video = currentVideo();
      if (video && data.position) video.currentTime = Math.min(Number(data.position), Number(video.duration) || 0);
    } catch (error) {
      console.warn('[播放扩展] 读取播放设置失败', error.message);
    }
  }

  async function save(patch) {
    try {
      const data = await ExtApi.playback.save(state.videoId, patch);
      state.speed = Number(data.speed) || state.speed;
      state.quality = data.quality || state.quality;
      applySpeed();
    } catch (error) {
      toast(error.message);
    }
  }

  /* ---------- 倍速 ---------- */
  speedBtn.addEventListener('click', () => {
    document.querySelector('[data-sheet-speed]').classList.add('is_open');
    document.querySelector('[data-mask]').classList.add('is_open');
  });

  /* ---------- 清晰度 ---------- */
  qualityBtn.addEventListener('click', () => {
    document.querySelector('[data-sheet-quality]').classList.add('is_open');
    document.querySelector('[data-mask]').classList.add('is_open');
  });

  /* ---------- 稍后再看 ---------- */
  bar.querySelector('[data-later]').addEventListener('click', async () => {
    const video = currentVideo();
    const progress = video && video.duration ? Math.round((video.currentTime / video.duration) * 100) : 0;
    try {
      const result = await ExtApi.watchLater.add(currentIndex(), progress);
      toast(result.added ? '已加入稍后再看' : '已在稍后再看中，进度已更新');
    } catch (error) {
      toast(error.message);
    }
  });

  /* ---------- 投屏 ---------- */
  bar.querySelector('[data-cast]').addEventListener('click', async () => {
    try {
      const data = await ExtApi.cast.devices();
      state.devices = data.list || [];
      const box = document.querySelector('[data-cast-list]');
      box.innerHTML = state.devices.map((device) => `
        <button class="zyx_x_option" type="button" data-device="${device.id}" ${device.online ? '' : 'disabled'}>
          <span>${escape(device.name)} · ${escape(device.protocol)}</span>
          <span class="zyx_x_muted">${device.online ? '在线' : '离线'}</span>
        </button>`).join('');
      openSheet('cast');
    } catch (error) {
      toast(error.message);
    }
  });

  document.querySelector('[data-cast-list]').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-device]');
    if (!button) return;
    const device = state.devices.find((item) => Number(item.id) === Number(button.getAttribute('data-device')));
    try {
      await ExtApi.cast.add({ videoId: currentIndex(), deviceName: device.name, deviceType: device.type });
      closeSheet();
      toast(`正在投屏到「${device.name}」`);
    } catch (error) {
      toast(error.message);
    }
  });

  /* ---------- 面板交互 ---------- */
  document.querySelector('[data-mask]').addEventListener('click', closeSheet);

  document.querySelectorAll('[data-speed-option]').forEach((button) => {
    button.addEventListener('click', () => {
      const speed = Number(button.getAttribute('data-speed-option'));
      closeSheet();
      save({ speed }).then(() => toast(`已切换到 ${speed}× 播放`));
    });
  });

  document.querySelectorAll('[data-quality-option]').forEach((button) => {
    button.addEventListener('click', () => {
      const quality = button.getAttribute('data-quality-option');
      closeSheet();
      save({ quality }).then(() => toast(`清晰度：${quality}`));
    });
  });

  /* ---------- 切换视频时同步设置 ---------- */
  const counter = document.querySelector('[data-zyx-video-counter]');
  if (counter) {
    new MutationObserver(() => {
      const next = currentIndex();
      if (next !== state.videoId) {
        state.videoId = next;
        setTimeout(() => {
          applySpeed();
          save({ position: 0 });
        }, 120);
      }
    }).observe(counter, { childList: true, characterData: true, subtree: true });
  }

  /* 播放进度：暂停时把断点写回数据库 */
  player.addEventListener('pause', () => {
    const video = currentVideo();
    if (!video) return;
    save({ position: Math.floor(video.currentTime || 0) });
  }, true);

  loadSettings();
})();
