/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_settings.js —— 设置页：开关与下拉联动 /api/me/settings，改动即时保存
 * 接口：GET /api/me/settings、PATCH /api/me/settings
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { toast } = ExtUI;
  const summary = document.querySelector('[data-summary]');
  const saveState = document.querySelector('[data-save-state]');
  const state = { settings: null };

  function paint() {
    document.querySelectorAll('[data-toggle]').forEach((button) => {
      const key = button.getAttribute('data-toggle');
      button.classList.toggle('is_on', Boolean(state.settings[key]));
      button.setAttribute('aria-pressed', String(Boolean(state.settings[key])));
    });
    document.querySelectorAll('[data-select]').forEach((select) => {
      select.value = state.settings[select.getAttribute('data-select')] || select.options[0].value;
    });
    document.body.dataset.fontSize = state.settings.font_size || 'standard';
    const limit = Number(state.settings.screen_time_limit || 0);
    summary.textContent = `青少年模式${state.settings.teen_mode ? '已开启' : '未开启'} · 私密账号${state.settings.private_account ? '已开启' : '未开启'} · 每日限时${limit ? ' ' + limit + ' 分钟' : '不限制'}`;
  }

  async function loadProfile() {
    if (!localStorage.getItem(DouyinApi.tokenKey)) return;
    try {
      const user = await DouyinApi.me();
      const phone = document.querySelector('[data-profile-phone]');
      const uid = document.querySelector('[data-profile-uid]');
      if (phone) phone.textContent = user.phone ? user.phone.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2') : '未绑定';
      if (uid) uid.textContent = user.douyin_id || '—';
    } catch (error) {
      console.warn('[设置] 读取账号资料失败：', error.message);
    }
  }

  async function load() {
    try {
      state.settings = await ExtApi.me.settings();
      paint();
      loadProfile();
    } catch (error) {
      summary.textContent = '读取失败：' + error.message;
      toast(error.message);
    }
  }

  async function save(patch) {
    saveState.textContent = '保存中…';
    try {
      state.settings = await ExtApi.me.saveSettings(patch);
      paint();
      saveState.textContent = '已同步';
      toast('设置已保存');
    } catch (error) {
      saveState.textContent = '保存失败';
      toast(error.message);
    }
  }

  document.querySelectorAll('[data-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.getAttribute('data-toggle');
      save({ [key]: !state.settings[key] });
    });
  });

  document.querySelectorAll('[data-select]').forEach((select) => {
    select.addEventListener('change', () => {
      save({ [select.getAttribute('data-select')]: select.value });
    });
  });

  document.querySelectorAll('[data-mock]').forEach((button) => {
    button.addEventListener('click', () => toast('课程演示版未开放短信验证，修改密码流程已略去'));
  });

  document.querySelector('[data-clear-cache]').addEventListener('click', () => {
    const keys = Object.keys(localStorage).filter((key) => key.indexOf('douyin') === 0);
    keys.forEach((key) => { if (key !== ExtApi.tokenKey) localStorage.removeItem(key); });
    document.querySelector('[data-cache]').textContent = '0.0 MB';
    toast(`已清理 ${keys.length} 项本地缓存`);
  });

  const size = (JSON.stringify(localStorage).length / 1024).toFixed(1);
  document.querySelector('[data-cache]').textContent = size + ' MB';
  load();
})();
