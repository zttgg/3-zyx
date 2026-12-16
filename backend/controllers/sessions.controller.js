/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * controllers/sessions.controller.js —— 会话管理：列表 / 新建 / 重命名 / 删除 / 历史消息
 * 作者：24001011029 赵雨欣
 */

const db = require('../models/db');


const ok = (data) => ({ code: 0, msg: 'ok', data });
const fail = (code, msg) => ({ code, msg, data: null });

/** GET /api/sessions */


/** POST /api/sessions { title } */


/** PATCH /api/sessions/:id { title } */


/** DELETE /api/sessions/:id */


/** GET /api/sessions/:id/messages */

/* 处理器：getIndex */
async function getIndex(req, res) {
  try {
    res.json(ok(await db.listSessions()));
  } catch (e) {
    res.json(fail(5000, '读取会话列表失败：' + e.message));
  }
}

/* 处理器：postIndex */
async function postIndex(req, res) {
  try {
    const title = String((req.body || {}).title || '新的对话').trim().slice(0, 30);
    res.json(ok(await db.createSession(title)));
  } catch (e) {
    res.json(fail(5000, '创建会话失败：' + e.message));
  }
}

/* 处理器：patchByid */
async function patchByid(req, res) {
  const id = Number(req.params.id);
  const title = String((req.body || {}).title || '').trim();
  if (!title) return res.json(fail(4001, 'title 不能为空'));
  try {
    const session = await db.getSession(id);
    if (!session) return res.json(fail(4004, '会话不存在'));
    res.json(ok(await db.renameSession(id, title)));
  } catch (e) {
    res.json(fail(5000, '重命名失败：' + e.message));
  }
}

/* 处理器：deleteByid */
async function deleteByid(req, res) {
  const id = Number(req.params.id);
  try {
    const session = await db.getSession(id);
    if (!session) return res.json(fail(4004, '会话不存在'));
    await db.deleteSession(id);
    res.json(ok({ id }));
  } catch (e) {
    res.json(fail(5000, '删除会话失败：' + e.message));
  }
}

/* 处理器：getByidMessages */
async function getByidMessages(req, res) {
  const id = Number(req.params.id);
  try {
    const session = await db.getSession(id);
    if (!session) return res.json(fail(4004, '会话不存在'));
    const rows = await db.getMessages(id);
    res.json(
      ok({
        session,
        messages: rows.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          tokens: Number(m.tokens || 0),
          created_at: m.created_at
        }))
      })
    );
  } catch (e) {
    res.json(fail(5000, '读取历史消息失败：' + e.message));
  }
}

module.exports = { getIndex, postIndex, patchByid, deleteByid, getByidMessages };
