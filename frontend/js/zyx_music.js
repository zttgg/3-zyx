/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_music.js —— 我的音乐：音乐库列表、关键词搜索、热度排序、选用配乐
 * 接口：GET /api/music?q=&page=&pageSize=
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, count, toast } = ExtUI;
  const listBox = document.querySelector('[data-list]');
  const emptyBox = document.querySelector('[data-empty]');
  const summary = document.querySelector('[data-summary]');
  const search = document.querySelector('[data-search]');
  const categoryBox = document.querySelector('[data-categories]');
  const state = { q: '', sort: 'hot', timer: null };
  const SORTS = [
    { key: 'hot', label: '热度优先' },
    { key: 'long', label: '时长最长' },
    { key: 'short', label: '时长最短' }
  ];

  const duration = (sec) => {
    const total = Number(sec || 0);
    const m = Math.floor(total / 60);
    const s = String(total % 60).padStart(2, '0');
    return m + ':' + s;
  };

  function renderSorts() {
    categoryBox.innerHTML = SORTS.map((item) => `
      <button class="zyx_x_tab ${state.sort === item.key ? 'is_active' : ''}" type="button" data-sort="${item.key}">${item.label}</button>`).join('');
  }

  function render(list) {
    emptyBox.hidden = list.length > 0;
    summary.textContent = `共 ${list.length} 首音乐，可用于拍摄配乐`;
    listBox.innerHTML = list.map((item, index) => `
      <div class="zyx_x_row" style="align-items:center;gap:10px">
        <span class="zyx_x_muted" style="width:18px;text-align:center;font-weight:600">${index + 1}</span>
        <img class="zyx_x_thumb" src="${escape(item.cover)}" alt="${escape(item.title)}" loading="lazy"
             style="width:44px;height:44px;border-radius:8px;object-fit:cover">
        <div style="flex:1;min-width:0">
          <p class="zyx_x_ellipsis" style="font-size:13px;font-weight:600">${escape(item.title)}</p>
          <p class="zyx_x_muted zyx_x_ellipsis">${escape(item.artist)} · ${duration(item.duration)} · ${count(item.hot)} 使用</p>
        </div>
        <button class="zyx_x_btn zyx_x_btn_sm" type="button"
                data-use="${item.id}" data-title="${escape(item.title)}">使用</button>
      </div>`).join('');
  }

  async function load() {
    try {
      const data = await ExtApi.content.music({ q: state.q, pageSize: 50 });
      let list = data.list || [];
      if (state.sort === 'long') list = list.slice().sort((a, b) => b.duration - a.duration);
      if (state.sort === 'short') list = list.slice().sort((a, b) => a.duration - b.duration);
      render(list);
    } catch (error) {
      summary.textContent = '读取失败：' + error.message;
      toast(error.message);
    }
  }

  categoryBox.addEventListener('click', (event) => {
    const button = event.target.closest('[data-sort]');
    if (!button) return;
    state.sort = button.getAttribute('data-sort');
    renderSorts();
    load();
  });

  listBox.addEventListener('click', (event) => {
    const button = event.target.closest('[data-use]');
    if (!button) return;
    toast('已选用「' + button.getAttribute('data-title') + '」，正在进入发布页');
    setTimeout(() => location.assign('zyx_publish.html?music=' + button.getAttribute('data-use')), 700);
  });

  search.addEventListener('input', () => {
    clearTimeout(state.timer);
    state.timer = setTimeout(() => {
      state.q = search.value.trim();
      load();
    }, 300);
  });

  renderSorts();
  load();
})();
