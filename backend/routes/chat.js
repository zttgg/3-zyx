/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/chat.js —— 路由定义（只负责 URL 与 HTTP 方法的映射，业务逻辑在 controllers/chat.controller.js）
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/chat.controller');

router.post("/chat", ctrl.handleChat);
router.post("/zyx_ai_chat", ctrl.handleChat);

module.exports = router;
