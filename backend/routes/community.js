/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/community.js —— 路由定义（只负责 URL 与 HTTP 方法的映射，业务逻辑在 controllers/community.controller.js）
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/community.controller');
const { authenticate } = require('../utils/security');

router.get("/state", authenticate, ctrl.getState);
router.post("/like", authenticate, ctrl.postLike);
router.post("/favorite", authenticate, ctrl.postFavorite);
router.post("/follow", authenticate, ctrl.postFollow);
router.post("/comment", authenticate, ctrl.postComment);
router.get("/messages", authenticate, ctrl.getMessages);
router.post("/messages", authenticate, ctrl.postMessages);
router.post("/upload", authenticate, ctrl.postUpload);
router.get("/uploads", ctrl.getUploads);
router.post("/publish", authenticate, ctrl.postPublish);
router.post("/forward", authenticate, ctrl.postForward);
router.get("/following", authenticate, ctrl.getFollowing);

module.exports = router;
