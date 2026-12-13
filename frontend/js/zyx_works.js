/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_works.js —— 作品搜索、分类筛选、分页与列表渲染
 * 作者：24001011029 赵雨欣；时间：2026-12-04
 */
(function () {
  'use strict';
  const grid = document.querySelector('[data-video-grid]');
  const searchInput = document.querySelector('[data-search-input]');
  const categorySelect = document.querySelector('[data-category-filter]');
  const status = document.querySelector('[data-list-status]');
  const pageLabel = document.querySelector('[data-page-label]');
  const state = { page: 1, pageSize: 8, q: '', categoryId: '', total: 0, timer: null };
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const formatCount = (value) => Number(value || 0).toLocaleString('zh-CN');

  async function loadCategories() {
    try {
      const categories = await DouyinApi.categories();
      categorySelect.insertAdjacentHTML('beforeend', categories.map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join(''));
    } catch (error) { console.error('[works] 分类加载失败', error); }
  }
  function render(rows) {
    if (!rows.length) { grid.innerHTML = '<p class="zyx_portal-empty">没有找到符合条件的作品，试试更短的关键词。</p>'; return; }
    grid.innerHTML = rows.map((video, index) => `
      <a class="zyx_portal-card" style="animation-delay:${Math.min(index * 35, 210)}ms" href="detail.html?id=${encodeURIComponent(video.id)}">
        <img class="zyx_portal-card-cover" src="${escapeHtml(video.cover)}" alt="${escapeHtml(video.title)}" loading="lazy">
        <div class="zyx_portal-card-content"><h2>${escapeHtml(video.title)}</h2><p class="zyx_portal-muted">${escapeHtml(video.author_name)} · ${escapeHtml(video.category_name || '精选')}</p>
          <div class="zyx_portal-card-meta"><span>▶ ${formatCount(video.views)}</span><span>♥ ${formatCount(video.likes)}</span></div>
          <div>${(video.tags || []).slice(0, 3).map((tag) => `<span class="zyx_portal-chip">#${escapeHtml(tag)}</span>`).join('')}</div>
        </div>
      </a>`).join('');
  }
  async function load() {
    status.textContent = '正在加载作品…';
    const params = { page: state.page, pageSize: state.pageSize };
    if (state.q) params.q = state.q;
    if (state.categoryId) params.categoryId = state.categoryId;
    try {
      const result = state.q
        ? await DouyinApi.searchVideos(params)
        : await DouyinApi.videos(params);
      state.total = result.total;
      render(result.list);
      const pages = Math.max(1, Math.ceil(state.total / state.pageSize));
      pageLabel.textContent = `第 ${state.page} / ${pages} 页 · ${state.total} 个作品`;
      status.textContent = state.q ? `“${state.q}”的搜索结果` : '精选作品';
      document.querySelector('[data-page-prev]').disabled = state.page <= 1;
      document.querySelector('[data-page-next]').disabled = state.page >= pages;
    } catch (error) {
      grid.innerHTML = `<p class="zyx_portal-error">${escapeHtml(error.message)}。请确认后端服务已启动。</p>`;
      status.textContent = '作品暂时无法加载';
    }
  }
  function submitSearch() { state.q = searchInput.value.trim(); state.categoryId = categorySelect.value; state.page = 1; load(); }
  document.querySelector('[data-search-button]').addEventListener('click', submitSearch);
  searchInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') submitSearch(); });
  searchInput.addEventListener('input', () => { clearTimeout(state.timer); state.timer = setTimeout(submitSearch, 320); });
  categorySelect.addEventListener('change', submitSearch);
  document.querySelector('[data-page-prev]').addEventListener('click', () => { if (state.page > 1) { state.page -= 1; load(); } });
  document.querySelector('[data-page-next]').addEventListener('click', () => { if (state.page * state.pageSize < state.total) { state.page += 1; load(); } });
  const initialQuery = new URLSearchParams(location.search).get('q') || '';
  state.q = initialQuery.trim();
  searchInput.value = state.q;
  const zyxBaseTitle = location.pathname.endsWith('/list.html') ? '栏目 / 列表页 · 抖音' : '作品发现 · 抖音';
  document.title = state.q ? `“${state.q}”的搜索结果 · 抖音` : zyxBaseTitle;
  loadCategories().then(load);
})();
