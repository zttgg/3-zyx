/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * controllers/creator.controller.js —— 创作侧：自动字幕、模板跟拍、作品数据分析
 * 作者：24001011029 赵雨欣
 */

const store = require('../models/ext-store');

const ok = (data) => ({ code: 0, msg: 'ok', data });
const fail = (code, msg) => ({ code, msg, data: null });

function badId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}
function wrap(handler) {
  return async (req, res) => {
    try { await handler(req, res); }
    catch (e) {
      console.error('[creator]', req.method, req.originalUrl, e.message);
      res.status(500).json(fail(5000, '服务异常：' + e.message));
    }
  };
}

/* ---------------- 自动字幕 ---------------- */




/* ---------------- 模板跟拍 ---------------- */




/* ---------------- 作品数据分析 ---------------- */

/* 处理器：getSubtitlesByvideoId */
const getSubtitlesByvideoId = wrap(async (req, res) => {
  const videoId = badId(req.params.videoId);
  if (!videoId) return res.status(400).json(fail(4001, 'videoId 无效'));
  const data = await store.listSubtitle(videoId);
  if (!data) return res.status(404).json(fail(4004, '该作品还没有生成字幕'));
  res.json(ok(data));
});

/* 处理器：postSubtitlesByvideoId */
const postSubtitlesByvideoId = wrap(async (req, res) => {
  const videoId = badId(req.params.videoId);
  if (!videoId) return res.status(400).json(fail(4001, 'videoId 无效'));
  const segments = Array.isArray(req.body.segments) ? req.body.segments : [];
  if (!segments.length) return res.status(400).json(fail(4001, 'segments 不能为空'));
  const clean = segments
    .filter((s) => s && typeof s.text === 'string' && s.text.trim())
    .map((s) => ({ start: Number(s.start) || 0, end: Number(s.end) || 0, text: String(s.text).slice(0, 120) }))
    .slice(0, 200);
  if (!clean.length) return res.status(400).json(fail(4001, '没有有效的字幕片段'));
  const source = req.body.source === 'manual' ? 'manual' : 'asr';
  const result = await store.saveSubtitle(videoId, clean, source);
  res.status(result.updated ? 200 : 201).json(ok(result));
});

/* 处理器：getTemplates */
const getTemplates = wrap(async (req, res) => {
  res.json(ok({
    list: await store.listTemplates({
      q: String(req.query.q || '').trim(),
      category: String(req.query.category || '').trim()
    })
  }));
});

/* 处理器：postTemplatesByidUse */
const postTemplatesByidUse = wrap(async (req, res) => {
  const id = badId(req.params.id);
  if (!id) return res.status(400).json(fail(4001, '模板 ID 无效'));
  const result = await store.useTemplate(id);
  if (!result) return res.status(404).json(fail(4004, '模板不存在'));
  res.json(ok(result));
});

/* 处理器：getWorksStats */
const getWorksStats = wrap(async (req, res) => {
  const author = String(req.query.author || '赵雨欣').trim();
  res.json(ok(await store.workStats(author)));
});

module.exports = { getSubtitlesByvideoId, postSubtitlesByvideoId, getTemplates, postTemplatesByidUse, getWorksStats };
