/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * controllers/live.controller.js —— 直播间：房间详情、弹幕、礼物与打赏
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
      console.error('[live]', req.method, req.originalUrl, e.message);
      res.status(500).json(fail(5000, '服务异常：' + e.message));
    }
  };
}

/* 礼物列表 */


/* 直播间详情（含近 10 条送礼记录） */


/* 弹幕 / 互动消息 */




/* 送礼物：扣减钱包余额、写送礼记录与流水 */

/* 处理器：getGifts */
const getGifts = wrap(async (req, res) => {
  res.json(ok({ list: await store.listGifts() }));
});

/* 处理器：getRoomsByid */
const getRoomsByid = wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '直播间 ID 无效'));
  const room = await store.getLive(id);
  if (!room) return res.status(404).json(fail(4004, '直播间不存在或已结束'));
  res.json(ok(room));
});

/* 处理器：getRoomsByidMessages */
const getRoomsByidMessages = wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '直播间 ID 无效'));
  res.json(ok({ list: await store.listLiveMessages(id) }));
});

/* 处理器：postRoomsByidMessages */
const postRoomsByidMessages = wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '直播间 ID 无效'));
  const content = String(req.body.content || '').trim();
  if (!content) return res.status(400).json(fail(4001, '弹幕内容不能为空'));
  if (content.length > 80) return res.status(400).json(fail(4002, '弹幕不能超过 80 个字符'));
  const { userId, name } = userOf(req);
  const result = await store.addLiveMessage(id, userId, name, content, 'chat');
  res.status(201).json(ok(result));
});

/* 处理器：postRoomsByidGifts */
const postRoomsByidGifts = wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '直播间 ID 无效'));
  const giftId = badId(req.body.giftId);
  if (!giftId) return res.status(400).json(fail(4001, 'giftId 无效'));
  const { userId } = userOf(req);
  const result = await store.sendGift(userId, id, giftId, req.body.count);
  if (result && result.error) return res.status(400).json(fail(4002, result.error));
  res.status(201).json(ok(result));
});

module.exports = { getGifts, getRoomsByid, getRoomsByidMessages, postRoomsByidMessages, postRoomsByidGifts };
