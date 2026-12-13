/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_watch-later.js —— 稍后再看：列表渲染、移出、清空
 * 接口：GET /api/watchlater、DELETE /api/watchlater/:videoId、DELETE /api/watchlater
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, toast } = ExtUI;
  const listBox = document.querySelector('[data-list]');
  const emptyBox = document.querySelector('[data-empty]');
  const summary = document.querySelector('[data-summary]');

  function render(list) {
    if (!list.length) {
      listBox.innerHTML = '';
      emptyBox.hidden = false;
      summary.textContent = '暂无可继续观看的内容';
      return;
    }
    emptyBox.hidden = true;
    const avg = Math.round(list.reduce((n, i) => n + Number(i.progress || 0), 0) / list.length);
    summary.textContent = `共 ${list.length} 个作品 · 平均观看进度 ${avg}%`;
    listBox.innerHTML = list.map((item) => `
      <article class="zyx_x_card" data-id="${item.video_id}">
        <div class="zyx_x_row">
          <img class="zyx_x_thumb_wide" src="${escape(item.cover)}" alt="${escape(item.title)}" loading="lazy">
          <div class="zyx_x_grow">
            <p class="zyx_x_strong zyx_x_ellipsis_2">${escape(item.title || '作品已删除')}</p>
            <p class="zyx_x_muted">${escape(item.author_name || '抖音用户')} · 看到 ${Number(item.progress || 0)}%</p>
            <div class="zyx_x_progress"><i style="width:${Math.min(100, Number(item.progress || 0))}%"></i></div>
          </div>
        </div>
        <div class="zyx_x_actions">
          <a class="zyx_x_btn zyx_x_btn_sm" href="detail.html?id=${item.video_id}">继续观看</a>
          <button class="zyx_x_btn zyx_x_btn_sm zyx_x_btn_ghost" type="button" data-remove="${item.video_id}">移出列表</button>
        </div>
      </article>`).join('');
  }

  async function load() {
    try {
      const data = await ExtApi.watchLater.list();
      render(data.list || []);
    } catch (error) {
      summary.textContent = '读取失败：' + error.message;
      toast(error.message);
    }
  }

  listBox.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;
    const id = button.getAttribute('data-remove');
    button.disabled = true;
    try {
      await ExtApi.watchLater.remove(id);
      toast('已移出稍后再看');
      load();
    } catch (error) {
      button.disabled = false;
      toast(error.message);
    }
  });

  document.querySelector('[data-clear]').addEventListener('click', async () => {
    try {
      const result = await ExtApi.watchLater.clear();
      toast(`已清空 ${result.removed} 个作品`);
      load();
    } catch (error) {
      toast(error.message);
    }
  });

  load();
})();
