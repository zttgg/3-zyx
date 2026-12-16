/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * community-store.js —— 互动、评论、私信与上传作品的文件持久化数据层
 */
const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
const dataFile = path.join(dataDir, 'zyx_community.json');
const uploadDir = path.join(__dirname, '..', '..', 'frontend', 'uploads');

let state = {
  likes: {},
  favorites: {},
  follows: {},
  comments: {},
  messages: [],
  uploads: [],
  forwards: {}
};

function load() {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(uploadDir, { recursive: true });
  if (fs.existsSync(dataFile)) {
    try {
      state = Object.assign(state, JSON.parse(fs.readFileSync(dataFile, 'utf8')));
    } catch (e) {
      console.warn('[community-store] 数据文件损坏，使用空数据：', e.message);
    }
  }
}

function save() {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(state, null, 2), 'utf8');
}

function pairKey(userId, videoId) {
  return String(userId) + '|' + String(videoId);
}

function getState(videoId, target, userId) {
  const vKey = pairKey(userId, videoId);
  const comments = state.comments[videoId] || [];
  return {
    videoId: String(videoId),
    liked: Boolean(state.likes[vKey]),
    favorited: Boolean(state.favorites[vKey]),
    following: Boolean(state.follows[pairKey(userId, target)]),
    likeDelta: Object.keys(state.likes).filter(function (k) { return k.endsWith('|' + videoId); }).length,
    favoriteDelta: Object.keys(state.favorites).filter(function (k) { return k.endsWith('|' + videoId); }).length,
    forwardCount: state.forwards[String(videoId)] || 0,
    comments: comments.slice(-50)
  };
}

function setLike(videoId, userId, liked) {
  const key = pairKey(userId, videoId);
  if (liked) state.likes[key] = true; else delete state.likes[key];
  save();
}

function setFavorite(videoId, userId, favorited) {
  const key = pairKey(userId, videoId);
  if (favorited) state.favorites[key] = true; else delete state.favorites[key];
  save();
}

function setFollow(target, userId, following) {
  const key = pairKey(userId, target);
  if (following) state.follows[key] = true; else delete state.follows[key];
  save();
}

function addComment(videoId, userId, content) {
  const item = {
    id: Date.now(),
    videoId: String(videoId),
    userId: String(userId),
    content: String(content).slice(0, 300),
    createdAt: new Date().toISOString()
  };
  if (!state.comments[videoId]) state.comments[videoId] = [];
  state.comments[videoId].push(item);
  save();
  return item;
}

function sendMessage(from, to, content) {
  const item = {
    id: Date.now(),
    from: String(from),
    to: String(to),
    content: String(content).slice(0, 500),
    createdAt: new Date().toISOString()
  };
  state.messages.push(item);
  save();
  return item;
}

function listMessages(userA, userB) {
  return state.messages.filter(function (m) {
    return (m.from === userA && m.to === userB) || (m.from === userB && m.to === userA);
  }).slice(-100);
}

function addUpload(meta) {
  state.uploads.unshift(Object.assign({ id: Date.now(), createdAt: new Date().toISOString() }, meta));
  state.uploads = state.uploads.slice(0, 50);
  save();
  return state.uploads[0];
}

function addForward(videoId) {
  const key = String(videoId);
  state.forwards[key] = (state.forwards[key] || 0) + 1;
  save();
  return { videoId: key, forwards: state.forwards[key] };
}

function listFollowing(userId) {
  const prefix = String(userId) + '|';
  return Object.keys(state.follows)
    .filter(function (k) { return k.indexOf(prefix) === 0 && state.follows[k]; })
    .map(function (k) { return k.slice(prefix.length); });
}

/* 统计某个作品的收藏 / 评论数量：供作品数据分析接口复用 */
function countFavorites(videoId) {
  const suffix = '|' + String(videoId);
  return Object.keys(state.favorites).filter(function (k) { return k.endsWith(suffix); }).length;
}

function countComments(videoId) {
  const list = state.comments[String(videoId)];
  return Array.isArray(list) ? list.length : 0;
}

module.exports = {
  load, save, getState, setLike, setFavorite, setFollow,
  addComment, sendMessage, listMessages, addUpload, addForward, listFollowing,
  countFavorites, countComments, uploadDir
};
