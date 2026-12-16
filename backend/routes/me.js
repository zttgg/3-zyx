/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/me.js —— 路由定义（只负责 URL 与 HTTP 方法的映射，业务逻辑在 controllers/me.controller.js）
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/me.controller');
const { authenticate } = require('../utils/security');

router.get("/notifications", authenticate, ctrl.getNotifications);
router.patch("/notifications/read-all", authenticate, ctrl.patchNotificationsReadAll);
router.patch("/notifications/:id/read", authenticate, ctrl.patchNotificationsByidRead);
router.get("/groups", authenticate, ctrl.getGroups);
router.get("/groups/:id", authenticate, ctrl.getGroupsByid);
router.post("/groups/:id/messages", authenticate, ctrl.postGroupsByidMessages);
router.get("/settings", authenticate, ctrl.getSettings);
router.patch("/settings", authenticate, ctrl.patchSettings);
router.get("/wallet", authenticate, ctrl.getWallet);
router.post("/wallet/recharge", authenticate, ctrl.postWalletRecharge);
router.post("/wallet/withdraw", authenticate, ctrl.postWalletWithdraw);

module.exports = router;
