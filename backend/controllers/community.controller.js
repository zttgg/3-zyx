/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * controllers/community.controller.js —— 点赞、收藏、关注、评论、私信与视频上传接口
 */

const fs = require('fs');
const path = require('path');
const store = require('../models/community-store');
const { authenticate } = require('../utils/security');


const fail = (code, msg) => ({ code, msg, data: null });

function currentUser(req) {
  // 由 authenticate 中间件保证 req.auth 存在，未登录请求已在路由层返回 401
  return String(req.auth.name || req.auth.userId);
}

function zyxVideoId(req) {
  return String(req.body?.videoId || req.query?.videoId || 'zyx_video01');
}



















/* ---------- 通用 dataUrl 存盘小工具 ---------- */
const uploadDir = path.join(__dirname, '..', '..', 'frontend', 'uploads');
function saveDataUrl(dataUrl, prefix, defaultExt) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:([a-zA-Z0-9]+)\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  const [, mime, extRaw, b64] = match;
  const buffer = Buffer.from(b64, 'base64');
  if (!buffer.length) return null;
  const ext = extRaw || defaultExt;
  const fileName = 'zyx_' + prefix + '_' + Date.now() + '_' + Math.floor(Math.random() * 9000 + 1000) + '.' + ext;
  fs.mkdirSync(uploadDir, { recursive: true });
  fs.writeFileSync(path.join(uploadDir, fileName), buffer);
  return { url: '/uploads/' + fileName, mime, size: buffer.length };
}

/* ---------- 完整发布：视频/图文 + 封面 + 所有表单字段 ---------- */

/* 处理器：getState */
function getState(req, res) {
  const userId = currentUser(req);
  const data = store.getState(zyxVideoId(req), req.query.target || '赵雨欣', userId);
  res.json({ code: 0, msg: 'ok', data });
}

/* 处理器：postLike */
function postLike(req, res) {
  const liked = Boolean(req.body?.liked);
  store.setLike(zyxVideoId(req), currentUser(req), liked);
  res.json({ code: 0, msg: liked ? '已点赞' : '已取消点赞', data: { liked } });
}

/* 处理器：postFavorite */
function postFavorite(req, res) {
  const favorited = Boolean(req.body?.favorited);
  store.setFavorite(zyxVideoId(req), currentUser(req), favorited);
  res.json({ code: 0, msg: favorited ? '已收藏' : '已取消收藏', data: { favorited } });
}

/* 处理器：postFollow */
function postFollow(req, res) {
  const target = String(req.body?.target || '').trim();
  if (!target) return res.status(400).json(fail(4001, '缺少关注对象'));
  const following = Boolean(req.body?.following);
  store.setFollow(target, currentUser(req), following);
  res.json({ code: 0, msg: following ? '已关注' : '已取消关注', data: { target, following } });
}

/* 处理器：postComment */
function postComment(req, res) {
  const content = String(req.body?.content || '').trim();
  if (!content) return res.status(400).json(fail(4001, '评论内容不能为空'));
  const item = store.addComment(zyxVideoId(req), currentUser(req), content);
  res.status(201).json({ code: 0, msg: '评论成功', data: item });
}

/* 处理器：getMessages */
function getMessages(req, res) {
  const me = currentUser(req);
  const withUser = String(req.query.withUser || '').trim();
  if (!withUser) return res.status(400).json(fail(4001, '缺少会话对象'));
  res.json({ code: 0, msg: 'ok', data: store.listMessages(me, withUser) });
}

/* 处理器：postMessages */
function postMessages(req, res) {
  const to = String(req.body?.to || '').trim();
  const content = String(req.body?.content || '').trim();
  if (!to || !content) return res.status(400).json(fail(4001, '缺少接收人或内容'));
  const item = store.sendMessage(currentUser(req), to, content);
  res.status(201).json({ code: 0, msg: '发送成功', data: item });
}

