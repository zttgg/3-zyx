/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * controllers/ai.controller.js —— AI 能力接口：多轮对话（含流式）与评论结构化分析
 * 所有接口统一返回 { code, msg, data }，code === 0 表示成功
 * 作者：24001011029 赵雨欣
 */

const db = require('../models/db');
const llm = require('../services/llm');
const { analyzeComment } = require('../services/harness');
const { ASSISTANT_SYSTEM, SUMMARY_SYSTEM, SERVICE_SYSTEM, MALL_SERVICE_SYSTEM } = require('../services/prompts');


const MAX_INPUT = 4000;

const ok = (data, msg = 'ok') => ({ code: 0, msg, data });
const fail = (code, msg) => ({ code, msg, data: null });
const estimateTokens = (text) => Math.ceil(String(text || '').length / 1.6);

/**
 * Token 用量与费用估算（指导书选做项）
 * 流式接口拿不到平台返回的 usage 时，按字符估算：中文约 1.6 字/token。
 * 单价从 .env 读取（元 / 千 token），默认 0 表示只统计 token、不估算费用。
 */
function buildUsage(messages, reply) {
  const promptChars = messages.reduce((n, m) => n + String(m.content || '').length, 0);
  const completionChars = String(reply || '').length;
  const promptTokens = Math.ceil(promptChars / 1.6);
  const completionTokens = Math.ceil(completionChars / 1.6);
  const inPrice = Number(process.env.PRICE_INPUT_PER_1K || 0);
  const outPrice = Number(process.env.PRICE_OUTPUT_PER_1K || 0);
  const cost = (promptTokens / 1000) * inPrice + (completionTokens / 1000) * outPrice;
  return {
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
    cost: Number(cost.toFixed(6)),
    currency: 'CNY',
    estimated: true
  };
}

/** 把更早的对话压缩成摘要，写入 sessions.summary */
async function summarizeOld(session, dropped) {
  const plain = dropped
    .map((m) => `${m.role === 'user' ? '用户' : '助手'}：${m.content.slice(0, 120)}`)
    .join('\n');
  const prefix = session.summary ? `已有摘要：${session.summary}\n\n` : '';
  try {
    if (llm.isMock()) {
      return `（模拟摘要）早前 ${dropped.length} 条对话：${plain.replace(/\n/g, ' ').slice(0, 100)}`;
    }
    const res = await llm.chat(
      [
        { role: 'system', content: SUMMARY_SYSTEM },
        { role: 'user', content: prefix + plain }
      ],
      { temperature: 0.3 }
    );
    return res.content.trim().slice(0, 300);
  } catch (e) {
    console.warn('[context] 摘要生成失败，使用截断兜底：', e.message);
    return `${prefix}${plain}`.slice(0, 300);
  }
}

/**
 * 构建请求上下文：system + 历史摘要 + 最近若干条消息（受字符预算约束）
 * @param {number} sessionId 会话 ID
 * @param {string} systemPrompt 业务人设，默认创作助手
 */
async function buildContext(sessionId, systemPrompt = ASSISTANT_SYSTEM) {
  const session = await db.getSession(sessionId);
  const rows = await db.getMessages(sessionId);
  const budget = Number(process.env.MAX_CONTEXT_CHARS || 3000);

  let used = 0;
  const kept = [];
  for (let i = rows.length - 1; i >= 0; i--) {
    const len = String(rows[i].content || '').length;
    if (used + len > budget && kept.length >= 2) break;
    used += len;
    kept.unshift({ role: rows[i].role, content: rows[i].content });
  }

  const dropped = rows.slice(0, rows.length - kept.length);
  if (dropped.length >= 4) {
    const summary = await summarizeOld(session, dropped);
    await db.saveSummary(sessionId, summary);
    session.summary = summary;
  }

  const messages = [{ role: 'system', content: systemPrompt }];
  if (session.summary) {
    messages.push({ role: 'system', content: `【早前对话摘要】${session.summary}` });
  }
  return { messages: messages.concat(kept), session };
}

