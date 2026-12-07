/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_admin.js —— 管理后台看板、实体 CRUD、搜索分页与 Canvas 图表
 * 作者：24001011029 赵雨欣；时间：2026-12-04
 */
(function () {
  'use strict';
  const state = {
    active: 'stats', entity: '', editId: null,
    pages: { videos: 1, categories: 1, users: 1 },
    totals: { videos: 0, categories: 0, users: 0 },
    searches: { videos: '', categories: '', users: '' },
    videoStatus: 'all', categories: [], cache: { videos: [], categories: [], users: [] }, timers: {}
  };
  const status = document.querySelector('[data-admin-status]');
  const dialog = document.querySelector('[data-editor-dialog]');
  const fields = document.querySelector('[data-editor-fields]');
  const form = document.querySelector('[data-editor-form]');
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const notify = (message, isError = false) => { status.textContent = message; status.style.color = isError ? '#ff9eaf' : ''; };
  const format = (value) => Number(value || 0).toLocaleString('zh-CN');

  async function guard() {
    try {
      const user = await DouyinApi.me();
      if (user.role !== 'admin') { location.replace('index.html'); return false; }
      document.querySelector('[data-admin-user]').textContent = `${user.name} · 管理员`;
      return true;
    } catch (_) {
      location.replace('login.html?next=zyx_admin.html');
      return false;
    }
  }

  function resizeCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    const context = canvas.getContext('2d');
    context.scale(ratio, ratio);
    return { context, width: rect.width, height: rect.height };
  }

  function drawBars(canvas, rows, color) {
    const { context: ctx, width, height } = resizeCanvas(canvas);
    const pad = { top: 22, right: 12, bottom: 38, left: 28 };
    const chartWidth = Math.max(1, width - pad.left - pad.right);
    const chartHeight = Math.max(1, height - pad.top - pad.bottom);
    const max = Math.max(1, ...rows.map((row) => Number(row.value) || 0));
    const gap = 8; const barWidth = Math.max(8, (chartWidth - gap * Math.max(0, rows.length - 1)) / Math.max(rows.length, 1));
    function paint(progress) {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.fillStyle = '#aeb1bf'; ctx.font = '11px sans-serif';
      for (let line = 0; line < 4; line += 1) {
        const y = pad.top + (chartHeight * line) / 3;
        ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(width - pad.right, y); ctx.stroke();
      }
      rows.forEach((row, index) => {
        const value = Number(row.value) || 0;
        const barHeight = value ? Math.max(3, (value / max) * chartHeight) * progress : 2;
        const x = pad.left + index * (barWidth + gap); const y = pad.top + chartHeight - barHeight;
        const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
        gradient.addColorStop(0, color); gradient.addColorStop(1, `${color}88`);
        ctx.fillStyle = gradient; ctx.beginPath();
        const radius = Math.min(7, barWidth / 2, barHeight / 2);
        ctx.roundRect(x, y, barWidth, barHeight, [radius, radius, 0, 0]); ctx.fill();
        ctx.fillStyle = '#bfc1cc'; ctx.textAlign = 'center';
        const label = String(row.label || '').slice(0, 6);
        ctx.fillText(label, x + barWidth / 2, height - 12, barWidth + gap);
        if (progress >= 1 && barWidth > 24) { ctx.fillStyle = '#fff'; ctx.fillText(String(value), x + barWidth / 2, Math.max(13, y - 5), barWidth + gap); }
      });
    }
    const started = performance.now();
    function animate(time) {
      const progress = Math.min(1, (time - started) / 460);
      paint(progress);
      if (progress < 1) requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }

  async function loadStats() {
    try {
      const data = await DouyinApi.admin.stats();
      const cards = [
        ['作品总数', data.totals.videos], ['已发布', data.totals.published],
        ['草稿', data.totals.drafts], ['分类 / 用户', `${data.totals.categories} / ${data.totals.users}`]
      ];
      document.querySelector('[data-stat-cards]').innerHTML = cards.map(([label, value]) => `<article class="zyx_admin-stat"><span class="zyx_portal-muted">${label}</span><strong>${typeof value === 'number' ? format(value) : escapeHtml(value)}</strong></article>`).join('');
      drawBars(document.querySelector('[data-category-chart]'), data.byCategory, '#fe4770');
      drawBars(document.querySelector('[data-trend-chart]'), data.last7Days, '#31cdb9');
    } catch (error) { document.querySelector('[data-stat-cards]').innerHTML = `<p class="zyx_portal-error">${escapeHtml(error.message)}</p>`; }
  }

  function setPageButtons(entity, total, pageSize) {
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const label = document.querySelector(`[data-page-label="${entity}"]`);
    if (label) label.textContent = `第 ${state.pages[entity]} / ${pages} 页 · 共 ${total} 条`;
    const prev = document.querySelector(`[data-page-prev="${entity}"]`);
    const next = document.querySelector(`[data-page-next="${entity}"]`);
    if (prev) prev.disabled = state.pages[entity] <= 1;
    if (next) next.disabled = state.pages[entity] >= pages;
  }

  async function loadEntity(entity) {
    const params = { page: state.pages[entity], pageSize: 10 };
    if (state.searches[entity]) params.q = state.searches[entity];
    if (entity === 'videos') params.status = state.videoStatus;
    try {
      const result = await DouyinApi.admin.list(entity, params);
      state.cache[entity] = result.list;
      state.totals[entity] = result.total;
      renderEntity(entity, result.list);
      setPageButtons(entity, result.total, result.pageSize);
      if (entity === 'categories') state.categories = result.list;
    } catch (error) { document.querySelector(`[data-table="${entity}"]`).innerHTML = `<tr><td colspan="6" class="zyx_portal-error">${escapeHtml(error.message)}</td></tr>`; }
  }

  function actionButtons(entity, id) {
    return `<div class="zyx_admin-row-actions"><button class="zyx_admin-small-button" type="button" data-edit="${entity}" data-id="${id}">编辑</button><button class="zyx_admin-small-button" type="button" data-delete="${entity}" data-id="${id}">删除</button></div>`;
  }

  function renderEntity(entity, rows) {
    const body = document.querySelector(`[data-table="${entity}"]`);
    if (!rows.length) { body.innerHTML = '<tr><td colspan="6" class="zyx_portal-muted">暂无记录</td></tr>'; return; }
    if (entity === 'videos') body.innerHTML = rows.map((row) => `<tr><td><strong>${escapeHtml(row.title)}</strong><br><span class="zyx_portal-muted">#${row.id}</span></td><td>${escapeHtml(row.category_name || '未分类')}</td><td>${escapeHtml(row.author_name)}</td><td>${row.status === 'published' ? '已发布' : '草稿'}</td><td>${format(row.views)} / ${format(row.likes)}</td><td>${actionButtons(entity, row.id)}</td></tr>`).join('');
    if (entity === 'categories') body.innerHTML = rows.map((row) => `<tr><td><span class="zyx_portal-chip" style="color:#fff;background:${escapeHtml(row.color || '#FE2C55')}">${escapeHtml(row.name)}</span></td><td>${escapeHtml(row.description)}</td><td>${format(row.sort_order)}</td><td>${actionButtons(entity, row.id)}</td></tr>`).join('');
    if (entity === 'users') body.innerHTML = rows.map((row) => `<tr><td>${escapeHtml(row.name)}<br><span class="zyx_portal-muted">#${row.id}</span></td><td>${escapeHtml(row.email)}</td><td>${row.role === 'admin' ? '管理员' : '普通用户'}</td><td>${row.status === 'active' ? '正常' : '已停用'}</td><td>${escapeHtml(String(row.created_at || '').slice(0, 10))}</td><td>${actionButtons(entity, row.id)}</td></tr>`).join('');
  }

  function field(label, name, value = '', type = 'text', extra = '') {
    const safe = escapeHtml(value);
    if (type === 'textarea') return `<div class="zyx_portal-form-row"><label>${label}</label><textarea class="zyx_portal-textarea" name="${name}" ${extra}>${safe}</textarea></div>`;
    return `<div class="zyx_portal-form-row"><label>${label}</label><input class="zyx_portal-field" name="${name}" type="${type}" value="${safe}" ${extra}></div>`;
  }

  function editorFields(entity, row = {}) {
    if (entity === 'videos') {
      const categories = state.categories.length ? state.categories : [];
      return `${field('标题','title',row.title || '', 'text','required minlength="2" maxlength="160"')}${field('作品简介','description',row.description || '', 'textarea','maxlength="3000"')}${field('封面图片路径','cover',row.cover || 'images/douyin-cover-sunset.png','text','required')}${field('作者昵称','author_name',row.author_name || '')}<div class="zyx_portal-form-row"><label>分类</label><select class="zyx_portal-select" name="category_id" required>${categories.map((item) => `<option value="${item.id}" ${Number(row.category_id) === Number(item.id) ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}</select></div>${field('标签（逗号分隔）','tags',(row.tags || []).join(', '))}${field('播放量','views',row.views || 0,'number','min="0"')}${field('点赞数','likes',row.likes || 0,'number','min="0"')}<div class="zyx_portal-form-row"><label>状态</label><select class="zyx_portal-select" name="status"><option value="published" ${row.status !== 'draft' ? 'selected' : ''}>已发布</option><option value="draft" ${row.status === 'draft' ? 'selected' : ''}>草稿</option></select></div>`;
    }
    if (entity === 'categories') return `${field('分类名称','name',row.name || '', 'text','required minlength="2" maxlength="60"')}${field('分类简介','description',row.description || '', 'text','maxlength="255"')}${field('主题颜色','color',row.color || '#FE2C55','color')}${field('排序序号','sort_order',row.sort_order || 0,'number','min="0"')}`;
    return `${field('昵称','name',row.name || '', 'text','required minlength="2" maxlength="30"')}${field('邮箱','email',row.email || '', 'email','required maxlength="190"')}${field(row.id ? '重置密码（可留空）' : '初始密码','password','','password',row.id ? 'minlength="8" maxlength="72"' : 'required minlength="8" maxlength="72"')}<div class="zyx_portal-form-row"><label>角色</label><select class="zyx_portal-select" name="role"><option value="user" ${row.role !== 'admin' ? 'selected' : ''}>普通用户</option><option value="admin" ${row.role === 'admin' ? 'selected' : ''}>管理员</option></select></div><div class="zyx_portal-form-row"><label>状态</label><select class="zyx_portal-select" name="status"><option value="active" ${row.status !== 'disabled' ? 'selected' : ''}>正常</option><option value="disabled" ${row.status === 'disabled' ? 'selected' : ''}>停用</option></select></div>`;
  }

  async function openEditor(entity, id = null) {
    state.entity = entity; state.editId = id ? Number(id) : null;
    if (entity === 'videos') state.categories = await DouyinApi.categories();
    const row = id ? state.cache[entity].find((item) => Number(item.id) === Number(id)) : {};
    document.querySelector('[data-editor-title]').textContent = `${id ? '编辑' : '新增'}${entity === 'videos' ? '作品' : entity === 'categories' ? '分类' : '用户'}`;
    fields.innerHTML = editorFields(entity, row || {});
    document.querySelector('[data-editor-status]').textContent = '';
    dialog.showModal();
  }

  function showView(name) {
    state.active = name;
    document.querySelectorAll('[data-admin-tab]').forEach((button) => button.classList.toggle('zyx_is-active', button.dataset.adminTab === name));
    document.querySelectorAll('[data-admin-view]').forEach((view) => { view.hidden = view.dataset.adminView !== name; });
    if (name === 'stats') loadStats(); else loadEntity(name);
  }

  async function saveEditor(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    for (const key of ['category_id', 'views', 'likes', 'sort_order']) if (data[key] !== undefined) data[key] = Number(data[key]);
    if (state.entity === 'videos') data.tags = data.tags.split(/[，,]/).map((value) => value.trim()).filter(Boolean);
    if (state.entity === 'users' && !data.password) delete data.password;
    const editorStatus = document.querySelector('[data-editor-status]');
    editorStatus.textContent = '正在保存…';
    try {
      if (state.editId) await DouyinApi.admin.update(state.entity, state.editId, data);
      else await DouyinApi.admin.create(state.entity, data);
      dialog.close(); notify('记录已保存');
      await loadEntity(state.entity);
      if (state.entity === 'videos' || state.entity === 'categories') loadStats();
    } catch (error) { editorStatus.textContent = error.message; editorStatus.style.color = '#ff9eaf'; }
  }

  document.querySelectorAll('[data-admin-tab]').forEach((button) => button.addEventListener('click', () => showView(button.dataset.adminTab)));
  document.querySelectorAll('[data-create]').forEach((button) => button.addEventListener('click', () => openEditor(button.dataset.create).catch((error) => notify(error.message, true))));
  document.querySelector('[data-editor-form]').addEventListener('submit', saveEditor);
  document.querySelector('[data-dialog-close]').addEventListener('click', () => dialog.close());
  document.querySelector('[data-logout]').addEventListener('click', () => { localStorage.removeItem(DouyinApi.tokenKey); location.assign('login.html'); });
  document.querySelectorAll('[data-admin-search]').forEach((input) => input.addEventListener('input', () => {
    const entity = input.dataset.adminSearch;
    clearTimeout(state.timers[entity]);
    state.timers[entity] = setTimeout(() => { state.searches[entity] = input.value.trim(); state.pages[entity] = 1; loadEntity(entity); }, 280);
  }));
  document.querySelector('[data-video-status]').addEventListener('change', (event) => { state.videoStatus = event.target.value; state.pages.videos = 1; loadEntity('videos'); });
  document.querySelectorAll('[data-page-prev]').forEach((button) => button.addEventListener('click', () => { const entity = button.dataset.pagePrev; if (state.pages[entity] > 1) { state.pages[entity] -= 1; loadEntity(entity); } }));
  document.querySelectorAll('[data-page-next]').forEach((button) => button.addEventListener('click', () => { const entity = button.dataset.pageNext; if (state.pages[entity] * 10 < state.totals[entity]) { state.pages[entity] += 1; loadEntity(entity); } }));
  document.addEventListener('click', async (event) => {
    const edit = event.target.closest('[data-edit]');
    const remove = event.target.closest('[data-delete]');
    if (edit) { openEditor(edit.dataset.edit, edit.dataset.id).catch((error) => notify(error.message, true)); return; }
    if (!remove) return;
    if (!window.confirm('确定删除这条记录吗？此操作不可撤销。')) return;
    try { await DouyinApi.admin.remove(remove.dataset.delete, remove.dataset.id); notify('记录已删除'); await loadEntity(remove.dataset.delete); loadStats(); }
    catch (error) { notify(error.message, true); }
  });
  window.addEventListener('resize', () => { if (state.active === 'stats') loadStats(); });
  guard().then((allowed) => { if (allowed) showView('stats'); });
})();
