/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * db.js —— 数据持久化层（支持 Supabase / MySQL / 内存降级）
 * 优先级：Supabase → MySQL → 内存
 * 作者：24001011029 赵雨欣
 */
const path = require('path');
const mysql = require('mysql2/promise');
const supabase = require('./supabase');
const sqlite = require('./sqlite');

const mysqlCfg = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'douyin_llm'
};

let pool = null;
let mode = 'memory'; // supabase | mysql | sqlite | memory

/* ---------------- 内存降级存储 ---------------- */
const memory = {
  sessions: [],
  messages: [],
  analyses: [],
  seq: { session: 0, message: 0, analysis: 0 }
};

function memoryApi() {
  const now = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
  return {
    createSession(title = '新的对话') {
      const row = { id: ++memory.seq.session, title, summary: null, created_at: now(), updated_at: now() };
      memory.sessions.unshift(row);
      return row;
    },
    listSessions() {
      return memory.sessions.map((s) => {
        const msgs = memory.messages.filter((m) => m.session_id === s.id);
        return {
          ...s,
          message_count: msgs.length,
          token_total: msgs.reduce((n, m) => n + Number(m.tokens || 0), 0)
        };
      });
    },
    getSession(id) {
      return memory.sessions.find((s) => s.id === Number(id)) || null;
    },
    renameSession(id, title) {
      const s = this.getSession(id);
      if (s) { s.title = title; s.updated_at = now(); }
      return s;
    },
    deleteSession(id) {
      memory.sessions = memory.sessions.filter((s) => s.id !== Number(id));
      memory.messages = memory.messages.filter((m) => m.session_id !== Number(id));
    },
    getMessages(sessionId) {
      return memory.messages.filter((m) => m.session_id === Number(sessionId));
    },
    addMessage(sessionId, role, content, tokens = 0) {
      const row = { id: ++memory.seq.message, session_id: Number(sessionId), role, content, tokens, created_at: now() };
      memory.messages.push(row);
      const s = this.getSession(sessionId);
      if (s) s.updated_at = now();
      return row;
    },
    saveSummary(sessionId, summary) {
      const s = this.getSession(sessionId);
      if (s) s.summary = summary;
    },
    addAnalysis(a) {
      const row = { id: ++memory.seq.analysis, created_at: now(), ...a };
      memory.analyses.unshift(row);
      return row;
    },
    listAnalyses(limit = 10) {
      return memory.analyses.slice(0, limit);
    }
  };
}

const mem = memoryApi();

/* ---------------- 初始化 ---------------- */
async function init() {
  // 1. 优先尝试 Supabase
  if (supabase.isEnabled()) {
    try {
      // 测试连接：查一下 sessions 表
      await supabase.select('zyx_sessions', { limit: 1 });
      mode = 'supabase';
      console.log('[db] Supabase 已连接：' + process.env.SUPABASE_URL);
      return;
    } catch (e) {
      console.warn('[db] Supabase 连接失败，尝试 MySQL：', e.message);
    }
  }

  // 2. 尝试 MySQL
  try {
    const base = {
      host: mysqlCfg.host,
      port: mysqlCfg.port,
      user: mysqlCfg.user,
      password: mysqlCfg.password,
      charset: 'utf8mb4'
    };
    const root = await mysql.createConnection(base);
    await root.query(`CREATE DATABASE IF NOT EXISTS \`${mysqlCfg.database}\` DEFAULT CHARACTER SET utf8mb4`);
    await root.end();

    pool = mysql.createPool({
      ...base,
      database: mysqlCfg.database,
      waitForConnections: true,
      connectionLimit: 10,
      timezone: '+08:00'
    });

    await createAiTables();
    await seedAiDemo();

    mode = 'mysql';
    console.log(`[db] MySQL 已连接：${mysqlCfg.host}:${mysqlCfg.port}/${mysqlCfg.database}`);
  } catch (e) {
    console.warn('[db] MySQL 连接失败，尝试 SQLite：', e.message);
    try {
      sqlite.init(process.env.SQLITE_FILE || path.join(__dirname, 'data', 'douyin.db'));
      pool = sqlite;
      await createAiTables();
      await seedAiDemo();
      mode = 'sqlite';
      console.log(`[db] SQLite 已连接：${sqlite.file}`);
    } catch (e2) {
      mode = 'memory';
      console.warn('[db] SQLite 初始化失败，降级为内存存储：', e2.message);
    }
  }
}

