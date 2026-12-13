/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * ext-store.js —— 抖音扩展功能数据层
 * 覆盖：稍后再看 / 收藏夹分组 / 播放设置 / 投屏记录 / 合集 /
 *       购物车 / 订单 / 商品评价 / 团购到店 / 直播间与礼物 /
 *       自动字幕 / 模板跟拍 / 作品数据分析 / 互动消息 / 群聊 / 设置 / 钱包
 * 说明：优先复用 db.js 的 MySQL / SQLite 连接；Supabase 模式或内存模式下
 *       单独开启 data/zyx-ext.db 的 SQLite 库，保证扩展功能始终有真实表结构。
 * 作者：24001011029 赵雨欣
 */
const path = require('path');
const db = require('./db');
const sqlite = require('./sqlite');
const communityStore = require('./community-store');

let pool = null;
let ready = false;

function nowSql() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}
function today() {
  return new Date().toISOString().slice(0, 10);
}
/* MySQL 的 DATE 字段会返回 Date 对象，统一格式化成 yyyy-mm-dd */
function dateKey(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value || '').slice(0, 10);
}
function parseJson(value, fallback) {
  if (value === null || value === undefined) return fallback;
  if (Array.isArray(value) || typeof value === 'object') return value;
  try { return JSON.parse(value); } catch (_) { return fallback; }
}

/* ---------------- 通用查询封装（MySQL / SQLite 通用） ---------------- */
async function all(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return Array.isArray(rows) ? rows : [];
}
async function one(sql, params = []) {
  const rows = await all(sql, params);
  return rows[0] || null;
}
async function run(sql, params = []) {
  const [result] = await pool.query(sql, params);
  return result || {};
}
async function count(table, where = '', params = []) {
  const row = await one(`SELECT COUNT(*) AS c FROM ${table} ${where}`, params);
  return Number((row && row.c) || 0);
}

