/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * security.js —— 密码哈希与签名令牌
 * 作者：24001011029 赵雨欣；时间：2026-12-04
 */
const crypto = require('crypto');
const configuredSecret = String(process.env.AUTH_SECRET || '');
const tokenSecret = configuredSecret.length >= 32 && !configuredSecret.includes('replace-with')
  ? configuredSecret
  : crypto.randomBytes(32).toString('base64url');
if (tokenSecret !== configuredSecret) console.warn('[security] AUTH_SECRET 未配置为至少 32 位随机值，本次启动使用临时随机密钥');

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const digest = crypto.scryptSync(String(password), salt, 64);
  return `scrypt$${salt.toString('base64url')}$${digest.toString('base64url')}`;
}

function verifyPassword(password, stored) {
  try {
    const [scheme, saltText, digestText] = String(stored || '').split('$');
    if (scheme !== 'scrypt' || !saltText || !digestText) return false;
    const salt = Buffer.from(saltText, 'base64url');
    const expected = Buffer.from(digestText, 'base64url');
    const actual = crypto.scryptSync(String(password), salt, expected.length);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch (_) {
    return false;
  }
}

function signToken(user) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    sub: Number(user.id), email: user.email, role: user.role,
    name: user.name, iat: now, exp: now + 12 * 60 * 60
  })).toString('base64url');
  const body = `${header}.${payload}`;
  const signature = crypto.createHmac('sha256', tokenSecret).update(body).digest('base64url');
  return `${body}.${signature}`;
}

function verifyToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const body = `${parts[0]}.${parts[1]}`;
  const expected = crypto.createHmac('sha256', tokenSecret).update(body).digest();
  let received;
  try { received = Buffer.from(parts[2], 'base64url'); } catch (_) { return null; }
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (!payload.sub || !payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch (_) {
    return null;
  }
}

function authenticate(req, res, next) {
  // 使用自定义头，API Key 与会话令牌均不写入前端 Authorization 配置。
  const user = verifyToken(req.get('x-session-token') || '');
  if (!user) return res.status(401).json({ code: 4010, msg: '登录状态无效或已过期', data: null });
  req.auth = { userId: Number(user.sub), email: user.email, role: user.role, name: user.name };
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.auth || req.auth.role !== 'admin') {
    return res.status(403).json({ code: 4030, msg: '需要管理员权限', data: null });
  }
  return next();
}

module.exports = { hashPassword, verifyPassword, signToken, verifyToken, authenticate, requireAdmin };
