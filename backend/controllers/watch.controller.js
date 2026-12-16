/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * controllers/watch.controller.js —— 观看体验：稍后再看、收藏夹分组、播放设置、投屏、合集
 * 说明：未携带 X-Session-Token 时按演示账号（user_id=1）返回数据，便于答辩演示；
 *       携带令牌后按真实登录用户读写。
 * 作者：24001011029 赵雨欣
 */

const store = require('../models/ext-store');
const { verifyToken } = require('../utils/security');

const ok = (data) => ({ code: 0, msg: 'ok', data });
const fail = (code, msg) => ({ code, msg, data: null });

function userOf(req) {
  // 由 authenticate 中间件保证 req.auth 存在，未登录请求已在路由层返回 401
  return { userId: Number(req.auth.userId), name: req.auth.name || '用户', demo: false };
}
function badId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}
function wrap(handler) {
  return async (req, res) => {
    try { await handler(req, res); }
    catch (e) {
      console.error('[watch]', req.method, req.originalUrl, e.message);
      res.status(500).json(fail(5000, '服务异常：' + e.message));
    }
  };
}

/* ---------------- 稍后再看 ---------------- */








/* ---------------- 收藏夹分组 ---------------- */














/* ---------------- 播放设置：倍速 / 清晰度 / 断点 ---------------- */




/* ---------------- 投屏 ---------------- */






/* ---------------- 合集 ---------------- */

/* 处理器：getWatchlater */
const getWatchlater = wrap(async (req, res) => {
  const { userId, demo } = userOf(req);
  res.json(ok({ list: await store.listWatchLater(userId), demo }));
});

/* 处理器：postWatchlater */
const postWatchlater = wrap(async (req, res) => {
  const videoId = badId(req.body.videoId);
  if (!videoId) return res.status(400).json(fail(4001, 'videoId 无效'));
  const { userId } = userOf(req);
  const result = await store.addWatchLater(userId, videoId, Number(req.body.progress) || 0);
  res.status(result.added ? 201 : 200).json(ok(result));
});

/* 处理器：deleteWatchlaterByvideoId */
const deleteWatchlaterByvideoId = wrap(async (req, res) => {
  const videoId = badId(req.params.videoId);
  if (!videoId) return res.status(400).json(fail(4001, 'videoId 无效'));
  const { userId } = userOf(req);
  const result = await store.removeWatchLater(userId, videoId);
  if (!result.removed) return res.status(404).json(fail(4004, '该作品不在稍后再看列表'));
  res.json(ok(result));
});

/* 处理器：deleteWatchlater */
const deleteWatchlater = wrap(async (req, res) => {
  const { userId } = userOf(req);
  res.json(ok(await store.clearWatchLater(userId)));
});

/* 处理器：getFavoritesFolders */
const getFavoritesFolders = wrap(async (req, res) => {
  const { userId, demo } = userOf(req);
  res.json(ok({ list: await store.listFolders(userId), demo }));
});

/* 处理器：postFavoritesFolders */
const postFavoritesFolders = wrap(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (name.length < 1) return res.status(400).json(fail(4001, '收藏夹名称不能为空'));
  if (name.length > 30) return res.status(400).json(fail(4002, '收藏夹名称不能超过 30 个字符'));
  const { userId } = userOf(req);
  res.status(201).json(ok(await store.createFolder(userId, name, req.body.description)));
});

/* 处理器：patchFavoritesFoldersByid */
const patchFavoritesFoldersByid = wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, 'id 无效'));
  const { userId } = userOf(req);
  const result = await store.updateFolder(userId, id, req.body || {});
  if (!result) return res.status(404).json(fail(4004, '收藏夹不存在'));
  res.json(ok(result));
});

/* 处理器：deleteFavoritesFoldersByid */
const deleteFavoritesFoldersByid = wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, 'id 无效'));
  const { userId } = userOf(req);
  const result = await store.deleteFolder(userId, id);
  if (!result) return res.status(404).json(fail(4004, '收藏夹不存在'));
  if (result.error) return res.status(400).json(fail(4002, result.error));
  res.json(ok(result));
});

