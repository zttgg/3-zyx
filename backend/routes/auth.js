/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * routes/auth.js —— 注册、登录与登录态查询
 * 作者：24001011029 赵雨欣；时间：2026-12-04
 */
const express = require('express');
const store = require('../content-store');
const { hashPassword, verifyPassword, signToken, authenticate } = require('../security');
const router = express.Router();
const fail = (code, msg) => ({ code, msg, data: null });
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', async (req, res) => {
  const name = String((req.body || {}).name || '').trim();
  const email = String((req.body || {}).email || '').trim().toLowerCase();
  const password = String((req.body || {}).password || '');
  if (name.length < 2 || name.length > 30) return res.status(400).json(fail(4001, '昵称长度须为 2–30 个字符'));
  if (!emailPattern.test(email) || email.length > 190) return res.status(400).json(fail(4001, '请输入有效邮箱'));
  if (password.length < 8 || password.length > 72) return res.status(400).json(fail(4001, '密码须为 8–72 个字符'));
  try {
    if (await store.findUserByEmail(email)) return res.status(409).json(fail(4090, '该邮箱已注册'));
    const user = await store.createUser({ name, email, password_hash: hashPassword(password), role: 'user', status: 'active' });
    const token = signToken(user);
    res.status(201).json({ code: 0, msg: '注册成功', data: { token, user: { id: Number(user.id), name: user.name, email: user.email, role: user.role } } });
  } catch (e) {
    console.error('[api/auth/register]', e.message);
    res.status(500).json(fail(5000, '注册失败：' + e.message));
  }
});

router.post('/login', async (req, res) => {
  const email = String((req.body || {}).email || '').trim().toLowerCase();
  const password = String((req.body || {}).password || '');
  if (!emailPattern.test(email) || !password) return res.status(400).json(fail(4001, '邮箱或密码格式不正确'));
  try {
    const user = await store.findUserByEmail(email);
    if (!user || user.status !== 'active' || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json(fail(4011, '邮箱或密码错误'));
    }
    const token = signToken(user);
    res.json({ code: 0, msg: 'ok', data: { token, user: { id: Number(user.id), name: user.name, email: user.email, role: user.role } } });
  } catch (e) {
    console.error('[api/auth/login]', e.message);
    res.status(500).json(fail(5000, '登录失败：' + e.message));
  }
});

router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await store.getUser(req.auth.userId);
    if (!user || user.status !== 'active') return res.status(401).json(fail(4010, '账号不可用'));
    res.json({ code: 0, msg: 'ok', data: { id: Number(user.id), name: user.name, email: user.email, role: user.role, avatar: user.avatar } });
  } catch (e) { res.status(500).json(fail(5000, '读取账号失败：' + e.message)); }
});

module.exports = router;
