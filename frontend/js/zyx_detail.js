/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_detail.js —— 通过 URLSearchParams 读取作品 ID，加载详情并渲染相关推荐
 * 作者：24001011029 赵雨欣；时间：2026-12-04
 */
(function () {
  'use strict';
  const root = document.querySelector('[data-detail-root]');
  const id = new URLSearchParams(location.search).get('id');
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const formatCount = (value) => Number(value || 0).toLocaleString('zh-CN');

  if (!id || !/^\d+$/.test(id)) {
    root.innerHTML = '<p class="zyx_portal-error">链接中没有有效的作品编号，请从作品列表进入。</p>';
    return;
  }

  /* 相关推荐：优先同分类作品，不足时用最新作品补齐，最多 4 条 */
  async function loadRelated(video) {
    let rows = [];
    try {
      const result = await DouyinApi.videos({ categoryId: video.category_id, pageSize: 8 });
      rows = result.list || [];
    } catch (_) { /* 同分类加载失败时继续用全量兜底 */ }
    if (rows.length < 2) {
      try { rows = (await DouyinApi.videos({ pageSize: 8 })).list || []; } catch (_) { rows = []; }
    }
    return rows.filter((row) => Number(row.id) !== Number(video.id)).slice(0, 4);
  }

  function renderRelated(rows) {
    if (!rows.length) return '';
    return `
      <section class="zyx_detail-related">
        <h2>相关推荐</h2>
        <div class="zyx_portal-grid">
          ${rows.map((row, index) => `
            <a class="zyx_portal-card" style="animation-delay:${Math.min(index * 45, 180)}ms" href="detail.html?id=${encodeURIComponent(row.id)}">
              <img class="zyx_portal-card-cover" src="${escapeHtml(row.cover)}" alt="${escapeHtml(row.title)}" loading="lazy">
              <div class="zyx_portal-card-content">
                <h2>${escapeHtml(row.title)}</h2>
                <p class="zyx_portal-muted">${escapeHtml(row.author_name)} · ${escapeHtml(row.category_name || '精选')}</p>
                <div class="zyx_portal-card-meta"><span>▶ ${formatCount(row.views)}</span><span>♥ ${formatCount(row.likes)}</span></div>
              </div>
            </a>`).join('')}
        </div>
      </section>`;
  }

  DouyinApi.video(id).then(async (video) => {
    document.title = `${video.title} · 抖音作品详情`;
    const tags = (video.tags || []).map((tag) => `<span class="zyx_portal-chip">#${escapeHtml(tag)}</span>`).join('');
    root.innerHTML = `
      <img class="zyx_portal-detail-image" src="${escapeHtml(video.cover)}" alt="${escapeHtml(video.title)}">
      <article class="zyx_portal-detail-copy">
        <span class="zyx_portal-eyebrow">${escapeHtml(video.category_name || '精选作品')}</span>
        <h1>${escapeHtml(video.title)}</h1>
        <p>${escapeHtml(video.description || '暂无作品简介')}</p>
        <div class="zyx_detail-stats">
          <span><b>${formatCount(video.views)}</b>播放</span>
          <span><b>${formatCount(video.likes)}</b>点赞</span>
          <span><b>${video.status === 'draft' ? '草稿' : '已发布'}</b>状态</span>
        </div>
        <div class="zyx_portal-card-meta"><span>作者：${escapeHtml(video.author_name)}</span><span>发布于 ${escapeHtml(String(video.created_at || '').slice(0, 10))}</span></div>
        <div>${tags || '<span class="zyx_portal-muted">暂无话题标签</span>'}</div>
        <p style="margin-top:22px"><a class="zyx_portal-button zyx_portal-button--primary" href="works.html">继续发现</a></p>
      </article>
      ${renderRelated(await loadRelated(video))}`;
  }).catch((error) => {
    root.innerHTML = `<p class="zyx_portal-error">${escapeHtml(error.message)}。请确认后端服务已启动。</p>`;
  });
})();
