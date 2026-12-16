/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/live.js —— 路由定义（只负责 URL 与 HTTP 方法的映射，业务逻辑在 controllers/live.controller.js）
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/live.controller');
const { authenticate } = require('../utils/security');

router.get("/gifts", ctrl.getGifts);
router.get("/rooms/:id", ctrl.getRoomsByid);
router.get("/rooms/:id/messages", ctrl.getRoomsByidMessages);
router.post("/rooms/:id/messages", authenticate, ctrl.postRoomsByidMessages);
router.post("/rooms/:id/gifts", authenticate, ctrl.postRoomsByidGifts);

module.exports = router;
