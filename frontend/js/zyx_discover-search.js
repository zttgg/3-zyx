/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_discover-search.js —— 将发现页搜索词交给数据驱动的作品列表
 * 作者：24001011029 赵雨欣；时间：2026-12-04
 */
(function () {
  'use strict';
  const input = document.querySelector('.search-box input, .zyx_search_box input, .search-bar input');
  const button = document.querySelector('[data-works-search], .zyx_search_bar button, .search-bar button');
  if (!input || !button) return;
  const goSearch = () => {
    const query = new URLSearchParams();
    if (input.value.trim()) query.set('q', input.value.trim());
    location.assign(`works.html${query.size ? `?${query}` : ''}`);
  };
  button.addEventListener('click', goSearch);
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter') goSearch(); });
})();
