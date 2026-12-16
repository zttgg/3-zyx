/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/ai.js —— 路由定义（只负责 URL 与 HTTP 方法的映射，业务逻辑在 controllers/ai.controller.js）
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/ai.controller');

router.post("/chat", ctrl.postChat);
router.post("/chat/stream", ctrl.postChatStream);
router.post("/analyze", ctrl.postAnalyze);
router.get("/analyses", ctrl.getAnalyses);
router.get("/platforms", ctrl.getPlatforms);
router.post("/service", ctrl.postService);
router.post("/mall-service/stream", ctrl.postMallServiceStream);

module.exports = router;
