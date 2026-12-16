/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * controllers/auth.controller.js —— 注册、登录与登录态查询
 * 作者：24001011029 赵雨欣；时间：2026-12-04
 */

const fs = require('fs');
const path = require('path');
const store = require('../models/content-store');
const { hashPassword, verifyPassword, signToken, authenticate } = require('../utils/security');

const fail = (code, msg) => ({ code, msg, data: null });
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const uploadDir = path.join(__dirname, '..', '..', 'frontend', 'uploads');

/* 只允许本地 images/ 目录中的图片，避免外部 URL 与路径穿越 */
const isLocalImage = (value) => typeof value === 'string'
  && /^images\/[A-Za-z0-9_./-]+\.(png|jpe?g|webp|svg)$/i.test(value)
  && !value.includes('..');

/* 返回给前端的用户字段：永远不带 password_hash */
function publicUser(user) {
  if (!user) return null;
  return {
    id: Number(user.id), name: user.name, email: user.email, role: user.role,
    avatar: user.avatar, bio: user.bio || '', cover: user.cover || 'images/zyx_me_cover.png',
    douyin_id: user.douyin_id || '', gender: user.gender || '',
    birthday: user.birthday || '', location: user.location || '', phone: user.phone || ''
  };
}







/* 更新当前登录用户资料：PATCH /api/auth/me */


/* 修改密码：PATCH /api/auth/password  { currentPassword, newPassword } */


/* 上传头像 / 封面：POST /api/auth/upload  { type, dataUrl } */

/* 处理器：postRegister */
async function postRegister(req, res) {
  const name = String((req.body || {}).name || '').trim();
  const email = String((req.body || {}).email || '').trim().toLowerCase();
  const password = String((req.body || {}).password || '');
  if (name.length < 2 || name.length > 30) return res.status(400).json(fail(4001, '昵称长度须为 2–30 个字符'));
  if (!emailPattern.test(email) || email.length > 190) return res.status(400).json(fail(4001, '请输入有效邮箱'));
  if (password.length < 8 || password.length > 72) return res.status(400).json(fail(4001, '密码须为 8–72 个字符'));
  try {
    if (await store.findUserByEmail(email)) return res.status(409).json(fail(4090, '该邮箱已注册'));
    const user = await store.createUser({ name, email, password_hash: hashPassword(password), role: 'user', status: 'active' });
    const token = signToken(user);
    res.status(201).json({ code: 0, msg: '注册成功', data: { token, user: { id: Number(user.id), name: user.name, email: user.email, role: user.role } } });
  } catch (e) {
    console.error('[api/auth/register]', e.message);
    res.status(500).json(fail(5000, '注册失败：' + e.message));
  }
}

/* 处理器：postLogin */
async function postLogin(req, res) {
  const email = String((req.body || {}).email || '').trim().toLowerCase();
  const password = String((req.body || {}).password || '');
  if (!emailPattern.test(email) || !password) return res.status(400).json(fail(4001, '邮箱或密码格式不正确'));
  try {
    const user = await store.findUserByEmail(email);
    if (!user || user.status !== 'active' || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json(fail(4011, '邮箱或密码错误'));
    }
    const token = signToken(user);
    res.json({ code: 0, msg: 'ok', data: { token, user: { id: Number(user.id), name: user.name, email: user.email, role: user.role } } });
  } catch (e) {
    console.error('[api/auth/login]', e.message);
    res.status(500).json(fail(5000, '登录失败：' + e.message));
  }
}

/* 处理器：getMe */
async function getMe(req, res) {
  try {
    const user = await store.getUser(req.auth.userId);
    if (!user || user.status !== 'active') return res.status(401).json(fail(4010, '账号不可用'));
    res.json({ code: 0, msg: 'ok', data: publicUser(user) });
  } catch (e) { res.status(500).json(fail(5000, '读取账号失败：' + e.message)); }
}