/* 建表语句同时供 MySQL 与 SQLite 使用（sqlite.js 负责语法翻译） */
async function createAiTables() {
  await pool.query(`CREATE TABLE IF NOT EXISTS zyx_sessions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL DEFAULT '新的对话',
    summary TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await pool.query(`CREATE TABLE IF NOT EXISTS zyx_messages (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    session_id BIGINT UNSIGNED NOT NULL,
    role ENUM('system','user','assistant') NOT NULL,
    content MEDIUMTEXT NOT NULL,
    tokens INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_session (session_id, id),
    CONSTRAINT fk_messages_session FOREIGN KEY (session_id) REFERENCES zyx_sessions(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await pool.query(`CREATE TABLE IF NOT EXISTS zyx_comment_analyses (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    raw_text VARCHAR(1000) NOT NULL,
    sentiment ENUM('positive','neutral','negative') NOT NULL,
    confidence DECIMAL(4,3) NOT NULL,
    aspects JSON NOT NULL,
    entities JSON NOT NULL,
    summary VARCHAR(255) NOT NULL,
    need_review TINYINT(1) NOT NULL DEFAULT 0,
    model VARCHAR(80) NOT NULL DEFAULT '',
    latency_ms INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
}

/* 首次建表后写入演示数据：会话 8 条、消息 16 条、评论分析 8 条 */
async function seedAiDemo() {
  const [[sessionCount]] = await pool.query('SELECT COUNT(*) AS total FROM zyx_sessions');
  if (!Number(sessionCount.total)) {
    const sessions = [
      [1, '大连秋天海边日落标题', null, '2026-12-01 09:12:00', '2026-12-01 09:15:00'],
      [2, '探店口播脚本', '用户目标：30 秒探店口播；受众：同城大学生。', '2026-12-01 14:20:00', '2026-12-01 14:28:00'],
      [3, '评论区舆情归纳', null, '2026-12-02 10:05:00', '2026-12-02 10:09:00'],
      [4, '校园 vlog 开头怎么拍', null, '2026-12-03 08:40:00', '2026-12-03 08:45:00'],
      [5, '直播带货话术优化', '用户目标：提升直播间停留时长与转化率。', '2026-12-03 19:10:00', '2026-12-03 19:20:00'],
      [6, '健身账号选题规划', null, '2026-12-04 07:30:00', '2026-12-04 07:36:00'],
      [7, '猫咪视频配文', null, '2026-12-05 21:02:00', '2026-12-05 21:06:00'],
      [8, '期末复习时间表', null, '2026-12-06 16:15:00', '2026-12-06 16:22:00']
    ];
    for (const row of sessions) {
      await pool.query(
        'INSERT INTO zyx_sessions (id, title, summary, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        row
      );
    }

    const messages = [
      [1, 'user', '帮我给一条「大连秋天海边日落」的短视频起 3 条爆款标题。', 30, '2026-12-01 09:12:00'],
      [1, 'assistant', '## 3 条备选标题\n1. 大连秋天的海，落日是免费滤镜\n2. 本地人才知道的日落机位，人少出片\n3. 秋天的海风有点凉，落日很烫', 96, '2026-12-01 09:12:40'],
      [1, 'user', '第 2 条再短一点，最好 12 个字以内。', 18, '2026-12-01 09:14:00'],
      [2, 'user', '写一条 30 秒的探店短视频口播脚本，店是学校门口新开的麻辣烫。', 33, '2026-12-01 14:20:00'],
      [2, 'assistant', '【钩子】0-3 秒：镜头怼向冒热气的锅，「校门口这家麻辣烫，我连吃三天」\n【正文】4-20 秒：菜品特写 + 自选称重过程\n【结尾】21-30 秒：「地址我扔评论区了，饭点咱能早去就早去」', 88, '2026-12-01 14:21:10'],
      [3, 'user', '评论区有人说「包装压烂了，客服还不回复」，帮我归纳问题并给改进建议。', 40, '2026-12-02 10:05:00'],
      [3, 'assistant', '## 差评维度\n1. 包装：外包装受压变形\n2. 客服：已读不回，响应慢\n## 改进建议\n- 增加气泡柱或加厚纸箱\n- 设置 2 小时首响机制', 72, '2026-12-02 10:06:10'],
      [4, 'user', '校园 vlog 开头 3 秒怎么抓人？', 15, '2026-12-03 08:40:00'],
      [4, 'assistant', '先用最有反差的画面：清晨空教室 + 一句「今天要在 8 点前拍完一支 vlog」，再补环境声。', 48, '2026-12-03 08:41:20'],
      [5, 'user', '直播间留人话术能不能给个三段式？', 18, '2026-12-03 19:10:00'],
      [5, 'assistant', '【停留】「刚进来的先别走，下一波福利 60 秒后上」\n【信任】展示质检与实拍\n【行动】「想要同款的打 1，我按顺序报库存」', 66, '2026-12-03 19:12:30'],
      [6, 'user', '新手健身账号一周发几条比较合适？', 17, '2026-12-04 07:30:00'],
      [6, 'assistant', '建议每周 3-4 条：1 条动作教学、1 条误区纠正、1 条跟练、1 条日常记录，先保证稳定更新。', 58, '2026-12-04 07:32:00'],
      [7, 'user', '猫咪第一次见自动逗猫玩具，配一句文案。', 20, '2026-12-05 21:02:00'],
      [7, 'assistant', '「它观察了五分钟，最后把玩具当成了新朋友。」配合近景和尾巴特写更自然。', 42, '2026-12-05 21:03:10'],
      [8, 'user', '期末周复习时间表怎么排更不容易崩？', 18, '2026-12-06 16:15:00'],
      [8, 'assistant', '把一天拆成 3 个 90 分钟区块，先做最重要的一项；每块之间留 20 分钟走动，晚上只复盘不学新内容。', 62, '2026-12-06 16:17:00']
    ];
    for (const row of messages) {
      await pool.query(
        'INSERT INTO zyx_messages (session_id, role, content, tokens, created_at) VALUES (?, ?, ?, ?, ?)',
        row
      );
    }
  }

  const [[analysisCount]] = await pool.query('SELECT COUNT(*) AS total FROM zyx_comment_analyses');
  if (!Number(analysisCount.total)) {
    const analyses = [
      ['物流太慢了，等了六天才到，不过衣服质量是真的好，版型也显瘦。', 'neutral', 0.72, '["物流","质量","版型"]', '[]', '物流慢但衣服质量与版型满意', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1840, '2026-12-01 09:30:00'],
      ['笑死，这就是你们说的次日达？包装都压烂了，客服还一直已读不回。', 'negative', 0.88, '["物流","包装","客服"]', '[]', '物流与包装差，客服不回复', 0, 'deepseek-ai/DeepSeek-V4-Flash', 2110, '2026-12-01 09:31:00'],
      ['姐妹们这个粉底真的可以，上脸通透不假白，已经回购第二瓶了。', 'positive', 0.91, '["妆效","质量"]', '[{"name":"粉底","type":"product"}]', '粉底妆效自然，已回购', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1760, '2026-12-01 09:32:00'],
      ['直播间说的赠品呢？收到货只有主体，客服说活动结束了，有点失望。', 'negative', 0.84, '["客服","活动","包装"]', '[{"name":"直播间","type":"place"}]', '赠品未发，活动解释令人失望', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1980, '2026-12-01 09:33:00'],
      ['这家店在大连高新园区，味道一般，但环境干净，适合带家里人。', 'neutral', 0.66, '["口味","环境"]', '[{"name":"大连高新园区","type":"place"}]', '口味一般但环境干净适合家庭', 0, 'deepseek-ai/DeepSeek-V4-Flash', 2050, '2026-12-01 15:10:00'],
      ['呵呵，真好，买完第二天就降价三十，客服说不能补差价。', 'negative', 0.52, '["价格","客服"]', '[]', '怀疑反讽：降价不补差价', 1, 'deepseek-ai/DeepSeek-V4-Flash', 2240, '2026-12-01 15:12:00'],
      ['画面太治愈了，海边日落这段我来回看了五遍。', 'positive', 0.93, '["画质","内容"]', '[]', '画面治愈，重复观看', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1680, '2026-12-02 10:20:00'],
      ['求同款链接！！已经蹲了两天直播了，今天终于抢到。', 'positive', 0.86, '["直播","商品"]', '[{"name":"直播间","type":"place"}]', '蹲直播两天成功抢到商品', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1710, '2026-12-02 10:22:00']
    ];
    for (const row of analyses) {
      await pool.query(
        `INSERT INTO zyx_comment_analyses
           (raw_text, sentiment, confidence, aspects, entities, summary, need_review, model, latency_ms, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        row
      );
    }
    console.log('[db] 已写入演示数据：会话 8 条、消息 16 条、评论分析 8 条');
  }
}

const isSupabase = () => mode === 'supabase';
const isDb = () => mode === 'mysql' || mode === 'sqlite' || mode === 'supabase';

/* ---------------- 会话 ---------------- */
async function createSession(title) {
  if (isSupabase()) {
    const t = (title || '新的对话').slice(0, 100);
    const rows = await supabase.insert('zyx_sessions', { title: t });
    return rows[0];
  }
  if (isDb()) {
    const t = (title || '新的对话').slice(0, 100);
    const [r] = await pool.query('INSERT INTO zyx_sessions (title) VALUES (?)', [t]);
    return { id: r.insertId, title: t, summary: null };
  }
  return mem.createSession(title);
}

async function listSessions() {
  if (isSupabase()) {
    return supabase.select('zyx_sessions', { order: 'updated_at.desc', limit: 50 });
  }
  if (isDb()) {
    const [rows] = await pool.query(
      `SELECT s.id, s.title, s.summary, s.created_at, s.updated_at,
              (SELECT COUNT(*) FROM zyx_messages m WHERE m.session_id = s.id) AS message_count,
              (SELECT COALESCE(SUM(m.tokens), 0) FROM zyx_messages m WHERE m.session_id = s.id) AS token_total
         FROM zyx_sessions s ORDER BY s.updated_at DESC LIMIT 50`
    );
    return rows;
  }
  return mem.listSessions();
}

async function getSession(id) {
  if (isSupabase()) {
    const rows = await supabase.select('zyx_sessions', { filters: { id: `eq.${id}` } });
    return rows[0] || null;
  }
  if (isDb()) {
    const [rows] = await pool.query('SELECT * FROM zyx_sessions WHERE id = ?', [id]);
    return rows[0] || null;
  }
  return mem.getSession(id);
}

async function renameSession(id, title) {
  if (isSupabase()) {
    await supabase.update('zyx_sessions', id, { title: title.slice(0, 100) });
    return getSession(id);
  }
  if (isDb()) {
    await pool.query('UPDATE zyx_sessions SET title = ? WHERE id = ?', [title.slice(0, 100), id]);
    return getSession(id);
  }
  return mem.renameSession(id, title);
}

async function deleteSession(id) {
  if (isSupabase()) {
    await supabase.remove('zyx_messages', `session_id=eq.${id}`);
    await supabase.remove('zyx_sessions', id);
    return;
  }
  if (isDb()) {
    await pool.query('DELETE FROM zyx_sessions WHERE id = ?', [id]);
    return;
  }
  return mem.deleteSession(id);
}

/* ---------------- 消息 ---------------- */
async function getMessages(sessionId) {
  if (isSupabase()) {
    return supabase.select('zyx_messages', { filters: { session_id: `eq.${sessionId}` }, order: 'id.asc' });
  }
  if (isDb()) {
    const [rows] = await pool.query(
      'SELECT id, role, content, tokens, created_at FROM zyx_messages WHERE session_id = ? ORDER BY id ASC',
      [sessionId]
    );
    return rows;
  }
  return mem.getMessages(sessionId);
}

async function addMessage(sessionId, role, content, tokens = 0) {
  if (isSupabase()) {
    const rows = await supabase.insert('zyx_messages', { session_id: sessionId, role, content, tokens });
    await supabase.update('zyx_sessions', sessionId, { updated_at: new Date().toISOString() });
    return rows[0];
  }
  if (isDb()) {
    const [r] = await pool.query(
      'INSERT INTO zyx_messages (session_id, role, content, tokens) VALUES (?, ?, ?, ?)',
      [sessionId, role, content, tokens]
    );
    await pool.query('UPDATE zyx_sessions SET updated_at = NOW() WHERE id = ?', [sessionId]);
    return { id: r.insertId, session_id: sessionId, role, content, tokens };
  }
  return mem.addMessage(sessionId, role, content, tokens);
}

async function saveSummary(sessionId, summary) {
  if (isSupabase()) {
    await supabase.update('zyx_sessions', sessionId, { summary });
    return;
  }
  if (isDb()) {
    await pool.query('UPDATE zyx_sessions SET summary = ? WHERE id = ?', [summary, sessionId]);
    return;
  }
  return mem.saveSummary(sessionId, summary);
}

/* ---------------- 评论分析记录 ---------------- */
async function addAnalysis(a) {
  if (isSupabase()) {
    const rows = await supabase.insert('zyx_comment_analyses', {
      raw_text: a.raw_text.slice(0, 1000),
      sentiment: a.sentiment,
      confidence: a.confidence,
      aspects: a.aspects,
      entities: a.entities,
      summary: a.summary.slice(0, 255),
      need_review: a.need_review ? 1 : 0,
      model: a.model || '',
      latency_ms: a.latency_ms || 0
    });
    return rows[0];
  }
  if (isDb()) {
    const [r] = await pool.query(
      `INSERT INTO zyx_comment_analyses
         (raw_text, sentiment, confidence, aspects, entities, summary, need_review, model, latency_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        a.raw_text.slice(0, 1000),
        a.sentiment,
        a.confidence,
        JSON.stringify(a.aspects),
        JSON.stringify(a.entities),
        a.summary.slice(0, 255),
        a.need_review ? 1 : 0,
        a.model || '',
        a.latency_ms || 0
      ]
    );
    return { id: r.insertId, ...a };
  }
  return mem.addAnalysis(a);
}

async function listAnalyses(limit = 10) {
  if (isSupabase()) {
    return supabase.select('zyx_comment_analyses', { order: 'id.desc', limit });
  }
  if (isDb()) {
    const [rows] = await pool.query(
      `SELECT id, raw_text, sentiment, confidence, aspects, entities, summary,
              need_review, model, latency_ms, created_at
         FROM zyx_comment_analyses ORDER BY id DESC LIMIT ?`,
      [Number(limit)]
    );
    return rows.map((r) => ({
      id: r.id,
      raw_text: r.raw_text,
      sentiment: r.sentiment,
      confidence: Number(r.confidence),
      aspects: typeof r.aspects === 'string' ? JSON.parse(r.aspects) : r.aspects,
      entities: typeof r.entities === 'string' ? JSON.parse(r.entities) : r.entities,
      summary: r.summary,
      need_review: !!r.need_review,
      model: r.model,
      latency_ms: r.latency_ms,
      created_at: r.created_at
    }));
  }
  return mem.listAnalyses(limit);
}

/* 供扩展数据层复用同一连接池：MySQL / SQLite 均可 */
async function query(sql, params = []) {
  if (!pool) throw new Error('数据库未初始化');
  return pool.query(sql, params);
}

module.exports = {
  init,
  query,
  createSession,
  listSessions,
  getSession,
  renameSession,
  deleteSession,
  getMessages,
  addMessage,
  saveSummary,
  addAnalysis,
  listAnalyses,
  get mode() { return mode; }
};
