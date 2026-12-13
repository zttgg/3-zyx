/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_favorites.js —— 收藏夹分组：切换、新建、重命名、删除、移除收藏
 * 接口：/api/favorites/folders、/api/favorites/items
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, toast, openSheet, closeSheet, count } = ExtUI;
  const folderTabs = document.querySelector('[data-folders]');
  const grid = document.querySelector('[data-grid]');
  const emptyBox = document.querySelector('[data-empty]');
  const nameLabel = document.querySelector('[data-folder-name]');
  const descLabel = document.querySelector('[data-folder-desc]');
  const input = document.querySelector('[data-folder-input]');
  const descInput = document.querySelector('[data-folder-desc-input]');
  const sheetTitle = document.querySelector('[data-sheet-title]');
  const state = { folders: [], currentId: null, editing: null };

  function activeFolder() {
    return state.folders.find((f) => Number(f.id) === Number(state.currentId)) || state.folders[0] || null;
  }

  function renderFolders() {
    folderTabs.innerHTML = state.folders.map((f) => `
      <button class="zyx_x_tab ${Number(f.id) === Number(state.currentId) ? 'is_active' : ''}" type="button" data-folder="${f.id}">
        ${escape(f.name)}<span class="zyx_x_dot">${f.item_count}</span>
      </button>`).join('');
    const folder = activeFolder();
    if (folder) {
      nameLabel.textContent = folder.name;
      descLabel.textContent = (folder.description || '暂无说明') + (folder.is_default ? ' · 默认收藏夹' : '');
    }
  }

  async function loadVideos() {
    if (!state.currentId) return;
    try {
      const data = await ExtApi.favorites.videos(state.currentId);
      const list = data.list || [];
      emptyBox.hidden = list.length > 0;
      grid.innerHTML = list.map((item) => `
        <a class="zyx_x_cover" href="detail.html?id=${item.video_id}" data-video="${item.video_id}">
          <img src="${escape(item.cover)}" alt="${escape(item.title)}" loading="lazy">
          <span class="zyx_x_cover_meta">♥ ${count(item.likes)}</span>
          <button class="zyx_x_btn zyx_x_btn_sm zyx_x_btn_ghost" type="button" data-unfav="${item.video_id}"
                  style="position:absolute;left:4px;top:4px;min-height:22px;padding:0 8px;font-size:10px">移除</button>
        </a>`).join('');
    } catch (error) {
      toast(error.message);
    }
  }

  async function loadFolders() {
    try {
      const data = await ExtApi.favorites.folders();
      state.folders = data.list || [];
      if (!state.currentId || !state.folders.some((f) => Number(f.id) === Number(state.currentId))) {
        state.currentId = state.folders.length ? state.folders[0].id : null;
      }
      renderFolders();
      loadVideos();
    } catch (error) {
      descLabel.textContent = '读取失败：' + error.message;
      toast(error.message);
    }
  }

  folderTabs.addEventListener('click', (event) => {
    const button = event.target.closest('[data-folder]');
    if (!button) return;
    state.currentId = Number(button.getAttribute('data-folder'));
    renderFolders();
    loadVideos();
  });

  /* 新建 / 重命名共用弹层 */
  function openEditor(folder) {
    state.editing = folder ? folder.id : null;
    sheetTitle.textContent = folder ? '重命名收藏夹' : '新建收藏夹';
    input.value = folder ? folder.name : '';
    descInput.value = folder ? folder.description || '' : '';
    openSheet('folder');
  }

  document.querySelector('[data-new-folder]').addEventListener('click', () => openEditor(null));
  document.querySelector('[data-sheet-cancel]').addEventListener('click', closeSheet);
  document.querySelector('[data-mask]').addEventListener('click', closeSheet);

  document.querySelector('[data-sheet-save]').addEventListener('click', async () => {
    const name = input.value.trim();
    if (!name) return toast('收藏夹名称不能为空');
    try {
      if (state.editing) {
        await ExtApi.favorites.update(state.editing, { name, description: descInput.value.trim() });
        toast('已保存收藏夹名称');
      } else {
        const created = await ExtApi.favorites.create({ name, description: descInput.value.trim() });
        state.currentId = created.id;
        toast('收藏夹已创建');
      }
      closeSheet();
      loadFolders();
    } catch (error) {
      toast(error.message);
    }
  });

  /* 管理：重命名 / 删除 */
  document.querySelector('[data-manage]').addEventListener('click', async () => {
    const folder = activeFolder();
    if (!folder) return;
    if (folder.is_default) return toast('默认收藏夹不支持删除');
    const action = window.prompt('输入 1 重命名，输入 2 删除收藏夹（仅删除分组，不删除作品）');
    if (action === '1') return openEditor(folder);
    if (action === '2') {
      try {
        await ExtApi.favorites.remove(folder.id);
        state.currentId = null;
        toast('收藏夹已删除');
        loadFolders();
      } catch (error) {
        toast(error.message);
      }
    }
  });

  /* 移除收藏 */
  grid.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-unfav]');
    if (!button) return;
    event.preventDefault();
    const videoId = button.getAttribute('data-unfav');
    try {
      await ExtApi.favorites.removeItem(state.currentId, videoId);
      toast('已移出收藏夹');
      loadFolders();
    } catch (error) {
      toast(error.message);
    }
  });

  loadFolders();
})();
