/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/content.js —— 路由定义（只负责 URL 与 HTTP 方法的映射，业务逻辑在 controllers/content.controller.js）
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/content.controller');

router.get("/categories", ctrl.getCategories);
router.get("/videos/search", ctrl.getVideosSearch);
router.get("/videos", ctrl.getVideos);
router.get("/users", ctrl.getUsers);
router.get("/search", ctrl.getSearch);
router.get("/music", ctrl.getMusic);
router.get("/products", ctrl.getProducts);
router.get("/lives", ctrl.getLives);
router.get("/videos/:id", ctrl.getVideosByid);
router.get("/zyx_news", ctrl.getZyxNews);
router.get("/zyx_news/:id", ctrl.getZyxNewsByid);
router.get("/zyx_gallery", ctrl.getZyxGallery);

module.exports = router;