/* 处理器：getFavoritesFoldersByidVideos */
const getFavoritesFoldersByidVideos = wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, 'id 无效'));
  const { userId } = userOf(req);
  res.json(ok({ list: await store.listFolderVideos(userId, id) }));
});

/* 处理器：postFavoritesItems */
const postFavoritesItems = wrap(async (req, res) => {
  const folderId = badId(req.body.folderId);
  const videoId = badId(req.body.videoId);
  if (!folderId || !videoId) return res.status(400).json(fail(4001, 'folderId 与 videoId 均不能为空'));
  const { userId } = userOf(req);
  const result = await store.addFavoriteItem(userId, folderId, videoId);
  if (!result) return res.status(404).json(fail(4004, '收藏夹不存在'));
  res.status(result.added ? 201 : 200).json(ok(result));
});

/* 处理器：deleteFavoritesFoldersByfolderIdItemsByvideoId */
const deleteFavoritesFoldersByfolderIdItemsByvideoId = wrap(async (req, res) => {
  const folderId = badId(req.params.folderId);
  const videoId = badId(req.params.videoId);
  if (!folderId || !videoId) return res.status(400).json(fail(4001, '参数无效'));
  const { userId } = userOf(req);
  const result = await store.removeFavoriteItem(userId, folderId, videoId);
  if (!result.removed) return res.status(404).json(fail(4004, '该作品不在此收藏夹'));
  res.json(ok(result));
});

/* 处理器：getPlaybackByvideoId */
const getPlaybackByvideoId = wrap(async (req, res) => {
  const videoId = badId(req.params.videoId);
  if (!videoId) return res.status(400).json(fail(4001, 'videoId 无效'));
  const { userId } = userOf(req);
  res.json(ok({ ...(await store.getPlayback(userId, videoId)), qualities: store.QUALITIES }));
});

/* 处理器：putPlaybackByvideoId */
const putPlaybackByvideoId = wrap(async (req, res) => {
  const videoId = badId(req.params.videoId);
  if (!videoId) return res.status(400).json(fail(4001, 'videoId 无效'));
  const { userId } = userOf(req);
  res.json(ok(await store.savePlayback(userId, videoId, req.body || {})));
});

/* 处理器：getCastDevices */
const getCastDevices = wrap(async (req, res) => {
  res.json(ok({ list: await store.listCastDevices() }));
});

/* 处理器：getCastLogs */
const getCastLogs = wrap(async (req, res) => {
  const { userId } = userOf(req);
  res.json(ok({ list: await store.listCastLogs(userId) }));
});

/* 处理器：postCastLogs */
const postCastLogs = wrap(async (req, res) => {
  const { userId } = userOf(req);
  const result = await store.addCastLog(userId, Number(req.body.videoId) || 0, req.body.deviceName, req.body.deviceType);
  res.status(201).json(ok(result));
});

/* 处理器：getCollections */
const getCollections = wrap(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(24, Math.max(1, Number(req.query.pageSize) || 12));
  res.json(ok(await store.listCollections({ page, pageSize, q: String(req.query.q || '').trim() })));
});

/* 处理器：getCollectionsByid */
const getCollectionsByid = wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, 'id 无效'));
  const item = await store.getCollection(id);
  if (!item) return res.status(404).json(fail(4004, '合集不存在'));
  res.json(ok(item));
});

module.exports = { getWatchlater, postWatchlater, deleteWatchlaterByvideoId, deleteWatchlater, getFavoritesFolders, postFavoritesFolders, patchFavoritesFoldersByid, deleteFavoritesFoldersByid, getFavoritesFoldersByidVideos, postFavoritesItems, deleteFavoritesFoldersByfolderIdItemsByvideoId, getPlaybackByvideoId, putPlaybackByvideoId, getCastDevices, getCastLogs, postCastLogs, getCollections, getCollectionsByid };
