/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/community.js —— 点赞、收藏、关注、评论、私信与视频上传接口
 */
const express = require('express');
const fs = require('fs');
const path = require('path');
const store = require('../community-store');
const { verifyToken } = require('../security');

const router = express.Router();
const fail = (code, msg) => ({ code, msg, data: null });

function currentUser(req) {
  const payload = verifyToken(req.get('x-session-token') || '');
  if (payload) return String(payload.sub);
  return String(req.get('x-zyx-user') || req.body?.userId || req.query?.userId || 'zyx_guest');
}

function zyxVideoId(req) {
  return String(req.body?.videoId || req.query?.videoId || 'zyx_video01');
}

router.get('/state', (req, res) => {
  const userId = currentUser(req);
  const data = store.getState(zyxVideoId(req), req.query.target || '赵雨欣', userId);
  res.json({ code: 0, msg: 'ok', data });
});

router.post('/like', (req, res) => {
  const liked = Boolean(req.body?.liked);
  store.setLike(zyxVideoId(req), currentUser(req), liked);
  res.json({ code: 0, msg: liked ? '已点赞' : '已取消点赞', data: { liked } });
});

router.post('/favorite', (req, res) => {
  const favorited = Boolean(req.body?.favorited);
  store.setFavorite(zyxVideoId(req), currentUser(req), favorited);
  res.json({ code: 0, msg: favorited ? '已收藏' : '已取消收藏', data: { favorited } });
});

router.post('/follow', (req, res) => {
  const target = String(req.body?.target || '').trim();
  if (!target) return res.status(400).json(fail(4001, '缺少关注对象'));
  const following = Boolean(req.body?.following);
  store.setFollow(target, currentUser(req), following);
  res.json({ code: 0, msg: following ? '已关注' : '已取消关注', data: { target, following } });
});

router.post('/comment', (req, res) => {
  const content = String(req.body?.content || '').trim();
  if (!content) return res.status(400).json(fail(4001, '评论内容不能为空'));
  const item = store.addComment(zyxVideoId(req), currentUser(req), content);
  res.status(201).json({ code: 0, msg: '评论成功', data: item });
});

router.get('/messages', (req, res) => {
  const me = currentUser(req);
  const withUser = String(req.query.withUser || '').trim();
  if (!withUser) return res.status(400).json(fail(4001, '缺少会话对象'));
  res.json({ code: 0, msg: 'ok', data: store.listMessages(me, withUser) });
});

router.post('/messages', (req, res) => {
  const to = String(req.body?.to || '').trim();
  const content = String(req.body?.content || '').trim();
  if (!to || !content) return res.status(400).json(fail(4001, '缺少接收人或内容'));
  const item = store.sendMessage(currentUser(req), to, content);
  res.status(201).json({ code: 0, msg: '发送成功', data: item });
});

router.post('/upload', (req, res) => {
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
});

router.get('/uploads', (req, res) => {
  res.json({ code: 0, msg: 'ok', data: store.uploads || [] });
});

router.post('/forward', (req, res) => {
  const item = store.addForward(zyxVideoId(req));
  res.json({ code: 0, msg: '已转发', data: item });
});

router.get('/following', (req, res) => {
  res.json({ code: 0, msg: 'ok', data: store.listFollowing(currentUser(req)) });
});

module.exports = router;
