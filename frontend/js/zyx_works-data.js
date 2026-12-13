/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_works-data.js —— 作品数据分析：总览、7 天趋势柱状图、单作品对比条
 * 接口：GET /api/creator/works-stats
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, count, toast } = ExtUI;
  const chartBox = document.querySelector('[data-chart]');
  const worksBox = document.querySelector('[data-works]');
  const tip = document.querySelector('[data-chart-tip]');

  function renderSummary(summary) {
    const map = {
      works: 'stat-works', views: 'stat-views', likes: 'stat-likes',
      comments: 'stat-comments', shares: 'stat-shares', favorites: 'stat-favorites'
    };
    Object.entries(map).forEach(([key, attr]) => {
      document.querySelector(`[data-${attr}]`).textContent = count(summary[key]);
    });
  }

  function renderChart(trend) {
    if (!trend.length) {
      chartBox.innerHTML = '<p class="zyx_x_muted" style="margin:auto">暂无趋势数据</p>';
      return;
    }
    const max = Math.max(...trend.map((item) => item.views)) || 1;
    chartBox.innerHTML = trend.map((item) => {
      const height = Math.max(6, Math.round((item.views / max) * 100));
      return `
        <div class="zyx_x_chart_col" title="${item.date}：${item.views} 次播放">
          <span>${count(item.views)}</span>
          <div class="zyx_x_chart_bar" style="height:${height}%"></div>
          <span>${item.date.slice(5)}</span>
        </div>`;
    }).join('');
    const total = trend.reduce((n, i) => n + i.views, 0);
    tip.textContent = `7 天合计播放 ${count(total)} 次 · 数据来源 zyx_work_metrics 按日聚合`;
  }

  function renderWorks(works) {
    if (!works.length) {
      worksBox.innerHTML = '<div class="zyx_x_empty"><strong>还没有作品</strong>去发布一条试试</div>';
      return;
    }
    const maxViews = Math.max(...works.map((w) => w.views)) || 1;
    worksBox.innerHTML = works.map((work) => `
      <article class="zyx_x_card">
        <a class="zyx_x_row" href="detail.html?id=${work.id}">
          <img class="zyx_x_thumb" src="${escape(work.cover)}" alt="${escape(work.title)}" loading="lazy" style="width:64px;height:64px">
          <div class="zyx_x_grow">
            <p class="zyx_x_ellipsis_2">${escape(work.title)}</p>
            <p class="zyx_x_muted">▶ ${count(work.views)} · ♥ ${count(work.likes)} · 💬 ${count(work.comments)} · ↗ ${count(work.shares)}</p>
          </div>
        </a>
        <div class="zyx_x_bar_row">
          <span class="zyx_x_muted" style="width:34px">播放</span>
          <span class="zyx_x_bar_track"><i style="width:${Math.round((work.views / maxViews) * 100)}%"></i></span>
          <span class="zyx_x_muted" style="width:44px;text-align:right">${count(work.views)}</span>
        </div>
      </article>`).join('');
  }

  async function load() {
    try {
      const data = await ExtApi.creator.worksStats();
      renderSummary(data.summary);
      renderChart(data.trend || []);
      renderWorks(data.works || []);
      document.title = '作品数据 · 播放 ' + count(data.summary.views) + ' | 24001011029 赵雨欣';
    } catch (error) {
      worksBox.innerHTML = `<div class="zyx_x_empty">${escape(error.message)}</div>`;
      toast(error.message);
    }
  }

  load();
})();
