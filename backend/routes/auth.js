/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/auth.js —— 路由定义（只负责 URL 与 HTTP 方法的映射，业务逻辑在 controllers/auth.controller.js）
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/auth.controller');
const { authenticate } = require('../utils/security');

router.post("/register", ctrl.postRegister);
router.post("/login", ctrl.postLogin);
router.get("/me", authenticate, ctrl.getMe);
router.patch("/me", authenticate, ctrl.patchMe);
router.patch("/password", authenticate, ctrl.patchPassword);
router.post("/upload", authenticate, ctrl.postUpload);

module.exports = router;
