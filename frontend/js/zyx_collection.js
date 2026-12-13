/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_collection.js —— 合集列表、合集详情与连播入口
 * 接口：GET /api/collections、GET /api/collections/:id
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, count, toast } = ExtUI;
  const listView = document.querySelector('[data-list-view]');
  const detailView = document.querySelector('[data-detail-view]');
  const collectionBox = document.querySelector('[data-collections]');
  const listEmpty = document.querySelector('[data-list-empty]');
  const episodesBox = document.querySelector('[data-episodes]');
  const titleLabel = document.querySelector('[data-title]');
  const countLabel = document.querySelector('[data-count]');
  const search = document.querySelector('[data-search]');
  const id = new URLSearchParams(location.search).get('id');
  let timer = null;

  function renderList(result) {
    const list = result.list || [];
    countLabel.textContent = `${result.total || list.length} 个合集`;
    listEmpty.hidden = list.length > 0;
    collectionBox.innerHTML = list.map((item) => `
      <a class="zyx_x_card" href="zyx_collection.html?id=${item.id}">
        <div class="zyx_x_row">
          <img class="zyx_x_thumb_wide" src="${escape(item.cover)}" alt="${escape(item.title)}" loading="lazy">
          <div class="zyx_x_grow">
            <p class="zyx_x_strong zyx_x_ellipsis_2">${escape(item.title)}</p>
            <p class="zyx_x_muted">${escape(item.author_name)} · 共 ${item.video_count} 集</p>
            <p class="zyx_x_muted">▶ ${count(item.play_count)} 次播放</p>
            <div>${(item.tags || []).slice(0, 3).map((tag) => `<span class="zyx_x_tag">#${escape(tag)}</span>`).join('')}</div>
          </div>
        </div>
      </a>`).join('');
  }

  async function loadList(q) {
    try {
      renderList(await ExtApi.collections.list({ q: q || '', pageSize: 12 }));
    } catch (error) {
      collectionBox.innerHTML = '';
      listEmpty.hidden = false;
      listEmpty.innerHTML = `<strong>合集加载失败</strong>${escape(error.message)}`;
      toast(error.message);
    }
  }

  async function loadDetail(collectionId) {
    try {
      const data = await ExtApi.collections.get(collectionId);
      listView.hidden = true;
      detailView.hidden = false;
      titleLabel.textContent = data.title;
      countLabel.textContent = `${data.items.length} 集`;
      document.querySelector('[data-detail-cover]').src = data.cover;
      document.querySelector('[data-detail-cover]').alt = data.title;
      document.querySelector('[data-detail-title]').textContent = data.title;
      document.querySelector('[data-detail-desc]').textContent = data.description;
      document.querySelector('[data-detail-meta]').textContent = `${data.author_name} · ${count(data.play_count)} 次播放`;
      const first = data.items[0];
      if (first) {
        document.querySelector('[data-play-all]').href = `detail.html?id=${first.id}&collection=${data.id}`;
        document.querySelector('[data-play-all]').textContent = `连播第 1 集：${first.title.slice(0, 12)}`;
      }
      episodesBox.innerHTML = data.items.map((item, index) => `
        <a class="zyx_x_card" href="detail.html?id=${item.id}&collection=${data.id}">
          <div class="zyx_x_row">
            <span class="zyx_x_strong" style="width:20px;color:var(--dy-text-dim)">${index + 1}</span>
            <img class="zyx_x_thumb" src="${escape(item.cover)}" alt="${escape(item.title)}" loading="lazy" style="width:60px;height:60px">
            <div class="zyx_x_grow">
              <p class="zyx_x_ellipsis_2">${escape(item.title)}</p>
              <p class="zyx_x_muted">${escape(item.author_name)} · ▶ ${count(item.views)} · ♥ ${count(item.likes)}</p>
            </div>
            <span class="zyx_x_muted">${index === 0 ? '待播放' : ''}</span>
          </div>
        </a>`).join('');
    } catch (error) {
      toast(error.message);
      listView.hidden = false;
      detailView.hidden = true;
      loadList('');
    }
  }

  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => loadList(search.value.trim()), 300);
  });

  if (id) loadDetail(id);
  else loadList('');
})();