/**
 * 把前端传来的订单整理成系统提示，只保留白名单字段并截断，
 * 避免把用户可控内容原样拼进提示词。
 */
function buildOrderContext(order) {
  if (!order || typeof order !== 'object') return null;
  const pick = (value, max) => String(value === undefined || value === null ? '' : value).slice(0, max);
  const shop = pick(order.shop, 40);
  const title = pick(order.title, 80);
  if (!shop && !title) return null;
  return `【用户当前选择的订单】店铺：${shop || '未知'}；商品：${title || '未知'}；状态：${pick(order.status, 20) || '未知'}；总价：¥${pick(order.price, 12) || '未知'}；数量：${pick(order.count, 6) || '1'}；快递单号：${pick(order.tracking, 30) || '暂无'}；最新物流：${pick(order.logistics, 80) || '暂无'}。回答物流或售后问题时优先使用以上信息，缺失时不要编造。`;
}

function validateContent(content) {
  if (typeof content !== 'string' || !content.trim()) return 'content 不能为空';
  if (content.length > MAX_INPUT) return `content 超长（上限 ${MAX_INPUT} 字）`;
  return null;
}

/** 非流式对话：POST /api/ai/chat  { sessionId?, content, platform? } */


/** 流式对话：POST /api/ai/chat/stream  { sessionId?, content, platform? } */


/** 评论情感分析（Harness Engineering）：POST /api/ai/analyze  { text, platform? } */


/** 历史分析记录：GET /api/ai/analyses?limit=10 */


/** 可用平台列表：GET /api/ai/platforms */


/** 中华美食街在线客服：POST /api/ai/service  { sessionId?, content, platform? } */


/** 抖音商城官方客服（流式）：POST /api/ai/mall-service/stream  { sessionId?, content, order?, platform? } */

/* 处理器：postChat */
async function postChat(req, res) {
  const { sessionId, content, platform } = req.body || {};
  const err = validateContent(content);
  if (err) return res.json(fail(4001, err));

  try {
    let sid = Number(sessionId) || 0;
    if (sid) {
      const exists = await db.getSession(sid);
      if (!exists) return res.json(fail(4004, '会话不存在'));
    } else {
      const session = await db.createSession(content.trim().slice(0, 16));
      sid = session.id;
    }

    await db.addMessage(sid, 'user', content.trim(), estimateTokens(content));
    const { messages } = await buildContext(sid);
    console.log('[发送给 LLM 的提示词] POST /api/ai/chat');
    console.log('========= 发送给大模型的提示词 =========');
    for (const m of messages) console.log(`[${m.role}] ${m.content}`);
    console.log('=========================================');

    const result = await llm.chat(messages, {
      temperature: Number(process.env.LLM_TEMPERATURE || 0.7),
      platform: platform || 'ark'
    });
    const reply = result.content;
    const usage = buildUsage(messages, reply);
    console.log('[收到的 LLM 信息] model =', llm.getModel(platform || 'ark'), ' content =', reply.slice(0, 800));
    console.log('[Token 用量]', JSON.stringify(usage));
    await db.addMessage(sid, 'assistant', reply, estimateTokens(reply));

    res.json(ok({ sessionId: sid, reply, usage, mock: llm.isMock(), model: llm.getModel(platform || 'ark') }));
  } catch (e) {
    console.error('[api/ai/chat] 失败：', e.message);
    res.json(fail(e.code || 5001, '大模型调用失败：' + e.message));
  }
}

