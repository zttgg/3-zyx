/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_camera.js —— 拍摄页真实拍摄与编辑
 * 功能：
 *  1. 摄像头预览（getUserMedia），未授权时降级为静态画面
 *  2. 滤镜（CSS filter 实时预览）
 *  3. 贴纸 / 文字叠加（可拖动）
 *  4. 配乐（从 /api/music 拉取，选中后播放）
 *  5. 录制（MediaRecorder）或相册选视频
 *  6. 剪辑（拖动 range 选择起止片段，循环预览）
 *  7. 下一步：把视频转 base64 存入 sessionStorage，跳转到 zyx_publish.html 发布
 */
(function () {
  'use strict';

  var zyxView = document.querySelector('.zyx_cam_view');
  if (!zyxView) return;

  var zyxState = {
    stream: null, recorder: null, chunks: [], recording: false,
    blob: null, filter: 'none', music: null, musicAudio: null,
    startTime: 0, trim: [0, 100], recordedDataUrl: null
  };

  /* ---------- 视频元素 & 叠加层 ---------- */
  var zyxOldImg = zyxView.querySelector('img');
  var zyxVideo = document.createElement('video');
  zyxVideo.setAttribute('id', 'zyxCamVideo');
  zyxVideo.setAttribute('autoplay', '');
  zyxVideo.setAttribute('playsinline', '');
  zyxVideo.setAttribute('muted', '');
  zyxVideo.style.cssText = 'width:100%;height:100%;object-fit:cover;background:#000;display:block;';
  if (zyxOldImg) zyxOldImg.style.display = 'none';
  zyxView.appendChild(zyxVideo);

  var zyxOverlay = document.createElement('div');
  zyxOverlay.className = 'zyx_cam_overlay';
  zyxOverlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:4;';
  zyxView.appendChild(zyxOverlay);

  var zyxProg = document.querySelector('.zyx_feed_progress i');
  var zyxProgTimer = null;

  /* ---------- 滤镜 ---------- */
  var zyxFilters = {
    '原图': 'none',
    '夜景': 'brightness(1.12) contrast(1.12) saturate(1.25)',
    '胶片': 'sepia(0.45) contrast(1.08) saturate(1.1)',
    '日系': 'brightness(1.15) saturate(0.85) sepia(0.18)',
    '黑白': 'grayscale(1) contrast(1.08)',
    '慢动作': 'saturate(1.3) contrast(1.12) brightness(1.05)',
    '分屏': 'brightness(1.08) saturate(1.15)',
    '倒放': 'hue-rotate(25deg) saturate(1.25)'
  };
  function zyxApplyFilter() { zyxVideo.style.filter = zyxState.filter; }

  document.querySelectorAll('.zyx_chip_row .zyx_chip').forEach(function (chip) {
    chip.style.cursor = 'pointer';
    chip.addEventListener('click', function () {
      document.querySelectorAll('.zyx_chip_row .zyx_chip').forEach(function (c) { c.classList.remove('zyx_is_active'); });
      chip.classList.add('zyx_is_active');
      var name = chip.textContent.trim();
      zyxState.filter = zyxFilters[name] || 'none';
      zyxApplyFilter();
    });
  });

  /* ---------- 贴纸 / 文字（可拖动） ---------- */
  var zyxStickerSet = ['🌟', '❤️', '🔥', '✨', '🎵', '😎', '🌈', '🎉'];
  function zyxMakeDraggable(el) {
    var sx = 0, sy = 0, ox = 0, oy = 0, drag = false;
    function down(e) {
      drag = true;
      var t = e.touches ? e.touches[0] : e;
      sx = t.clientX; sy = t.clientY;
      var r = el.getBoundingClientRect();
      ox = r.left; oy = r.top;
      if (e.cancelable) e.preventDefault();
    }
    function move(e) {
      if (!drag) return;
      var t = e.touches ? e.touches[0] : e;
      var v = zyxView.getBoundingClientRect();
      el.style.left = (ox + t.clientX - sx - v.left) + 'px';
      el.style.top = (oy + t.clientY - sy - v.top) + 'px';
      if (e.cancelable) e.preventDefault();
    }
    function up() { drag = false; }
    el.addEventListener('touchstart', down, { passive: false });
    el.addEventListener('mousedown', down);
    document.addEventListener('touchmove', move, { passive: false });
    document.addEventListener('mousemove', move);
    document.addEventListener('touchend', up);
    document.addEventListener('mouseup', up);
  }
  function zyxAddSticker(emoji) {
    var el = document.createElement('div');
    el.textContent = emoji;
    el.style.cssText = 'position:absolute;left:42%;top:42%;font-size:42px;pointer-events:auto;cursor:move;user-select:none;';
    zyxMakeDraggable(el);
    zyxOverlay.appendChild(el);
  }
  function zyxAddText(txt) {
    var el = document.createElement('div');
    el.textContent = txt;
    el.style.cssText = 'position:absolute;left:28%;top:50%;color:#fff;font-size:20px;font-weight:700;text-shadow:0 1px 5px rgba(0,0,0,.85);pointer-events:auto;cursor:move;user-select:none;white-space:nowrap;';
    zyxMakeDraggable(el);
    zyxOverlay.appendChild(el);
  }

  /* ---------- 通用面板（贴纸/文字/音乐） ---------- */
  var zyxPanel = document.createElement('div');
  zyxPanel.style.cssText = 'display:none;position:absolute;left:0;right:0;bottom:130px;background:rgba(0,0,0,.88);padding:12px;z-index:25;max-height:40vh;overflow-y:auto;';
  zyxView.appendChild(zyxPanel);
  function zyxClosePanel() { zyxPanel.style.display = 'none'; }
  function zyxPanelCloseBtn() {
    var c = document.createElement('button');
    c.textContent = '✕';
    c.setAttribute('style', 'float:right;border:none;background:none;color:#fff;font-size:14px;cursor:pointer;');
    c.addEventListener('click', zyxClosePanel);
    return c;
  }
  function zyxShowStickerPanel() {
    zyxPanel.innerHTML = '';
    zyxPanel.appendChild(zyxPanelCloseBtn());
    var title = document.createElement('div');
    title.textContent = '选择贴纸';
    title.style.cssText = 'color:#fff;font-size:12px;margin-bottom:6px;';
    zyxPanel.appendChild(title);
    zyxStickerSet.forEach(function (e) {
      var s = document.createElement('span');
      s.textContent = e;
      s.setAttribute('style', 'font-size:30px;margin:6px;cursor:pointer;display:inline-block;');
      s.addEventListener('click', function () { zyxAddSticker(e); zyxClosePanel(); });
      zyxPanel.appendChild(s);
    });
    zyxPanel.style.display = 'block';
  }
  function zyxShowTextPanel() {
    zyxPanel.innerHTML = '';
    zyxPanel.appendChild(zyxPanelCloseBtn());
    var inp = document.createElement('input');
    inp.placeholder = '输入文字后点添加';
    inp.setAttribute('style', 'width:68%;padding:7px;border:none;border-radius:6px;font-size:13px;');
    var ok = document.createElement('button');
    ok.textContent = '添加';
    ok.setAttribute('style', 'margin-left:8px;padding:7px 14px;border:none;background:#FE2C55;color:#fff;border-radius:6px;cursor:pointer;font-size:13px;');
    ok.addEventListener('click', function () {
      if (inp.value.trim()) { zyxAddText(inp.value.trim()); zyxClosePanel(); }
    });
    zyxPanel.appendChild(inp);
    zyxPanel.appendChild(ok);
    zyxPanel.style.display = 'block';
    setTimeout(function () { inp.focus(); }, 50);
  }
  function zyxShowMusicPanel() {
    zyxPanel.innerHTML = '';
    zyxPanel.appendChild(zyxPanelCloseBtn());
    zyxPanel.appendChild((function () { var d = document.createElement('div'); d.textContent = '加载配乐中...'; d.style.cssText = 'color:#fff;font-size:12px;'; return d; })());
    zyxPanel.style.display = 'block';
    fetch('/api/music?pageSize=8').then(function (r) { return r.json(); }).then(function (d) {
      zyxPanel.innerHTML = '';
      zyxPanel.appendChild(zyxPanelCloseBtn());
      if (d && d.code === 0 && d.data && d.data.list && d.data.list.length) {
        d.data.list.forEach(function (m) {
          var row = document.createElement('div');
          row.setAttribute('style', 'display:flex;gap:8px;padding:6px;align-items:center;color:#fff;font-size:12px;cursor:pointer;border-radius:6px;');
          row.innerHTML = '<img src="' + (m.cover || '') + '" style="width:34px;height:34px;border-radius:4px;object-fit:cover;background:#333"><span>' + m.title + ' · ' + (m.artist || '') + '</span>';
          row.addEventListener('click', function () { zyxSelectMusic(m); zyxClosePanel(); });
          row.addEventListener('mouseenter', function () { row.style.background = 'rgba(255,255,255,.1)'; });
          row.addEventListener('mouseleave', function () { row.style.background = ''; });
          zyxPanel.appendChild(row);
        });
      } else {
        var none = document.createElement('div'); none.textContent = '暂无配乐'; none.style.cssText = 'color:#fff;font-size:12px;';
        zyxPanel.appendChild(none);
      }
    }).catch(function () {
      zyxPanel.innerHTML = '';
      zyxPanel.appendChild(zyxPanelCloseBtn());
      var err = document.createElement('div'); err.textContent = '配乐加载失败'; err.style.cssText = 'color:#fff;font-size:12px;';
      zyxPanel.appendChild(err);
    });
  }
  function zyxSelectMusic(m) {
    zyxState.music = m;
    if (zyxState.musicAudio) { try { zyxState.musicAudio.pause(); } catch (e) {} }
    if (m.url) {
      zyxState.musicAudio = new Audio(m.url);
      zyxState.musicAudio.loop = true;
      zyxState.musicAudio.volume = 0.6;
      zyxState.musicAudio.play().catch(function () {});
    }
    zyxToast('已选配乐：' + m.title);
  }
  function zyxToast(msg) {
    var t = document.createElement('div');
    t.textContent = msg;
    t.setAttribute('style', 'position:absolute;top:80px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.72);color:#fff;font-size:12px;padding:6px 14px;border-radius:14px;z-index:40;white-space:nowrap;');
    zyxView.appendChild(t);
    setTimeout(function () { t.remove(); }, 1800);
  }

  /* ---------- 工具栏（贴纸 / 文字 / 音乐 / 相册） ---------- */
  var zyxToolBar = document.createElement('div');
  zyxToolBar.setAttribute('style', 'display:flex;gap:14px;justify-content:center;padding:8px 0 2px;');
  ['贴纸', '文字', '音乐', '相册'].forEach(function (name) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    b.setAttribute('style', 'border:none;background:rgba(255,255,255,.14);color:#fff;border-radius:14px;padding:5px 13px;font-size:11px;cursor:pointer;');
    b.addEventListener('click', function () {
      if (name === '贴纸') zyxShowStickerPanel();
      else if (name === '文字') zyxShowTextPanel();
      else if (name === '音乐') zyxShowMusicPanel();
      else if (name === '相册') zyxFileInput.click();
    });
    zyxToolBar.appendChild(b);
  });
  var zyxBottom = document.querySelector('.zyx_cam_bottom');
  if (zyxBottom && zyxBottom.parentNode) zyxBottom.parentNode.insertBefore(zyxToolBar, zyxBottom);

  /* ---------- 相册：选本地视频进入预览剪辑 ---------- */
  var zyxFileInput = document.createElement('input');
  zyxFileInput.type = 'file';
  zyxFileInput.accept = 'video/*';
  zyxFileInput.style.display = 'none';
  zyxView.appendChild(zyxFileInput);
  zyxFileInput.addEventListener('change', function () {
    if (zyxFileInput.files && zyxFileInput.files[0]) {
      var url = URL.createObjectURL(zyxFileInput.files[0]);
      zyxEnterPreview(url, zyxFileInput.files[0]);
    }
  });

  /* ---------- 录制 ---------- */
  var zyxShutter = document.querySelector('.zyx_cam_ring');
  if (zyxShutter) {
    zyxShutter.addEventListener('click', function (e) {
      e.preventDefault();
      zyxToggleRecord();
    });
  }
  function zyxToggleRecord() {
    if (zyxState.recording) zyxStopRecord();
    else zyxStartRecord();
  }
  function zyxStartRecord() {
    if (!zyxState.stream) { zyxToast('摄像头未开启，可点「相册」选视频'); return; }
    if (typeof MediaRecorder === 'undefined') { zyxToast('当前浏览器不支持录制'); return; }
    zyxState.chunks = [];
    try { zyxState.recorder = new MediaRecorder(zyxState.stream); }
    catch (e) { zyxToast('录制启动失败'); return; }
    zyxState.recorder.ondataavailable = function (e) { if (e.data && e.data.size > 0) zyxState.chunks.push(e.data); };
    zyxState.recorder.onstop = function () {
      zyxState.blob = new Blob(zyxState.chunks, { type: 'video/webm' });
      var url = URL.createObjectURL(zyxState.blob);
      zyxEnterPreview(url, zyxState.blob);
    };
    zyxState.recorder.start();
    zyxState.recording = true;
    zyxState.startTime = Date.now();
    zyxShutter.classList.add('zyx_is_on');
    zyxRunProgress();
    zyxToast('录制中，点击快门停止');
  }
  function zyxStopRecord() {
    if (zyxState.recorder && zyxState.recorder.state !== 'inactive') {
      try { zyxState.recorder.stop(); } catch (e) {}
    }
    zyxState.recording = false;
    if (zyxShutter) zyxShutter.classList.remove('zyx_is_on');
    if (zyxProgTimer) { clearInterval(zyxProgTimer); zyxProgTimer = null; }
    if (zyxProg) zyxProg.style.width = '0';
    if (zyxState.musicAudio) { try { zyxState.musicAudio.pause(); } catch (e) {} }
  }
  function zyxRunProgress() {
    zyxProgTimer = setInterval(function () {
      var p = (Date.now() - zyxState.startTime) / 15000 * 100;
      if (zyxProg) zyxProg.style.width = Math.min(p, 100) + '%';
      if (p >= 100) zyxStopRecord();
    }, 100);
  }

  /* ---------- 预览 / 剪辑面板 ---------- */
  function zyxEnterPreview(url, src) {
    if (zyxProgTimer) { clearInterval(zyxProgTimer); zyxProgTimer = null; }
    if (zyxProg) zyxProg.style.width = '0';
    if (zyxState.stream) { zyxState.stream.getTracks().forEach(function (t) { t.stop(); }); zyxState.stream = null; }
    zyxVideo.srcObject = null;
    zyxVideo.src = url;
    zyxVideo.muted = false;
    zyxVideo.loop = true;
    zyxVideo.controls = false;
    zyxOverlay.innerHTML = '';
    zyxApplyFilter();
    zyxVideo.play().catch(function () {});

    var panel = document.createElement('div');
    panel.setAttribute('style', 'position:absolute;left:0;right:0;bottom:130px;background:rgba(0,0,0,.88);padding:12px;z-index:26;color:#fff;');
    panel.innerHTML =
      '<div style="font-size:12px;margin-bottom:8px">剪辑：拖动滑块选择片段</div>' +
      '<div style="display:flex;gap:8px;align-items:center;font-size:11px">' +
      '<span>起</span><input type="range" min="0" max="100" value="0" data-zyx-trim-start style="flex:1">' +
      '<span>止</span><input type="range" min="0" max="100" value="100" data-zyx-trim-end style="flex:1"></div>' +
      '<div style="display:flex;gap:10px;justify-content:center;margin-top:12px">' +
      '<button data-zyx-again style="padding:7px 16px;border:none;border-radius:16px;background:#444;color:#fff;cursor:pointer;font-size:12px">重拍</button>' +
      '<button data-zyx-next style="padding:7px 20px;border:none;border-radius:16px;background:#FE2C55;color:#fff;cursor:pointer;font-size:12px">下一步</button></div>';
    zyxView.appendChild(panel);

    var ts = panel.querySelector('[data-zyx-trim-start]');
    var te = panel.querySelector('[data-zyx-trim-end]');
    function applyTrim() {
      var s = +ts.value, e = +te.value;
      zyxState.trim = [Math.min(s, e), Math.max(s, e)];
      ts.value = zyxState.trim[0];
      te.value = zyxState.trim[1];
      var dur = zyxVideo.duration || 0;
      if (dur) zyxVideo.currentTime = dur * zyxState.trim[0] / 100;
    }
    ts.addEventListener('input', applyTrim);
    te.addEventListener('input', applyTrim);
    zyxVideo.ontimeupdate = function () {
      var dur = zyxVideo.duration || 0;
      if (!dur) return;
      var s = dur * zyxState.trim[0] / 100;
      var e = dur * zyxState.trim[1] / 100;
      if (zyxVideo.currentTime >= e) zyxVideo.currentTime = s;
    };

    panel.querySelector('[data-zyx-again]').addEventListener('click', function () {
      panel.remove();
      zyxVideo.removeAttribute('src');
      zyxVideo.load();
      zyxVideo.ontimeupdate = null;
      if (zyxState.musicAudio) { try { zyxState.musicAudio.pause(); } catch (e) {} }
      zyxStartCamera();
    });
    panel.querySelector('[data-zyx-next]').addEventListener('click', function () {
      var blob = (src instanceof Blob) ? src : new Blob([src], { type: 'video/webm' });
      zyxToast('正在准备发布...');
      var reader = new FileReader();
      reader.onload = function () {
        try {
          sessionStorage.setItem('zyx_recorded_video', reader.result);
          sessionStorage.setItem('zyx_recorded_meta', JSON.stringify({ filter: zyxState.filter, music: zyxState.music ? zyxState.music.title : '', trim: zyxState.trim }));
        } catch (err) {
          zyxToast('视频过大，无法暂存');
          return;
        }
        location.assign('zyx_publish.html');
      };
      reader.readAsDataURL(blob);
    });
  }

  /* ---------- 摄像头启动 ---------- */
  function zyxCamError(msg) {
    var tip = document.createElement('div');
    tip.textContent = msg;
    tip.setAttribute('style', 'position:absolute;top:56px;left:10px;right:10px;background:rgba(0,0,0,.6);color:#fff;font-size:11px;padding:6px 10px;border-radius:8px;z-index:5;line-height:1.5;');
    zyxView.appendChild(tip);
  }
  function zyxStartCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      zyxCamError('当前浏览器不支持摄像头，可点「相册」选择本地视频');
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true })
      .then(function (s) {
        zyxState.stream = s;
        zyxVideo.srcObject = s;
        zyxVideo.play().catch(function () {});
      })
      .catch(function (e) {
        zyxCamError('未授权摄像头（' + (e && e.message ? e.message : '权限被拒') + '）。可点「相册」选本地视频，滤镜/贴纸/文字/配乐仍可用。');
      });
  }

  zyxStartCamera();
})();