/* 处理器：postUpload */
function postUpload(req, res) {
  const dataUrl = String(req.body?.dataUrl || '');
  const match = dataUrl.match(/^data:video\/[^;]+;base64,(.+)$/);
  if (!match) return res.status(400).json(fail(4001, '请上传有效的视频文件'));
  const buffer = Buffer.from(match[1], 'base64');
  if (!buffer.length || buffer.length > 80 * 1024 * 1024) {
    return res.status(400).json(fail(4001, '视频大小须在 80MB 以内'));
  }
  const original = String(req.body?.fileName || 'zyx_upload.mp4').replace(/[^a-zA-Z0-9._-]/g, '_');
  const fileName = 'zyx_' + Date.now() + '_' + original;
  fs.writeFileSync(path.join(store.uploadDir, fileName), buffer);
  const meta = store.addUpload({
    fileName,
    url: '/uploads/' + fileName,
    title: String(req.body?.title || '未命名作品').slice(0, 80),
    size: buffer.length
  });
  res.status(201).json({ code: 0, msg: '上传成功', data: meta });
}

/* 处理器：getUploads */
function getUploads(req, res) {
  res.json({ code: 0, msg: 'ok', data: store.uploads || [] });
}

/* 处理器：postPublish */
async function postPublish(req, res) {
  try {
    const b = req.body || {};
    const title = String(b.title || '').trim();
    if (!title) return res.status(400).json(fail(4001, '请填写标题'));
    if (title.length > 160) return res.status(400).json(fail(4001, '标题不能超过 160 字'));

    let videoUrl = '';
    if (b.videoDataUrl) {
      const saved = saveDataUrl(b.videoDataUrl, 'video', 'mp4');
      if (!saved) return res.status(400).json(fail(4001, '视频数据无效'));
      if (saved.size > 80 * 1024 * 1024) return res.status(400).json(fail(4001, '视频大小不能超过 80MB'));
      videoUrl = saved.url;
    }

    let coverUrl = '';
    if (b.coverDataUrl) {
      const saved = saveDataUrl(b.coverDataUrl, 'cover', 'png');
      if (saved && saved.size <= 5 * 1024 * 1024) coverUrl = saved.url;
    }

    let imageUrls = [];
    if (Array.isArray(b.imagesDataUrl)) {
      for (const item of b.imagesDataUrl.slice(0, 9)) {
        const saved = saveDataUrl(item, 'img', 'jpg');
        if (saved && saved.size <= 5 * 1024 * 1024) imageUrls.push(saved.url);
      }
    }

    const postType = b.post_type === 'image' ? 'image' : (videoUrl ? 'video' : (imageUrls.length ? 'image' : 'video'));
    const finalCover = coverUrl || (postType === 'image' && imageUrls[0] ? imageUrls[0] : 'images/douyin-cover-sunset.png');

    const payload = {
      title,
      description: String(b.description || '').trim().slice(0, 3000),
      cover: finalCover,
      author_name: String(b.author_name || req.get('x-zyx-user') || '抖音创作者').trim().slice(0, 80),
      category_id: Number(b.category_id) || 1,
      views: 0,
      likes: 0,
      status: b.scope === 'draft' ? 'draft' : 'published',
      tags: Array.isArray(b.tags) ? b.tags : String(b.tags || '').split(/[，,]/).map((x) => x.trim()).filter(Boolean),
      video_url: videoUrl,
      location: String(b.location || '').trim().slice(0, 80),
      post_type: postType,
      images: postType === 'image' ? imageUrls : []
    };

    // 如果同时有 uploads 目录外的 video_url/images（客户端可能直接传了 URL），也要接受
    if (!payload.video_url && b.video_url) payload.video_url = String(b.video_url);
    if (postType === 'image' && !payload.images.length && Array.isArray(b.images)) {
      payload.images = b.images.map((x) => String(x)).filter(Boolean).slice(0, 9);
    }

    const store = require('../content-store');
    const created = await store.createVideo(payload);
    res.status(201).json({ code: 0, msg: '发布成功', data: created });
  } catch (e) {
    console.error('[community/publish]', e.message);
    res.status(500).json(fail(5000, '发布失败：' + e.message));
  }
}

/* 处理器：postForward */
function postForward(req, res) {
  const item = store.addForward(zyxVideoId(req));
  res.json({ code: 0, msg: '已转发', data: item });
}

/* 处理器：getFollowing */
function getFollowing(req, res) {
  res.json({ code: 0, msg: 'ok', data: store.listFollowing(currentUser(req)) });
}

module.exports = { getState, postLike, postFavorite, postFollow, postComment, getMessages, postMessages, postUpload, getUploads, postPublish, postForward, getFollowing };
