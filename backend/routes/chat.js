/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/chat.js —— 兼容历史文档的通用聊天接口
 * POST /api/chat、POST /api/zyx_ai_chat
 * 请求体兼容：{ messages }、{ zyx_messages }、{ message } 或 { prompt }
 * 作者：24001011029 赵雨欣
 */
const express = require('express');
const llm = require('../llm');

const router = express.Router();
const DEFAULT_SYSTEM = '你是一个有用的助手。';
const MAX_MESSAGES = 20;
const MAX_CONTENT = 4000;
const MAX_TOTAL = 20000;

const ok = (data, msg = 'ok') => ({ code: 0, msg, data });
const fail = (code, msg) => ({ code, msg, data: null });

/* 把多种请求体统一成 messages 数组 */
function normalizeMessages(body) {
  const raw = body.zyx_messages || body.messages;
  if (Array.isArray(raw)) {
    return raw
      .filter((item) => item && typeof item.content === 'string' && item.content.trim())
      .map((item) => ({
        role: ['system', 'assistant'].includes(item.role) ? item.role : 'user',
        content: String(item.content).trim().slice(0, MAX_CONTENT)
      }))
      .slice(-MAX_MESSAGES);
  }
  const single = body.message || body.prompt;
  if (typeof single === 'string' && single.trim()) {
    return [{ role: 'user', content: single.trim().slice(0, MAX_CONTENT) }];
  }
  return [];
}

async function handleChat(req, res) {
  const messages = normalizeMessages(req.body || {});
  if (!messages.length) {
    return res.status(400).json(fail(4001, 'messages 不能为空，示例：{"messages":[{"role":"user","content":"你好"}]}'));
  }
  const totalChars = messages.reduce((n, m) => n + m.content.length, 0);
  if (totalChars > MAX_TOTAL) {
    return res.status(400).json(fail(4002, `对话总长度超限（${totalChars} > ${MAX_TOTAL} 字符）`));
  }
  if (!messages.some((m) => m.role === 'system')) {
    messages.unshift({ role: 'system', content: DEFAULT_SYSTEM });
  }
  const temperature = Math.min(2, Math.max(0, Number(req.body.temperature ?? 0.7) || 0.7));

  console.log(`[${req.path}] 发送给模型 ${messages.length} 条消息，temperature=${temperature}`);
  messages.forEach((m) => console.log(`  [${m.role}] ${m.content.slice(0, 120)}`));

  try {
    const result = await llm.chat(messages, { temperature });
    res.json(
      ok({
        zyx_reply: result.content,
        zyx_raw: {
          model: process.env.LLM_MODEL || '',
          usage: result.usage || null,
          mock: !!result.mock
        }
      })
    );
  } catch (e) {
    console.error('[api/chat] 调用大模型失败：', e.message);
    res.status(502).json(fail(5002, '调用大模型失败：' + e.message));
  }
}

/* 历史接口名同时保留，方便旧页面与接口文档对照 */
router.post('/chat', handleChat);
router.post('/zyx_ai_chat', handleChat);

module.exports = router;
