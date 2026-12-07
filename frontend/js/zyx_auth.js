/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_auth.js —— 注册/登录表单校验与登录状态保持
 * 作者：24001011029 赵雨欣；时间：2026-12-04
 */
(function () {
  'use strict';
  const form = document.querySelector('[data-auth-form]');
  if (!form) return;
  const status = document.querySelector('[data-auth-status]');
  const submit = form.querySelector('[type="submit"]');
  const kind = form.dataset.authForm;
  const show = (message, isError = false) => { status.textContent = message; status.classList.toggle('zyx_is-error', isError); };
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    if (kind === 'register') {
      if (data.name.trim().length < 2) return show('昵称至少需要 2 个字符。', true);
      if (data.password.length < 8) return show('密码至少需要 8 个字符。', true);
      if (data.password !== data.confirmPassword) return show('两次输入的密码不一致。', true);
    }
    submit.disabled = true;
    show(kind === 'register' ? '正在创建账号…' : '正在登录…');
    try {
      const payload = kind === 'register'
        ? await DouyinApi.register({ name: data.name.trim(), email: data.email.trim(), password: data.password })
        : await DouyinApi.login({ email: data.email.trim(), password: data.password });
      localStorage.setItem(DouyinApi.tokenKey, payload.token);
      const next = new URLSearchParams(location.search).get('next');
      const destination = next === 'zyx_admin.html' && payload.user.role === 'admin' ? 'zyx_admin.html' : 'profile.html';
      show(kind === 'register' ? '账号已创建，正在进入个人中心…' : '登录成功，正在跳转…');
      location.assign(destination);
    } catch (error) {
      show(error.message, true);
      submit.disabled = false;
    }
  });
})();
