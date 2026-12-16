/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/sessions.js —— 路由定义（只负责 URL 与 HTTP 方法的映射，业务逻辑在 controllers/sessions.controller.js）
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/sessions.controller');

router.get("/", ctrl.getIndex);
router.post("/", ctrl.postIndex);
router.patch("/:id", ctrl.patchByid);
router.delete("/:id", ctrl.deleteByid);
router.get("/:id/messages", ctrl.getByidMessages);

module.exports = router;
