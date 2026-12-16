/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * sqlite.js —— Node 24 内置 SQLite 适配器
 * 作用：用 node:sqlite 模拟 mysql2/promise 的 pool.query 接口，供 db.js 与 content-store.js 复用
 * 说明：MySQL 不可用时自动启用，属于实验指导书「路径 A：Node.js + SQLite」
 * 作者：24001011029 赵雨欣；时间：2026-12-07
 */
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

let db = null;
let file = '';

/* 将 MySQL 建表语句翻译为 SQLite 可执行语句 */
function translate(sql) {
  let s = String(sql).replace(/`/g, '');
  s = s.replace(/ENGINE\s*=\s*InnoDB/gi, '');
  s = s.replace(/DEFAULT\s+CHARSET\s*=\s*\w+/gi, '');
  s = s.replace(/BIGINT\s+UNSIGNED\s+(?:NOT\s+NULL\s+)?AUTO_INCREMENT\s+PRIMARY\s+KEY/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT');
  s = s.replace(/BIGINT\s+UNSIGNED/gi, 'INTEGER');
  s = s.replace(/INT\s+UNSIGNED/gi, 'INTEGER');
  s = s.replace(/ENUM\s*\([^)]*\)/gi, 'TEXT');
  s = s.replace(/\bJSON\b/gi, 'TEXT');
  s = s.replace(/TINYINT\s*\(\s*1\s*\)/gi, 'INTEGER');
  s = s.replace(/DECIMAL\s*\(\s*\d+\s*,\s*\d+\s*\)/gi, 'REAL');
  s = s.replace(/\bNOW\s*\(\s*\)/gi, "datetime('now','localtime')");
  s = s.replace(/ON\s+UPDATE\s+CURRENT_TIMESTAMP/gi, '');
  s = s.replace(/,\s*KEY\s+\w+\s*\([^)]*\)/gi, '');
  s = s.replace(/,\s*\)/g, ')');
  return s.replace(/\s+/g, ' ').trim();
}

function normalize(params) {
  return (params || []).map((value) => {
    if (value === undefined) return null;
    if (typeof value === 'boolean') return value ? 1 : 0;
    return value;
  });
}

function init(filePath) {
  if (db) return;
  file = filePath || path.join(__dirname, '..', 'data', 'douyin.db');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA journal_mode = WAL');
}

/* 兼容 mysql2：SELECT 返回 [rows]，写操作返回 [{ insertId, affectedRows }] */
async function query(sql, params = []) {
  if (!db) init();
  const text = translate(sql);
  if (/^(SELECT|PRAGMA|WITH)\b/i.test(text)) {
    return [db.prepare(text).all(...normalize(params))];
  }
  const info = db.prepare(text).run(...normalize(params));
  return [{ insertId: Number(info.lastInsertRowid), affectedRows: Number(info.changes) }];
}

module.exports = { init, query, get file() { return file; } };
