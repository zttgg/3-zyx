/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * controllers/admin.controller.js —— 后台统计与作品、分类、用户 CRUD
 * 作者：24001011029 赵雨欣；时间：2026-12-04
 */

const fs = require('fs');
const path = require('path');
const store = require('../models/content-store');
const { authenticate, requireAdmin, hashPassword } = require('../utils/security');

const ok = (data, msg = 'ok') => ({ code: 0, msg, data });
const fail = (code, msg) => ({ code, msg, data: null });
const imagesDir = path.resolve(__dirname, '..', '..', 'frontend', 'images');
const videosDir = path.resolve(__dirname, '..', '..', 'frontend', 'videos');
const positiveId = (value) => Number.isInteger(Number(value)) && Number(value) > 0;
const isLocalImage = (value) => typeof value === 'string' && /^images\/[A-Za-z0-9_./-]+\.(png|jpe?g|webp|svg)$/i.test(value) && !value.includes('..');
const isLocalVideo = (value) => typeof value === 'string' && /^videos\/[A-Za-z0-9_./-]+\.(mp4|webm|mov)$/i.test(value) && !value.includes('..');
const paging = (query) => ({
  page: Math.max(1, Math.floor(Number(query.page) || 1)),
  pageSize: Math.min(50, Math.max(1, Math.floor(Number(query.pageSize || query.size) || 10))),
  q: String(query.q || '')
});





/* 封面上传：后台直接选择本地图片，服务端写入 frontend/images 并返回相对路径 */

/* 后台鉴权中间件链：登录校验 → 账号有效性/角色刷新 → 管理员校验 */
async function staffCheck(req, res, next) {
  try {
    const user = await store.getUser(req.auth.userId);
    if (!user || user.status !== 'active') return res.status(401).json(fail(4010, '账号不可用或已停用'));
    req.auth.role = user.role;
    return next();
  } catch (e) { return res.status(500).json(fail(5000, '校验账号失败：' + e.message)); }
}
const staffGuard = [authenticate, staffCheck, requireAdmin];

/* 处理器：getStats */
async function getStats(_req, res) {
  try { res.json(ok(await store.dashboardStats())); }
  catch (e) { res.status(500).json(fail(5000, '读取仪表盘数据失败：' + e.message)); }
}

