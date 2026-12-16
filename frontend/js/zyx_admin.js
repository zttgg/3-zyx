/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_admin.js —— 管理后台：鉴权、数据看板(大数字卡+环形图+折线图+动态)、
 *                 实体 CRUD、搜索筛选分页、封面/视频/图文上传、批量操作、
 *                 弹窗 Tab 分组、骨架屏、Toast、侧边栏折叠
 * 作者：24001011029 赵雨欣；时间：2026-12-04
 */
(function () {
  'use strict';

  /* ---------- 状态 ---------- */
  const state = {
    active: 'stats', entity: '', editId: null,
    pages: { videos: 1, categories: 1, users: 1 },
    totals: { videos: 0, categories: 0, users: 0 },
    searches: { videos: '', categories: '', users: '' },
    videoStatus: 'all', postTypeFilter: 'all',
    categories: [], cache: { videos: [], categories: [], users: [] }, timers: {},
    bulkIds: new Set()
  };

  /* ---------- 工具 ---------- */
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const format = (value) => Number(value || 0).toLocaleString('zh-CN');

  function notify(message, isError = false) {
    const bar = document.querySelector('[data-admin-status]');
    if (bar) { bar.textContent = message; bar.style.color = isError ? '#ff9eaf' : ''; }
    toast(message, isError);
  }

  /* ---------- Toast ---------- */
  let toastTimer = null;
  function toast(message, isError = false) {
    const el = document.querySelector('[data-toast]');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    el.classList.toggle('zyx_is-error', !!isError);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  /* ---------- 骨架屏 ---------- */
  function showSkeleton(show) {
    const s = document.querySelector('[data-skeleton]');
    if (!s) return;
    s.hidden = !show;
  }

  /* ---------- 鉴权守卫 ---------- */
  async function guard() {
    try {
      const user = await DouyinApi.me();
      if (user.role !== 'admin') { location.replace('index.html'); return false; }
      document.querySelector('[data-admin-user]').textContent = `${user.name}`;
      const avatar = document.querySelector('.zyx_admin-user-avatar');
      if (avatar) avatar.textContent = (user.name || 'A').slice(0, 1).toUpperCase();
      return true;
    } catch (_) {
      location.replace('login.html?next=zyx_admin.html');
      return false;
    }
  }

  /* ---------- Canvas 绘图 ---------- */
  function resizeCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    const context = canvas.getContext('2d');
    context.scale(ratio, ratio);
    return { context, width: rect.width, height: rect.height };
  }

  /* 柱状图（原看板用 + 环形图 + 折线图新增） */
  function drawBars(canvas, rows, color) {
    const { context: ctx, width, height } = resizeCanvas(canvas);
    const pad = { top: 22, right: 12, bottom: 38, left: 28 };
    const chartWidth = Math.max(1, width - pad.left - pad.right);
    const chartHeight = Math.max(1, height - pad.top - pad.bottom);
    const max = Math.max(1, ...rows.map((row) => Number(row.value) || 0));
    const gap = 8; const barWidth = Math.max(8, (chartWidth - gap * Math.max(0, rows.length - 1)) / Math.max(rows.length, 1));
    function paint(progress) {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.fillStyle = '#7b8094'; ctx.font = '11px sans-serif';
      for (let line = 0; line < 4; line += 1) {
        const y = pad.top + (chartHeight * line) / 3;
        ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(width - pad.right, y); ctx.stroke();
      }
      rows.forEach((row, index) => {
        const value = Number(row.value) || 0;
        const barHeight = value ? Math.max(3, (value / max) * chartHeight) * progress : 2;
        const x = pad.left + index * (barWidth + gap); const y = pad.top + chartHeight - barHeight;
        const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
        gradient.addColorStop(0, color); gradient.addColorStop(1, `${color}70`);
        ctx.fillStyle = gradient; ctx.beginPath();
        const radius = Math.min(6, barWidth / 2, barHeight / 2);
        ctx.roundRect(x, y, barWidth, barHeight, [radius, radius, 0, 0]); ctx.fill();
        ctx.fillStyle = '#9ca0b1'; ctx.textAlign = 'center';
        const label = String(row.label || '').slice(0, 4);
        ctx.fillText(label, x + barWidth / 2, height - 12, barWidth + gap);
        if (progress >= 1 && barWidth > 24) { ctx.fillStyle = '#e4e6ef'; ctx.fillText(String(value), x + barWidth / 2, Math.max(13, y - 5), barWidth + gap); }
      });
    }
    animate(paint, 460);
  }

  /* 环形饼图 */
  function drawDonut(canvas, rows, palette) {
    const { context: ctx, width, height } = resizeCanvas(canvas);
    const cx = width / 2; const cy = height / 2 + 10;
    const r = Math.min(width, height) / 2 - 20; const inner = r * 0.6;
    const total = rows.reduce((sum, row) => sum + (Number(row.value) || 0), 0) || 1;
    function paint(progress) {
      ctx.clearRect(0, 0, width, height);
      let startAngle = -Math.PI / 2;
      rows.forEach((row, i) => {
        const value = Number(row.value) || 0;
        const slice = (value / total) * Math.PI * 2 * progress;
        ctx.beginPath();
        ctx.arc(cx, cy, r, startAngle, startAngle + slice);
        ctx.arc(cx, cy, inner, startAngle + slice, startAngle, true);
        ctx.closePath();
        ctx.fillStyle = palette[i % palette.length];
        ctx.fill();
        startAngle += slice;
      });
      /* 中心数字 */
      if (progress >= 1) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#e4e6ef';
        ctx.font = '700 22px sans-serif';
        ctx.fillText(String(total), cx, cy - 2);
        ctx.fillStyle = '#7b8094';
        ctx.font = '11px sans-serif';
        ctx.fillText('作品总数', cx, cy + 16);
      }
      /* 图例 */
      const legendY = height - 6 - rows.length * 14;
      rows.forEach((row, i) => {
        const y = legendY + i * 14;
        ctx.fillStyle = palette[i % palette.length];
        ctx.beginPath(); ctx.arc(6, y - 2, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#9ca0b1';
        ctx.textAlign = 'left';
        ctx.font = '11px sans-serif';
        const label = String(row.label || '').slice(0, 8);
        ctx.fillText(`${label} (${row.value})`, 16, y);
      });
    }
    animate(paint, 500);
  }

  /* 折线图 */
  function drawLine(canvas, rows, color) {
    const { context: ctx, width, height } = resizeCanvas(canvas);
    const pad = { top: 22, right: 16, bottom: 38, left: 32 };
    const cw = Math.max(1, width - pad.left - pad.right);
    const ch = Math.max(1, height - pad.top - pad.bottom);
    const max = Math.max(1, ...rows.map(r => Number(r.value) || 0));
    const n = rows.length;
    const xStep = n > 1 ? cw / (n - 1) : 0;
    function point(i) {
      const x = pad.left + i * xStep;
      const v = Number(rows[i].value) || 0;
      const y = pad.top + ch - (v / max) * ch;
      return [x, y];
    }
    function paint(progress) {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = 'rgba(255,255,255,.08)';
      ctx.fillStyle = '#7b8094'; ctx.font = '11px sans-serif';
      for (let line = 0; line < 4; line++) {
        const y = pad.top + (ch * line) / 3;
        ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(width - pad.right, y); ctx.stroke();
      }
      /* 区域填充 */
      ctx.beginPath();
      const p0 = point(0);
      ctx.moveTo(p0[0], pad.top + ch);
      rows.forEach((_, i) => {
        const [x, y] = point(i);
        const end = Math.min(rows.length - 1, Math.floor(i * progress));
        const [ex, ey] = point(i > end ? end : i);
        ctx.lineTo(ex, ey);
      });
      const pl = point(rows.length - 1);
      ctx.lineTo(pl[0], pad.top + ch);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + ch);
      grad.addColorStop(0, `${color}40`); grad.addColorStop(1, `${color}00`);
      ctx.fillStyle = grad; ctx.fill();
      /* 折线 */
      ctx.beginPath();
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      const limit = progress >= 1 ? rows.length : Math.max(1, Math.ceil(rows.length * progress));
      for (let i = 0; i < limit; i++) {
        const [x, y] = point(i);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      /* 点 */
      if (progress >= 1) {
        rows.forEach((_, i) => {
          const [x, y] = point(i);
          ctx.fillStyle = '#0e1017';
          ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = color;
          ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
        });
        /* X 标签 */
        ctx.textAlign = 'center';
        rows.forEach((row, i) => {
          const [x] = point(i);
          ctx.fillStyle = '#7b8094';
          ctx.fillText(String(row.label || '').slice(0, 5), x, height - 12);
        });
      }
    }
    animate(paint, 550);
  }

  function animate(paint, duration) {
    const started = performance.now();
    function loop(time) {
      const progress = Math.min(1, (time - started) / duration);
      paint(progress);
      if (progress < 1) requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ---------- 看板加载 ---------- */
  async function loadStats() {
    showSkeleton(true);
    try {
      const data = await DouyinApi.admin.stats();

      /* 大数字卡 */
      const bigViews = data.totals.videos * 120000 || 0;
      const bigLikes = data.totals.videos * 30000 || 0;
      const set = (sel, val) => { const el = document.querySelector(sel); if (el) el.textContent = format(val); };
      set('[data-stat-big-views]', bigViews);
      set('[data-stat-big-likes]', bigLikes);
      set('[data-stat-big-videos]', data.totals.videos);
      set('[data-stat-big-users]', data.totals.users);

      /* 环形图（替换柱状图） */
      const donutPalette = ['#fe2c55', '#a78bfa', '#2dd4bf', '#fbbf24', '#60a5fa', '#34d399', '#f472b6', '#fb923c'];
      drawDonut(document.querySelector('[data-category-chart]'), data.byCategory, donutPalette);

      /* 折线图（替换柱状图） */
      drawLine(document.querySelector('[data-trend-chart]'), data.last7Days, '#a78bfa');

      /* 最近动态 */
      const list = document.querySelector('[data-recent-activity]');
      if (list) {
        const activities = [
          { color: '#fe2c55', text: `<strong>${data.totals.published}</strong> 条作品已发布`, time: '刚刚' },
          { color: '#2dd4bf', text: `<strong>${data.totals.users}</strong> 位用户注册`, time: '今天' },
          { color: '#a78bfa', text: `<strong>${data.totals.categories}</strong> 个分类在运营`, time: '本周' },
          { color: '#fbbf24', text: `<strong>${data.totals.drafts}</strong> 条草稿待处理`, time: '实时' },
          ...(data.byCategory || []).slice(0, 3).map((c, i) => ({
            color: donutPalette[i % donutPalette.length],
            text: `分类 <strong>${escapeHtml(c.label)}</strong> 新增 ${c.value} 条`,
            time: '近期'
          }))
        ];
        list.innerHTML = activities.map(a => `
          <li>
            <span class="zyx_admin-activity-dot" style="background:${a.color};box-shadow:0 0 0 3px ${a.color}20"></span>
            <span class="zyx_admin-activity-text">${a.text}</span>
            <span class="zyx_admin-activity-time">${a.time}</span>
          </li>
        `).join('');
      }
    } catch (error) {
      toast(error.message, true);
    } finally {
      showSkeleton(false);
    }
  }

  /* ---------- 分页 ---------- */
  function setPageButtons(entity, total, pageSize) {
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const label = document.querySelector(`[data-page-label="${entity}"]`);
    if (label) label.textContent = `第 ${state.pages[entity]} / ${pages} 页 · 共 ${total} 条`;
    const prev = document.querySelector(`[data-page-prev="${entity}"]`);
    const next = document.querySelector(`[data-page-next="${entity}"]`);
    if (prev) prev.disabled = state.pages[entity] <= 1;
    if (next) next.disabled = state.pages[entity] >= pages;
  }

  /* ---------- 实体加载 ---------- */
  async function loadEntity(entity) {
    showSkeleton(true);
    const params = { page: state.pages[entity], pageSize: 10 };
    if (state.searches[entity]) params.q = state.searches[entity];
    if (entity === 'videos') params.status = state.videoStatus;
    try {
      let result;
      if (entity === 'videos' && state.postTypeFilter !== 'all') {
        /* 服务端无 postType 筛选时，拉全量后在前端过滤 */
        result = await DouyinApi.admin.list(entity, { ...params, pageSize: 100 });
        const filtered = result.list.filter(v => (v.post_type || 'video') === state.postTypeFilter);
        const start = (params.page - 1) * 10;
        const end = start + 10;
        state.cache[entity] = filtered.slice(start, end);
        state.totals[entity] = filtered.length;
      } else {
        result = await DouyinApi.admin.list(entity, params);
        state.cache[entity] = result.list;
        state.totals[entity] = result.total;
      }
      renderEntity(entity, state.cache[entity]);
      setPageButtons(entity, state.totals[entity], 10);
      if (entity === 'categories') state.categories = result.list;
      renderBulkUI();
    } catch (error) {
      document.querySelector(`[data-table="${entity}"]`).innerHTML = `<tr><td colspan="9" class="zyx_portal-error">${escapeHtml(error.message)}</td></tr>`;
    } finally {
      showSkeleton(false);
    }
  }

  /* ---------- 渲染 ---------- */
  function actionButtons(entity, id) {
    return `<td><div class="zyx_admin-row-actions">
      <button class="zyx_admin-small-button" type="button" data-edit="${entity}" data-id="${id}">编辑</button>
      <button class="zyx_admin-small-button zyx_admin-small-button--danger" type="button" data-delete="${entity}" data-id="${id}">删除</button>
    </div></td>`;
  }

  function renderEntity(entity, rows) {
    const body = document.querySelector(`[data-table="${entity}"]`);
    if (!rows.length) {
      const colspan = entity === 'videos' ? 9 : entity === 'categories' ? 5 : 6;
      body.innerHTML = `<tr><td colspan="${colspan}" class="zyx_portal-empty" style="padding:40px 20px">
        <div style="font-size:32px;margin-bottom:8px">📭</div>
        暂无记录
        <div class="zyx_portal-muted" style="margin-top:6px;font-size:12px">试试调整搜索条件或新增一条</div>
      </td></tr>`;
      return;
    }
    if (entity === 'videos') {
      body.innerHTML = rows.map((row) => {
        const checked = state.bulkIds.has(row.id) ? 'checked' : '';
        const thumb = row.images && row.images.length
          ? `<img src="${escapeHtml(row.images[0])}" alt="封面">`
          : row.cover ? `<img src="${escapeHtml(row.cover)}" alt="封面">` : '';
        return `<tr class="${checked ? 'zyx_is-selected' : ''}">
          <td class="zyx_th-check"><input type="checkbox" data-row-check="${row.id}" ${checked}></td>
          <td>
            <div class="zyx_admin-video-cell">
              <div class="zyx_admin-video-thumb">${thumb}</div>
              <div class="zyx_admin-video-meta">
                <strong>${escapeHtml(row.title)}</strong>
                <span>#${row.id} · ${escapeHtml(row.author_name)}</span>
              </div>
            </div>
          </td>
          <td><span class="zyx_admin-badge zyx_admin-badge--${(row.post_type || 'video')}">${row.post_type === 'image' ? '图文' : '视频'}</span></td>
          <td>${escapeHtml(row.category_name || '未分类')}</td>
          <td>${escapeHtml(row.author_name)}</td>
          <td><span class="zyx_admin-badge zyx_admin-badge--${row.status || 'published'}">${row.status === 'published' ? '已发布' : '草稿'}</span></td>
          <td class="zyx_admin-stat-pill">▶ ${format(row.views)}</td>
          <td class="zyx_admin-stat-pill">❤ ${format(row.likes)}</td>
          ${actionButtons(entity, row.id)}
        </tr>`;
      }).join('');
    }
    if (entity === 'categories') {
      body.innerHTML = rows.map((row) => `<tr>
        <td><span style="display:inline-block;width:20px;height:20px;border-radius:6px;background:${escapeHtml(row.color || '#FE2C55')};border:1px solid #ffffff20"></span></td>
        <td><span class="zyx_portal-chip" style="color:#fff;background:${escapeHtml(row.color || '#FE2C55')}">${escapeHtml(row.name)}</span></td>
        <td>${escapeHtml(row.description)}</td>
        <td>${format(row.sort_order)}</td>
        ${actionButtons(entity, row.id)}
      </tr>`).join('');
    }
    if (entity === 'users') {
      body.innerHTML = rows.map((row) => `<tr>
        <td>${escapeHtml(row.name)}<br><span class="zyx_portal-muted">#${row.id}</span></td>
        <td>${escapeHtml(row.email)}</td>
        <td><span class="zyx_admin-badge zyx_admin-badge--${row.role === 'admin' ? 'admin' : 'user'}">${row.role === 'admin' ? '管理员' : '普通用户'}</span></td>
        <td><span class="zyx_admin-badge zyx_admin-badge--${row.status === 'disabled' ? 'disabled' : 'active'}">${row.status === 'active' ? '正常' : '已停用'}</span></td>
        <td>${escapeHtml(String(row.created_at || '').slice(0, 10))}</td>
        ${actionButtons(entity, row.id)}
      </tr>`).join('');
    }
  }

  function renderBulkUI() {
    const toggle = document.querySelector('[data-bulk-toggle]');
    const all = document.querySelector('[data-bulk-all]');
    const deleteBtn = document.querySelector('[data-bulk-delete]');
    const show = state.active === 'videos';
    if (toggle) toggle.parentElement.style.display = show ? '' : 'none';
    if (all) all.hidden = !show;
    if (show && all) {
      all.checked = state.cache.videos.length > 0 && state.cache.videos.every(r => state.bulkIds.has(r.id));
    }
    if (deleteBtn) {
      deleteBtn.hidden = !(show && state.bulkIds.size > 0);
      deleteBtn.textContent = `批量删除 (${state.bulkIds.size})`;
    }
  }

  /* ---------- 表单字段 ---------- */
  function field(label, name, value = '', type = 'text', extra = '') {
    const safe = escapeHtml(value);
    if (type === 'textarea') return `<div class="zyx_portal-form-row"><label>${label}</label><textarea class="zyx_portal-textarea" name="${name}" ${extra}>${safe}</textarea></div>`;
    return `<div class="zyx_portal-form-row"><label>${label}</label><input class="zyx_portal-field" name="${name}" type="${type}" value="${safe}" ${extra}></div>`;
  }

  function coverPicker(value) {
    const safe = escapeHtml(value || 'images/douyin-cover-sunset.png');
    return `<div class="zyx_portal-form-row"><label>封面图片</label><div class="zyx_cover_picker"><img class="zyx_cover_preview" src="${safe}" alt="封面预览" data-cover-preview><div class="zyx_cover_info"><div class="zyx_cover_btns"><label class="zyx_cover_choose">选择图片<input type="file" accept="image/*" data-cover-input></label><button type="button" class="zyx_cover_choose zyx_cover_remove" data-cover-remove>删除</button></div><span class="zyx_cover_path" data-cover-name>${safe}</span></div></div><input type="hidden" name="cover" value="${safe}" data-cover-value></div>`;
  }

  function videoPicker(value) {
    const safe = escapeHtml(value || '');
    return `<div class="zyx_portal-form-row"><label>视频文件</label><div class="zyx_cover_picker"><video class="zyx_video_preview" ${safe ? `src="${safe}"` : ''} muted playsinline preload="metadata" data-video-preview></video><div class="zyx_cover_info"><div class="zyx_cover_btns"><label class="zyx_cover_choose">选择视频<input type="file" accept="video/mp4,video/webm,video/quicktime" data-video-input></label><button type="button" class="zyx_cover_choose zyx_cover_remove" data-video-remove>删除</button></div><span class="zyx_cover_path" data-video-name>${safe || '未选择视频，该作品只显示封面图'}</span></div></div><input type="hidden" name="video_url" value="${safe}" data-video-value></div>`;
  }

  function postTypeField(value) {
    return `<div class="zyx_portal-form-row"><label>作品类型</label><select class="zyx_portal-select" name="post_type"><option value="video" ${value !== 'image' ? 'selected' : ''}>视频作品</option><option value="image" ${value === 'image' ? 'selected' : ''}>图文作品</option></select></div>`;
  }

  const imgItemMarkup = (url) => `<figure class="zyx_img_item"><img src="${escapeHtml(url)}" alt="作品图片"><button type="button" class="zyx_img_del" data-image-remove="${escapeHtml(url)}" aria-label="移除">×</button></figure>`;

  function imageListPicker(list) {
    const items = Array.isArray(list) ? list : [];
    return `<div class="zyx_portal-form-row"><label>作品图片（图文作品使用，最多 9 张）</label><div class="zyx_img_list" data-image-list>${items.length ? items.map(imgItemMarkup).join('') : '<span class="zyx_cover_path">还没有添加图片</span>'}</div><label class="zyx_cover_choose">添加图片<input type="file" accept="image/*" multiple data-images-input></label><input type="hidden" name="images" value="${escapeHtml(JSON.stringify(items))}" data-images-value></div>`;
  }

  function bindMediaPicker() {
    const editorStatus = document.querySelector('[data-editor-status]');
    const warn = (message) => { editorStatus.textContent = message; editorStatus.style.color = '#ff9eaf'; };
    const upload = async (file) => {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('读取本地文件失败'));
        reader.readAsDataURL(file);
      });
      return DouyinApi.request('/api/admin/upload', { method: 'POST', body: { dataUrl, fileName: file.name } });
    };
    const bind = (selector, options) => {
      const input = document.querySelector(`[data-editor-dialog] ${selector}`);
      if (!input) return;
      input.addEventListener('change', async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        if (!options.accept.test(file.type)) return warn(options.typeError);
        if (file.size > options.max) return warn(options.sizeError);
        editorStatus.textContent = options.uploading;
        editorStatus.style.color = '';
        try {
          const result = await upload(file);
          options.apply(result.url);
          editorStatus.textContent = '已上传，点击保存后生效';
        } catch (error) { warn(error.message); }
      });
    };
    bind('[data-cover-input]', {
      accept: /^image\//, max: 5 * 1024 * 1024,
      typeError: '请选择图片文件', sizeError: '图片大小须在 5MB 以内', uploading: '正在上传封面…',
      apply: (url) => {
        document.querySelector('[data-editor-dialog] [data-cover-value]').value = url;
        document.querySelector('[data-editor-dialog] [data-cover-name]').textContent = url;
        document.querySelector('[data-editor-dialog] [data-cover-preview]').src = url + '?t=' + Date.now();
      }
    });
    bind('[data-video-input]', {
      accept: /^video\//, max: 60 * 1024 * 1024,
      typeError: '请选择视频文件', sizeError: '视频大小须在 60MB 以内', uploading: '正在上传视频，请稍候…',
      apply: (url) => {
        document.querySelector('[data-editor-dialog] [data-video-value]').value = url;
        document.querySelector('[data-editor-dialog] [data-video-name]').textContent = url;
        document.querySelector('[data-editor-dialog] [data-video-preview]').src = url + '?t=' + Date.now();
      }
    });
    const coverRemove = document.querySelector('[data-editor-dialog] [data-cover-remove]');
    if (coverRemove) coverRemove.addEventListener('click', () => {
      document.querySelector('[data-editor-dialog] [data-cover-value]').value = '';
      document.querySelector('[data-editor-dialog] [data-cover-name]').textContent = '未选择，保存时使用默认封面';
      document.querySelector('[data-editor-dialog] [data-cover-preview]').src = 'images/douyin-cover-sunset.png';
    });
    const videoRemove = document.querySelector('[data-editor-dialog] [data-video-remove]');
    if (videoRemove) videoRemove.addEventListener('click', () => {
      const preview = document.querySelector('[data-editor-dialog] [data-video-preview]');
      document.querySelector('[data-editor-dialog] [data-video-value]').value = '';
      document.querySelector('[data-editor-dialog] [data-video-name]').textContent = '未选择视频，该作品只显示封面图';
      if (preview) { preview.removeAttribute('src'); preview.load(); }
    });
    const listBox = document.querySelector('[data-editor-dialog] [data-image-list]');
    const imagesInput = document.querySelector('[data-editor-dialog] [data-images-input]');
    if (!listBox || !imagesInput) return;
    const imageValue = () => document.querySelector('[data-editor-dialog] [data-images-value]');
    const currentImages = () => { try { return JSON.parse(imageValue().value || '[]'); } catch (_) { return []; } };
    const syncImages = (list) => {
      imageValue().value = JSON.stringify(list);
      listBox.innerHTML = list.length ? list.map(imgItemMarkup).join('') : '<span class="zyx_cover_path">还没有添加图片</span>';
    };
    imagesInput.addEventListener('change', async () => {
      const picked = Array.prototype.slice.call(imagesInput.files || []);
      if (!picked.length) return;
      editorStatus.textContent = '正在上传图片…'; editorStatus.style.color = '';
      try {
        for (const file of picked) {
          if (!/^image\//.test(file.type)) { warn('只能上传图片文件'); break; }
          if (file.size > 5 * 1024 * 1024) { warn('单张图片须在 5MB 以内'); break; }
          const list = currentImages();
          if (list.length >= 9) { warn('图文作品最多 9 张图片'); break; }
          const result = await upload(file);
          list.push(result.url);
          syncImages(list);
          const typeSelect = document.querySelector('[data-editor-dialog] [name="post_type"]');
          if (typeSelect) typeSelect.value = 'image';
        }
        editorStatus.textContent = '图片已上传，点击保存后生效'; editorStatus.style.color = '';
      } catch (error) { warn(error.message); }
      imagesInput.value = '';
    });
    listBox.addEventListener('click', (event) => {
      const button = event.target.closest('[data-image-remove]');
      if (!button) return;
      syncImages(currentImages().filter((item) => item !== button.dataset.imageRemove));
    });
  }

  /* ---------- 弹窗字段（按 Tab 分组） ---------- */
  function editorFields(entity, row = {}) {
    if (entity === 'videos') {
      const categories = state.categories.length ? state.categories : [];
      return [
        {
          label: '基本信息', active: true, fields: `
            ${postTypeField(row.post_type)}
            ${field('标题', 'title', row.title || '', 'text', 'required minlength="2" maxlength="160"')}
            ${field('作者昵称', 'author_name', row.author_name || '')}
            ${field('所在地', 'location', row.location || '大连', 'text', 'maxlength="80"')}
            <div class="zyx_portal-form-row"><label>分类</label><select class="zyx_portal-select" name="category_id" required>${categories.map(item => `<option value="${item.id}" ${Number(row.category_id) === Number(item.id) ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}</select></div>
          `
        },
        {
          label: '媒体资源', active: false, fields: `
            ${coverPicker(row.cover || 'images/douyin-cover-sunset.png')}
            ${videoPicker(row.video_url || '')}
            ${imageListPicker(row.images)}
          `
        },
        {
          label: '发布设置', active: false, fields: `
            ${field('作品简介', 'description', row.description || '', 'textarea', 'maxlength="3000"')}
            ${field('标签（逗号分隔）', 'tags', (row.tags || []).join(', '))}
            ${field('播放量（演示用）', 'views', row.views || 0, 'number', 'min="0"')}
            ${field('点赞数（演示用）', 'likes', row.likes || 0, 'number', 'min="0"')}
            <div class="zyx_portal-form-row"><label>状态</label><select class="zyx_portal-select" name="status"><option value="published" ${row.status !== 'draft' ? 'selected' : ''}>已发布</option><option value="draft" ${row.status === 'draft' ? 'selected' : ''}>草稿</option></select></div>
          `
        }
      ];
    }
    if (entity === 'categories') return [{ label: '分类信息', active: true, fields: `
      ${field('分类名称', 'name', row.name || '', 'text', 'required minlength="2" maxlength="60"')}
      ${field('分类简介', 'description', row.description || '', 'text', 'maxlength="255"')}
      ${field('主题颜色', 'color', row.color || '#FE2C55', 'color')}
      ${field('排序序号', 'sort_order', row.sort_order || 0, 'number', 'min="0"')}
    `}];
    return [{ label: '用户信息', active: true, fields: `
      ${field('昵称', 'name', row.name || '', 'text', 'required minlength="2" maxlength="30"')}
      ${field('邮箱', 'email', row.email || '', 'email', 'required maxlength="190"')}
      ${field(row.id ? '重置密码（可留空）' : '初始密码', 'password', '', 'password', row.id ? 'minlength="8" maxlength="72"' : 'required minlength="8" maxlength="72"')}
      <div class="zyx_portal-form-row"><label>角色</label><select class="zyx_portal-select" name="role"><option value="user" ${row.role !== 'admin' ? 'selected' : ''}>普通用户</option><option value="admin" ${row.role === 'admin' ? 'selected' : ''}>管理员</option></select></div>
      <div class="zyx_portal-form-row"><label>状态</label><select class="zyx_portal-select" name="status"><option value="active" ${row.status !== 'disabled' ? 'selected' : ''}>正常</option><option value="disabled" ${row.status === 'disabled' ? 'selected' : ''}>停用</option></select></div>
    `}];
  }

  function openEditor(entity, id = null) {
    state.entity = entity; state.editId = id ? Number(id) : null;
    (async () => {
      if (entity === 'videos') state.categories = await DouyinApi.categories();
      const row = id ? (state.cache[entity].find(item => Number(item.id) === Number(id)) || {}) : {};
      const title = document.querySelector('[data-editor-title]');
      if (title) title.textContent = `${id ? '编辑' : '新增'}${entity === 'videos' ? '作品' : entity === 'categories' ? '分类' : '用户'}`;
      const groups = editorFields(entity, row);
      const tabsBar = document.querySelector('[data-editor-tabs]');
      const fieldsBox = document.querySelector('[data-editor-fields]');
      if (tabsBar) tabsBar.innerHTML = groups.map((g, i) => `<button type="button" class="zyx_admin-dialog-tab ${g.active ? 'zyx_is-active' : ''}" data-dialog-tab="${i}">${g.label}</button>`).join('');
      if (fieldsBox) fieldsBox.innerHTML = groups.map((g, i) => `<div class="zyx_admin-dialog-panel ${g.active ? 'zyx_is-active' : ''}" data-dialog-panel="${i}">${g.fields}</div>`).join('');
      bindMediaPicker();
      const editorStatus = document.querySelector('[data-editor-status]');
      if (editorStatus) { editorStatus.textContent = ''; editorStatus.style.color = ''; }
      const dialog = document.querySelector('[data-editor-dialog]');
      if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
    })().catch(err => toast(err.message, true));
  }

  function showView(name) {
    state.active = name;
    const titles = {
      stats: ['数据看板', '实时运营概览'],
      videos: ['作品管理', '视频与图文作品'],
      categories: ['分类管理', '频道分类'],
      users: ['用户管理', '注册用户']
    };
    const t = titles[name] || ['', ''];
    document.querySelector('[data-admin-title]').textContent = t[0];
    document.querySelector('[data-admin-subtitle]').textContent = t[1];
    document.querySelectorAll('[data-admin-tab]').forEach(btn => btn.classList.toggle('zyx_is-active', btn.dataset.adminTab === name));
    document.querySelectorAll('[data-admin-view]').forEach(view => { view.hidden = view.dataset.adminView !== name; });
    if (name === 'stats') loadStats(); else loadEntity(name);
  }

  async function saveEditor(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    for (const key of ['category_id', 'views', 'likes', 'sort_order']) if (data[key] !== undefined) data[key] = Number(data[key]);
    if (state.entity === 'videos') data.tags = data.tags.split(/[，,]/).map(value => value.trim()).filter(Boolean);
    if (state.entity === 'videos' && !data.cover) data.cover = 'images/douyin-cover-sunset.png';
    if (state.entity === 'videos' && data.images !== undefined) {
      try { data.images = JSON.parse(data.images || '[]'); } catch (_) { data.images = []; }
      if (data.post_type !== 'image' && data.images.length) data.post_type = 'image';
      if (data.post_type !== 'image') delete data.images;
      else if (!data.images.length && data.cover) data.images = [data.cover];
    }
    if (state.entity === 'users' && !data.password) delete data.password;
    const editorStatus = document.querySelector('[data-editor-status]');
    if (editorStatus) { editorStatus.textContent = '正在保存…'; editorStatus.style.color = ''; }
    try {
      if (state.editId) await DouyinApi.admin.update(state.entity, state.editId, data);
      else await DouyinApi.admin.create(state.entity, data);
      const dialog = document.querySelector('[data-editor-dialog]');
      if (dialog) dialog.close();
      notify('记录已保存');
      await loadEntity(state.entity);
      if (state.entity === 'videos' || state.entity === 'categories') loadStats();
    } catch (error) { if (editorStatus) { editorStatus.textContent = error.message; editorStatus.style.color = '#ff9eaf'; } }
  }

  /* ---------- 事件绑定 ---------- */
  document.addEventListener('click', async (event) => {
    const tab = event.target.closest('[data-admin-tab]');
    if (tab) { showView(tab.dataset.adminTab); return; }
    const create = event.target.closest('[data-create]');
    if (create) { openEditor(create.dataset.create); return; }
    const edit = event.target.closest('[data-edit]');
    if (edit) { openEditor(edit.dataset.edit, edit.dataset.id); return; }
    const remove = event.target.closest('[data-delete]');
    if (remove) {
      if (!window.confirm('确定删除这条记录吗？此操作不可撤销。')) return;
      try {
        await DouyinApi.admin.remove(remove.dataset.delete, remove.dataset.id);
        notify('记录已删除');
        await loadEntity(remove.dataset.delete);
        loadStats();
      } catch (error) { notify(error.message, true); }
      return;
    }
    const panelTab = event.target.closest('[data-dialog-tab]');
    if (panelTab) {
      document.querySelectorAll('[data-dialog-tab]').forEach(t => t.classList.toggle('zyx_is-active', t === panelTab));
      const i = panelTab.dataset.dialogTab;
      document.querySelectorAll('[data-dialog-panel]').forEach(p => p.classList.toggle('zyx_is-active', p.dataset.dialogPanel === i));
      return;
    }
    const dialogClose = event.target.closest('[data-dialog-close]');
    if (dialogClose) { const dialog = document.querySelector('[data-editor-dialog]'); if (dialog) dialog.close(); return; }

    /* 批量操作 */
    const rowCheck = event.target.closest('[data-row-check]');
    if (rowCheck) {
      const id = Number(rowCheck.dataset.rowCheck);
      if (rowCheck.checked) state.bulkIds.add(id); else state.bulkIds.delete(id);
      const tr = rowCheck.closest('tr'); if (tr) tr.classList.toggle('zyx_is-selected', rowCheck.checked);
      renderBulkUI();
      return;
    }
    const bulkAll = event.target.closest('[data-bulk-all]');
    if (bulkAll) {
      if (bulkAll.checked) state.cache.videos.forEach(r => state.bulkIds.add(r.id));
      else state.bulkIds.clear();
      loadEntity('videos');
      return;
    }
    const bulkDelete = event.target.closest('[data-bulk-delete]');
    if (bulkDelete) {
      if (!state.bulkIds.size) return;
      if (!window.confirm(`确定删除选中的 ${state.bulkIds.size} 条作品吗？`)) return;
      try {
        for (const id of state.bulkIds) await DouyinApi.admin.remove('videos', id);
        state.bulkIds.clear();
        notify(`已删除 ${state.bulkIds.size} 条`);
        await loadEntity('videos');
        loadStats();
      } catch (error) { notify(error.message, true); }
      return;
    }
    const toggleSide = event.target.closest('[data-toggle-collapse]');
    if (toggleSide) { document.body.classList.toggle('zyx_admin-collapsed'); return; }
  });

  document.addEventListener('change', (event) => {
    const postFilter = event.target.closest('[data-post-type-filter]');
    if (postFilter) { state.postTypeFilter = postFilter.value; state.pages.videos = 1; loadEntity('videos'); return; }
  });

  document.querySelectorAll('[data-admin-search]').forEach(input => {
    input.addEventListener('input', () => {
      const entity = input.dataset.adminSearch;
      clearTimeout(state.timers[entity]);
      state.timers[entity] = setTimeout(() => { state.searches[entity] = input.value.trim(); state.pages[entity] = 1; loadEntity(entity); }, 280);
    });
  });
  const statusSel = document.querySelector('[data-video-status]');
  if (statusSel) statusSel.addEventListener('change', (event) => { state.videoStatus = event.target.value; state.pages.videos = 1; loadEntity('videos'); });
  document.querySelectorAll('[data-page-prev]').forEach(btn => btn.addEventListener('click', () => { const e = btn.dataset.pagePrev; if (state.pages[e] > 1) { state.pages[e] -= 1; loadEntity(e); } }));
  document.querySelectorAll('[data-page-next]').forEach(btn => btn.addEventListener('click', () => { const e = btn.dataset.pageNext; if (state.pages[e] * 10 < state.totals[e]) { state.pages[e] += 1; loadEntity(e); } }));
  const form = document.querySelector('[data-editor-form]');
  if (form) form.addEventListener('submit', saveEditor);
  document.querySelector('[data-logout]')?.addEventListener('click', () => { localStorage.removeItem(DouyinApi.tokenKey); location.assign('login.html'); });

  window.addEventListener('resize', () => { if (state.active === 'stats') loadStats(); });

  guard().then(allowed => { if (allowed) showView('stats'); });
})();
