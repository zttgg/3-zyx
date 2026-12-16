/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_publish-upload.js v2 —— 配合 v2 独立样式的发布逻辑
 * 核心：hero 容器在 is-empty / has-file 两个状态之间切，
 *       空状态点击 label 触发对应 input（根据当前类型 tab），
 *       选完文件自动切到 has-file 显示预览。
 */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const state = {
    postType: 'video',
    videoFile: null, videoName: '', videoDataUrl: null,
    coverDataUrl: null, imagesDataUrl: [],
    selectedTopics: new Set(),
    categories: [], isUploading: false
  };

  const draftKey = 'zyx_publish_draft';
  const fmtSize = (b) => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
  const readDataUrl = (file) => new Promise((r, j) => { const reader = new FileReader(); reader.onload = () => r(reader.result); reader.onerror = j; reader.readAsDataURL(file); });
  const notify = (msg, isError = false) => { const el = $('[data-zyx-publish-msg]'); if (el) { el.textContent = msg; el.style.color = isError ? '#FE2C55' : '#20c997'; } };

  /* ---------------- 启动 ---------------- */
  init();

  async function init() {
    await loadCategories();
    checkCamera();
    restoreDraftBtn();
    bindAll();
    bindTitleCount();
    bindChips();
    bindFormSubmit();
  }

  async function loadCategories() {
    const sel = $('[data-zyx-category]'); if (!sel) return;
    try {
      const r = await fetch('/api/categories').then(r => r.json().catch(function () { return { code: -1, msg: '服务器返回了无效 JSON', data: null }; }));
      const cats = r && r.data && r.data.list ? r.data.list : [];
      state.categories = cats;
      if (!cats.length) { sel.innerHTML = '<option value="1">其他</option>'; return; }
      sel.innerHTML = cats.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    } catch (_) { sel.innerHTML = '<option value="1">加载失败</option>'; }
  }

  function checkCamera() {
    try {
      const raw = sessionStorage.getItem('zyx_recorded_video');
      if (!raw) return;
      let meta = null;
      try { meta = JSON.parse(sessionStorage.getItem('zyx_recorded_meta') || 'null'); } catch (_) {}
      const isPhoto = meta && meta.type === 'image';

      switchToHasFile();

      if (isPhoto) {
        // 照片：存 imagesDataUrl，发布类型自动变 image
        state.imagesDataUrl = [raw];
        state.coverDataUrl = raw;
        state.postType = 'image';
        const img = $('[data-zyx-real-images]');
        const video = $('[data-zyx-real-video]');
        if (img) { img.src = raw; img.hidden = false; }
        if (video) video.hidden = true;
        setCover(raw);
        state.videoName = 'photo.jpg';
        notify('已载入刚才拍的照片');
      } else {
        // 视频
        state.videoDataUrl = raw; state.videoName = 'recorded.webm';
        const video = $('[data-zyx-real-video]');
        const img = $('[data-zyx-real-images]');
        if (video) { video.src = raw; video.hidden = false; }
        if (img) img.hidden = true;
        notify('已载入拍摄页的视频');
        if (meta && meta.coverDataUrl) state.coverDataUrl = meta.coverDataUrl;
        setTimeout(captureFrame, 600);
      }
      // 如果有 meta.title，自动填标题
      if (meta && meta.author && !$('[data-zyx-video-title]').value) {
        $('[data-zyx-video-title]').value = meta.author + ' 的作品';
      }
    } catch (_) {}
  }

  function restoreDraftBtn() {
    const btn = $('[data-draft-restore]'); if (!btn) return;
    btn.hidden = !localStorage.getItem(draftKey);
  }

  function bindAll() {
    // 类型 tab
    $$('[data-pub-type]').forEach(btn => btn.addEventListener('click', () => {
      state.postType = btn.dataset.pubType;
      $$('[data-pub-type]').forEach(b => b.classList.toggle('zyx_is-active', b === btn));
      // 切了类型，空状态的提示文字变一下
      const tip = $('[data-zyx-empty-tip]');
      if (tip) tip.textContent = state.postType === 'image'
        ? '添加作品图片，1–9 张 · 单张 ≤5MB · 可多选'
        : '支持 MP4/WebM/Mov · 最大 80MB · 推荐 9:16 竖版';
    }));

    // 空状态 label 点击 → 触发对应 input
    const emptyLabel = $('[data-zyx-empty]');
    if (emptyLabel) emptyLabel.addEventListener('click', (e) => {
      // 如果点到了类型 tab 按钮，不要阻止 input 触发
      if (e.target.closest('[data-pub-type]')) return;
      const input = state.postType === 'image' ? $('[data-zyx-images-input]') : $('[data-zyx-video-input]');
      if (input) input.click();
    });

    // 视频 input
    const vInput = $('[data-zyx-video-input]');
    if (vInput) vInput.addEventListener('change', (e) => handleVideo(e.target.files[0]));

    // 多图 input
    const imgInput = $('[data-zyx-images-input]');
    if (imgInput) imgInput.addEventListener('change', (e) => handleImages(Array.from(e.target.files || [])));

    // 替换按钮
    const swap = $('[data-zyx-swap]');
    if (swap) swap.addEventListener('click', () => {
      const input = state.postType === 'image' ? $('[data-zyx-images-input]') : $('[data-zyx-video-input]');
      if (input) input.click();
    });

    // 移除（封面/替换文件 = 切回空状态）——通过点 label 里的替换按钮，不需要额外处理

    // 封面截帧
    const cap = $('[data-zyx-cover-capture]');
    if (cap) cap.addEventListener('click', captureFrame);

    // 封面本地
    const coverInput = $('[data-zyx-cover-input]');
    if (coverInput) coverInput.addEventListener('change', (e) => handleCover(e.target.files[0]));

    // 存草稿按钮（走后端，scope=draft，视频文件一起存）
    const saveDraft = $('[data-zyx-draft-save]');
    if (saveDraft) saveDraft.addEventListener('click', () => {
      // 先把 scope radio 切到 draft，再触发 submit
      const draftRadio = document.querySelector('[data-zyx-form] input[type="radio"][name="scope"][value="draft"]');
      if (draftRadio) { draftRadio.checked = true; }
      doPublish();
    });
    const restoreBtn = $('[data-draft-restore]');
    if (restoreBtn) restoreBtn.addEventListener('click', applyDraft);

    // 结果区操作
    $$('[data-zyx-result-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.zyxResultAction;
        if (action === 'home') location.href = 'index.html';
        if (action === 'close') hideResult();
      });
    });
  }

  function bindTitleCount() {
    const t = $('[data-zyx-video-title]'); const tip = $('[data-zyx-title-count]');
    if (!t || !tip) return;
    const up = () => tip.textContent = `还可以输入 ${Math.max(0, 55 - t.value.length)} 个字符`;
    t.addEventListener('input', up); up();
  }

  function bindChips() {
    $$('.zyx_pub_chip[data-topic]').forEach(c => {
      c.addEventListener('click', () => {
        const tag = c.dataset.topic;
        if (state.selectedTopics.has(tag)) { state.selectedTopics.delete(tag); c.classList.remove('zyx_is-active'); }
        else { state.selectedTopics.add(tag); c.classList.add('zyx_is-active'); }
        const input = $('[data-zyx-tags-input]'); if (input) input.value = Array.from(state.selectedTopics).join(',');
      });
    });
  }

  /* ---------------- 状态切换 ---------------- */
  function switchToHasFile() {
    const hero = $('[data-zyx-hero]'); if (!hero) return;
    hero.classList.remove('is-empty');
    hero.classList.add('has-file');
    // 空状态 tab 隐藏（有文件状态用浮在右上角的小 tab）
    hero.querySelector('[data-zyx-empty] .zyx_pub_typebar, .zyx_pub_hero-empty .zyx_pub_typebar')?.classList.add('zyx_is-hidden');
    // 浮在右上角的小 tab 显示
    const floatingTab = $('[data-pub-type-bar]');
    if (floatingTab) floatingTab.classList.remove('zyx_is-hidden');
    // 封面 box 显示
    const coverBox = $('[data-zyx-cover-box]');
    if (coverBox) coverBox.classList.remove('zyx_is-hidden');
  }

  function switchToEmpty() {
    const hero = $('[data-zyx-hero]'); if (!hero) return;
    hero.classList.remove('has-file');
    hero.classList.add('is-empty');
    // 清空预览
    const video = $('[data-zyx-real-video]'); if (video) { video.removeAttribute('src'); video.load(); video.hidden = false; }
    const img = $('[data-zyx-real-images]'); if (img) { img.removeAttribute('src'); img.hidden = true; }
    const floatingTab = $('[data-pub-type-bar]'); if (floatingTab) floatingTab.classList.add('zyx_is-hidden');
    const coverBox = $('[data-zyx-cover-box]'); if (coverBox) coverBox.classList.add('zyx_is-hidden');
    const coverCap = $('[data-zyx-cover-capture]'); if (coverCap) coverCap.hidden = true;
    const thumbRow = $('[data-zyx-thumbs]'); if (thumbRow) { thumbRow.hidden = true; thumbRow.innerHTML = ''; }
    const vInput = $('[data-zyx-video-input]'); if (vInput) vInput.value = '';
    const imgInput = $('[data-zyx-images-input]'); if (imgInput) imgInput.value = '';
  }

  /* ---------------- 文件处理 ---------------- */
  async function handleVideo(file) {
    if (!file) return;
    if (!/^video\//.test(file.type)) return notify('请选择视频文件', true);
    if (file.size > 80 * 1024 * 1024) return notify('视频不能超过 80MB', true);
    state.videoFile = file; state.videoName = file.name;
    state.videoDataUrl = await readDataUrl(file);
    const video = $('[data-zyx-real-video]');
    if (video) { video.src = URL.createObjectURL(file); video.hidden = false; video.play().catch(() => {}); }
    const img = $('[data-zyx-real-images]'); if (img) img.hidden = true;
    switchToHasFile();
    const coverCap = $('[data-zyx-cover-capture]'); if (coverCap) coverCap.hidden = false;
    setTimeout(captureFrame, 600);
  }

  async function handleImages(files) {
    if (!files.length) return;
    const slots = 9 - state.imagesDataUrl.length;
    const pick = files.slice(0, slots);
    for (const f of pick) {
      if (!/^image\//.test(f.type)) { notify('只能上传图片', true); continue; }
      if (f.size > 5 * 1024 * 1024) { notify(`${f.name} 超过 5MB`, true); continue; }
      state.imagesDataUrl.push(await readDataUrl(f));
    }
    // 展示第一张当主图
    const img = $('[data-zyx-real-images]'); const video = $('[data-zyx-real-video]');
    if (state.imagesDataUrl[0]) {
      if (img) { img.src = state.imagesDataUrl[0]; img.hidden = false; }
      if (video) video.hidden = true;
      switchToHasFile();
      state.coverDataUrl = state.imagesDataUrl[0];
      setCover(state.imagesDataUrl[0]);
      // 多图缩略行
      const row = $('[data-zyx-thumbs]');
      if (row) {
        row.hidden = false;
        row.innerHTML = state.imagesDataUrl.map(url => `<img src="${url}">`).join('');
      }
    }
  }

  /* ---------------- 封面 ---------------- */
  async function captureFrame() {
    const video = $('[data-zyx-real-video]'); if (!video || video.hidden || !video.src) return;
    const doCapture = () => {
      try {
        const c = document.createElement('canvas');
        const vw = video.videoWidth || 720; const vh = video.videoHeight || 1280;
        const r = Math.min(1, 480 / vw);
        c.width = Math.round(vw * r); c.height = Math.round(vh * r);
        c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
        state.coverDataUrl = c.toDataURL('image/jpeg', 0.72);
        setCover(state.coverDataUrl);
      } catch (_) {}
    };
    try { video.currentTime = Math.min(0.8, (video.duration || 3) - 0.1); video.addEventListener('seeked', doCapture, { once: true }); }
    catch (_) { doCapture(); }
  }

  async function handleCover(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) return notify('封面需图片', true);
    if (file.size > 5 * 1024 * 1024) return notify('封面不能超过 5MB', true);
    state.coverDataUrl = await readDataUrl(file);
    setCover(state.coverDataUrl);
  }

  function setCover(dataUrl) {
    const thumb = $('[data-zyx-cover-thumb]'); if (thumb) { thumb.hidden = false; thumb.src = dataUrl; }
  }

  /* ---------------- 草稿 ---------------- */
  function saveDraftLocal() {
    const f = $('[data-zyx-form]'); const d = Object.fromEntries(new FormData(f).entries());
    d.tags = Array.from(state.selectedTopics); d.post_type = state.postType;
    try { localStorage.setItem(draftKey, JSON.stringify(d)); restoreDraftBtn(); notify('草稿已保存到本机'); }
    catch (e) { notify('保存失败：' + e.message, true); }
  }
  function applyDraft() {
    const raw = localStorage.getItem(draftKey); if (!raw) return;
    try {
      const d = JSON.parse(raw);
      $('[data-zyx-video-title]').value = d.title || '';
      $('[data-zyx-form] [name="description"]').value = d.description || '';
      $('[data-zyx-form] [name="location"]').value = d.location || '';
      $('[data-zyx-form] [name="author_name"]').value = d.author_name || '';
      $('[data-zyx-form] [name="category_id"]').value = d.category_id || 1;
      state.selectedTopics.clear();
      $$('.zyx_pub_chip[data-topic]').forEach(c => c.classList.remove('zyx_is-active'));
      (d.tags || []).forEach(t => { const chip = document.querySelector(`.zyx_pub_chip[data-topic="${t}"]`); if (chip) { chip.classList.add('zyx_is-active'); state.selectedTopics.add(t); } });
      const input = $('[data-zyx-tags-input]'); if (input) input.value = Array.from(state.selectedTopics).join(',');
      // 切回有文件状态（如果存了视频）
      // 注：草稿不存二进制，用户重新选文件即可
      notify('草稿已恢复，请补充文件后发布');
    } catch (_) { notify('恢复失败', true); }
  }

  /* ---------------- 表单提交 ---------------- */
  function bindFormSubmit() {
    const form = $('[data-zyx-form]'); if (!form) return;
    form.addEventListener('submit', (e) => { e.preventDefault(); doPublish(); });
  }

  async function doPublish() {
    if (state.isUploading) return;
    const f = $('[data-zyx-form]'); const fd = Object.fromEntries(new FormData(f).entries());
    const title = (fd.title || '').trim();
    if (!title) { notify('请填写标题', true); $('[data-zyx-video-title]').focus(); return; }
    if (title.length > 160) return notify('标题不能超过 160 字', true);
    if (!state.videoDataUrl && state.imagesDataUrl.length === 0) return notify('请先选择视频或图片', true);
    // 自动对齐类型
    if (state.videoDataUrl && state.imagesDataUrl.length === 0) state.postType = 'video';
    else if (state.imagesDataUrl.length > 0) state.postType = 'image';

    const payload = {
      title, description: (fd.description || '').trim().slice(0, 3000),
      author_name: (fd.author_name || '').trim().slice(0, 80),
      category_id: Number(fd.category_id) || 1,
      location: (fd.location || '').trim().slice(0, 80),
      scope: fd.scope === 'draft' ? 'draft' : 'published',
      tags: Array.from(state.selectedTopics),
      post_type: state.postType
    };
    if (state.videoDataUrl) payload.videoDataUrl = state.videoDataUrl;
    if (state.coverDataUrl) payload.coverDataUrl = state.coverDataUrl;
    if (state.imagesDataUrl.length) payload.imagesDataUrl = state.imagesDataUrl;

    state.isUploading = true;
    const btn = $('[data-zyx-publish]');
    const pCard = $('[data-zyx-progress]'); const fill = $('[data-zyx-progress-fill]'); const pct = $('[data-zyx-progress-pct]'); const pText = $('[data-zyx-progress-text]');
    if (btn) { btn.classList.add('zyx_is-loading'); btn.textContent = payload.scope === 'draft' ? '保存中' : '发布中'; }
    if (pCard) pCard.classList.remove('zyx_is-hidden');
    notify(payload.scope === 'draft' ? '正在保存…' : '正在上传，请稍候…');
    hideResult();

    let cur = 0; const tick = setInterval(() => { if (cur < 90) cur = Math.min(90, cur + Math.random() * 14 + 6); if (fill) fill.style.width = cur + '%'; if (pct) pct.textContent = Math.floor(cur) + '%'; }, 180);

    try {
      const r = await fetch('/api/community/publish', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-zyx-user': localStorage.getItem('zyx_user_id') || '24001011029赵雨欣', 'x-session-token': (function () { try { return localStorage.getItem('douyin_session_token') || ''; } catch (_) { return ''; } })() },
        body: JSON.stringify(payload)
      });
      const res = await (r.json().catch(function () { return { code: -1, msg: '服务器返回了无效 JSON', data: null }; }));
      clearInterval(tick);
      if (fill) fill.style.width = '100%'; if (pct) pct.textContent = '100%';
      if (res.code === 0) {
        showResult(true, payload.scope === 'draft' ? '草稿已保存' : '发布成功 🎉',
          res.data && res.data.id ? `作品 ID ${res.data.id}，刷新首页可见` : '稍后即可看到', res.data && res.data.id);
        localStorage.removeItem(draftKey); sessionStorage.removeItem('zyx_recorded_video'); sessionStorage.removeItem('zyx_recorded_meta');
        // 重置
        state.videoFile = null; state.videoDataUrl = null; state.videoName = '';
        state.coverDataUrl = null; state.imagesDataUrl = []; state.selectedTopics.clear();
        $('[data-zyx-tags-input]').value = '';
        const form = $('[data-zyx-form]'); if (form) form.reset();
        $$('.zyx_pub_chip[data-topic]').forEach(c => c.classList.remove('zyx_is-active'));
        switchToEmpty(); restoreDraftBtn(); bindTitleCount();
        setTimeout(() => { hideResult(); location.href = 'index.html'; }, 3500);
      } else {
        const failMsg = res.code === 4010 ? '请先登录后发布作品' : (res.msg || '请稍后重试');
        showResult(false, '发布失败', failMsg);
        notify(failMsg, true);
      }
    } catch (e) {
      clearInterval(tick);
      if (fill) fill.style.width = '0%';
      showResult(false, '网络错误', '无法连接服务器：' + e.message);
      notify('网络错误：' + e.message, true);
    } finally {
      state.isUploading = false;
      if (btn) { btn.classList.remove('zyx_is-loading'); btn.textContent = payload.scope === 'draft' ? '存草稿' : '立即发布'; }
      setTimeout(() => { if (pCard) pCard.classList.add('zyx_is-hidden'); }, 2500);
    }
  }

  function showResult(success, title, desc, videoId) {
    const box = $('[data-zyx-result]'); if (!box) return;
    box.classList.remove('zyx_is-hidden', 'zyx_is-error');
    if (!success) box.classList.add('zyx_is-error');
    $('[data-zyx-result-ic]').textContent = success ? '✓' : '!';
    $('[data-zyx-result-title]').textContent = title;
    $('[data-zyx-result-desc]').textContent = desc;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function hideResult() { $('[data-zyx-result]')?.classList.add('zyx_is-hidden'); }
})();
