/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/me.js —— 个人侧：互动消息、群聊、设置、钱包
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
  return { userId: payload ? Number(payload.sub) : 1, name: payload ? payload.name : '赵雨欣', demo: !payload };
}
function badId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}
function wrap(handler) {
  return async (req, res) => {
    try { await handler(req, res); }
    catch (e) {
      console.error('[me]', req.method, req.originalUrl, e.message);
      res.status(500).json(fail(5000, '服务异常：' + e.message));
    }
  };
}

/* ---------------- 互动消息中心 ---------------- */
router.get('/notifications', wrap(async (req, res) => {
  const { userId, demo } = userOf(req);
  const data = await store.listNotifications(userId, String(req.query.type || 'all'));
  res.json(ok({ ...data, demo }));
}));

router.patch('/notifications/read-all', wrap(async (req, res) => {
  const { userId } = userOf(req);
  res.json(ok(await store.markAllNotificationsRead(userId)));
}));

router.patch('/notifications/:id/read', wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, 'id 无效'));
  const { userId } = userOf(req);
  const result = await store.markNotificationRead(userId, id);
  if (!result.updated) return res.status(404).json(fail(4004, '消息不存在'));
  res.json(ok(result));
}));

/* ---------------- 群聊 ---------------- */
router.get('/groups', wrap(async (req, res) => {
  const { userId, demo } = userOf(req);
  res.json(ok({ list: await store.listGroups(userId), demo }));
}));

router.get('/groups/:id', wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '群 ID 无效'));
  const group = await store.getGroup(id);
  if (!group) return res.status(404).json(fail(4004, '群聊不存在'));
  res.json(ok(group));
}));

router.post('/groups/:id/messages', wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '群 ID 无效'));
  const content = String(req.body.content || '').trim();
  if (!content) return res.status(400).json(fail(4001, '消息内容不能为空'));
  if (content.length > 400) return res.status(400).json(fail(4002, '消息不能超过 400 个字符'));
  const { userId, name } = userOf(req);
  const result = await store.sendGroupMessage(id, userId, name, content);
  if (!result) return res.status(404).json(fail(4004, '群聊不存在'));
  res.status(201).json(ok(result));
}));

/* ---------------- 设置（含青少年模式） ---------------- */
router.get('/settings', wrap(async (req, res) => {
  const { userId, demo } = userOf(req);
  res.json(ok({ ...(await store.getSettings(userId)), demo }));
}));

router.patch('/settings', wrap(async (req, res) => {
  const { userId } = userOf(req);
  res.json(ok(await store.saveSettings(userId, req.body || {})));
}));

/* ---------------- 钱包 ---------------- */
router.get('/wallet', wrap(async (req, res) => {
  const { userId, demo } = userOf(req);
  res.json(ok({ ...(await store.getWallet(userId)), demo }));
}));

router.post('/wallet/recharge', wrap(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!amount || amount <= 0) return res.status(400).json(fail(4001, '充值金额必须大于 0'));
  const { userId } = userOf(req);
  const result = await store.rechargeWallet(userId, amount);
  if (result && result.error) return res.status(400).json(fail(4002, result.error));
  res.json(ok(result));
}));

router.post('/wallet/withdraw', wrap(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!amount || amount <= 0) return res.status(400).json(fail(4001, '提现金额必须大于 0'));
  const { userId } = userOf(req);
  const result = await store.withdrawWallet(userId, amount);
  if (result && result.error) return res.status(400).json(fail(4002, result.error));
  res.json(ok(result));
}));

module.exports = router;
