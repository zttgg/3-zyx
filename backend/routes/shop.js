/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/shop.js —— 电商链路：商品详情与评价、购物车、订单、团购到店
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const store = require('../ext-store');
const { verifyToken } = require('../security');
const router = express.Router();

const ok = (data) => ({ code: 0, msg: 'ok', data });
const fail = (code, msg) => ({ code, msg, data: null });

function userOf(req) {
  const payload = verifyToken(req.get('x-session-token') || '');
  return { userId: payload ? Number(payload.sub) : 1, demo: !payload };
}
function badId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}
function wrap(handler) {
  return async (req, res) => {
    try { await handler(req, res); }
    catch (e) {
      console.error('[shop]', req.method, req.originalUrl, e.message);
      res.status(500).json(fail(5000, '服务异常：' + e.message));
    }
  };
}

/* ---------------- 商品详情与评价 ---------------- */
router.get('/products/:id', wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '商品 ID 无效'));
  const item = await store.getProduct(id);
  if (!item) return res.status(404).json(fail(4004, '商品不存在'));
  res.json(ok(item));
}));

router.post('/products/:id/reviews', wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '商品 ID 无效'));
  const content = String(req.body.content || '').trim();
  if (content.length < 2) return res.status(400).json(fail(4001, '评价内容至少 2 个字符'));
  const { userId } = userOf(req);
  const result = await store.addProductReview(userId, id, { ...req.body, content });
  res.status(201).json(ok(result));
}));

/* ---------------- 购物车 ---------------- */
router.get('/cart', wrap(async (req, res) => {
  const { userId, demo } = userOf(req);
  const data = await store.listCart(userId);
  res.json(ok({ ...data, demo }));
}));

router.post('/cart', wrap(async (req, res) => {
  const productId = badId(req.body.productId);
  if (!productId) return res.status(400).json(fail(4001, 'productId 无效'));
  const { userId } = userOf(req);
  const result = await store.addCart(userId, productId, req.body.quantity);
  if (!result) return res.status(404).json(fail(4004, '商品不存在'));
  res.status(201).json(ok(result));
}));

router.patch('/cart/select-all', wrap(async (req, res) => {
  const { userId } = userOf(req);
  res.json(ok(await store.selectAllCart(userId, Boolean(req.body.selected))));
}));

router.patch('/cart/:id', wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, 'id 无效'));
  const { userId } = userOf(req);
  const result = await store.updateCart(userId, id, req.body || {});
  if (!result) return res.status(404).json(fail(4004, '购物车条目不存在'));
  res.json(ok(result));
}));

router.delete('/cart/:id', wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, 'id 无效'));
  const { userId } = userOf(req);
  const result = await store.removeCart(userId, id);
  if (!result.removed) return res.status(404).json(fail(4004, '购物车条目不存在'));
  res.json(ok(result));
}));

/* ---------------- 订单 ---------------- */
router.get('/orders', wrap(async (req, res) => {
  const { userId, demo } = userOf(req);
  const data = await store.listOrders(userId, String(req.query.status || 'all'));
  res.json(ok({ ...data, demo }));
}));

router.post('/orders', wrap(async (req, res) => {
  const { userId } = userOf(req);
  const result = await store.createOrder(userId, req.body || {});
  if (result && result.error) return res.status(400).json(fail(4002, result.error));
  res.status(201).json(ok(result));
}));

router.get('/orders/:id', wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '订单 ID 无效'));
  const { userId } = userOf(req);
  const order = await store.getOrder(userId, id);
  if (!order) return res.status(404).json(fail(4004, '订单不存在'));
  res.json(ok(order));
}));

router.post('/orders/:id/:action', wrap(async (req, res) => {
  const id = badId(req.params.id);
  const actions = ['pay', 'cancel', 'ship', 'receive', 'refund', 'agreeRefund'];
  const action = String(req.params.action || '');
  if (!id) return res.status(400).json(fail(4001, '订单 ID 无效'));
  if (!actions.includes(action)) return res.status(400).json(fail(4001, '不支持的操作：' + action));
  const { userId } = userOf(req);
  const result = await store.setOrderStatus(userId, id, action);
  if (!result) return res.status(404).json(fail(4004, '订单不存在'));
  if (result.error) return res.status(400).json(fail(4002, result.error));
  res.json(ok(result));
}));

/* ---------------- 团购到店 ---------------- */
router.get('/groupbuy', wrap(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(24, Math.max(1, Number(req.query.pageSize) || 20));
  res.json(ok(await store.listGroupbuy({
    q: String(req.query.q || '').trim(),
    category: String(req.query.category || '').trim(),
    page, pageSize
  })));
}));

router.get('/groupbuy-orders', wrap(async (req, res) => {
  const { userId, demo } = userOf(req);
  res.json(ok({ list: await store.listGroupbuyOrders(userId), demo }));
}));

router.get('/groupbuy/:id', wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '团购 ID 无效'));
  const item = await store.getGroupbuy(id);
  if (!item) return res.status(404).json(fail(4004, '团购商品不存在'));
  res.json(ok(item));
}));

router.post('/groupbuy/:id/orders', wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '团购 ID 无效'));
  const { userId } = userOf(req);
  const result = await store.buyGroupbuy(userId, id, req.body.quantity);
  if (!result) return res.status(404).json(fail(4004, '团购商品不存在'));
  res.status(201).json(ok(result));
}));

module.exports = router;
