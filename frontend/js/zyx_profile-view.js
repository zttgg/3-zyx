/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_profile-view.js —— 个人主页读取当前登录用户资料并渲染
 * 接口：GET /api/auth/me
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  if (!localStorage.getItem(DouyinApi.tokenKey)) return;

  function escapeHtml(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/[&<>"']/g, function (char) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
      });
  }

  function ageFrom(birthday) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(birthday || ''))) return 0;
    var date = new Date(birthday);
    if (Number.isNaN(date.getTime())) return 0;
    var now = new Date();
    var age = now.getFullYear() - date.getFullYear();
    var beforeBirthday = now.getMonth() < date.getMonth()
      || (now.getMonth() === date.getMonth() && now.getDate() < date.getDate());
    return beforeBirthday ? age - 1 : age;
  }

  DouyinApi.me().then(function (user) {
    var cover = document.querySelector('[data-profile-cover]');
    if (cover && user.cover) cover.src = user.cover;

    var avatar = document.querySelector('[data-profile-avatar]');
    if (avatar && user.avatar) avatar.src = user.avatar;

    var name = document.querySelector('[data-profile-name]');
    if (name) name.textContent = user.name || '抖音用户';

    var uid = document.querySelector('[data-profile-uid]');
    if (uid) uid.textContent = user.douyin_id || '未设置';

    var bio = document.querySelector('[data-profile-bio]');
    if (bio) bio.textContent = user.bio || '✌️';

    var tags = document.querySelector('[data-profile-tags]');
    if (tags) {
      var parts = [];
      if (user.location) parts.push(user.location);
      var gender = user.gender === 'female' ? '女' : user.gender === 'male' ? '男' : '';
      var age = ageFrom(user.birthday);
      var genderAge = [gender, age ? age + '岁' : ''].filter(Boolean).join('·');
      if (genderAge) parts.push(genderAge);
      tags.innerHTML = parts.map(function (text) { return '<span>' + escapeHtml(text) + '</span>'; }).join('');
      tags.hidden = !parts.length;
    }

    console.log('[个人主页] 已加载当前用户资料', user);
  }).catch(function (error) {
    console.warn('[个人主页] 读取资料失败，保留默认展示：', error.message);
  });
})();
