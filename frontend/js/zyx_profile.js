/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_profile.js —— 个人中心：粉丝/关注跳转列表页、收藏/喜欢内容切换
 */
(function () {
  'use strict';

  const zyxStats = document.querySelectorAll('.zyx_prof_stats span');
  const zyxTabs = document.querySelectorAll('.zyx_prof_tabs a');
  const zyxGrid = document.querySelector('.zyx_works_grid');
  const zyxPrivate = document.querySelector('.zyx_private_row');
  if (!zyxGrid) return;

  const zyxOriginalGrid = zyxGrid.innerHTML;

  const zyxCollected = [
    { cover: 'images/cover03.png', title: '城市夜景延时摄影' },
    { cover: 'images/cover05.png', title: '校园生活碎片' },
    { cover: 'images/cover07.png', title: '大连海边散步' },
    { cover: 'images/cover08.png', title: '周末探店记录' }
  ];

  const zyxLiked = [
    { cover: 'images/cover01.png', title: '夜色里的灯塔' },
    { cover: 'images/cover02.png', title: '周末的三脚架' },
    { cover: 'images/cover04.png', title: '街角咖啡店' },
    { cover: 'images/cover06.png', title: '海边的风' }
  ];

  function zyxSetActiveTab(zyxName) {
    zyxTabs.forEach(function (zyxTab) {
      zyxTab.classList.toggle('zyx_is_active', zyxTab.textContent.trim() === zyxName);
    });
  }

  function zyxRenderWorks(zyxMode) {
    zyxGrid.hidden = false;
    if (zyxPrivate) zyxPrivate.hidden = false;
    zyxGrid.innerHTML = '';
    const zyxItems = zyxMode === '收藏' ? zyxCollected : zyxLiked;
    zyxItems.forEach(function (zyxItem) {
      const zyxCard = document.createElement('a');
      zyxCard.className = 'zyx_work_card';
      zyxCard.href = 'zyx_video.html';
      const zyxImg = document.createElement('img');
      zyxImg.src = zyxItem.cover;
      zyxImg.alt = zyxItem.title;
      const zyxLabel = document.createElement('span');
      zyxLabel.className = 'zyx_work_label';
      zyxLabel.textContent = zyxItem.title;
      zyxCard.appendChild(zyxImg);
      zyxCard.appendChild(zyxLabel);
      zyxGrid.appendChild(zyxCard);
    });
    console.log('[个人中心]', zyxMode, zyxItems.length + ' 个作品');
  }

  zyxStats.forEach(function (zyxStat) {
    const zyxText = zyxStat.textContent;
    if (zyxText.indexOf('关注') === -1 && zyxText.indexOf('粉丝') === -1) return;
    zyxStat.style.cursor = 'pointer';
    zyxStat.addEventListener('click', function () {
      const zyxType = zyxText.indexOf('粉丝') !== -1 ? 'fans' : 'follow';
      location.assign('zyx_contacts.html?type=' + zyxType);
    });
  });

  zyxTabs.forEach(function (zyxTab) {
    zyxTab.addEventListener('click', function (zyxEvent) {
      zyxEvent.preventDefault();
      const zyxName = zyxTab.textContent.trim();
      zyxSetActiveTab(zyxName);
      if (zyxName === '收藏' || zyxName === '喜欢') {
        zyxRenderWorks(zyxName);
      } else if (zyxName === '作品') {
        zyxGrid.hidden = false;
        if (zyxPrivate) zyxPrivate.hidden = false;
        zyxGrid.innerHTML = zyxOriginalGrid;
      } else {
        zyxGrid.hidden = false;
        if (zyxPrivate) zyxPrivate.hidden = false;
        zyxGrid.innerHTML = '<p class="zyx_prof_empty">暂无内容</p>';
      }
    });
  });
})();