/* 处理器：postUpload */
function postUpload(req, res) {
  const dataUrl = String((req.body || {}).dataUrl || '');
  const imageMatch = dataUrl.match(/^data:image\/(png|jpe?g|webp);base64,(.+)$/i);
  const videoMatch = dataUrl.match(/^data:video\/(mp4|webm|quicktime);base64,(.+)$/i);
  const isImage = Boolean(imageMatch);
  const match = imageMatch || videoMatch;
  if (!match) return res.status(400).json(fail(4001, '请选择 png / jpg / webp 图片或 mp4 / webm 视频'));
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length) return res.status(400).json(fail(4001, '文件内容为空'));
  const limit = isImage ? 5 * 1024 * 1024 : 60 * 1024 * 1024;
  if (buffer.length > limit) return res.status(400).json(fail(4001, isImage ? '图片大小须在 5MB 以内' : '视频大小须在 60MB 以内'));
  const raw = match[1].toLowerCase();
  const ext = raw === 'jpeg' ? 'jpg' : raw === 'quicktime' ? 'mov' : raw;
  const folder = isImage ? imagesDir : videosDir;
  const prefix = isImage ? 'zyx_cover_' : 'zyx_video_';
  const fileName = `${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
  try {
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, fileName), buffer);
    res.status(201).json(ok({ url: (isImage ? 'images/' : 'videos/') + fileName, size: buffer.length, kind: isImage ? 'image' : 'video' }, isImage ? '封面上传成功' : '视频上传成功'));
  } catch (e) {
    res.status(500).json(fail(5000, '文件上传失败：' + e.message));
  }
}

/* 处理器：getVideos */
async function getVideos(req, res) {
  try { res.json(ok(await store.listVideos({ ...paging(req.query), status: req.query.status === 'all' ? '' : (req.query.status || '') }))); }
  catch (e) { res.status(500).json(fail(5000, '读取作品失败：' + e.message)); }
}

/* 处理器：postVideos */
async function postVideos(req, res) {
  const b = req.body || {};
  if (String(b.title || '').trim().length < 2) return res.status(400).json(fail(4001, '作品标题至少 2 个字符'));
  if (b.cover !== undefined && !isLocalImage(String(b.cover))) return res.status(400).json(fail(4001, '封面必须使用 images/ 目录中的本地图片'));
  if (b.video_url !== undefined && b.video_url !== '' && !isLocalVideo(String(b.video_url))) return res.status(400).json(fail(4001, '视频必须使用 videos/ 目录中的本地文件'));
  if (b.post_type !== undefined && !['video', 'image'].includes(b.post_type)) return res.status(400).json(fail(4001, '作品类型只能是 video 或 image'));
  if (b.images !== undefined) {
    const images = Array.isArray(b.images) ? b.images : [];
    if (!images.length) return res.status(400).json(fail(4001, '图文作品至少需要 1 张图片'));
    if (images.length > 9) return res.status(400).json(fail(4001, '图文作品最多 9 张图片'));
    if (!images.every((item) => isLocalImage(String(item)))) return res.status(400).json(fail(4001, '图片必须使用 images/ 目录中的本地图片'));
  }
  if (!['published', 'draft'].includes(b.status || 'published')) return res.status(400).json(fail(4001, '作品状态无效'));
  try {
    if (!positiveId(b.category_id) || !(await store.getCategory(b.category_id))) return res.status(400).json(fail(4001, '请选择有效分类'));
    res.status(201).json(ok(await store.createVideo({ ...b, title: String(b.title).trim(), description: String(b.description || '').slice(0, 3000), author_name: String(b.author_name || '抖音创作者').slice(0, 80), cover: String(b.cover || 'images/douyin-cover-sunset.png').slice(0, 255), tags: Array.isArray(b.tags) ? b.tags : String(b.tags || '').split(/[，,]/).map((x) => x.trim()).filter(Boolean), status: b.status || 'published' }), '作品已创建'));
  }
  catch (e) { res.status(500).json(fail(5000, '创建作品失败：' + e.message)); }
}

/* 处理器：patchVideosByid */
async function patchVideosByid(req, res) {
  if (!positiveId(req.params.id)) return res.status(400).json(fail(4001, '作品 ID 无效'));
  const b = req.body || {};
  if (b.cover !== undefined && !isLocalImage(String(b.cover))) return res.status(400).json(fail(4001, '封面必须使用 images/ 目录中的本地图片'));
  if (b.video_url !== undefined && b.video_url !== '' && !isLocalVideo(String(b.video_url))) return res.status(400).json(fail(4001, '视频必须使用 videos/ 目录中的本地文件'));
  if (b.post_type !== undefined && !['video', 'image'].includes(b.post_type)) return res.status(400).json(fail(4001, '作品类型只能是 video 或 image'));
  if (b.images !== undefined) {
    const images = Array.isArray(b.images) ? b.images : [];
    if (!images.length || images.length > 9) return res.status(400).json(fail(4001, '图文作品需 1–9 张图片'));
    if (!images.every((item) => isLocalImage(String(item)))) return res.status(400).json(fail(4001, '图片必须使用 images/ 目录中的本地图片'));
  }
  if (b.status && !['published', 'draft'].includes(b.status)) return res.status(400).json(fail(4001, '作品状态无效'));
  const allowed = {};
  for (const key of ['title', 'description', 'cover', 'video_url', 'location', 'post_type', 'images', 'author_name', 'category_id', 'views', 'likes', 'status', 'tags']) if (b[key] !== undefined) allowed[key] = b[key];
  if (allowed.title !== undefined && String(allowed.title).trim().length < 2) return res.status(400).json(fail(4001, '作品标题至少 2 个字符'));
  if (allowed.tags !== undefined && !Array.isArray(allowed.tags)) allowed.tags = String(allowed.tags).split(/[，,]/).map((x) => x.trim()).filter(Boolean);
  try {
    if (allowed.category_id && !(await store.getCategory(allowed.category_id))) return res.status(400).json(fail(4001, '作品分类不存在'));
    const row = await store.updateVideo(req.params.id, allowed);
    if (!row) return res.status(404).json(fail(4004, '作品不存在'));
    res.json(ok(row, '作品已更新'));
  }
  catch (e) { res.status(500).json(fail(5000, '更新作品失败：' + e.message)); }
}

/* 处理器：deleteVideosByid */
async function deleteVideosByid(req, res) {
  if (!positiveId(req.params.id)) return res.status(400).json(fail(4001, '作品 ID 无效'));
  try { if (!(await store.deleteVideo(req.params.id))) return res.status(404).json(fail(4004, '作品不存在')); res.json(ok({ id: Number(req.params.id) }, '作品已删除')); }
  catch (e) { res.status(500).json(fail(5000, '删除作品失败：' + e.message)); }
}

/* 处理器：getCategories */
async function getCategories(req, res) {
  try { res.json(ok(await store.listCategories(paging(req.query)))); }
  catch (e) { res.status(500).json(fail(5000, '读取分类失败：' + e.message)); }
}

/* 处理器：postCategories */
async function postCategories(req, res) {
  const b = req.body || {}; const name = String(b.name || '').trim();
  if (name.length < 2 || name.length > 60) return res.status(400).json(fail(4001, '分类名称须为 2–60 个字符'));
  try { res.status(201).json(ok(await store.createCategory({ name, description: String(b.description || '').slice(0, 255), color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#FE2C55', sort_order: Number(b.sort_order) || 0 }), '分类已创建')); }
  catch (e) { res.status(409).json(fail(4091, '创建分类失败，名称可能已存在：' + e.message)); }
}

/* 处理器：patchCategoriesByid */
async function patchCategoriesByid(req, res) {
  if (!positiveId(req.params.id)) return res.status(400).json(fail(4001, '分类 ID 无效'));
  const b = req.body || {}; const data = {};
  if (b.name !== undefined) { data.name = String(b.name).trim(); if (data.name.length < 2 || data.name.length > 60) return res.status(400).json(fail(4001, '分类名称须为 2–60 个字符')); }
  if (b.description !== undefined) data.description = String(b.description).slice(0, 255);
  if (b.color !== undefined) data.color = /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#FE2C55';
  if (b.sort_order !== undefined) data.sort_order = Number(b.sort_order) || 0;
  try { const row = await store.updateCategory(req.params.id, data); if (!row) return res.status(404).json(fail(4004, '分类不存在')); res.json(ok(row, '分类已更新')); }
  catch (e) { res.status(409).json(fail(4091, '更新分类失败：' + e.message)); }
}

/* 处理器：deleteCategoriesByid */
async function deleteCategoriesByid(req, res) {
  if (!positiveId(req.params.id)) return res.status(400).json(fail(4001, '分类 ID 无效'));
  try { if (!(await store.deleteCategory(req.params.id))) return res.status(404).json(fail(4004, '分类不存在')); res.json(ok({ id: Number(req.params.id) }, '分类已删除')); }
  catch (e) { res.status(409).json(fail(4091, '该分类仍有关联作品，先调整或删除作品'));
  }
}

/* 处理器：getUsers */
async function getUsers(req, res) {
  try { res.json(ok(await store.listUsers(paging(req.query)))); }
  catch (e) { res.status(500).json(fail(5000, '读取用户失败：' + e.message)); }
}

/* 处理器：postUsers */
async function postUsers(req, res) {
  const b = req.body || {}; const name = String(b.name || '').trim(); const email = String(b.email || '').trim().toLowerCase(); const password = String(b.password || '');
  if (name.length < 2 || name.length > 30 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json(fail(4001, '请填写有效昵称和邮箱'));
  if (password.length < 8 || password.length > 72) return res.status(400).json(fail(4001, '初始密码须为 8–72 个字符'));
  try { if (await store.findUserByEmail(email)) return res.status(409).json(fail(4090, '邮箱已存在')); const row = await store.createUser({ name, email, password_hash: hashPassword(password), role: b.role === 'admin' ? 'admin' : 'user', status: b.status === 'disabled' ? 'disabled' : 'active' }); res.status(201).json(ok({ id: Number(row.id), name: row.name, email: row.email, role: row.role, status: row.status }, '用户已创建')); }
  catch (e) { res.status(500).json(fail(5000, '创建用户失败：' + e.message)); }
}

/* 处理器：patchUsersByid */
async function patchUsersByid(req, res) {
  if (!positiveId(req.params.id)) return res.status(400).json(fail(4001, '用户 ID 无效'));
  const b = req.body || {}; const data = {};
  if (b.name !== undefined) { data.name = String(b.name).trim(); if (data.name.length < 2 || data.name.length > 30) return res.status(400).json(fail(4001, '昵称须为 2–30 个字符')); }
  if (b.email !== undefined) { data.email = String(b.email).trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return res.status(400).json(fail(4001, '邮箱格式不正确')); }
  if (b.role !== undefined) { if (!['admin', 'user'].includes(b.role)) return res.status(400).json(fail(4001, '用户角色无效')); data.role = b.role; }
  if (b.status !== undefined) { if (!['active', 'disabled'].includes(b.status)) return res.status(400).json(fail(4001, '账号状态无效')); data.status = b.status; }
  if (b.password) { if (String(b.password).length < 8 || String(b.password).length > 72) return res.status(400).json(fail(4001, '新密码须为 8–72 个字符')); data.password_hash = hashPassword(b.password); }
  if (Number(req.params.id) === req.auth.userId && (data.role === 'user' || data.status === 'disabled')) return res.status(400).json(fail(4001, '不能停用或降级当前登录的管理员'));
  try { const existing = await store.getUser(req.params.id); if (!existing) return res.status(404).json(fail(4004, '用户不存在')); if (data.email && data.email !== existing.email && await store.findUserByEmail(data.email)) return res.status(409).json(fail(4090, '邮箱已被使用')); const row = await store.updateUser(req.params.id, data); res.json(ok({ id: Number(row.id), name: row.name, email: row.email, role: row.role, status: row.status }, '用户已更新')); }
  catch (e) { res.status(500).json(fail(5000, '更新用户失败：' + e.message)); }
}

/* 处理器：deleteUsersByid */
async function deleteUsersByid(req, res) {
  if (!positiveId(req.params.id)) return res.status(400).json(fail(4001, '用户 ID 无效'));
  if (Number(req.params.id) === req.auth.userId) return res.status(400).json(fail(4001, '不能删除当前登录的管理员'));
  try { if (!(await store.deleteUser(req.params.id))) return res.status(404).json(fail(4004, '用户不存在')); res.json(ok({ id: Number(req.params.id) }, '用户已删除')); }
  catch (e) { res.status(500).json(fail(5000, '删除用户失败：' + e.message)); }
}

module.exports = { staffGuard, getStats, postUpload, getVideos, postVideos, patchVideosByid, deleteVideosByid, getCategories, postCategories, patchCategoriesByid, deleteCategoriesByid, getUsers, postUsers, patchUsersByid, deleteUsersByid };
