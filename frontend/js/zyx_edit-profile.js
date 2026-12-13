/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_edit-profile.js —— 编辑资料：读取当前用户、保存资料、上传头像与封面
 * 接口：GET/PATCH /api/auth/me、POST /api/auth/upload
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  var TOKEN_KEY = DouyinApi.tokenKey;
  var DEFAULT_AVATAR = 'images/avatar01.png';
  var DEFAULT_COVER = 'images/zyx_me_cover.png';

  var statusEl = document.querySelector('[data-profile-status]');
  var saveBtn = document.getElementById('zyxSaveProfile');
  var doneEl = document.getElementById('zyxDone');
  var avatarImg = document.getElementById('zyxAvatarPreview');
  var coverImg = document.getElementById('zyxCoverPreview');
  var avatarFile = document.getElementById('zyxAvatarFile');
  var coverFile = document.getElementById('zyxCoverFile');

  var fields = {
    name: document.getElementById('zyxName'),
    bio: document.getElementById('zyxBio'),
    gender: document.getElementById('zyxGender'),
    birthday: document.getElementById('zyxBirthday'),
    location: document.getElementById('zyxLocation'),
    douyin_id: document.getElementById('zyxDouyinId'),
    phone: document.getElementById('zyxPhone')
  };

  function show(message, isError) {
    statusEl.textContent = message || '';
    statusEl.classList.toggle('is_error', Boolean(isError));
  }

  function updateDone() {
    var values = [
      fields.name.value, fields.bio.value, fields.gender.value,
      fields.birthday.value, fields.location.value, fields.douyin_id.value,
      fields.phone.value, avatarImg.getAttribute('src'), coverImg.getAttribute('src')
    ];
    var filled = values.filter(function (value) { return String(value || '').trim(); }).length;
    doneEl.textContent = Math.round((filled / values.length) * 100) + '%';
  }

  function paint(user) {
    avatarImg.src = user.avatar || DEFAULT_AVATAR;
    coverImg.src = user.cover || DEFAULT_COVER;
    fields.name.value = user.name || '';
    fields.bio.value = user.bio || '';
    fields.gender.value = user.gender || '';
    fields.birthday.value = user.birthday || '';
    fields.location.value = user.location || '';
    fields.douyin_id.value = user.douyin_id || '';
    fields.phone.value = user.phone || '';
    updateDone();
  }

  Object.keys(fields).forEach(function (key) {
    fields[key].addEventListener('input', updateDone);
    fields[key].addEventListener('change', updateDone);
  });

  function validate() {
    var name = fields.name.value.trim();
    if (name.length < 2 || name.length > 30) return '名字须为 2–30 个字符';
    if (fields.bio.value.trim().length > 120) return '简介不能超过 120 个字符';
    var douyinId = fields.douyin_id.value.trim();
    if (!/^[A-Za-z0-9_.-]{2,30}$/.test(douyinId)) return '抖音号须为 2–30 位字母、数字、下划线或点';
    var phone = fields.phone.value.trim();
    if (phone && !/^1\d{10}$/.test(phone)) return '手机号格式不正确';
    return '';
  }

  async function save() {
    var error = validate();
    if (error) { show(error, true); return; }
    saveBtn.disabled = true;
    saveBtn.textContent = '保存中…';
    show('正在保存…');
    try {
      var data = await DouyinApi.updateMe({
        name: fields.name.value.trim(),
        bio: fields.bio.value.trim(),
        gender: fields.gender.value,
        birthday: fields.birthday.value,
        location: fields.location.value.trim(),
        douyin_id: fields.douyin_id.value.trim(),
        phone: fields.phone.value.trim()
      });
      paint(data.user);
      show('资料已保存');
      setTimeout(function () { location.href = 'profile.html'; }, 600);
    } catch (e) {
      show(e.message || '保存失败', true);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = '保存';
    }
  }

  saveBtn.addEventListener('click', save);

  function readFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function upload(type, file, image) {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) { show('请选择 PNG / JPG / WebP 图片', true); return; }
    if (file.size > 5 * 1024 * 1024) { show('图片大小须在 5MB 以内', true); return; }
    show('正在上传…');
    try {
      var dataUrl = await readFile(file);
      var data = await DouyinApi.uploadProfileImage(type, dataUrl);
      image.src = data.url + (data.url.indexOf('?') > -1 ? '&' : '?') + 't=' + Date.now();
      updateDone();
      show(type === 'avatar' ? '头像已更新' : '封面已更新');
    } catch (e) {
      show(e.message || '上传失败', true);
    }
  }

  avatarFile.addEventListener('change', function () {
    upload('avatar', avatarFile.files[0], avatarImg);
    avatarFile.value = '';
  });
  coverFile.addEventListener('change', function () {
    upload('cover', coverFile.files[0], coverImg);
    coverFile.value = '';
  });

  async function load() {
    if (!localStorage.getItem(TOKEN_KEY)) {
      location.replace('login.html?next=zyx_edit-profile.html');
      return;
    }
    try {
      paint(await DouyinApi.me());
      show('');
    } catch (e) {
      if (e.code === 4010 || String(e.message).indexOf('登录') > -1) {
        localStorage.removeItem(TOKEN_KEY);
        location.replace('login.html?next=zyx_edit-profile.html');
      } else {
        show(e.message || '读取资料失败', true);
      }
    }
  }

  load();
})();
