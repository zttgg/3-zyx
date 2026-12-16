/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/shop.js —— 路由定义（只负责 URL 与 HTTP 方法的映射，业务逻辑在 controllers/shop.controller.js）
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/shop.controller');
const { authenticate } = require('../utils/security');

router.get("/products/:id", ctrl.getProductsByid);
router.post("/products/:id/reviews", authenticate, ctrl.postProductsByidReviews);
router.get("/cart", authenticate, ctrl.getCart);
router.post("/cart", authenticate, ctrl.postCart);
router.patch("/cart/select-all", authenticate, ctrl.patchCartSelectAll);
router.patch("/cart/:id", authenticate, ctrl.patchCartByid);
router.delete("/cart/:id", authenticate, ctrl.deleteCartByid);
router.get("/orders", authenticate, ctrl.getOrders);
router.post("/orders", authenticate, ctrl.postOrders);
router.get("/orders/:id", authenticate, ctrl.getOrdersByid);
router.post("/orders/:id/:action", authenticate, ctrl.postOrdersByidByaction);
router.get("/groupbuy", ctrl.getGroupbuy);
router.get("/groupbuy-orders", authenticate, ctrl.getGroupbuyOrders);
router.get("/groupbuy/:id", ctrl.getGroupbuyByid);
router.post("/groupbuy/:id/orders", authenticate, ctrl.postGroupbuyByidOrders);

module.exports = router;
