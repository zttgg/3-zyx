/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_change-password.js —— 账号安全：修改密码
 * 接口：PATCH /api/auth/password
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  var state = document.querySelector('[data-state]');
  var saveState = document.querySelector('[data-save-state]');
  var button = document.getElementById('zyxChangePassword');
  var current = document.getElementById('zyxCurrentPassword');
  var next = document.getElementById('zyxNewPassword');
  var confirm = document.getElementById('zyxConfirmPassword');

  function show(message, isError) {
    state.textContent = message || '';
    state.style.color = isError ? '#FE2C55' : '';
    if (saveState) saveState.textContent = isError ? '未保存' : (message ? '已同步' : '');
  }

  if (!localStorage.getItem(DouyinApi.tokenKey)) {
    location.replace('login.html?next=zyx_change-password.html');
    return;
  }

  button.addEventListener('click', async function () {
    if (!current.value) return show('请输入当前密码', true);
    if (next.value.length < 8 || next.value.length > 72) return show('新密码须为 8–72 个字符', true);
    if (next.value !== confirm.value) return show('两次输入的新密码不一致', true);
    button.disabled = true;
    show('正在保存…');
    try {
      await DouyinApi.changePassword({ currentPassword: current.value, newPassword: next.value });
      show('密码已修改，请使用新密码重新登录');
      localStorage.removeItem(DouyinApi.tokenKey);
      setTimeout(function () { location.href = 'login.html?next=profile.html'; }, 1000);
    } catch (error) {
      show(error.message || '修改密码失败', true);
    } finally {
      button.disabled = false;
    }
  });
})();