/* 处理器：postChatStream */
async function postChatStream(req, res) {
  const { sessionId, content, platform } = req.body || {};
  const err = validateContent(content);
  if (err) return res.status(200).json(fail(4001, err));

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  const ctrl = new AbortController();
  let closed = false;
  // 监听响应流关闭：只有客户端提前断开（writableEnded 为 false）才中断模型调用
  res.on('close', () => {
    if (!res.writableEnded) {
      closed = true;
      ctrl.abort();
    }
  });

  let sid = Number(sessionId) || 0;
  let full = '';
  try {
    if (sid) {
      const exists = await db.getSession(sid);
      if (!exists) {
        send('error', { code: 4004, msg: '会话不存在' });
        return res.end();
      }
    } else {
      const session = await db.createSession(content.trim().slice(0, 16));
      sid = session.id;
    }

    await db.addMessage(sid, 'user', content.trim(), estimateTokens(content));
    const { messages } = await buildContext(sid);
    console.log('[api/ai/chat/stream] 发送给模型的 messages：');
    console.log('========= 发送给大模型的提示词 =========');
    for (const m of messages) console.log(`[${m.role}] ${m.content}`);
    console.log('=========================================');
    send('meta', { sessionId: sid, mock: llm.isMock(), model: llm.getModel(platform || 'ark') });

    await llm.chatStream(
      messages,
      (delta) => {
        full += delta;
        if (!closed) send('delta', { text: delta });
      },
      {
        signal: ctrl.signal,
        temperature: Number(process.env.LLM_TEMPERATURE || 0.7),
        platform: platform || 'ark'
      }
    );
    console.log('[收到的 LLM 信息] model =', llm.getModel(platform || 'ark'), ' content =', full.slice(0, 800));
    const usage = buildUsage(messages, full);
    console.log('[Token 用量]', JSON.stringify(usage));

    if (full.trim()) await db.addMessage(sid, 'assistant', full, estimateTokens(full));
    if (!closed) send('done', { sessionId: sid, reply: full, usage, mock: llm.isMock() });
  } catch (e) {
    // 用户中断时保留已生成的部分内容，避免历史记录断层
    if (full.trim()) {
      await db
        .addMessage(sid, 'assistant', full, estimateTokens(full))
        .catch(() => {});
    }
    if (!closed) {
      console.error('[api/ai/chat/stream] 失败：', e.message);
      send('error', { code: e.code || 5001, msg: '大模型调用失败：' + e.message });
    }
  } finally {
    if (!res.writableEnded) res.end();
  }
}

/* 处理器：postAnalyze */
async function postAnalyze(req, res) {
  const { text, platform } = req.body || {};
  if (typeof text !== 'string' || !text.trim()) {
    return res.json(fail(4001, 'text 不能为空'));
  }
  if (text.length > 1000) return res.json(fail(4001, 'text 超长（上限 1000 字）'));

  try {
    console.log('[发送给 LLM 的提示词] POST /api/ai/analyze  text =', text.trim());
    const out = await analyzeComment(text.trim(), { platform: platform || 'ark' });
    console.log('[收到的 LLM 信息] attempts =', out.attempts, ' source =', out.source, ' raw =', String(out.raw).slice(0, 500));
    const saved = await db.addAnalysis({
      raw_text: text.trim(),
      sentiment: out.result.sentiment,
      confidence: out.result.confidence,
      aspects: out.result.aspects,
      entities: out.result.entities,
      summary: out.result.summary,
      need_review: out.result.need_review,
      model: llm.getModel(platform || 'ark'),
      latency_ms: out.latency
    });
    res.json(
      ok({
        id: saved.id,
        raw_text: text.trim(),
        analysis: out.result,
        attempts: out.attempts,
        latency_ms: out.latency,
        source: out.source,
        mock: out.mock,
        model: llm.getModel(platform || 'ark'),
        raw_output: out.raw
      })
    );
  } catch (e) {
    console.error('[api/ai/analyze] 失败：', e.message);
    res.json(fail(e.code || 5001, '评论分析失败：' + e.message));
  }
}

/* 处理器：getAnalyses */
async function getAnalyses(req, res) {
  try {
    const limit = Math.min(Number(req.query.limit) || 10, 50);
    res.json(ok(await db.listAnalyses(limit)));
  } catch (e) {
    res.json(fail(5000, '读取分析记录失败：' + e.message));
  }
}

/* 处理器：getPlatforms */
function getPlatforms(req, res) {
  res.json(ok(llm.getAvailablePlatforms()));
}

