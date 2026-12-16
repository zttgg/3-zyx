/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * controllers/me.controller.js —— 个人侧：互动消息、群聊、设置、钱包
 * 作者：24001011029 赵雨欣
 */

const store = require('../models/ext-store');
const { verifyToken } = require('../utils/security');

const ok = (data) => ({ code: 0, msg: 'ok', data });
const fail = (code, msg) => ({ code, msg, data: null });

function userOf(req) {
  // 由 authenticate 中间件保证 req.auth 存在，未登录请求已在路由层返回 401
  return { userId: Number(req.auth.userId), name: req.auth.name || '用户', demo: false };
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






/* ---------------- 群聊 ---------------- */






/* ---------------- 设置（含青少年模式） ---------------- */




/* ---------------- 钱包 ---------------- */

/* 处理器：getNotifications */
const getNotifications = wrap(async (req, res) => {
  const { userId, demo } = userOf(req);
  const data = await store.listNotifications(userId, String(req.query.type || 'all'));
  res.json(ok({ ...data, demo }));
});

/* 处理器：patchNotificationsReadAll */
const patchNotificationsReadAll = wrap(async (req, res) => {
  const { userId } = userOf(req);
  res.json(ok(await store.markAllNotificationsRead(userId)));
});

/* 处理器：patchNotificationsByidRead */
const patchNotificationsByidRead = wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, 'id 无效'));
  const { userId } = userOf(req);
  const result = await store.markNotificationRead(userId, id);
  if (!result.updated) return res.status(404).json(fail(4004, '消息不存在'));
  res.json(ok(result));
});

/* 处理器：getGroups */
const getGroups = wrap(async (req, res) => {
  const { userId, demo } = userOf(req);
  res.json(ok({ list: await store.listGroups(userId), demo }));
});

/* 处理器：getGroupsByid */
const getGroupsByid = wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '群 ID 无效'));
  const group = await store.getGroup(id);
  if (!group) return res.status(404).json(fail(4004, '群聊不存在'));
  res.json(ok(group));
});

/* 处理器：postGroupsByidMessages */
const postGroupsByidMessages = wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '群 ID 无效'));
  const content = String(req.body.content || '').trim();
  if (!content) return res.status(400).json(fail(4001, '消息内容不能为空'));
  if (content.length > 400) return res.status(400).json(fail(4002, '消息不能超过 400 个字符'));
  const { userId, name } = userOf(req);
  const result = await store.sendGroupMessage(id, userId, name, content);
  if (!result) return res.status(404).json(fail(4004, '群聊不存在'));
  res.status(201).json(ok(result));
});

/* 处理器：getSettings */
const getSettings = wrap(async (req, res) => {
  const { userId, demo } = userOf(req);
  res.json(ok({ ...(await store.getSettings(userId)), demo }));
});

/* 处理器：patchSettings */
const patchSettings = wrap(async (req, res) => {
  const { userId } = userOf(req);
  res.json(ok(await store.saveSettings(userId, req.body || {})));
});

/* 处理器：getWallet */
const getWallet = wrap(async (req, res) => {
  const { userId, demo } = userOf(req);
  res.json(ok({ ...(await store.getWallet(userId)), demo }));
});

/* 处理器：postWalletRecharge */
const postWalletRecharge = wrap(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!amount || amount <= 0) return res.status(400).json(fail(4001, '充值金额必须大于 0'));
  const { userId } = userOf(req);
  const result = await store.rechargeWallet(userId, amount);
  if (result && result.error) return res.status(400).json(fail(4002, result.error));
  res.json(ok(result));
});

/* 处理器：postWalletWithdraw */
const postWalletWithdraw = wrap(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!amount || amount <= 0) return res.status(400).json(fail(4001, '提现金额必须大于 0'));
  const { userId } = userOf(req);
  const result = await store.withdrawWallet(userId, amount);
  if (result && result.error) return res.status(400).json(fail(4002, result.error));
  res.json(ok(result));
});

module.exports = { getNotifications, patchNotificationsReadAll, patchNotificationsByidRead, getGroups, getGroupsByid, postGroupsByidMessages, getSettings, patchSettings, getWallet, postWalletRecharge, postWalletWithdraw };
