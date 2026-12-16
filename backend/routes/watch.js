/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/watch.js —— 路由定义（只负责 URL 与 HTTP 方法的映射，业务逻辑在 controllers/watch.controller.js）
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/watch.controller');
const { authenticate } = require('../utils/security');

router.get("/watchlater", authenticate, ctrl.getWatchlater);
router.post("/watchlater", authenticate, ctrl.postWatchlater);
router.delete("/watchlater/:videoId", authenticate, ctrl.deleteWatchlaterByvideoId);
router.delete("/watchlater", authenticate, ctrl.deleteWatchlater);
router.get("/favorites/folders", authenticate, ctrl.getFavoritesFolders);
router.post("/favorites/folders", authenticate, ctrl.postFavoritesFolders);
router.patch("/favorites/folders/:id", authenticate, ctrl.patchFavoritesFoldersByid);
router.delete("/favorites/folders/:id", authenticate, ctrl.deleteFavoritesFoldersByid);
router.get("/favorites/folders/:id/videos", authenticate, ctrl.getFavoritesFoldersByidVideos);
router.post("/favorites/items", authenticate, ctrl.postFavoritesItems);
router.delete("/favorites/folders/:folderId/items/:videoId", authenticate, ctrl.deleteFavoritesFoldersByfolderIdItemsByvideoId);
router.get("/playback/:videoId", authenticate, ctrl.getPlaybackByvideoId);
router.put("/playback/:videoId", authenticate, ctrl.putPlaybackByvideoId);
router.get("/cast/devices", ctrl.getCastDevices);
router.get("/cast/logs", authenticate, ctrl.getCastLogs);
router.post("/cast/logs", authenticate, ctrl.postCastLogs);
router.get("/collections", ctrl.getCollections);
router.get("/collections/:id", ctrl.getCollectionsByid);

module.exports = router;
