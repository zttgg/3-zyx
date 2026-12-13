/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_publish-upload.js —— 发布视频
 * 支持两种来源：
 *  1. 本页选择的本地视频文件（[data-zyx-upload-file]）
 *  2. 拍摄页（zyx_camera.html）暂存到 sessionStorage 的录制/剪辑视频
 * 统一以 base64 提交到 /api/community/upload。
 */
(function () {
  'use strict';

  const zyxFileInput = document.querySelector('[data-zyx-upload-file]');
  const zyxPublishButton = document.querySelector('[data-zyx-publish]');
  const zyxMessage = document.querySelector('[data-zyx-publish-msg]');
  const zyxTitle = document.querySelector('[data-zyx-video-title]');
  const zyxPreview = document.querySelector('[data-zyx-video-player] video[data-zyx-video]');
  if (!zyxFileInput || !zyxPublishButton) return;

  let zyxRecordedDataUrl = null;

  function zyxShowMessage(zyxText) {
    if (zyxMessage) zyxMessage.textContent = zyxText;
  }

  function zyxUpload(zyxDataUrl, zyxFileName) {
    zyxShowMessage('正在上传，请稍候...');
    fetch('/api/community/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-zyx-user': localStorage.getItem('zyx_user_id') || 'zyx_guest' },
      body: JSON.stringify({
        fileName: zyxFileName,
        dataUrl: zyxDataUrl,
        title: zyxTitle ? zyxTitle.value.trim() : '未命名作品'
      })
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res.code === 0) {
        zyxShowMessage('发布成功：' + res.data.url);
        console.log('[发布]', res.data);
        sessionStorage.removeItem('zyx_recorded_video');
        sessionStorage.removeItem('zyx_recorded_meta');
      } else {
        zyxShowMessage('发布失败：' + res.msg);
      }
    }).catch(function (err) {
      zyxShowMessage('发布失败：' + err.message);
      console.error('[发布]', err);
    });
  }

  function zyxReadFile(zyxFile) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = reject;
      reader.readAsDataURL(zyxFile);
    });
  }

  /* 载入拍摄页暂存的视频 */
  (function zyxLoadRecorded() {
    try {
      const raw = sessionStorage.getItem('zyx_recorded_video');
      if (!raw) return;
      zyxRecordedDataUrl = raw;
      if (zyxPreview) {
        zyxPreview.src = raw;
        zyxPreview.removeAttribute('poster');
        zyxPreview.load();
      }
      let tip = '已载入刚拍摄的视频，可直接发布';
      const meta = sessionStorage.getItem('zyx_recorded_meta');
      if (meta) {
        try {
          const m = JSON.parse(meta);
          if (m && m.music) tip += '（配乐：' + m.music + '）';
        } catch (e) {}
      }
      zyxShowMessage(tip);
    } catch (e) {}
  })();

  zyxPublishButton.addEventListener('click', function () {
    const zyxFile = zyxFileInput.files && zyxFileInput.files[0];
    if (zyxFile) {
      if (zyxFile.size > 80 * 1024 * 1024) {
        zyxShowMessage('视频大小不能超过 80MB');
        return;
      }
      zyxReadFile(zyxFile).then(function (dataUrl) { zyxUpload(dataUrl, zyxFile.name); });
      return;
    }
    if (zyxRecordedDataUrl) {
      zyxUpload(zyxRecordedDataUrl, 'recorded.webm');
      return;
    }
    zyxShowMessage('请先选择要发布的视频文件，或去拍摄页录制');
  });
})();
