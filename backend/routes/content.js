/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/content.js —— 前台作品列表、搜索、详情与分类
 * 作者：24001011029 赵雨欣；时间：2026-12-04
 */
const express = require('express');
const store = require('../content-store');
const router = express.Router();
const ok = (data) => ({ code: 0, msg: 'ok', data });
const fail = (code, msg) => ({ code, msg, data: null });
function paging(query) {
  const page = Math.floor(Number(query.page) || 1);
  const pageSize = Math.floor(Number(query.pageSize || query.size) || 12);
  return { page: Math.max(1, page), pageSize: Math.min(24, Math.max(1, pageSize)) };
}

router.get('/categories', async (req, res) => {
  try { res.json(ok((await store.listCategories({ pageSize: 100 })).list)); }
  catch (e) { res.status(500).json(fail(5000, '读取分类失败：' + e.message)); }
});

router.get('/videos/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json(fail(4001, 'q 搜索词不能为空'));
  try { res.json(ok(await store.listVideos({ ...paging(req.query), q, categoryId: req.query.categoryId, status: 'published' }))); }
  catch (e) { res.status(500).json(fail(5000, '搜索作品失败：' + e.message)); }
});

router.get('/videos', async (req, res) => {
  // 支持 ?status=draft 查草稿；不传则默认只返回已发布（首页用）
  const status = req.query.status === 'all' ? '' : (req.query.status || 'published');
  try { res.json(ok(await store.listVideos({ ...paging(req.query), q: req.query.q, categoryId: req.query.categoryId, status, location: req.query.location }))); }
  catch (e) { res.status(500).json(fail(5000, '读取作品列表失败：' + e.message)); }
});

/* 用户列表：供搜索页与评论 @好友 自动补全 */
router.get('/users', async (req, res) => {
  try { res.json(ok(await store.listUsers({ ...paging(req.query), q: req.query.q }))); }
  catch (e) { res.status(500).json(fail(5000, '读取用户列表失败：' + e.message)); }
});

/* 聚合搜索：视频 / 用户 / 话题 / 音乐 / 商品 / 直播 */
router.get('/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const type = String(req.query.type || 'all').trim();
  if (!q) return res.status(400).json(fail(4001, 'q 搜索词不能为空'));
  try { res.json(ok(await store.searchAll({ q, type, pageSize: req.query.pageSize }))); }
  catch (e) { res.status(500).json(fail(5000, '搜索失败：' + e.message)); }
});

/* 音乐 / 商品 / 直播：独立列表（搜索结果与拍摄页配乐选择使用） */
router.get('/music', async (req, res) => {
  try { res.json(ok(await store.listMusic({ ...paging(req.query), q: req.query.q }))); }
  catch (e) { res.status(500).json(fail(5000, '读取音乐失败：' + e.message)); }
});

router.get('/products', async (req, res) => {
  try { res.json(ok(await store.listProducts({ ...paging(req.query), q: req.query.q }))); }
  catch (e) { res.status(500).json(fail(5000, '读取商品失败：' + e.message)); }
});

router.get('/lives', async (req, res) => {
  try { res.json(ok(await store.listLives({ ...paging(req.query), q: req.query.q }))); }
  catch (e) { res.status(500).json(fail(5000, '读取直播失败：' + e.message)); }
});

router.get('/videos/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json(fail(4001, '作品 ID 无效'));
  try {
    const video = await store.getVideo(id, true);
    if (!video) return res.status(404).json(fail(4004, '作品不存在'));
    res.json(ok(video));
  } catch (e) { res.status(500).json(fail(5000, '读取作品详情失败：' + e.message)); }
});

/* 科技新闻：/api/zyx_news、/api/zyx_news/:id */
router.get('/zyx_news', async (req, res) => {
  try {
    const result = await store.listNews({ page: req.query.page, pageSize: req.query.pageSize || req.query.size });
    console.log(`[api/zyx_news] 返回 ${result.list.length}/${result.total} 条`);
    res.json(ok(result));
  } catch (e) { res.status(500).json(fail(5000, '读取科技新闻失败：' + e.message)); }
});

router.get('/zyx_news/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json(fail(4001, '新闻 ID 无效'));
  try {
    const item = await store.getNews(id);
    if (!item) return res.status(404).json(fail(4004, '新闻不存在'));
    res.json(ok(item));
  } catch (e) { res.status(500).json(fail(5000, '读取新闻详情失败：' + e.message)); }
});

/* 图文列表：/api/zyx_gallery?category=旅行 */
router.get('/zyx_gallery', async (req, res) => {
  try {
    const list = await store.listGallery({ category: req.query.category });
    console.log(`[api/zyx_gallery] 返回 ${list.length} 条`);
    res.json(ok(list));
  } catch (e) { res.status(500).json(fail(5000, '读取图文列表失败：' + e.message)); }
});

module.exports = router;