/* ---------------- 建表语句 ---------------- */
const DDL = [
  `CREATE TABLE IF NOT EXISTS zyx_watch_later (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    video_id BIGINT UNSIGNED NOT NULL,
    progress INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, video_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_favorite_folders (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(60) NOT NULL,
    description VARCHAR(255) NOT NULL DEFAULT '',
    cover VARCHAR(255) NOT NULL DEFAULT '',
    is_default TINYINT NOT NULL DEFAULT 0,
    item_count INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_favorite_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    folder_id BIGINT UNSIGNED NOT NULL,
    video_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (folder_id, video_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_playback_settings (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    video_id BIGINT UNSIGNED NOT NULL,
    speed DECIMAL(4,2) NOT NULL DEFAULT 1.00,
    quality VARCHAR(20) NOT NULL DEFAULT '高清 720P',
    muted TINYINT NOT NULL DEFAULT 0,
    position_sec INT NOT NULL DEFAULT 0,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, video_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_cast_logs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    video_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
    device_name VARCHAR(80) NOT NULL DEFAULT '',
    device_type VARCHAR(40) NOT NULL DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'connected',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_collections (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(120) NOT NULL,
    description VARCHAR(255) NOT NULL DEFAULT '',
    cover VARCHAR(255) NOT NULL DEFAULT '',
    author_name VARCHAR(80) NOT NULL DEFAULT '',
    video_count INT NOT NULL DEFAULT 0,
    play_count BIGINT UNSIGNED NOT NULL DEFAULT 0,
    tags JSON NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_collection_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    collection_id BIGINT UNSIGNED NOT NULL,
    video_id BIGINT UNSIGNED NOT NULL,
    sort_order INT NOT NULL DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_cart (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    product_id BIGINT UNSIGNED NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    selected TINYINT NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, product_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_orders (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_no VARCHAR(40) NOT NULL UNIQUE,
    user_id BIGINT UNSIGNED NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    receiver_name VARCHAR(60) NOT NULL DEFAULT '',
    receiver_phone VARCHAR(30) NOT NULL DEFAULT '',
    address VARCHAR(255) NOT NULL DEFAULT '',
    remark VARCHAR(255) NOT NULL DEFAULT '',
    pay_method VARCHAR(20) NOT NULL DEFAULT 'douyin_pay',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_order_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT UNSIGNED NOT NULL,
    product_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(160) NOT NULL,
    cover VARCHAR(255) NOT NULL DEFAULT '',
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    quantity INT NOT NULL DEFAULT 1
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_product_reviews (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT UNSIGNED NOT NULL,
    user_name VARCHAR(60) NOT NULL,
    avatar VARCHAR(255) NOT NULL DEFAULT '',
    rating TINYINT NOT NULL DEFAULT 5,
    content VARCHAR(500) NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_groupbuy (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    shop_name VARCHAR(80) NOT NULL DEFAULT '',
    cover VARCHAR(255) NOT NULL DEFAULT '',
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    origin_price DECIMAL(10,2) NOT NULL DEFAULT 0,
    sold INT NOT NULL DEFAULT 0,
    category VARCHAR(40) NOT NULL DEFAULT '',
    address VARCHAR(200) NOT NULL DEFAULT '',
    distance VARCHAR(20) NOT NULL DEFAULT '',
    rating DECIMAL(2,1) NOT NULL DEFAULT 5.0,
    tags JSON NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_groupbuy_orders (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_no VARCHAR(40) NOT NULL UNIQUE,
    user_id BIGINT UNSIGNED NOT NULL,
    groupbuy_id BIGINT UNSIGNED NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'unused',
    code VARCHAR(20) NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_live_gifts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(40) NOT NULL,
    icon VARCHAR(20) NOT NULL DEFAULT '🎁',
    price INT NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_live_messages (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    live_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
    user_name VARCHAR(60) NOT NULL DEFAULT '',
    avatar VARCHAR(255) NOT NULL DEFAULT '',
    content VARCHAR(300) NOT NULL DEFAULT '',
    type VARCHAR(20) NOT NULL DEFAULT 'chat',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_live_gift_logs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    live_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    user_name VARCHAR(60) NOT NULL DEFAULT '',
    gift_id BIGINT UNSIGNED NOT NULL,
    gift_name VARCHAR(40) NOT NULL DEFAULT '',
    count INT NOT NULL DEFAULT 1,
    amount INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_subtitles (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    video_id BIGINT UNSIGNED NOT NULL,
    language VARCHAR(20) NOT NULL DEFAULT 'zh',
    segments JSON NOT NULL,
    source VARCHAR(20) NOT NULL DEFAULT 'asr',
    status VARCHAR(20) NOT NULL DEFAULT 'done',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_templates (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(120) NOT NULL,
    cover VARCHAR(255) NOT NULL DEFAULT '',
    duration INT NOT NULL DEFAULT 15,
    use_count INT NOT NULL DEFAULT 0,
    music_title VARCHAR(120) NOT NULL DEFAULT '',
    category VARCHAR(40) NOT NULL DEFAULT '',
    video_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_notifications (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    type VARCHAR(20) NOT NULL DEFAULT 'system',
    actor_name VARCHAR(80) NOT NULL DEFAULT '',
    actor_avatar VARCHAR(255) NOT NULL DEFAULT '',
    content VARCHAR(300) NOT NULL DEFAULT '',
    video_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
    is_read TINYINT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_group_chats (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    avatar VARCHAR(255) NOT NULL DEFAULT '',
    owner_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
    member_count INT NOT NULL DEFAULT 1,
    description VARCHAR(255) NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_group_messages (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    group_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
    user_name VARCHAR(60) NOT NULL DEFAULT '',
    avatar VARCHAR(255) NOT NULL DEFAULT '',
    content VARCHAR(500) NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_user_settings (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL UNIQUE,
    teen_mode TINYINT NOT NULL DEFAULT 0,
    private_account TINYINT NOT NULL DEFAULT 0,
    allow_download TINYINT NOT NULL DEFAULT 1,
    notify_like TINYINT NOT NULL DEFAULT 1,
    notify_comment TINYINT NOT NULL DEFAULT 1,
    notify_follow TINYINT NOT NULL DEFAULT 1,
    dark_mode VARCHAR(10) NOT NULL DEFAULT 'auto',
    language VARCHAR(20) NOT NULL DEFAULT 'zh-CN',
    font_size VARCHAR(10) NOT NULL DEFAULT 'standard',
    screen_time_limit INT NOT NULL DEFAULT 0,
    bind_wechat TINYINT NOT NULL DEFAULT 0,
    bind_qq TINYINT NOT NULL DEFAULT 0,
    bind_weibo TINYINT NOT NULL DEFAULT 0,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_wallet (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL UNIQUE,
    balance DECIMAL(10,2) NOT NULL DEFAULT 0,
    coin INT NOT NULL DEFAULT 0,
    total_income DECIMAL(10,2) NOT NULL DEFAULT 0,
    total_expense DECIMAL(10,2) NOT NULL DEFAULT 0,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_wallet_logs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    type VARCHAR(20) NOT NULL DEFAULT 'expense',
    amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    title VARCHAR(120) NOT NULL DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'success',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS zyx_work_metrics (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    video_id BIGINT UNSIGNED NOT NULL,
    stat_date DATE NOT NULL,
    views INT NOT NULL DEFAULT 0,
    likes INT NOT NULL DEFAULT 0,
    comments INT NOT NULL DEFAULT 0,
    shares INT NOT NULL DEFAULT 0,
    UNIQUE (video_id, stat_date)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
];

/* ---------------- 演示数据 ---------------- */
const COVERS = [
  'images/douyin-cover-sunset.png', 'images/douyin-cover-malatang.png', 'images/douyin-cover-hiking.png',
  'images/douyin-cover-campus-vlog.png', 'images/douyin-cover-dance.png', 'images/douyin-cover-cat.png',
  'images/douyin-cover-dalian-cafe.png', 'images/douyin-cover-study.png'
];

const seedFolders = [
  { name: '默认收藏', description: '随手收藏的作品都会先放在这里', is_default: 1 },
  { name: '大连旅行清单', description: '海边、日落与城市漫步路线', is_default: 0 },
  { name: '期末复习资料', description: '学习方法与效率技巧', is_default: 0 },
  { name: '美食探店', description: '校门口与大连日料探店', is_default: 0 },
  { name: '健身打卡', description: '跟练动作与拉伸放松', is_default: 0 },
  { name: '拍摄教程', description: '运镜、光线与剪辑技巧', is_default: 0 },
  { name: '音乐收藏', description: '循环很多遍的 BGM', is_default: 0 },
  { name: '以后再看', description: '长视频与直播回放', is_default: 0 }
];

const seedCollections = [
  { title: '大连一日游：海边到日落', description: '从早到晚的大连城市漫游路线', author_name: '海风日记', video_count: 3, play_count: 128600, tags: ['旅行', '大连'], items: [1, 7, 3] },
  { title: '校园 vlog 拍摄入门', description: '光线、构图与剪辑的入门三课', author_name: '阿欣的镜头', video_count: 2, play_count: 86400, tags: ['校园', '拍摄'], items: [4, 1] },
  { title: '期末周自救指南', description: '复习计划与时间管理', author_name: '认真但不焦虑', video_count: 2, play_count: 64200, tags: ['学习', '效率'], items: [8, 5] },
  { title: '校门口美食地图', description: '人均三十元以内的快乐', author_name: '拽爸吴喊喊', video_count: 2, play_count: 152300, tags: ['美食', '探店'], items: [2, 7] },
  { title: '新手徒步装备清单', description: '路线、补水点与装备一次说清', author_name: '山海慢行', video_count: 2, play_count: 45800, tags: ['户外', '徒步'], items: [3, 6] },
  { title: '副歌卡点速成', description: '四拍拆解跟练', author_name: '小鹿同学', video_count: 2, play_count: 92300, tags: ['舞蹈', '音乐'], items: [5, 2] },
  { title: '云吸猫日常', description: '每天一分钟的治愈时刻', author_name: '猫猫观察员', video_count: 2, play_count: 210500, tags: ['萌宠'], items: [6, 8] },
  { title: '城市咖啡馆地图', description: '适合带电脑待一下午', author_name: '海风日记', video_count: 2, play_count: 37100, tags: ['城市漫步', '咖啡'], items: [7, 4] }
];

const seedProductsExtra = [
  { product_id: 1, user_name: '小鹿同学', rating: 5, content: '降噪效果比预期好，地铁上听歌很安静，续航也够一天。' },
  { product_id: 1, user_name: '海风日记', rating: 4, content: '音质不错，佩戴久了耳朵稍微有点闷，整体值这个价。' },
  { product_id: 2, user_name: '阿欣的镜头', rating: 5, content: '夹在桌边很稳，俯拍教学视频完全够用。' },
  { product_id: 3, user_name: '认真但不焦虑', rating: 5, content: '背着电脑和书都不塌肩，容量比想象中大。' },
  { product_id: 4, user_name: '山海慢行', rating: 4, content: '徒步拍视频很稳，就是收纳包有点紧。' },
  { product_id: 5, user_name: '猫猫观察员', rating: 5, content: '一升装够喝半天，盖子不漏水。' },
  { product_id: 6, user_name: '小鹿同学', rating: 4, content: '补光很柔和，拍摄肤色不会发白。' },
  { product_id: 7, user_name: '学长笔记', rating: 5, content: '青轴手感清脆，写代码敲起来很爽。' },
  { product_id: 8, user_name: '糖糖探店', rating: 5, content: '海鲜很新鲜，办公室分着吃一抢而空。' }
];

const seedGroupbuy = [
  { title: '双人海鲜烧烤套餐', shop_name: '海边人家烧烤', price: 88.0, origin_price: 168.0, sold: 1260, category: '美食', address: '大连市沙河口区星海广场东侧 18 号', distance: '1.2km', rating: 4.8, tags: ['烧烤', '双人餐'] },
  { title: '单人日料定食', shop_name: '一期一会日料', price: 39.9, origin_price: 68.0, sold: 2380, category: '美食', address: '大连市甘井子区软件园路 6 号', distance: '620m', rating: 4.7, tags: ['日料', '单人'] },
  { title: '校园咖啡买一送一', shop_name: '拾光咖啡', price: 25.0, origin_price: 50.0, sold: 3420, category: '咖啡', address: '大连市甘井子区软件园路 12 号', distance: '300m', rating: 4.9, tags: ['咖啡', '买一送一'] },
  { title: '两小时自助 KTV', shop_name: '星光量贩 KTV', price: 59.0, origin_price: 158.0, sold: 860, category: '娱乐', address: '大连市中山区人民路 88 号', distance: '3.4km', rating: 4.6, tags: ['KTV', '情侣'] },
  { title: '健身单次体验卡', shop_name: '力量工厂健身', price: 19.9, origin_price: 88.0, sold: 1520, category: '运动', address: '大连市沙河口区黄河路 45 号', distance: '900m', rating: 4.8, tags: ['健身', '体验'] },
  { title: '双人电影通兑', shop_name: '星美影城', price: 49.9, origin_price: 120.0, sold: 2010, category: '娱乐', address: '大连市西岗区长江路 21 号', distance: '2.1km', rating: 4.7, tags: ['电影', '双人'] },
  { title: '海鲜自助晚餐', shop_name: '海味码头自助', price: 128.0, origin_price: 218.0, sold: 640, category: '美食', address: '大连市中山区港湾街 9 号', distance: '4.6km', rating: 4.5, tags: ['自助', '海鲜'] },
  { title: '理发洗剪吹套餐', shop_name: '木北造型', price: 39.0, origin_price: 98.0, sold: 1180, category: '丽人', address: '大连市甘井子区软件园路 3 号', distance: '450m', rating: 4.6, tags: ['理发', '学生价'] }
];

const seedGifts = [
  { name: '小心心', icon: '💗', price: 1 }, { name: '玫瑰', icon: '🌹', price: 5 },
  { name: '棒棒糖', icon: '🍭', price: 10 }, { name: '小星星', icon: '⭐', price: 20 },
  { name: '奶茶', icon: '🧋', price: 52 }, { name: '蛋糕', icon: '🎂', price: 99 },
  { name: '跑车', icon: '🏎️', price: 520 }, { name: '嘉年华', icon: '🎡', price: 1888 }
];

const seedTemplates = [
  { title: '卡点快闪：3 秒开场', duration: 15, music_title: '孤勇者', category: '卡点', use_count: 128600 },
  { title: '校园 vlog 通勤日记', duration: 30, music_title: '小城夏天', category: 'vlog', use_count: 86200 },
  { title: '美食探店三连拍', duration: 20, music_title: '成都', category: '美食', use_count: 64300 },
  { title: '海边日落慢镜头', duration: 18, music_title: '起风了', category: '风景', use_count: 45100 },
  { title: '健身跟练 4 组', duration: 25, music_title: '海阔天空', category: '运动', use_count: 37200 },
  { title: '学习陪伴计时器', duration: 60, music_title: '晴天', category: '学习', use_count: 29800 },
  { title: '猫咪日常合辑', duration: 12, music_title: '光年之外', category: '萌宠', use_count: 51400 },
  { title: '夜景城市漫游', duration: 22, music_title: '夜曲', category: '风景', use_count: 33600 }
];

const seedGroups = [
  { name: '计算机24010班', member_count: 42, description: '班级通知与作业互助' },
  { name: '期末复习搭子', member_count: 8, description: '每天打卡学习时长' },
  { name: '大连探店小分队', member_count: 15, description: '周末探店 AA' },
  { name: '校园拍摄互助', member_count: 12, description: '互拍 vlog、借设备' },
  { name: '健身打卡群', member_count: 23, description: '每天运动截图' },
  { name: '海风日记粉丝群', member_count: 186, description: '主播粉丝交流' },
  { name: '大创项目组', member_count: 6, description: '农知智绘项目讨论' },
  { name: '室友日常', member_count: 4, description: '宿舍群' }
];

/* ---------------- 初始化 ---------------- */
async function init() {
  if (ready) return;
  const mode = db.mode;
  if (mode === 'mysql' || mode === 'sqlite') {
    pool = { query: (sql, params) => db.query(sql, params) };
  } else {
    sqlite.init(process.env.EXT_SQLITE_FILE || path.join(__dirname, 'data', 'zyx-ext.db'));
    pool = sqlite;
    console.log('[ext-store] 主库为 ' + mode + '，扩展功能使用 data/zyx-ext.db 的 SQLite 库');
  }

  for (const sql of DDL) await pool.query(sql);
  await migrateSettingsColumns();
  await seed();

  ready = true;
  console.log(`[ext-store] 25 张扩展表已就绪（${mode === 'mysql' || mode === 'sqlite' ? mode : 'sqlite-ext'}）`);
}

/* 老库补列：设置表新增字体大小 / 时间管理 / 第三方绑定字段 */
async function columnExists(table, column) {
  if (db.mode === 'mysql') {
    const [rows] = await pool.query(
      'SELECT COUNT(*) AS c FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?',
      [table, column]
    );
    return Number(rows[0].c) > 0;
  }
  const [cols] = await pool.query(`PRAGMA table_info(${table})`);
  return Array.isArray(cols) && cols.some((row) => row.name === column);
}
async function ensureColumn(table, column, definition) {
  if (await columnExists(table, column)) return;
  await pool.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}
async function migrateSettingsColumns() {
  await ensureColumn('zyx_user_settings', 'font_size', "VARCHAR(10) NOT NULL DEFAULT 'standard'");
  await ensureColumn('zyx_user_settings', 'screen_time_limit', 'INT NOT NULL DEFAULT 0');
  await ensureColumn('zyx_user_settings', 'bind_wechat', 'TINYINT NOT NULL DEFAULT 0');
  await ensureColumn('zyx_user_settings', 'bind_qq', 'TINYINT NOT NULL DEFAULT 0');
  await ensureColumn('zyx_user_settings', 'bind_weibo', 'TINYINT NOT NULL DEFAULT 0');
}

/* ---------------- 种子数据 ---------------- */
async function seed() {
  /* 1. 稍后再看 */
  if (!(await count('zyx_watch_later'))) {
    for (let i = 1; i <= 8; i += 1) {
      await run('INSERT INTO zyx_watch_later (user_id, video_id, progress) VALUES (?, ?, ?)', [1, i, 12 * i]);
    }
  }

  /* 2. 收藏夹分组 */
  if (!(await count('zyx_favorite_folders'))) {
    for (let i = 0; i < seedFolders.length; i += 1) {
      const f = seedFolders[i];
      await run('INSERT INTO zyx_favorite_folders (user_id, name, description, cover, is_default) VALUES (?, ?, ?, ?, ?)',
        [1, f.name, f.description, COVERS[i % COVERS.length], f.is_default]);
    }
  }
  if (!(await count('zyx_favorite_items'))) {
    const rows = [[1, 1], [2, 1], [2, 7], [3, 8], [4, 2], [5, 5], [6, 4], [7, 5], [8, 3], [8, 6]];
    for (const [folderId, videoId] of rows) {
      await run('INSERT INTO zyx_favorite_items (user_id, folder_id, video_id) VALUES (?, ?, ?)', [1, folderId, videoId]);
    }
  }
  await refreshFolderCounts(1);

  /* 3. 播放设置 */
  if (!(await count('zyx_playback_settings'))) {
    const speeds = [1.00, 1.25, 1.50, 0.75, 2.00, 1.00, 1.25, 1.00];
    const qualities = ['高清 720P', '超清 1080P', '标清 540P', '超清 1080P', '高清 720P', '蓝光 2K', '高清 720P', '超清 1080P'];
    for (let i = 1; i <= 8; i += 1) {
      await run('INSERT INTO zyx_playback_settings (user_id, video_id, speed, quality, muted, position_sec) VALUES (?, ?, ?, ?, 0, ?)',
        [1, i, speeds[i - 1], qualities[i - 1], 5 * i]);
    }
  }

  /* 4. 投屏记录 */
  if (!(await count('zyx_cast_logs'))) {
    const devices = [['客厅电视', '电视'], ['宿舍投影仪', '投影仪'], ['书房电视', '电视'], ['客厅电视', '电视'],
      ['会议室大屏', '电视'], ['宿舍投影仪', '投影仪'], ['书房电视', '电视'], ['客厅电视', '电视']];
    for (let i = 0; i < devices.length; i += 1) {
      await run('INSERT INTO zyx_cast_logs (user_id, video_id, device_name, device_type, status) VALUES (?, ?, ?, ?, ?)',
        [1, i + 1, devices[i][0], devices[i][1], i === 6 ? 'ended' : 'connected']);
    }
  }

  /* 5. 合集 + 合集条目 */
  if (!(await count('zyx_collections'))) {
    for (let i = 0; i < seedCollections.length; i += 1) {
      const c = seedCollections[i];
      const r = await run('INSERT INTO zyx_collections (title, description, cover, author_name, video_count, play_count, tags) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [c.title, c.description, COVERS[i % COVERS.length], c.author_name, c.video_count, c.play_count, JSON.stringify(c.tags)]);
      const collectionId = Number(r.insertId) || i + 1;
      for (let j = 0; j < c.items.length; j += 1) {
        await run('INSERT INTO zyx_collection_items (collection_id, video_id, sort_order) VALUES (?, ?, ?)',
          [collectionId, c.items[j], j + 1]);
      }
    }
  }

  /* 6. 购物车 */
  if (!(await count('zyx_cart'))) {
    for (let i = 1; i <= 8; i += 1) {
      await run('INSERT INTO zyx_cart (user_id, product_id, quantity, selected) VALUES (?, ?, ?, ?)',
        [1, i, i % 3 === 0 ? 2 : 1, i <= 5 ? 1 : 0]);
    }
  }

  /* 7. 订单 + 订单明细 */
  if (!(await count('zyx_orders'))) {
    const statuses = ['pending', 'paid', 'shipped', 'received', 'closed', 'refunding', 'received', 'paid'];
    const amounts = [199.0, 49.9, 258.0, 129.0, 39.9, 359.0, 168.0, 89.0];
    for (let i = 0; i < 8; i += 1) {
      const orderNo = 'ZY2026121' + (i + 1) + '0001';
      const r = await run(
        'INSERT INTO zyx_orders (order_no, user_id, total_amount, status, receiver_name, receiver_phone, address, remark, pay_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [orderNo, 1, amounts[i], statuses[i], '赵雨欣', '138****1029', '辽宁省大连市甘井子区软件园路 8 号 大连东软信息学院', i === 2 ? '尽快发货，谢谢' : '', i % 2 ? 'wechat' : 'douyin_pay']
      );
      const orderId = Number(r.insertId) || i + 1;
      const productId = (i % 8) + 1;
      await run('INSERT INTO zyx_order_items (order_id, product_id, title, cover, price, quantity) VALUES (?, ?, ?, ?, ?, ?)',
        [orderId, productId, ['无线蓝牙耳机 主动降噪', '便携三脚架 手机直播支架', '校园风百搭双肩背包', '手持云台稳定器', '大容量运动水壶', '桌面 LED 补光灯', '机械键盘 青轴 87 键', '大连特产海鲜零食礼包'][productId - 1],
          COVERS[(productId - 1) % COVERS.length], amounts[i], i === 2 ? 2 : 1]);
      if (i % 3 === 0) {
        await run('INSERT INTO zyx_order_items (order_id, product_id, title, cover, price, quantity) VALUES (?, ?, ?, ?, ?, ?)',
          [orderId, 2, '便携三脚架 手机直播支架', COVERS[2], 49.9, 1]);
      }
    }
  }

  /* 8. 商品评价 */
  if (!(await count('zyx_product_reviews'))) {
    for (let i = 0; i < seedProductsExtra.length; i += 1) {
      const r = seedProductsExtra[i];
      await run('INSERT INTO zyx_product_reviews (product_id, user_name, avatar, rating, content) VALUES (?, ?, ?, ?, ?)',
        [r.product_id, r.user_name, 'images/avatar0' + ((i % 3) + 1) + '.png', r.rating, r.content]);
    }
  }

  /* 9. 团购 */
  if (!(await count('zyx_groupbuy'))) {
    for (let i = 0; i < seedGroupbuy.length; i += 1) {
      const g = seedGroupbuy[i];
      await run('INSERT INTO zyx_groupbuy (title, shop_name, cover, price, origin_price, sold, category, address, distance, rating, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [g.title, g.shop_name, COVERS[i % COVERS.length], g.price, g.origin_price, g.sold, g.category, g.address, g.distance, g.rating, JSON.stringify(g.tags)]);
    }
  }

  /* 10. 团购订单 */
  if (!(await count('zyx_groupbuy_orders'))) {
    const statuses = ['unused', 'used', 'unused', 'refunded', 'unused', 'used', 'unused', 'unused'];
    for (let i = 0; i < 8; i += 1) {
      const amount = seedGroupbuy[i].price;
      await run('INSERT INTO zyx_groupbuy_orders (order_no, user_id, groupbuy_id, quantity, amount, status, code) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ['TUAN2026121' + (i + 1), 1, i + 1, 1, amount, statuses[i], 'T' + (20261210 + i) + 'A' + (i + 1)]);
    }
  }

  /* 11. 直播礼物 */
  if (!(await count('zyx_live_gifts'))) {
    for (const gift of seedGifts) {
      await run('INSERT INTO zyx_live_gifts (name, icon, price) VALUES (?, ?, ?)', [gift.name, gift.icon, gift.price]);
    }
  }

  /* 12. 直播弹幕 */
  if (!(await count('zyx_live_messages'))) {
    const chats = [
      [1, '海风日记', '刚上来，今天的落日比昨天更粉', 'chat'],
      [1, '小鹿同学', '主播用的是哪款相机呀', 'chat'],
      [1, '猫猫观察员', '这段海浪声好治愈', 'chat'],
      [1, '认真但不焦虑', '送了 玫瑰 x1', 'gift'],
      [2, '学长笔记', '晚上八点开始自习打卡', 'chat'],
      [2, '阿欣的镜头', '同学你用的什么计时器', 'chat'],
      [3, '糖糖探店', '这家的麻辣烫我上周刚去过', 'chat'],
      [3, '拽爸吴喊喊', '人均真的不到三十', 'chat'],
      [1, '山海慢行', '关注了，明天还来', 'join'],
      [1, '小鹿同学', '点了个赞', 'like']
    ];
    for (const [liveId, name, content, type] of chats) {
      await run('INSERT INTO zyx_live_messages (live_id, user_id, user_name, avatar, content, type) VALUES (?, ?, ?, ?, ?, ?)',
        [liveId, 0, name, 'images/avatar01.png', content, type]);
    }
  }

  /* 13. 直播送礼记录 */
  if (!(await count('zyx_live_gift_logs'))) {
    const rows = [[1, 2, '玫瑰', 5, 5], [1, 4, '棒棒糖', 10, 10], [1, 8, '小星星', 20, 20],
      [2, 2, '玫瑰', 5, 5], [3, 3, '棒棒糖', 10, 10], [3, 6, '蛋糕', 99, 99],
      [4, 1, '小心心', 1, 1], [5, 5, '奶茶', 52, 52]];
    for (const [liveId, giftId, giftName, count, amount] of rows) {
      await run('INSERT INTO zyx_live_gift_logs (live_id, user_id, user_name, gift_id, gift_name, count, amount) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [liveId, 1, '赵雨欣', giftId, giftName, count, amount * count]);
    }
  }

  /* 14. 自动字幕 */
  if (!(await count('zyx_subtitles'))) {
    for (let i = 1; i <= 8; i += 1) {
      const segments = [
        { start: 0, end: 3.2, text: '大家好，今天分享一段校园日常。' },
        { start: 3.2, end: 7.5, text: '先找一束自然光，画面会更干净。' },
        { start: 7.5, end: 12.0, text: '近景和远景交替剪辑，节奏就出来了。' }
      ];
      await run('INSERT INTO zyx_subtitles (video_id, language, segments, source, status) VALUES (?, ?, ?, ?, ?)',
        [i, 'zh', JSON.stringify(segments), i % 3 === 0 ? 'manual' : 'asr', 'done']);
    }
  }

  /* 15. 模板跟拍 */
  if (!(await count('zyx_templates'))) {
    for (let i = 0; i < seedTemplates.length; i += 1) {
      const t = seedTemplates[i];
      await run('INSERT INTO zyx_templates (title, cover, duration, use_count, music_title, category, video_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [t.title, COVERS[i % COVERS.length], t.duration, t.use_count, t.music_title, t.category, (i % 8) + 1]);
    }
  }

  /* 16. 互动消息 */
  if (!(await count('zyx_notifications'))) {
    const rows = [
      ['like', '小鹿同学', '赞了你的作品「大连海边日落」', 1],
      ['comment', '海风日记', '评论：这个机位在哪呀？求定位', 1],
      ['follow', '山海慢行', '关注了你', 0],
      ['mention', '阿欣的镜头', '在评论中 @了你：@赵雨欣 一起拍？', 4],
      ['like', '猫猫观察员', '赞了你的作品「猫咪第一次见到自动逗猫玩具」', 6],
      ['system', '抖音小助手', '你的作品已通过审核，开始推荐', 0],
      ['comment', '认真但不焦虑', '评论：时间表能发一份吗', 8],
      ['follow', '糖糖探店', '关注了你', 0]
    ];
    for (const [type, actor, content, videoId] of rows) {
      await run('INSERT INTO zyx_notifications (user_id, type, actor_name, actor_avatar, content, video_id, is_read) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [1, type, actor, 'images/avatar01.png', content, videoId, type === 'follow' ? 1 : 0]);
    }
  }

  /* 17. 群聊 + 群消息 */
  if (!(await count('zyx_group_chats'))) {
    for (const g of seedGroups) {
      await run('INSERT INTO zyx_group_chats (name, avatar, owner_id, member_count, description) VALUES (?, ?, ?, ?, ?)',
        [g.name, COVERS[seedGroups.indexOf(g) % COVERS.length], 1, g.member_count, g.description]);
    }
  }
  if (!(await count('zyx_group_messages'))) {
    const chats = [
      [1, '赵雨欣', '各位，周四的三级项目答辩顺序出来了'],
      [1, '小鹿同学', '收到，我下午第一组'],
      [1, '学长笔记', '有需要借投影仪的可以找我'],
      [2, '认真但不焦虑', '今天自习 3 小时，打卡'],
      [2, '赵雨欣', '打卡 2.5 小时，晚上继续'],
      [3, '糖糖探店', '周六中午探店，还差两个人'],
      [4, '阿欣的镜头', '周末海边拍日落，缺个机位搭子'],
      [6, '海风日记', '今晚八点开播，会讲海边拍摄机位'],
      [7, '赵雨欣', '大创中期材料我整理好了，发群里'],
      [8, '猫猫观察员', '宿舍没纸了，谁顺路带一包']
    ];
    for (const [groupId, name, content] of chats) {
      await run('INSERT INTO zyx_group_messages (group_id, user_id, user_name, avatar, content) VALUES (?, ?, ?, ?, ?)',
        [groupId, 0, name, 'images/avatar02.png', content]);
    }
  }

  /* 18. 用户设置 */
  if (!(await count('zyx_user_settings'))) {
    for (let userId = 1; userId <= 8; userId += 1) {
      await run('INSERT INTO zyx_user_settings (user_id, teen_mode, private_account, allow_download, notify_like, notify_comment, notify_follow, dark_mode) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [userId, userId === 6 ? 1 : 0, userId === 6 ? 1 : 0, userId === 6 ? 0 : 1, 1, 1, userId % 2, 'auto']);
    }
  }

  /* 19. 钱包 + 流水 */
  if (!(await count('zyx_wallet'))) {
    for (let userId = 1; userId <= 8; userId += 1) {
      await run('INSERT INTO zyx_wallet (user_id, balance, coin, total_income, total_expense) VALUES (?, ?, ?, ?, ?)',
        [userId, userId === 1 ? 268.5 : 50 + userId * 10, userId === 1 ? 1280 : 100 * userId, 320.0, 51.5]);
    }
  }
  if (!(await count('zyx_wallet_logs'))) {
    const logs = [
      ['recharge', 100.0, '抖音支付充值'], ['income', 32.5, '作品流量奖励'],
      ['expense', 25.0, '拾光咖啡 团购核销'], ['income', 66.0, '直播打赏分成'],
      ['expense', 88.0, '海边人家烧烤 团购'], ['withdraw', 50.0, '提现到银行卡'],
      ['income', 128.0, '创作激励计划'], ['expense', 12.0, '直播送出 小心心 x12']
    ];
    for (const [type, amount, title] of logs) {
      await run('INSERT INTO zyx_wallet_logs (user_id, type, amount, title, status) VALUES (?, ?, ?, ?, ?)',
        [1, type, amount, title, 'success']);
    }
  }

  /* 20. 作品每日指标（近 7 天 × 8 个作品） */
  if (!(await count('zyx_work_metrics'))) {
    const base = [4200, 3100, 2800, 2400, 2200, 1900, 1600, 1300];
    for (let videoId = 1; videoId <= 8; videoId += 1) {
      for (let day = 6; day >= 0; day -= 1) {
        const date = new Date(Date.now() - day * 86400000).toISOString().slice(0, 10);
        const factor = 1 + (6 - day) * 0.12;
        await run('INSERT INTO zyx_work_metrics (video_id, stat_date, views, likes, comments, shares) VALUES (?, ?, ?, ?, ?, ?)',
          [videoId, date, Math.round(base[videoId - 1] * factor), Math.round(base[videoId - 1] * factor * 0.06),
            Math.round(base[videoId - 1] * factor * 0.012), Math.round(base[videoId - 1] * factor * 0.004)]);
      }
    }
  }
}

/* ---------------- 通用小工具 ---------------- */
async function refreshFolderCounts(userId) {
  const folders = await all('SELECT id FROM zyx_favorite_folders WHERE user_id = ?', [userId]);
  for (const folder of folders) {
    const items = await count('zyx_favorite_items', 'WHERE folder_id = ?', [folder.id]);
    await run('UPDATE zyx_favorite_folders SET item_count = ? WHERE id = ?', [items, folder.id]);
  }
}

function orderNo(prefix) {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return prefix + stamp + Math.floor(Math.random() * 90 + 10);
}

/* ================= 观看体验：稍后再看 ================= */
async function addWatchLater(userId, videoId, progress = 0) {
  const exist = await one('SELECT id FROM zyx_watch_later WHERE user_id = ? AND video_id = ?', [userId, videoId]);
  if (exist) {
    await run('UPDATE zyx_watch_later SET progress = ? WHERE id = ?', [progress, exist.id]);
    return { added: false, id: Number(exist.id) };
  }
  const r = await run('INSERT INTO zyx_watch_later (user_id, video_id, progress) VALUES (?, ?, ?)', [userId, videoId, progress]);
  return { added: true, id: Number(r.insertId) };
}
async function removeWatchLater(userId, videoId) {
  const r = await run('DELETE FROM zyx_watch_later WHERE user_id = ? AND video_id = ?', [userId, videoId]);
  return { removed: Number(r.affectedRows || 0) > 0 };
}
async function listWatchLater(userId) {
  const rows = await all(
    `SELECT w.id, w.video_id, w.progress, w.created_at, v.title, v.cover, v.author_name, v.views, v.likes
       FROM zyx_watch_later w LEFT JOIN zyx_videos v ON v.id = w.video_id
      WHERE w.user_id = ? ORDER BY w.id DESC`, [userId]);
  return rows.map((r) => ({ ...r, id: Number(r.id), video_id: Number(r.video_id), progress: Number(r.progress || 0), views: Number(r.views || 0), likes: Number(r.likes || 0) }));
}
async function clearWatchLater(userId) {
  const r = await run('DELETE FROM zyx_watch_later WHERE user_id = ?', [userId]);
  return { removed: Number(r.affectedRows || 0) };
}

/* ================= 收藏夹分组 ================= */
async function listFolders(userId) {
  const rows = await all('SELECT * FROM zyx_favorite_folders WHERE user_id = ? ORDER BY is_default DESC, id ASC', [userId]);
  return rows.map((r) => ({ ...r, id: Number(r.id), is_default: Number(r.is_default) === 1, item_count: Number(r.item_count || 0) }));
}
async function createFolder(userId, name, description = '') {
  const r = await run('INSERT INTO zyx_favorite_folders (user_id, name, description, cover) VALUES (?, ?, ?, ?)',
    [userId, String(name).slice(0, 30), String(description).slice(0, 100), COVERS[Math.floor(Math.random() * COVERS.length)]]);
  return { id: Number(r.insertId) };
}
async function updateFolder(userId, id, patch = {}) {
  const folder = await one('SELECT * FROM zyx_favorite_folders WHERE id = ? AND user_id = ?', [id, userId]);
  if (!folder) return null;
  await run('UPDATE zyx_favorite_folders SET name = ?, description = ? WHERE id = ?',
    [patch.name ? String(patch.name).slice(0, 30) : folder.name,
     patch.description !== undefined ? String(patch.description).slice(0, 100) : folder.description, id]);
  return { id: Number(id) };
}
async function deleteFolder(userId, id) {
  const folder = await one('SELECT * FROM zyx_favorite_folders WHERE id = ? AND user_id = ?', [id, userId]);
  if (!folder) return null;
  if (Number(folder.is_default) === 1) return { error: '默认收藏夹不能删除' };
  await run('DELETE FROM zyx_favorite_items WHERE folder_id = ?', [id]);
  await run('DELETE FROM zyx_favorite_folders WHERE id = ?', [id]);
  return { removed: true };
}
async function addFavoriteItem(userId, folderId, videoId) {
  const folder = await one('SELECT id FROM zyx_favorite_folders WHERE id = ? AND user_id = ?', [folderId, userId]);
  if (!folder) return null;
  const exist = await one('SELECT id FROM zyx_favorite_items WHERE folder_id = ? AND video_id = ?', [folderId, videoId]);
  if (exist) return { added: false, id: Number(exist.id) };
  const r = await run('INSERT INTO zyx_favorite_items (user_id, folder_id, video_id) VALUES (?, ?, ?)', [userId, folderId, videoId]);
  await refreshFolderCounts(userId);
  return { added: true, id: Number(r.insertId) };
}
async function removeFavoriteItem(userId, folderId, videoId) {
  const r = await run('DELETE FROM zyx_favorite_items WHERE folder_id = ? AND video_id = ? AND user_id = ?', [folderId, videoId, userId]);
  await refreshFolderCounts(userId);
  return { removed: Number(r.affectedRows || 0) > 0 };
}
async function listFolderVideos(userId, folderId) {
  const rows = await all(
    `SELECT i.id, i.video_id, i.created_at, v.title, v.cover, v.author_name, v.views, v.likes
       FROM zyx_favorite_items i LEFT JOIN zyx_videos v ON v.id = i.video_id
      WHERE i.user_id = ? AND i.folder_id = ? ORDER BY i.id DESC`, [userId, folderId]);
  return rows.map((r) => ({ ...r, id: Number(r.id), video_id: Number(r.video_id), views: Number(r.views || 0), likes: Number(r.likes || 0) }));
}

/* ================= 播放设置（倍速 / 清晰度 / 断点） ================= */
const QUALITIES = ['标清 540P', '高清 720P', '超清 1080P', '蓝光 2K'];
async function getPlayback(userId, videoId) {
  const row = await one('SELECT * FROM zyx_playback_settings WHERE user_id = ? AND video_id = ?', [userId, videoId]);
  if (!row) return { videoId: Number(videoId), speed: 1, quality: QUALITIES[1], muted: false, position: 0 };
  return {
    videoId: Number(videoId), speed: Number(row.speed), quality: row.quality,
    muted: Number(row.muted) === 1, position: Number(row.position_sec || 0)
  };
}
async function savePlayback(userId, videoId, patch = {}) {
  const cur = await getPlayback(userId, videoId);
  const speed = patch.speed !== undefined ? Math.min(3, Math.max(0.25, Number(patch.speed) || 1)) : cur.speed;
  const quality = patch.quality && QUALITIES.includes(patch.quality) ? patch.quality : cur.quality;
  const muted = patch.muted !== undefined ? (patch.muted ? 1 : 0) : (cur.muted ? 1 : 0);
  const position = patch.position !== undefined ? Math.max(0, Math.floor(Number(patch.position) || 0)) : cur.position;
  const exist = await one('SELECT id FROM zyx_playback_settings WHERE user_id = ? AND video_id = ?', [userId, videoId]);
  if (exist) {
    await run('UPDATE zyx_playback_settings SET speed = ?, quality = ?, muted = ?, position_sec = ?, updated_at = ? WHERE id = ?',
      [speed, quality, muted, position, nowSql(), exist.id]);
  } else {
    await run('INSERT INTO zyx_playback_settings (user_id, video_id, speed, quality, muted, position_sec) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, videoId, speed, quality, muted, position]);
  }
  return { videoId: Number(videoId), speed, quality, muted: muted === 1, position };
}

/* ================= 投屏 ================= */
const CAST_DEVICES = [
  { name: '客厅电视', type: '电视', protocol: 'DLNA' },
  { name: '宿舍投影仪', type: '投影仪', protocol: 'Miracast' },
  { name: '书房电视', type: '电视', protocol: 'DLNA' },
  { name: '会议室大屏', type: '电视', protocol: 'Cast' }
];
async function listCastDevices() {
  return CAST_DEVICES.map((d, i) => ({ ...d, id: i + 1, online: i !== 2 }));
}
async function addCastLog(userId, videoId, deviceName, deviceType) {
  const r = await run('INSERT INTO zyx_cast_logs (user_id, video_id, device_name, device_type, status) VALUES (?, ?, ?, ?, ?)',
    [userId, videoId || 0, String(deviceName || '客厅电视').slice(0, 60), String(deviceType || '电视').slice(0, 30), 'connected']);
  return { id: Number(r.insertId), deviceName, status: 'connected' };
}
async function listCastLogs(userId) {
  const rows = await all('SELECT * FROM zyx_cast_logs WHERE user_id = ? ORDER BY id DESC LIMIT 20', [userId]);
  return rows.map((r) => ({ ...r, id: Number(r.id), video_id: Number(r.video_id) }));
}

/* ================= 合集 ================= */
async function listCollections({ page = 1, pageSize = 12, q = '' } = {}) {
  const where = q ? 'WHERE title LIKE ? OR description LIKE ?' : '';
  const params = q ? [`%${q}%`, `%${q}%`] : [];
  const total = await count('zyx_collections', where, params);
  const rows = await all(`SELECT * FROM zyx_collections ${where} ORDER BY play_count DESC LIMIT ? OFFSET ?`,
    [...params, Number(pageSize), (Number(page) - 1) * Number(pageSize)]);
  return {
    list: rows.map((r) => ({ ...r, id: Number(r.id), video_count: Number(r.video_count), play_count: Number(r.play_count), tags: parseJson(r.tags, []) })),
    total, page: Number(page), pageSize: Number(pageSize)
  };
}
async function getCollection(id) {
  const row = await one('SELECT * FROM zyx_collections WHERE id = ?', [id]);
  if (!row) return null;
  const items = await all(
    `SELECT ci.sort_order, v.id, v.title, v.cover, v.author_name, v.views, v.likes
       FROM zyx_collection_items ci JOIN zyx_videos v ON v.id = ci.video_id
      WHERE ci.collection_id = ? ORDER BY ci.sort_order ASC`, [id]);
  return {
    ...row, id: Number(row.id), video_count: Number(row.video_count), play_count: Number(row.play_count),
    tags: parseJson(row.tags, []),
    items: items.map((v) => ({ ...v, id: Number(v.id), views: Number(v.views || 0), likes: Number(v.likes || 0) }))
  };
}

/* ================= 购物车 ================= */
async function listCart(userId) {
  const rows = await all(
    `SELECT c.id, c.product_id, c.quantity, c.selected, c.created_at,
            p.title, p.price, p.cover, p.shop, p.sales
       FROM zyx_cart c JOIN zyx_products p ON p.id = c.product_id
      WHERE c.user_id = ? ORDER BY c.id DESC`, [userId]);
  const list = rows.map((r) => ({
    ...r, id: Number(r.id), product_id: Number(r.product_id), quantity: Number(r.quantity),
    selected: Number(r.selected) === 1, price: Number(r.price), sales: Number(r.sales || 0)
  }));
  const selectedList = list.filter((i) => i.selected);
  const total = selectedList.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return {
    list, summary: {
      count: list.reduce((n, i) => n + i.quantity, 0),
      selectedCount: selectedList.reduce((n, i) => n + i.quantity, 0),
      totalAmount: Number(total.toFixed(2))
    }
  };
}
async function addCart(userId, productId, quantity = 1) {
  const product = await one('SELECT id FROM zyx_products WHERE id = ?', [productId]);
  if (!product) return null;
  const exist = await one('SELECT id, quantity FROM zyx_cart WHERE user_id = ? AND product_id = ?', [userId, productId]);
  const qty = Math.min(99, Math.max(1, Number(quantity) || 1));
  if (exist) {
    await run('UPDATE zyx_cart SET quantity = ?, selected = 1, updated_at = ? WHERE id = ?', [Number(exist.quantity) + qty, nowSql(), exist.id]);
    return { id: Number(exist.id), merged: true };
  }
  const r = await run('INSERT INTO zyx_cart (user_id, product_id, quantity) VALUES (?, ?, ?)', [userId, productId, qty]);
  return { id: Number(r.insertId), merged: false };
}
async function updateCart(userId, id, patch = {}) {
  const row = await one('SELECT * FROM zyx_cart WHERE id = ? AND user_id = ?', [id, userId]);
  if (!row) return null;
  const quantity = patch.quantity !== undefined ? Math.min(99, Math.max(1, Number(patch.quantity) || 1)) : Number(row.quantity);
  const selected = patch.selected !== undefined ? (patch.selected ? 1 : 0) : Number(row.selected);
  await run('UPDATE zyx_cart SET quantity = ?, selected = ?, updated_at = ? WHERE id = ?', [quantity, selected, nowSql(), id]);
  return { id: Number(id), quantity, selected: selected === 1 };
}
async function removeCart(userId, id) {
  const r = await run('DELETE FROM zyx_cart WHERE id = ? AND user_id = ?', [id, userId]);
  return { removed: Number(r.affectedRows || 0) > 0 };
}
async function selectAllCart(userId, selected) {
  await run('UPDATE zyx_cart SET selected = ?, updated_at = ? WHERE user_id = ?', [selected ? 1 : 0, nowSql(), userId]);
  return { selected: Boolean(selected) };
}

/* ================= 订单 ================= */
function normalizeOrder(row, items = []) {
  return {
    ...row, id: Number(row.id), user_id: Number(row.user_id), total_amount: Number(row.total_amount),
    items: items.map((i) => ({ ...i, id: Number(i.id), product_id: Number(i.product_id), price: Number(i.price), quantity: Number(i.quantity) }))
  };
}
async function createOrder(userId, payload = {}) {
  const fromCart = payload.fromCart !== false;
  let items = [];
  if (fromCart) {
    const rows = await all(
      `SELECT c.id AS cart_id, c.product_id, c.quantity, p.title, p.price, p.cover
         FROM zyx_cart c JOIN zyx_products p ON p.id = c.product_id
        WHERE c.user_id = ? AND c.selected = 1`, [userId]);
    items = rows.map((r) => ({ product_id: Number(r.product_id), quantity: Number(r.quantity), title: r.title, price: Number(r.price), cover: r.cover, cart_id: Number(r.cart_id) }));
  } else {
    for (const it of payload.items || []) {
      const product = await one('SELECT id, title, price, cover FROM zyx_products WHERE id = ?', [it.productId || it.product_id]);
      if (!product) continue;
      items.push({ product_id: Number(product.id), quantity: Math.max(1, Number(it.quantity) || 1), title: product.title, price: Number(product.price), cover: product.cover });
    }
  }
  if (!items.length) return { error: '没有可下单的商品' };

  const total = Number(items.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2));
  const no = orderNo('ZY');
  const r = await run(
    'INSERT INTO zyx_orders (order_no, user_id, total_amount, status, receiver_name, receiver_phone, address, remark, pay_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [no, userId, total, payload.payMethod === 'wechat' ? 'paid' : 'pending',
      String(payload.receiverName || '赵雨欣').slice(0, 30), String(payload.receiverPhone || '138****1029').slice(0, 20),
      String(payload.address || '辽宁省大连市甘井子区软件园路 8 号 大连东软信息学院').slice(0, 200),
      String(payload.remark || '').slice(0, 100), String(payload.payMethod || 'douyin_pay')]);
  const orderId = Number(r.insertId);
  for (const item of items) {
    await run('INSERT INTO zyx_order_items (order_id, product_id, title, cover, price, quantity) VALUES (?, ?, ?, ?, ?, ?)',
      [orderId, item.product_id, item.title, item.cover, item.price, item.quantity]);
  }
  if (fromCart) {
    for (const item of items) await run('DELETE FROM zyx_cart WHERE id = ?', [item.cart_id]);
  }
  return getOrder(userId, orderId);
}
async function listOrders(userId, status = '') {
  const where = status && status !== 'all' ? 'WHERE user_id = ? AND status = ?' : 'WHERE user_id = ?';
  const params = status && status !== 'all' ? [userId, status] : [userId];
  const rows = await all(`SELECT * FROM zyx_orders ${where} ORDER BY id DESC`, params);
  const list = [];
  for (const row of rows) {
    const items = await all('SELECT * FROM zyx_order_items WHERE order_id = ?', [row.id]);
    list.push(normalizeOrder(row, items));
  }
  const counts = {};
  const allRows = await all('SELECT status, COUNT(*) AS c FROM zyx_orders WHERE user_id = ? GROUP BY status', [userId]);
  for (const row of allRows) counts[row.status] = Number(row.c);
  return { list, counts, total: list.length };
}
async function getOrder(userId, id) {
  const row = await one('SELECT * FROM zyx_orders WHERE id = ? AND user_id = ?', [id, userId]);
  if (!row) return null;
  const items = await all('SELECT * FROM zyx_order_items WHERE order_id = ?', [id]);
  return normalizeOrder(row, items);
}
const ORDER_FLOW = { pending: ['paid', 'closed'], paid: ['shipped', 'refunding'], shipped: ['received', 'refunding'], received: [], refunding: ['refunded', 'received'], closed: [], refunded: [] };
async function setOrderStatus(userId, id, action) {
  const order = await one('SELECT * FROM zyx_orders WHERE id = ? AND user_id = ?', [id, userId]);
  if (!order) return null;
  const map = { pay: 'paid', cancel: 'closed', ship: 'shipped', receive: 'received', refund: 'refunding', agreeRefund: 'refunded' };
  const next = map[action];
  if (!next) return { error: '未知操作' };
  if (!(ORDER_FLOW[order.status] || []).includes(next)) return { error: `当前状态 ${order.status} 不能变更为 ${next}` };
  await run('UPDATE zyx_orders SET status = ?, updated_at = ? WHERE id = ?', [next, nowSql(), id]);
  return { id: Number(id), status: next };
}

/* ================= 商品与评价 ================= */
async function getProduct(id) {
  const row = await one('SELECT * FROM zyx_products WHERE id = ?', [id]);
  if (!row) return null;
  const reviews = await all('SELECT * FROM zyx_product_reviews WHERE product_id = ? ORDER BY id DESC LIMIT 20', [id]);
  const avg = await one('SELECT AVG(rating) AS avg_rating, COUNT(*) AS c FROM zyx_product_reviews WHERE product_id = ?', [id]);
  return {
    ...row, id: Number(row.id), price: Number(row.price), sales: Number(row.sales || 0), tags: parseJson(row.tags, []),
    reviews: reviews.map((r) => ({ ...r, id: Number(r.id), rating: Number(r.rating) })),
    reviewCount: Number((avg && avg.c) || 0),
    rating: Number(Number((avg && avg.avg_rating) || 5).toFixed(1))
  };
}
async function addProductReview(userId, productId, payload = {}) {
  const r = await run('INSERT INTO zyx_product_reviews (product_id, user_name, avatar, rating, content) VALUES (?, ?, ?, ?, ?)',
    [productId, String(payload.userName || '赵雨欣').slice(0, 30), payload.avatar || 'images/avatar01.png',
     Math.min(5, Math.max(1, Number(payload.rating) || 5)), String(payload.content || '').slice(0, 300)]);
  return { id: Number(r.insertId) };
}

/* ================= 团购到店 ================= */
async function listGroupbuy({ q = '', category = '', page = 1, pageSize = 20 } = {}) {
  const conds = [];
  const params = [];
  if (q) { conds.push('(title LIKE ? OR shop_name LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (category && category !== '全部') { conds.push('category = ?'); params.push(category); }
  const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
  const total = await count('zyx_groupbuy', where, params);
  const rows = await all(`SELECT * FROM zyx_groupbuy ${where} ORDER BY sold DESC LIMIT ? OFFSET ?`,
    [...params, Number(pageSize), (Number(page) - 1) * Number(pageSize)]);
  return {
    list: rows.map((r) => ({
      ...r, id: Number(r.id), price: Number(r.price), origin_price: Number(r.origin_price),
      sold: Number(r.sold), rating: Number(r.rating), tags: parseJson(r.tags, [])
    })),
    total, page: Number(page), pageSize: Number(pageSize)
  };
}
async function getGroupbuy(id) {
  const row = await one('SELECT * FROM zyx_groupbuy WHERE id = ?', [id]);
  if (!row) return null;
  return { ...row, id: Number(row.id), price: Number(row.price), origin_price: Number(row.origin_price), sold: Number(row.sold), rating: Number(row.rating), tags: parseJson(row.tags, []) };
}
async function buyGroupbuy(userId, id, quantity = 1) {
  const item = await getGroupbuy(id);
  if (!item) return null;
  const qty = Math.min(10, Math.max(1, Number(quantity) || 1));
  const amount = Number((item.price * qty).toFixed(2));
  const r = await run('INSERT INTO zyx_groupbuy_orders (order_no, user_id, groupbuy_id, quantity, amount, status, code) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [orderNo('TUAN'), userId, id, qty, amount, 'unused', 'T' + Date.now().toString().slice(-10)]);
  await run('UPDATE zyx_groupbuy SET sold = sold + ? WHERE id = ?', [qty, id]);
  return { id: Number(r.insertId), amount, quantity: qty, status: 'unused' };
}
async function listGroupbuyOrders(userId) {
  const rows = await all(
    `SELECT o.*, g.title, g.shop_name, g.cover, g.address
       FROM zyx_groupbuy_orders o LEFT JOIN zyx_groupbuy g ON g.id = o.groupbuy_id
      WHERE o.user_id = ? ORDER BY o.id DESC`, [userId]);
  return rows.map((r) => ({ ...r, id: Number(r.id), quantity: Number(r.quantity), amount: Number(r.amount), groupbuy_id: Number(r.groupbuy_id) }));
}

/* ================= 直播间 ================= */
async function listGifts() {
  const rows = await all('SELECT * FROM zyx_live_gifts ORDER BY price ASC');
  return rows.map((r) => ({ ...r, id: Number(r.id), price: Number(r.price) }));
}
async function getLive(id) {
  const row = await one('SELECT * FROM zyx_lives WHERE id = ?', [id]);
  if (!row) return null;
  const giftRows = await all('SELECT * FROM zyx_live_gift_logs WHERE live_id = ? ORDER BY id DESC LIMIT 10', [id]);
  return {
    ...row, id: Number(row.id), viewers: Number(row.viewers), tags: parseJson(row.tags, []),
    gifts: giftRows.map((g) => ({ ...g, id: Number(g.id), count: Number(g.count), amount: Number(g.amount) }))
  };
}
async function listLiveMessages(liveId) {
  const rows = await all('SELECT * FROM zyx_live_messages WHERE live_id = ? ORDER BY id DESC LIMIT 30', [liveId]);
  return rows.reverse().map((r) => ({ ...r, id: Number(r.id), live_id: Number(r.live_id) }));
}
async function addLiveMessage(liveId, userId, userName, content, type = 'chat') {
  const r = await run('INSERT INTO zyx_live_messages (live_id, user_id, user_name, avatar, content, type) VALUES (?, ?, ?, ?, ?, ?)',
    [liveId, userId, String(userName || '观众').slice(0, 30), 'images/avatar01.png', String(content || '').slice(0, 200), type]);
  return { id: Number(r.insertId), liveId: Number(liveId), userName, content, type };
}
async function sendGift(userId, liveId, giftId, count = 1) {
  const gift = await one('SELECT * FROM zyx_live_gifts WHERE id = ?', [giftId]);
  if (!gift) return { error: '礼物不存在' };
  const live = await one('SELECT id FROM zyx_lives WHERE id = ?', [liveId]);
  if (!live) return { error: '直播间不存在' };
  const qty = Math.min(99, Math.max(1, Number(count) || 1));
  const amount = Number(gift.price) * qty;
  const wallet = await getWallet(userId);
  if (wallet.balance < amount) return { error: '余额不足，请先充值' };

  await run('INSERT INTO zyx_live_gift_logs (live_id, user_id, user_name, gift_id, gift_name, count, amount) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [liveId, userId, '赵雨欣', giftId, gift.name, qty, amount]);
  await addLiveMessage(liveId, userId, '赵雨欣', `送出 ${gift.name} x${qty}`, 'gift');
  await run('UPDATE zyx_wallet SET balance = balance - ?, total_expense = total_expense + ?, updated_at = ? WHERE user_id = ?',
    [amount, amount, nowSql(), userId]);
  await run('INSERT INTO zyx_wallet_logs (user_id, type, amount, title, status) VALUES (?, ?, ?, ?, ?)',
    [userId, 'expense', amount, `直播送出 ${gift.name} x${qty}`, 'success']);
  const after = await getWallet(userId);
  return { giftName: gift.name, count: qty, amount, balance: after.balance };
}

/* ================= 自动字幕 ================= */
async function listSubtitle(videoId) {
  const row = await one('SELECT * FROM zyx_subtitles WHERE video_id = ? ORDER BY id DESC LIMIT 1', [videoId]);
  if (!row) return null;
  return { ...row, id: Number(row.id), video_id: Number(row.video_id), segments: parseJson(row.segments, []) };
}
async function saveSubtitle(videoId, segments, source = 'asr') {
  const text = JSON.stringify(Array.isArray(segments) ? segments.slice(0, 200) : []);
  const exist = await one('SELECT id FROM zyx_subtitles WHERE video_id = ?', [videoId]);
  if (exist) {
    await run('UPDATE zyx_subtitles SET segments = ?, source = ?, status = ? WHERE id = ?', [text, source, 'done', exist.id]);
    return { id: Number(exist.id), updated: true };
  }
  const r = await run('INSERT INTO zyx_subtitles (video_id, language, segments, source, status) VALUES (?, ?, ?, ?, ?)', [videoId, 'zh', text, source, 'done']);
  return { id: Number(r.insertId), updated: false };
}

/* ================= 模板跟拍 ================= */
async function listTemplates({ q = '', category = '' } = {}) {
  const conds = [];
  const params = [];
  if (q) { conds.push('(title LIKE ? OR music_title LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (category && category !== '全部') { conds.push('category = ?'); params.push(category); }
  const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
  const rows = await all(`SELECT * FROM zyx_templates ${where} ORDER BY use_count DESC`, params);
  return rows.map((r) => ({ ...r, id: Number(r.id), duration: Number(r.duration), use_count: Number(r.use_count), video_id: Number(r.video_id) }));
}
async function useTemplate(id) {
  await run('UPDATE zyx_templates SET use_count = use_count + 1 WHERE id = ?', [id]);
  const row = await one('SELECT * FROM zyx_templates WHERE id = ?', [id]);
  if (!row) return null;
  return { ...row, id: Number(row.id), use_count: Number(row.use_count) };
}

/* ================= 作品数据分析 ================= */
async function workStats(authorName = '赵雨欣') {
  let works = await all(
    'SELECT id, title, cover, views, likes, status, created_at FROM zyx_videos WHERE author_name = ? ORDER BY id ASC',
    [authorName]);
  /* 演示账号名下的作品不足 2 条时，统计全部作品，保证页面有 8 条可分析数据 */
  if (works.length < 2) {
    works = await all('SELECT id, title, cover, views, likes, status, created_at FROM zyx_videos ORDER BY id ASC');
  }
  const ids = works.map((w) => Number(w.id));
  let trend = [];
  let metrics = [];
  if (ids.length) {
    const marks = ids.map(() => '?').join(',');
    metrics = await all(`SELECT video_id, stat_date, views, likes, comments, shares FROM zyx_work_metrics WHERE video_id IN (${marks}) ORDER BY stat_date ASC`, ids);
    const byDate = new Map();
    for (const row of metrics) {
      const key = dateKey(row.stat_date);
      const cur = byDate.get(key) || { date: key, views: 0, likes: 0, comments: 0, shares: 0 };
      cur.views += Number(row.views || 0);
      cur.likes += Number(row.likes || 0);
      cur.comments += Number(row.comments || 0);
      cur.shares += Number(row.shares || 0);
      byDate.set(key, cur);
    }
    trend = [...byDate.values()].slice(-7);
  }

  const worksWithStats = works.map((w) => {
    const mine = metrics.filter((m) => Number(m.video_id) === Number(w.id));
    const sum = mine.reduce((acc, m) => {
      acc.views += Number(m.views || 0); acc.likes += Number(m.likes || 0);
      acc.comments += Number(m.comments || 0); acc.shares += Number(m.shares || 0);
      return acc;
    }, { views: 0, likes: 0, comments: 0, shares: 0 });
    return {
      id: Number(w.id), title: w.title, cover: w.cover, status: w.status,
      views: sum.views || Number(w.views || 0), likes: sum.likes || Number(w.likes || 0),
      comments: sum.comments || communityStore.countComments(w.id),
      shares: sum.shares, favorites: communityStore.countFavorites(w.id)
    };
  });

  const summary = worksWithStats.reduce((acc, w) => {
    acc.works += 1; acc.views += w.views; acc.likes += w.likes; acc.comments += w.comments;
    acc.shares += w.shares; acc.favorites += w.favorites;
    return acc;
  }, { works: 0, views: 0, likes: 0, comments: 0, shares: 0, favorites: 0 });

  return { authorName, summary, works: worksWithStats, trend };
}

/* ================= 互动消息 ================= */
async function listNotifications(userId, type = '') {
  const where = type && type !== 'all' ? 'WHERE user_id = ? AND type = ?' : 'WHERE user_id = ?';
  const params = type && type !== 'all' ? [userId, type] : [userId];
  const rows = await all(`SELECT * FROM zyx_notifications ${where} ORDER BY id DESC LIMIT 60`, params);
  const counts = {};
  const allRows = await all('SELECT type, COUNT(*) AS c, SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) AS u FROM zyx_notifications WHERE user_id = ? GROUP BY type', [userId]);
  for (const row of allRows) counts[row.type] = { total: Number(row.c), unread: Number(row.u || 0) };
  return {
    list: rows.map((r) => ({ ...r, id: Number(r.id), video_id: Number(r.video_id), is_read: Number(r.is_read) === 1 })),
    counts,
    unread: Object.values(counts).reduce((n, c) => n + c.unread, 0)
  };
}
async function markNotificationRead(userId, id) {
  const r = await run('UPDATE zyx_notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [id, userId]);
  return { updated: Number(r.affectedRows || 0) > 0 };
}
async function markAllNotificationsRead(userId) {
  const r = await run('UPDATE zyx_notifications SET is_read = 1 WHERE user_id = ?', [userId]);
  return { updated: Number(r.affectedRows || 0) };
}
async function addNotification(userId, payload = {}) {
  const r = await run('INSERT INTO zyx_notifications (user_id, type, actor_name, actor_avatar, content, video_id) VALUES (?, ?, ?, ?, ?, ?)',
    [userId, payload.type || 'system', String(payload.actorName || '抖音小助手').slice(0, 40), payload.actorAvatar || 'images/avatar01.png',
     String(payload.content || '').slice(0, 200), payload.videoId || 0]);
  return { id: Number(r.insertId) };
}

/* ================= 群聊 ================= */
async function listGroups(userId) {
  const rows = await all('SELECT * FROM zyx_group_chats ORDER BY id ASC');
  const list = [];
  for (const row of rows) {
    const last = await one('SELECT content, user_name, created_at FROM zyx_group_messages WHERE group_id = ? ORDER BY id DESC LIMIT 1', [row.id]);
    list.push({
      ...row, id: Number(row.id), owner_id: Number(row.owner_id), member_count: Number(row.member_count),
      last_message: last ? last.content : '', last_user: last ? last.user_name : '', last_time: last ? last.created_at : row.created_at
    });
  }
  return list;
}
async function getGroup(id) {
  const row = await one('SELECT * FROM zyx_group_chats WHERE id = ?', [id]);
  if (!row) return null;
  const messages = await all('SELECT * FROM zyx_group_messages WHERE group_id = ? ORDER BY id ASC LIMIT 200', [id]);
  return {
    ...row, id: Number(row.id), owner_id: Number(row.owner_id), member_count: Number(row.member_count),
    messages: messages.map((m) => ({ ...m, id: Number(m.id), group_id: Number(m.group_id) }))
  };
}
async function sendGroupMessage(groupId, userId, userName, content) {
  const group = await one('SELECT id FROM zyx_group_chats WHERE id = ?', [groupId]);
  if (!group) return null;
  const r = await run('INSERT INTO zyx_group_messages (group_id, user_id, user_name, avatar, content) VALUES (?, ?, ?, ?, ?)',
    [groupId, userId, String(userName || '赵雨欣').slice(0, 30), 'images/avatar01.png', String(content || '').slice(0, 400)]);
  return { id: Number(r.insertId), groupId: Number(groupId), userName, content, created_at: nowSql() };
}

/* ================= 用户设置 ================= */
const SETTING_FIELDS = ['teen_mode', 'private_account', 'allow_download', 'notify_like', 'notify_comment', 'notify_follow', 'dark_mode', 'language', 'font_size', 'screen_time_limit', 'bind_wechat', 'bind_qq', 'bind_weibo'];
const BOOL_FIELDS = ['teen_mode', 'private_account', 'allow_download', 'notify_like', 'notify_comment', 'notify_follow', 'bind_wechat', 'bind_qq', 'bind_weibo'];
async function getSettings(userId) {
  let row = await one('SELECT * FROM zyx_user_settings WHERE user_id = ?', [userId]);
  if (!row) {
    await run('INSERT INTO zyx_user_settings (user_id) VALUES (?)', [userId]);
    row = await one('SELECT * FROM zyx_user_settings WHERE user_id = ?', [userId]);
  }
  const data = { userId: Number(userId) };
  for (const field of SETTING_FIELDS) {
    if (BOOL_FIELDS.includes(field)) data[field] = Number(row[field]) === 1;
    else if (field === 'screen_time_limit') data[field] = Number(row[field] || 0);
    else data[field] = row[field];
  }
  data.updated_at = row.updated_at;
  return data;
}
async function saveSettings(userId, patch = {}) {
  const cur = await getSettings(userId);
  const next = { ...cur };
  for (const field of SETTING_FIELDS) {
    if (patch[field] === undefined) continue;
    if (BOOL_FIELDS.includes(field)) next[field] = patch[field] ? 1 : 0;
    else if (field === 'screen_time_limit') next[field] = Math.min(1440, Math.max(0, Number(patch[field]) || 0));
    else next[field] = String(patch[field]).slice(0, 20);
  }
  await run(
    `UPDATE zyx_user_settings SET teen_mode = ?, private_account = ?, allow_download = ?, notify_like = ?,
      notify_comment = ?, notify_follow = ?, dark_mode = ?, language = ?, font_size = ?,
      screen_time_limit = ?, bind_wechat = ?, bind_qq = ?, bind_weibo = ?, updated_at = ? WHERE user_id = ?`,
    [next.teen_mode, next.private_account, next.allow_download, next.notify_like, next.notify_comment,
     next.notify_follow, next.dark_mode, next.language, next.font_size, next.screen_time_limit,
     next.bind_wechat, next.bind_qq, next.bind_weibo, nowSql(), userId]);
  return getSettings(userId);
}

/* ================= 钱包 ================= */
async function getWallet(userId) {
  let row = await one('SELECT * FROM zyx_wallet WHERE user_id = ?', [userId]);
  if (!row) {
    await run('INSERT INTO zyx_wallet (user_id) VALUES (?)', [userId]);
    row = await one('SELECT * FROM zyx_wallet WHERE user_id = ?', [userId]);
  }
  const logs = await all('SELECT * FROM zyx_wallet_logs WHERE user_id = ? ORDER BY id DESC LIMIT 30', [userId]);
  return {
    userId: Number(userId),
    balance: Number(Number(row.balance).toFixed(2)),
    coin: Number(row.coin),
    totalIncome: Number(Number(row.total_income).toFixed(2)),
    totalExpense: Number(Number(row.total_expense).toFixed(2)),
    logs: logs.map((l) => ({ ...l, id: Number(l.id), amount: Number(l.amount) }))
  };
}
async function rechargeWallet(userId, amount) {
  const value = Math.min(5000, Math.max(1, Number(amount) || 0));
  if (!value) return { error: '充值金额不合法' };
  await run('UPDATE zyx_wallet SET balance = balance + ?, coin = coin + ?, updated_at = ? WHERE user_id = ?',
    [value, Math.round(value * 10), nowSql(), userId]);
  await run('INSERT INTO zyx_wallet_logs (user_id, type, amount, title, status) VALUES (?, ?, ?, ?, ?)',
    [userId, 'recharge', value, '抖音支付充值', 'success']);
  return getWallet(userId);
}
async function withdrawWallet(userId, amount) {
  const wallet = await getWallet(userId);
  const value = Number(amount) || 0;
  if (value < 1) return { error: '提现金额至少 1 元' };
  if (value > wallet.balance) return { error: '可提现余额不足' };
  await run('UPDATE zyx_wallet SET balance = balance - ?, updated_at = ? WHERE user_id = ?', [value, nowSql(), userId]);
  await run('INSERT INTO zyx_wallet_logs (user_id, type, amount, title, status) VALUES (?, ?, ?, ?, ?)',
    [userId, 'withdraw', value, '提现到银行卡', 'success']);
  return getWallet(userId);
}

module.exports = {
  init,
  /* 观看 */
  addWatchLater, removeWatchLater, listWatchLater, clearWatchLater,
  listFolders, createFolder, updateFolder, deleteFolder, addFavoriteItem, removeFavoriteItem, listFolderVideos,
  getPlayback, savePlayback, QUALITIES,
  listCastDevices, addCastLog, listCastLogs,
  listCollections, getCollection,
  /* 电商 */
  listCart, addCart, updateCart, removeCart, selectAllCart,
  createOrder, listOrders, getOrder, setOrderStatus,
  getProduct, addProductReview,
  listGroupbuy, getGroupbuy, buyGroupbuy, listGroupbuyOrders,
  /* 直播 */
  listGifts, getLive, listLiveMessages, addLiveMessage, sendGift,
  /* 创作 */
  listSubtitle, saveSubtitle, listTemplates, useTemplate, workStats,
  /* 消息 */
  listNotifications, markNotificationRead, markAllNotificationsRead, addNotification,
  listGroups, getGroup, sendGroupMessage,
  /* 设置与钱包 */
  getSettings, saveSettings, getWallet, rechargeWallet, withdrawWallet
};
