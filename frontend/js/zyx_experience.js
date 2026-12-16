/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_experience.js —— 经验频道：分类筛选 + 图文攻略双列瀑布流
 * 接口：GET /api/zyx_gallery?category=（返回图文数组）
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, toast } = ExtUI;
  const tabBox = document.querySelector('[data-categories]');
  const grid = document.querySelector('[data-list]');
  const empty = document.querySelector('[data-empty]');
  const state = { category: '全部', items: [] };

  function categories() {
    const set = new Set(['全部']);
    state.items.forEach((item) => { if (item.category) set.add(item.category); });
    return [...set];
  }

  function renderTabs() {
    tabBox.innerHTML = categories().map((name) => `
      <button class="zyx_exp_tab ${state.category === name ? 'is_active' : ''}" type="button" data-category="${escape(name)}">${escape(name)}</button>`).join('');
  }

  function render() {
    const list = state.category === '全部'
      ? state.items
      : state.items.filter((item) => item.category === state.category);
    empty.hidden = list.length > 0;
    grid.innerHTML = list.map((item) => `
      <a class="zyx_exp_card" href="zyx_video.html">
        <img src="${escape(item.image)}" alt="${escape(item.title)}" loading="lazy">
        <p>${escape(item.title)}<span>${escape(item.description || '')}</span></p>
      </a>`).join('');
  }

  async function load() {
    try {
      const resp = await fetch('/api/zyx_gallery', { headers: { Accept: 'application/json' } });
      const payload = await (resp.json().catch(function () { return { code: -1, msg: '服务器返回了无效 JSON', data: null }; }));
      console.log('[经验频道] /api/zyx_gallery', payload);
      if (payload.code !== 0) throw new Error(payload.msg || '读取失败');
      state.items = Array.isArray(payload.data) ? payload.data : (payload.data.list || []);
      renderTabs();
      render();
    } catch (error) {
      toast('经验内容读取失败：' + error.message);
      empty.hidden = false;
    }
  }

  tabBox.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    state.category = button.getAttribute('data-category');
    renderTabs();
    render();
  });

  load();
})();