/* 处理器：postService */
async function postService(req, res) {
  const { sessionId, content, platform } = req.body || {};
  const err = validateContent(content);
  if (err) return res.json(fail(4001, err));

  try {
    let sid = Number(sessionId) || 0;
    if (sid) {
      const exists = await db.getSession(sid);
      if (!exists) return res.json(fail(4004, '会话不存在'));
    } else {
      const session = await db.createSession(content.trim().slice(0, 16));
      sid = session.id;
    }

    await db.addMessage(sid, 'user', content.trim(), estimateTokens(content));

    // 客服人设：覆盖默认 system prompt
    const session = await db.getSession(sid);
    const rows = await db.getMessages(sid);
    const messages = [{ role: 'system', content: SERVICE_SYSTEM }];
    rows.forEach((m) => messages.push({ role: m.role, content: m.content }));

    const result = await llm.chat(messages, {
      temperature: 0.7,
      platform: platform || 'ark'
    });
    const reply = result.content;
    await db.addMessage(sid, 'assistant', reply, estimateTokens(reply));

    res.json(ok({ sessionId: sid, reply, mock: llm.isMock(), model: llm.getModel(platform || 'ark') }));
  } catch (e) {
    console.error('[api/ai/service] 失败：', e.message);
    res.json(fail(e.code || 5001, '客服服务调用失败：' + e.message));
  }
}

/* 处理器：postMallServiceStream */
async function postMallServiceStream(req, res) {
  const { sessionId, content, order, platform } = req.body || {};
  const err = validateContent(content);
  if (err) return res.status(200).json(fail(4001, err));

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  const ctrl = new AbortController();
  let closed = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      closed = true;
      ctrl.abort();
    }
  });

  let sid = Number(sessionId) || 0;
  let full = '';
  try {
    if (sid) {
      const exists = await db.getSession(sid);
      if (!exists) {
        send('error', { code: 4004, msg: '会话不存在' });
        return res.end();
      }
    } else {
      const session = await db.createSession('商城客服：' + content.trim().slice(0, 12));
      sid = session.id;
    }

    await db.addMessage(sid, 'user', content.trim(), estimateTokens(content));
    const { messages } = await buildContext(sid, MALL_SERVICE_SYSTEM);
    const orderContext = buildOrderContext(order);
    if (orderContext) messages.splice(1, 0, { role: 'system', content: orderContext });
    console.log('[api/ai/mall-service/stream] 发送给模型的 messages：');
    console.log('========= 发送给大模型的提示词 =========');
    for (const m of messages) console.log(`[${m.role}] ${m.content}`);
    console.log('=========================================');
    send('meta', { sessionId: sid, mock: llm.isMock(), model: llm.getModel(platform || 'ark') });

    await llm.chatStream(
      messages,
      (delta) => {
        full += delta;
        if (!closed) send('delta', { text: delta });
      },
      {
        signal: ctrl.signal,
        temperature: 0.4,
        platform: platform || 'ark'
      }
    );
    console.log('[收到的 LLM 信息] model =', llm.getModel(platform || 'ark'), ' content =', full.slice(0, 800));
    const usage = buildUsage(messages, full);
    console.log('[Token 用量]', JSON.stringify(usage));

    if (full.trim()) await db.addMessage(sid, 'assistant', full, estimateTokens(full));
    if (!closed) send('done', { sessionId: sid, reply: full, usage, mock: llm.isMock() });
  } catch (e) {
    if (full.trim()) {
      await db
        .addMessage(sid, 'assistant', full, estimateTokens(full))
        .catch(() => {});
    }
    if (!closed) {
      console.error('[api/ai/mall-service/stream] 失败：', e.message);
      send('error', { code: e.code || 5001, msg: '客服服务调用失败：' + e.message });
    }
  } finally {
    if (!res.writableEnded) res.end();
  }
}

module.exports = { postChat, postChatStream, postAnalyze, getAnalyses, getPlatforms, postService, postMallServiceStream };
