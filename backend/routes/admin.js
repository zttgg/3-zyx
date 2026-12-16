/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/admin.js —— 路由定义（只负责 URL 与 HTTP 方法的映射，业务逻辑在 controllers/admin.controller.js）
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/admin.controller');

router.use(ctrl.staffGuard);
router.get("/stats", ctrl.getStats);
router.post("/upload", ctrl.postUpload);
router.get("/videos", ctrl.getVideos);
router.post("/videos", ctrl.postVideos);
router.patch("/videos/:id", ctrl.patchVideosByid);
router.delete("/videos/:id", ctrl.deleteVideosByid);
router.get("/categories", ctrl.getCategories);
router.post("/categories", ctrl.postCategories);
router.patch("/categories/:id", ctrl.patchCategoriesByid);
router.delete("/categories/:id", ctrl.deleteCategoriesByid);
router.get("/users", ctrl.getUsers);
router.post("/users", ctrl.postUsers);
router.patch("/users/:id", ctrl.patchUsersByid);
router.delete("/users/:id", ctrl.deleteUsersByid);

module.exports = router;
