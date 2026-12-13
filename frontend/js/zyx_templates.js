/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_templates.js —— 模板跟拍：搜索、分类筛选、使用模板（计数 + 跳转拍摄/发布）
 * 接口：GET /api/creator/templates、POST /api/creator/templates/:id/use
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
  const state = { q: '', category: '全部', timer: null };
  const CATEGORIES = ['全部', '卡点', 'vlog', '美食', '风景', '运动', '学习', '萌宠'];

  function renderCategories() {
    categoryBox.innerHTML = CATEGORIES.map((item) => `
      <button class="zyx_x_tab ${state.category === item ? 'is_active' : ''}" type="button" data-category="${item}">${item}</button>`).join('');
  }

  function render(list) {
    emptyBox.hidden = list.length > 0;
    summary.textContent = `共 ${list.length} 个模板，选一个直接开拍`;
    listBox.innerHTML = list.map((item) => `
      <article class="zyx_x_card" style="padding:8px">
        <div class="zyx_x_cover">
          <img src="${escape(item.cover)}" alt="${escape(item.title)}" loading="lazy">
          <span class="zyx_x_cover_meta">${item.duration}s · ${count(item.use_count)} 人使用</span>
        </div>
        <p class="zyx_x_sub zyx_x_ellipsis_2" style="margin-top:8px;min-height:38px">${escape(item.title)}</p>
        <p class="zyx_x_muted zyx_x_ellipsis">🎵 ${escape(item.music_title)}</p>
        <button class="zyx_x_btn zyx_x_btn_block zyx_x_btn_sm" type="button" data-use="${item.id}" style="margin-top:8px">使用模板</button>
      </article>`).join('');
  }

  async function load() {
    try {
      const data = await ExtApi.creator.templates({ q: state.q, category: state.category });
      render(data.list || []);
    } catch (error) {
      summary.textContent = '读取失败：' + error.message;
      toast(error.message);
    }
  }

  categoryBox.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    state.category = button.getAttribute('data-category');
    renderCategories();
    load();
  });

  listBox.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-use]');
    if (!button) return;
    button.disabled = true;
    try {
      const template = await ExtApi.creator.useTemplate(button.getAttribute('data-use'));
      toast(`已套用模板「${template.title}」，正在进入发布页`);
      setTimeout(() => location.assign('zyx_publish.html?template=' + template.id), 700);
    } catch (error) {
      button.disabled = false;
      toast(error.message);
    }
  });

  search.addEventListener('input', () => {
    clearTimeout(state.timer);
    state.timer = setTimeout(() => {
      state.q = search.value.trim();
      load();
    }, 300);
  });

  renderCategories();
  load();
})();