/* 处理器：patchMe */
async function patchMe(req, res) {
  const b = req.body || {};
  const data = {};
  try {
    if (b.name !== undefined) {
      const name = String(b.name).trim();
      if (name.length < 2 || name.length > 30) return res.status(400).json(fail(4001, '昵称长度须为 2–30 个字符'));
      data.name = name;
    }
    if (b.bio !== undefined) {
      const bio = String(b.bio).trim();
      if (bio.length > 120) return res.status(400).json(fail(4001, '简介不能超过 120 个字符'));
      data.bio = bio;
    }
    if (b.gender !== undefined) {
      const gender = String(b.gender);
      if (!['male', 'female', 'secret', ''].includes(gender)) return res.status(400).json(fail(4001, '性别参数无效'));
      data.gender = gender;
    }
    if (b.birthday !== undefined) {
      const birthday = String(b.birthday);
      if (birthday && !/^\d{4}-\d{2}-\d{2}$/.test(birthday)) return res.status(400).json(fail(4001, '生日格式须为 YYYY-MM-DD'));
      data.birthday = birthday;
    }
    if (b.location !== undefined) {
      const location = String(b.location).trim();
      if (location.length > 80) return res.status(400).json(fail(4001, '所在地不能超过 80 个字符'));
      data.location = location;
    }
    if (b.douyin_id !== undefined) {
      const douyinId = String(b.douyin_id).trim();
      if (!/^[A-Za-z0-9_.-]{2,30}$/.test(douyinId)) return res.status(400).json(fail(4001, '抖音号须为 2–30 位字母、数字、下划线或点'));
      data.douyin_id = douyinId;
    }
    if (b.avatar !== undefined) {
      const avatar = String(b.avatar);
      if (!isLocalImage(avatar)) return res.status(400).json(fail(4001, '头像必须使用 images/ 目录中的本地图片'));
      data.avatar = avatar;
    }
    if (b.cover !== undefined) {
      const cover = String(b.cover);
      if (!isLocalImage(cover)) return res.status(400).json(fail(4001, '封面必须使用 images/ 目录中的本地图片'));
      data.cover = cover;
    }
    if (b.phone !== undefined) {
      const phone = String(b.phone).trim();
      if (phone && !/^1\d{10}$/.test(phone)) return res.status(400).json(fail(4001, '手机号格式不正确'));
      data.phone = phone;
    }
    if (!Object.keys(data).length) return res.status(400).json(fail(4001, '没有可更新的字段'));
    const user = await store.updateProfile(req.auth.userId, data);
    if (!user) return res.status(404).json(fail(4004, '账号不存在'));
    res.json({ code: 0, msg: '资料已更新', data: { user: publicUser(user) } });
  } catch (e) {
    console.error('[api/auth/me PATCH]', e.message);
    res.status(500).json(fail(5000, '更新资料失败：' + e.message));
  }
}

/* 处理器：patchPassword */
async function patchPassword(req, res) {
  const currentPassword = String((req.body || {}).currentPassword || '');
  const newPassword = String((req.body || {}).newPassword || '');
  if (!currentPassword) return res.status(400).json(fail(4001, '请输入当前密码'));
  if (newPassword.length < 8 || newPassword.length > 72) return res.status(400).json(fail(4001, '新密码须为 8–72 个字符'));
  if (currentPassword === newPassword) return res.status(400).json(fail(4001, '新密码不能与当前密码相同'));
  try {
    const user = await store.getUser(req.auth.userId);
    if (!user || user.status !== 'active') return res.status(401).json(fail(4010, '账号不可用'));
    if (!verifyPassword(currentPassword, user.password_hash)) return res.status(401).json(fail(4011, '当前密码不正确'));
    await store.updateUser(req.auth.userId, { password_hash: hashPassword(newPassword) });
    res.json({ code: 0, msg: '密码已修改', data: {} });
  } catch (e) {
    console.error('[api/auth/password]', e.message);
    res.status(500).json(fail(5000, '修改密码失败：' + e.message));
  }
}

/* 处理器：postUpload */
async function postUpload(req, res) {
  const type = String((req.body || {}).type || '');
  const dataUrl = String((req.body || {}).dataUrl || '');
  if (!['avatar', 'cover'].includes(type)) return res.status(400).json(fail(4001, 'type 只能是 avatar 或 cover'));
  const match = dataUrl.match(/^data:image\/(png|jpe?g|webp);base64,(.+)$/i);
  if (!match) return res.status(400).json(fail(4001, '请上传 PNG / JPG / WebP 图片'));
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length) return res.status(400).json(fail(4001, '图片内容为空'));
  if (buffer.length > 5 * 1024 * 1024) return res.status(400).json(fail(4001, '图片大小须在 5MB 以内'));
  try {
    fs.mkdirSync(uploadDir, { recursive: true });
    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const fileName = `zyx_${type}_${req.auth.userId}_${Date.now()}.${ext}`;
    fs.writeFileSync(path.join(uploadDir, fileName), buffer);
    const url = '/uploads/' + fileName;
    const user = await store.updateProfile(req.auth.userId, { [type]: url });
    if (!user) return res.status(404).json(fail(4004, '账号不存在'));
    res.status(201).json({ code: 0, msg: type === 'avatar' ? '头像已更新' : '封面已更新', data: { url, user: publicUser(user) } });
  } catch (e) {
    console.error('[api/auth/upload]', e.message);
    res.status(500).json(fail(5000, '上传失败：' + e.message));
  }
}

module.exports = { postRegister, postLogin, getMe, patchMe, patchPassword, postUpload };
