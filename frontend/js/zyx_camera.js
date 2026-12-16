/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_camera.js —— 真实摄像头拍照/录像
 * 功能：
 *  1. getUserMedia 真实取景，权限拒绝时降级到静态画面 + 提示
 *  2. 三种模式：照片（点快门截帧）/ 视频（长按录制）/ 分段拍（等同视频）
 *  3. 翻转前后摄像头、闪光灯（按钮）、倒计时5秒开始录像
 *  4. 简单滤镜（CSS filter）切换
 *  5. 右侧竖排：翻转/闪光灯/倒计时/美颜/设置 等装饰（仅翻转和倒计时可点）
 *  6. 底部：特效（快捷贴纸emoji叠加）/ 快门（大圆形）/ 相册（选本地）
 *  7. 拍后弹出"重拍 / 下一步"面板 → 下一步把视频转 base64 + 封面 dataUrl 存 sessionStorage → 跳发布页
 *  8. 发布页读取 sessionStorage，自动填入 + 预览
 */
(function () {
  'use strict';

  /* 暴露到 window 让 inline script 能调 */
  const app = { setMode };
  window.zyxCameraApp = app;

  const state = {
    stream: null,
    mode: 'photo',          // photo | video | segment
    facingMode: 'user',     // user | environment
    flashOn: false,
    recording: false,
    recorder: null,
    chunks: [],
    recordingStartedAt: 0,
    countdownTimer: null,
    countdownValue: 0,
    filter: 'none',
    overlay: null,
    captureResult: null,    // { type:'image'|'video', dataUrl, coverDataUrl? }
    confirmPanel: null
  };

  /* ---------- DOM ---------- */
  const view = document.querySelector('.zyx_cam2_view');     // 取景 video
  if (!view) return;
  const flashEl = document.querySelector('.zyx_cam2_flash');
  const shutter = document.querySelector('[data-zyx-shutter]');
  const shutterRing = document.querySelector('.zyx_cam2_btn .zyx_cam2_ring');
  const shutterCore = document.querySelector('.zyx_cam2_btn .zyx_cam2_core');
  const rightTools = document.querySelectorAll('.zyx_cam2_tools button');
  const stillBtn = document.querySelector('.zyx_cam2_still');
  const sideLinks = document.querySelectorAll('.zyx_cam2_shoot .zyx_cam2_side');
  const bottomTabs = document.querySelectorAll('.zyx_cam2_tabs a');
  const body = document.querySelector('.zyx_page_camera');

  /* 视频元素（HTML 里已有 <video class="zyx_cam2_view">，直接用） */
  const video = view;
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');
  video.removeAttribute('poster');
  video.src = '';

  /* 叠加层（贴纸/倒计时数字） */
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:10;display:flex;align-items:center;justify-content:center;';
  view.parentElement.insertBefore(overlay, view.nextSibling);
  state.overlay = overlay;

  /* ---------- 启动摄像头 ---------- */
  startCamera();

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showError('当前浏览器不支持摄像头 · 可以点右侧"相册"选择本地视频');
      return;
    }
    try {
      if (state.stream) state.stream.getTracks().forEach(t => t.stop());
      state.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: state.facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: state.mode === 'video' || state.mode === 'segment'
      });
      video.srcObject = state.stream;
      await video.play().catch(() => {});
      video.style.filter = state.filter;
    } catch (e) {
      const msg = (e && e.message) || '权限被拒绝';
      showError('未授权摄像头：' + msg + ' · 可以点右侧"相册"选择本地视频');
      video.src = 'videos/zyx_video02.mp4';
      video.muted = true; video.loop = true; video.autoplay = true;
    }
  }

  function showError(msg) {
    const tip = document.createElement('div');
    tip.textContent = msg;
    tip.style.cssText = 'position:absolute;top:56px;left:12px;right:12px;background:rgba(254,44,85,.85);color:#fff;font-size:12px;padding:8px 12px;border-radius:8px;z-index:20;line-height:1.5;text-align:center;';
    view.parentElement.appendChild(tip);
    setTimeout(() => tip.remove(), 5000);
  }

  /* ---------- 模式切换 ---------- */
  function setMode(mode) {
    state.mode = mode;
    // 视频模式需要音频，切换后重启摄像头
    if (state.stream) {
      const needsAudio = mode === 'video' || mode === 'segment';
      const hasAudio = state.stream.getAudioTracks().length > 0;
      if (needsAudio !== hasAudio) startCamera();
    }
    updateShutterUI();
  }

  function updateShutterUI() {
    if (!shutterCore) return;
    if (state.mode === 'photo') {
      shutterCore.style.background = '#fff';
      shutterCore.style.border = 'none';
    } else {
      shutterCore.style.background = 'transparent';
      shutterCore.style.border = '4px solid #fff';
    }
  }

  /* ---------- 右侧工具按钮绑定 ---------- */
  // 顺序：翻转 / 闪光灯 / 设置 / 分隔线 / 倒计时 / 美颜 / 提词器 / 更多
  rightTools.forEach(btn => {
    const label = (btn.querySelector('em') || {}).textContent || '';
    btn.addEventListener('click', () => handleRightTool(label, btn));
  });

  function handleRightTool(label, btn) {
    if (label === '翻转') {
      state.facingMode = state.facingMode === 'user' ? 'environment' : 'user';
      startCamera();
      toast('已切换到' + (state.facingMode === 'user' ? '前置' : '后置') + '摄像头');
    } else if (label === '闪光灯') {
      state.flashOn = !state.flashOn;
      btn.style.opacity = state.flashOn ? '1' : '0.7';
      btn.style.color = state.flashOn ? '#fbbf24' : '';
      toast(state.flashOn ? '闪光灯已开' : '闪光灯已关');
    } else if (label === '设置') {
      toast('设置面板（演示占位）');
    } else if (label === '倒计时') {
      startCountdown(5);
    } else if (label === '美颜') {
      // 用 CSS filter 做伪美颜：亮度++、饱和度+
      const map = {
        'none': 'none',
        '美颜': 'brightness(1.08) saturate(1.15) contrast(1.02)',
        '自然': 'brightness(1.03) saturate(1.05)',
        '冷白': 'brightness(1.1) saturate(0.95) hue-rotate(-5deg)',
        '复古': 'sepia(0.3) contrast(1.05) saturate(0.9)'
      };
      const keys = Object.keys(map);
      const curIdx = keys.indexOf(state.filter);
      state.filter = keys[(curIdx + 1) % keys.length];
      video.style.filter = state.filter;
      toast('滤镜：' + (state.filter === 'none' ? '原图' : state.filter));
    } else if (label === '提词器' || label === '更多') {
      toast(label + '（演示占位）');
    }
  }

  /* ---------- 倒计时 ---------- */
  function startCountdown(seconds) {
    if (state.recording) return;
    state.countdownValue = seconds;
    overlay.innerHTML = '';
    const num = document.createElement('div');
    num.style.cssText = 'font-size:80px;font-weight:800;color:#FE2C55;text-shadow:0 3px 16px rgba(0,0,0,.8);pointer-events:none;';
    num.textContent = state.countdownValue;
    overlay.appendChild(num);
    clearInterval(state.countdownTimer);
    state.countdownTimer = setInterval(() => {
      state.countdownValue -= 1;
      num.textContent = state.countdownValue;
      if (state.countdownValue <= 0) {
        clearInterval(state.countdownTimer);
        overlay.innerHTML = '';
        // 倒计时到 0 自动执行快门
        if (state.mode === 'photo') takePhoto();
        else startRecording();
      }
    }, 800);
  }

  /* ---------- 快门核心逻辑 ---------- */
  if (shutter) {
    shutter.addEventListener('click', () => {
      if (state.mode === 'photo') takePhoto();
      else if (!state.recording) startRecording();
      else stopRecording();
    });

    // 视频模式支持长按
    let pressTimer = null, longPressed = false;
    shutter.addEventListener('pointerdown', (e) => {
      if (state.mode === 'photo') return; // 照片模式点一下就行
      longPressed = false;
      pressTimer = setTimeout(() => {
        longPressed = true;
        if (!state.recording) startRecording();
      }, 150);
    });
    shutter.addEventListener('pointerup', () => {
      clearTimeout(pressTimer);
      if (longPressed && state.recording) stopRecording();
    });
    shutter.addEventListener('pointerleave', () => {
      clearTimeout(pressTimer);
      if (longPressed && state.recording) stopRecording();
    });
  }

  /* ---------- 拍照 ---------- */
  function takePhoto() {
    if (!state.stream) { toast('摄像头未启动，可点「相册」选图'); return; }
    try {
      const c = document.createElement('canvas');
      const w = video.videoWidth || 720, h = video.videoHeight || 1280;
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      // 前置摄像头镜像翻转
      if (state.facingMode === 'user') { ctx.translate(w, 0); ctx.scale(-1, 1); }
      ctx.filter = state.filter === 'none' ? 'none' : state.filter;
      ctx.drawImage(video, 0, 0, w, h);
      const dataUrl = c.toDataURL('image/jpeg', 0.85);
      flashWhite();
      state.captureResult = { type: 'image', dataUrl };
      showConfirmPanel();
    } catch (e) {
      toast('拍照失败：' + e.message);
    }
  }

  /* ---------- 录像 ---------- */
  function startRecording() {
    if (!state.stream) { toast('摄像头未启动'); return; }
    if (typeof MediaRecorder === 'undefined') { toast('浏览器不支持录制'); return; }
    state.chunks = [];
    try {
      state.recorder = new MediaRecorder(state.stream);
      state.recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) state.chunks.push(e.data); };
      state.recorder.onstop = onRecorderStop;
      state.recorder.start();
      state.recording = true;
      state.recordingStartedAt = Date.now();
      if (shutterRing) shutterRing.classList.add('zyx_is_on');
      toast('录制中…再次点击停止', 1000);
      startRecordingTimer();
    } catch (e) { toast('录制启动失败'); }
  }

  let recTimer = null;
  function startRecordingTimer() {
    clearInterval(recTimer);
    overlay.innerHTML = '';
    const label = document.createElement('div');
    label.style.cssText = 'position:absolute;top:16px;left:50%;transform:translateX(-50%);background:rgba(254,44,85,.95);color:#fff;font-size:11px;padding:4px 10px;border-radius:12px;display:flex;align-items:center;gap:6px;';
    label.innerHTML = '<span style="width:6px;height:6px;border-radius:50%;background:#fff;animation:zyx_blink 1s infinite"></span><span data-count>00:00</span>';
    overlay.appendChild(label);
    recTimer = setInterval(() => {
      const s = Math.floor((Date.now() - state.recordingStartedAt) / 1000);
      label.querySelector('[data-count]').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      if (s >= 15) { stopRecording(); clearInterval(recTimer); } // 最长 15s 自动停
    }, 500);
  }
  function stopRecording() {
    clearInterval(recTimer);
    overlay.innerHTML = '';
    if (state.recorder && state.recorder.state !== 'inactive') {
      try { state.recorder.stop(); } catch (e) {}
    }
    state.recording = false;
    if (shutterRing) shutterRing.classList.remove('zyx_is_on');
  }
  function onRecorderStop() {
    const blob = new Blob(state.chunks, { type: 'video/webm' });
    state.captureResult = { type: 'video', blob };
    showConfirmPanel();
  }

  /* ---------- 拍摄后确认面板 ---------- */
  function showConfirmPanel() {
    const prev = state.confirmPanel; if (prev) prev.remove();
    const p = document.createElement('div');
    p.style.cssText = 'position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.92);';
    state.confirmPanel = p;

    // 素材预览
    const media = state.captureResult.type === 'image'
      ? `<img src="${state.captureResult.dataUrl}" style="max-width:90%;max-height:70%;object-fit:contain;border-radius:10px;">`
      : `<video id="zyxCamPrev" autoplay muted loop playsinline style="max-width:90%;max-height:70%;object-fit:contain;border-radius:10px;"></video>`;
    p.innerHTML = `
      <div style="position:absolute;top:50px;left:10px;right:10px;text-align:center;color:#fff;font-size:13px">${state.captureResult.type === 'image' ? '📷 拍照完成' : '🎬 录像完成'}</div>
      ${media}
      <div style="position:absolute;bottom:80px;left:0;right:0;display:flex;gap:14px;justify-content:center">
        <button data-cam-again style="padding:9px 22px;border:2px solid #fff;background:transparent;color:#fff;border-radius:20px;font-size:13px;cursor:pointer">🔄 重拍</button>
        <button data-cam-next style="padding:9px 24px;border:none;background:#FE2C55;color:#fff;border-radius:20px;font-size:13px;font-weight:600;cursor:pointer">下一步 →</button>
      </div>
    `;
    view.parentElement.appendChild(p);

    if (state.captureResult.type === 'video') {
      const pv = p.querySelector('#zyxCamPrev');
      if (pv && state.captureResult.blob) pv.src = URL.createObjectURL(state.captureResult.blob);
    }

    p.querySelector('[data-cam-again]').addEventListener('click', () => {
      p.remove(); state.confirmPanel = null; state.captureResult = null;
    });
    p.querySelector('[data-cam-next]').addEventListener('click', () => gotoPublish());
  }

  /* ---------- 下一步：存 sessionStorage 跳发布页 ---------- */
  async function gotoPublish() {
    const c = state.captureResult; if (!c) return;
    // 关掉摄像头（省资源）
    if (state.stream) { state.stream.getTracks().forEach(t => t.stop()); state.stream = null; }

    try {
      if (c.type === 'image') {
        sessionStorage.setItem('zyx_recorded_video', c.dataUrl);
        sessionStorage.setItem('zyx_recorded_meta', JSON.stringify({
          type: 'image', filter: state.filter, author: '24001011029赵雨欣'
        }));
      } else {
        const reader = new FileReader();
        const promise = new Promise((resolve, reject) => {
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
        });
        reader.readAsDataURL(c.blob);
        const dataUrl = await promise;
        // 同时截封面（取 blob 里的视频 0.5s 处）
        let coverDataUrl = null;
        try {
          const v = document.createElement('video');
          v.src = URL.createObjectURL(c.blob);
          await new Promise(res => { v.onloadedmetadata = res; v.currentTime = 0.5; });
          await new Promise(res => { v.onseeked = res; });
          const cc = document.createElement('canvas');
          cc.width = v.videoWidth; cc.height = v.videoHeight;
          cc.getContext('2d').drawImage(v, 0, 0);
          coverDataUrl = cc.toDataURL('image/jpeg', 0.7);
        } catch (_) {}

        sessionStorage.setItem('zyx_recorded_video', dataUrl);
        sessionStorage.setItem('zyx_recorded_meta', JSON.stringify({
          type: 'video', filter: state.filter, author: '24001011029赵雨欣',
          coverDataUrl
        }));
      }
      location.assign('zyx_publish.html');
    } catch (err) {
      toast('素材过大，可能无法暂存：' + err.message);
    }
  }

  /* ---------- 相册按钮（右侧"特效"和"相册"位置） ---------- */
  sideLinks.forEach(a => {
    const text = (a.querySelector('span') || {}).textContent || '';
    if (text === '相册') {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        let input;
        if (state.mode === 'photo') {
          input = document.createElement('input');
          input.type = 'file'; input.accept = 'image/*';
          input.onchange = () => {
            if (input.files && input.files[0]) {
              const r = new FileReader();
              r.onload = () => { state.captureResult = { type: 'image', dataUrl: r.result }; showConfirmPanel(); };
              r.readAsDataURL(input.files[0]);
            }
          };
          input.click();
        } else {
          input = document.createElement('input');
          input.type = 'file'; input.accept = 'video/*';
          input.onchange = () => {
            if (input.files && input.files[0]) {
              const r = new FileReader();
              r.onload = () => { state.captureResult = { type: 'video', blob: input.files[0] }; showConfirmPanel(); };
              r.readAsDataURL(input.files[0]);
            }
          };
          input.click();
        }
      });
    } else if (text === '特效') {
      a.addEventListener('click', (e) => { e.preventDefault(); quickSticker(); });
    }
  });

  /* ---------- 快捷贴纸（emoji 叠加） ---------- */
  function quickSticker() {
    const emojis = ['🌟', '❤️', '🔥', '✨', '🎵', '😎', '🌈', '🎉', '💫', '📸'];
    // 随机贴 3 个
    const count = 3;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      el.style.cssText = 'position:absolute;font-size:32px;left:' + (15 + Math.random() * 60) + '%;top:' + (15 + Math.random() * 60) + '%;pointer-events:auto;cursor:move;z-index:11;';
      makeDraggable(el);
      overlay.appendChild(el);
    }
    toast('已添加 ' + count + ' 个贴纸（可拖动）');
  }

  function makeDraggable(el) {
    let sx = 0, sy = 0, ox = 0, oy = 0, drag = false;
    const down = (e) => {
      drag = true;
      const t = e.touches ? e.touches[0] : e;
      sx = t.clientX; sy = t.clientY;
      const r = el.getBoundingClientRect(); const v = view.getBoundingClientRect();
      ox = r.left - v.left; oy = r.top - v.top;
    };
    const move = (e) => {
      if (!drag) return;
      const t = e.touches ? e.touches[0] : e;
      const v = view.getBoundingClientRect();
      el.style.left = Math.max(0, Math.min(v.width - 40, ox + t.clientX - sx)) + 'px';
      el.style.top = Math.max(0, Math.min(v.height - 40, oy + t.clientY - sy)) + 'px';
    };
    const up = () => drag = false;
    el.addEventListener('touchstart', down, { passive: false });
    el.addEventListener('mousedown', down);
    document.addEventListener('touchmove', move, { passive: false });
    document.addEventListener('mousemove', move);
    document.addEventListener('touchend', up);
    document.addEventListener('mouseup', up);
  }

  /* ---------- 白闪 ---------- */
  function flashWhite() {
    if (flashEl) flashEl.classList.add('zyx_is_fire');
    setTimeout(() => { if (flashEl) flashEl.classList.remove('zyx_is_fire'); }, 260);
  }

  /* ---------- Toast ---------- */
  let lastToast = null;
  function toast(msg, duration = 1800) {
    if (lastToast) lastToast.remove();
    const t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:absolute;top:72px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.75);color:#fff;font-size:12px;padding:7px 14px;border-radius:14px;z-index:25;white-space:nowrap;pointer-events:none;';
    view.parentElement.appendChild(t);
    lastToast = t;
    setTimeout(() => t.remove(), duration);
  }

  /* ---------- 长按拍照（点一下拍一张）---------- */
  updateShutterUI();

})();

/* keyframes for blink */
const extraStyle = document.createElement('style');
extraStyle.textContent = `@keyframes zyx_blink { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }`;
document.head.appendChild(extraStyle);
