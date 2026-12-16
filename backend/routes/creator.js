/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/creator.js —— 路由定义（只负责 URL 与 HTTP 方法的映射，业务逻辑在 controllers/creator.controller.js）
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/creator.controller');
const { authenticate } = require('../utils/security');

router.get("/subtitles/:videoId", authenticate, ctrl.getSubtitlesByvideoId);
router.post("/subtitles/:videoId", authenticate, ctrl.postSubtitlesByvideoId);
router.get("/templates", ctrl.getTemplates);
router.post("/templates/:id/use", authenticate, ctrl.postTemplatesByidUse);
router.get("/works-stats", authenticate, ctrl.getWorksStats);

module.exports = router;
