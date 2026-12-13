/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_discover-search.js —— 发现页搜索：搜索历史、标签搜索、热榜点击搜索
 */
(function () {
  'use strict';

  const zyxInput = document.querySelector('.zyx_search_box input, .search-bar input');
  const zyxButton = document.querySelector('[data-works-search], .zyx_search_bar button, .search-bar button');
  const zyxHistoryBox = document.querySelector('[data-zyx-search-history]');
  const zyxHistoryList = document.querySelector('[data-zyx-history-list]');
  const zyxHistoryClear = document.querySelector('[data-zyx-history-clear]');
  const zyxStorageKey = 'zyx_search_history_24001011029';

  function zyxReadHistory() {
    try {
      const zyxRaw = localStorage.getItem(zyxStorageKey);
      const zyxList = zyxRaw ? JSON.parse(zyxRaw) : [];
      return Array.isArray(zyxList) ? zyxList : [];
    } catch (zyxError) {
      console.error('[搜索历史] 读取失败：', zyxError);
      return [];
    }
  }

  function zyxSaveHistory(zyxList) {
    try {
      localStorage.setItem(zyxStorageKey, JSON.stringify(zyxList.slice(0, 8)));
    } catch (zyxError) {
      console.error('[搜索历史] 保存失败：', zyxError);
    }
  }

  function zyxRenderHistory() {
    if (!zyxHistoryBox || !zyxHistoryList) return;
    const zyxList = zyxReadHistory();
    zyxHistoryBox.hidden = zyxList.length === 0;
    zyxHistoryList.innerHTML = '';
    zyxList.forEach(function (zyxWord) {
      const zyxChip = document.createElement('span');
      zyxChip.className = 'zyx_chip';
      zyxChip.textContent = zyxWord;
      zyxChip.setAttribute('role', 'button');
      zyxChip.tabIndex = 0;
      zyxChip.addEventListener('click', function () { zyxGo(zyxWord); });
      zyxChip.addEventListener('keydown', function (zyxEvent) {
        if (zyxEvent.key === 'Enter') zyxGo(zyxWord);
      });
      zyxHistoryList.appendChild(zyxChip);
    });
  }

  function zyxGo(zyxWord) {
    const zyxText = String(zyxWord || '').trim();
    if (!zyxText) return;
    if (zyxInput) zyxInput.value = zyxText;
    const zyxList = zyxReadHistory().filter(function (zyxItem) { return zyxItem !== zyxText; });
    zyxList.unshift(zyxText);
    zyxSaveHistory(zyxList);
    console.log('[搜索]', zyxText);
    if (window.zyxDoSearch) window.zyxDoSearch(zyxText);
  }

  if (zyxButton) zyxButton.addEventListener('click', function () { zyxGo(zyxInput ? zyxInput.value : ''); });
  if (zyxInput) {
    zyxInput.addEventListener('keydown', function (zyxEvent) {
      if (zyxEvent.key === 'Enter') zyxGo(zyxInput.value);
    });
  }

  document.querySelectorAll('.zyx_chip_row .zyx_chip').forEach(function (zyxChip) {
    if (zyxChip.textContent.trim() === '猜你想搜') return;
    zyxChip.style.cursor = 'pointer';
    zyxChip.setAttribute('role', 'button');
    zyxChip.tabIndex = 0;
    zyxChip.addEventListener('click', function () { zyxGo(zyxChip.textContent.trim()); });
    zyxChip.addEventListener('keydown', function (zyxEvent) {
      if (zyxEvent.key === 'Enter') zyxGo(zyxChip.textContent.trim());
    });
  });

  document.querySelectorAll('.zyx_hot_item').forEach(function (zyxItem) {
    zyxItem.style.cursor = 'pointer';
    const zyxTitleNode = zyxItem.querySelector('.zyx_hot_title');
    const zyxWord = zyxTitleNode ? String(zyxTitleNode.firstChild.textContent || '').trim() : '';
    zyxItem.addEventListener('click', function () { zyxGo(zyxWord || zyxTitleNode.textContent.trim()); });
  });

  if (zyxHistoryClear) {
    zyxHistoryClear.addEventListener('click', function () {
      zyxSaveHistory([]);
      zyxRenderHistory();
      console.log('[搜索历史] 已清空');
    });
  }

  zyxRenderHistory();
})();
