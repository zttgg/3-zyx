/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_profile-auth.js —— 显示登录状态并提供安全退出入口
 * 作者：24001011029 赵雨欣；时间：2026-12-04
 */
(function () {
  'use strict';
  const account = document.querySelector('[data-profile-account]');
  const label = document.querySelector('[data-profile-account-label]');
  if (!account || !localStorage.getItem(DouyinApi.tokenKey)) return;
  DouyinApi.me().then((user) => {
    label.textContent = `退出登录 · ${user.name}`;
    account.href = '#logout';
    account.addEventListener('click', (event) => {
      event.preventDefault();
      localStorage.removeItem(DouyinApi.tokenKey);
      location.reload();
    });
  }).catch(() => localStorage.removeItem(DouyinApi.tokenKey));
})();
