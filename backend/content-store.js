/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * content-store.js —— 抖音作品、分类与用户数据层
 * 支持 Supabase / MySQL / 本地内存降级；作者：24001011029 赵雨欣；时间：2026-12-04
 */
const mysql = require('mysql2/promise');
const supabase = require('./supabase');
const { hashPassword } = require('./security');

let mode = 'memory';
let pool = null;
const isSql = () => mode === 'mysql' || mode === 'sqlite';
const memory = { videos: [], categories: [], users: [], news: [], gallery: [], music: [], products: [], lives: [], seq: { video: 0, category: 0, user: 0, news: 0, gallery: 0, music: 0, product: 0, live: 0 } };

const demoCategories = [
  { name: '校园生活', description: '校园日常与学习记录', color: '#FE2C55', sort_order: 1 },
  { name: '大连美食', description: '大连本地探店与美食分享', color: '#FF8A34', sort_order: 2 },
  { name: '旅行风景', description: '城市漫游、徒步与自然风光', color: '#25BFD0', sort_order: 3 },
  { name: '音乐舞蹈', description: '音乐、舞蹈与创意演绎', color: '#9B6BFF', sort_order: 4 },
  { name: '知识分享', description: '实用技巧与经验分享', color: '#2DB872', sort_order: 5 },
  { name: '影视剪辑', description: '剪辑技巧与影视二创', color: '#F45B9B', sort_order: 6 },
  { name: '运动健身', description: '健身动作、跑步与户外运动', color: '#3D7BFF', sort_order: 7 },
  { name: '好物推荐', description: '数码、美妆与生活好物测评', color: '#E5A100', sort_order: 8 }
];

const demoVideos = [
  { title: '大连海边日落，像给城市加了一层滤镜', description: '傍晚沿着海边慢慢走，等到天空变成橘粉色。分享一个适合周末散步的日落机位。', cover: 'images/douyin-cover-sunset.png', author_name: '赵雨欣', category_id: 3, views: 986200, likes: 36400, status: 'published', tags: ['大连', '日落', '旅行'], video_url: 'videos/zyx_video01.mp4', location: '大连' },
  { title: '深夜食堂探店：校门口这碗麻辣烫太满足', description: '从选菜、称重到出锅都拍给你看，人均不到三十元，适合下课后来一碗。', cover: 'images/douyin-cover-malatang.png', author_name: '拽爸吴喊喊', category_id: 2, views: 752400, likes: 28100, status: 'published', tags: ['美食', '探店', '校园'], video_url: 'videos/zyx_video02.mp4', location: '大连' },
  { title: '周末山野徒步路线，新手也能轻松出片', description: '路线、补水点和拍照位置一次说清楚。建议穿防滑鞋，出发前查看天气。', cover: 'images/douyin-cover-hiking.png', author_name: '山海慢行', category_id: 3, views: 631800, likes: 19900, status: 'published', tags: ['徒步', '旅行', '攻略'], video_url: 'videos/zyx_video03.mp4', location: '上海' },
  { title: '一分钟学会拍出干净的校园 vlog', description: '先找一束自然光，再用近景和远景交替剪辑，普通校园也能拍得很有故事感。', cover: 'images/douyin-cover-campus-vlog.png', author_name: '阿欣的镜头', category_id: 1, views: 528500, likes: 17200, status: 'published', tags: ['校园', '摄影', 'vlog'], video_url: 'videos/zyx_video01.mp4', location: '北京' },
  { title: '这段舞蹈翻跳，副歌卡点也太舒服了', description: '练习记录：把副歌节奏拆成四拍，先慢速熟悉动作，再跟音乐完整跳一遍。', cover: 'images/douyin-cover-dance.png', author_name: '小鹿同学', category_id: 4, views: 470100, likes: 15800, status: 'published', tags: ['舞蹈', '音乐', '翻跳'], video_url: 'videos/zyx_video02.mp4', location: '广州' },
  { title: '猫咪第一次见到自动逗猫玩具的反应', description: '本来想让它运动一下，没想到它先观察了五分钟，最后把玩具当成了新朋友。', cover: 'images/douyin-cover-cat.png', author_name: '猫猫观察员', category_id: 1, views: 412700, likes: 14600, status: 'published', tags: ['萌宠', '日常'], video_url: 'videos/zyx_video03.mp4', location: '深圳' },
  { title: '大连周末散步地图：海边到咖啡馆', description: '一条慢节奏城市路线，适合拍照、散步和找一家喜欢的咖啡馆坐一会儿。', cover: 'images/douyin-cover-dalian-cafe.png', author_name: '海风日记', category_id: 3, views: 388900, likes: 12100, status: 'published', tags: ['大连', '城市漫步'], video_url: 'videos/zyx_video01.mp4', location: '成都' },
  { title: '期末周复习怎么安排？试试这张时间表', description: '把任务拆小，先完成最重要的一项，每学习一段时间就起来活动一下。', cover: 'images/douyin-cover-study.png', author_name: '认真但不焦虑', category_id: 5, views: 305300, likes: 9800, status: 'published', tags: ['学习', '效率', '校园'], video_url: 'videos/zyx_video02.mp4', location: '大连' }
];

const demoMusic = [
  { title: '起风了', artist: '买辣椒也用券', cover: 'images/douyin-cover-sunset.png', duration: 326, hot: 9820000, tags: ['治愈', '民谣'] },
  { title: '晴天', artist: '周杰伦', cover: 'images/douyin-cover-campus-vlog.png', duration: 269, hot: 12500000, tags: ['经典', '流行'] },
  { title: '小城夏天', artist: 'LBI利比', cover: 'images/douyin-cover-malatang.png', duration: 198, hot: 5600000, tags: ['夏日', '轻快'] },
  { title: '海阔天空', artist: 'Beyond', cover: 'images/douyin-cover-hiking.png', duration: 326, hot: 8900000, tags: ['励志', '摇滚'] },
  { title: '光年之外', artist: '邓紫棋', cover: 'images/douyin-cover-dance.png', duration: 235, hot: 7300000, tags: ['影视', '抒情'] },
  { title: '孤勇者', artist: '陈奕迅', cover: 'images/douyin-cover-cat.png', duration: 262, hot: 15600000, tags: ['热血', '游戏'] },
  { title: '夜曲', artist: '周杰伦', cover: 'images/douyin-cover-dalian-cafe.png', duration: 232, hot: 6700000, tags: ['经典', 'R&B'] },
  { title: '成都', artist: '赵雷', cover: 'images/douyin-cover-study.png', duration: 328, hot: 8100000, tags: ['民谣', '城市'] }
];

const demoProducts = [
  { title: '无线蓝牙耳机 主动降噪', price: 199.0, cover: 'images/douyin-cover-campus-vlog.png', sales: 12800, shop: '数码严选', tags: ['数码', '耳机'] },
  { title: '便携三脚架 手机直播支架', price: 49.9, cover: 'images/douyin-cover-hiking.png', sales: 8600, shop: '影像配件铺', tags: ['摄影', '支架'] },
  { title: '校园风百搭双肩背包', price: 129.0, cover: 'images/douyin-cover-study.png', sales: 23400, shop: '青春背包馆', tags: ['校园', '箱包'] },
  { title: '手持云台稳定器', price: 359.0, cover: 'images/douyin-cover-dance.png', sales: 5400, shop: '影像配件铺', tags: ['摄影', '稳定器'] },
  { title: '大容量运动水壶', price: 39.9, cover: 'images/douyin-cover-cat.png', sales: 15600, shop: '户外生活馆', tags: ['运动', '户外'] },
  { title: '桌面 LED 补光灯', price: 79.0, cover: 'images/douyin-cover-sunset.png', sales: 9800, shop: '影像配件铺', tags: ['摄影', '灯光'] },
  { title: '机械键盘 青轴 87 键', price: 249.0, cover: 'images/douyin-cover-malatang.png', sales: 11200, shop: '数码严选', tags: ['数码', '键盘'] },
  { title: '大连特产海鲜零食礼包', price: 89.0, cover: 'images/douyin-cover-dalian-cafe.png', sales: 18700, shop: '大连味道', tags: ['美食', '特产'] }
];

const demoLives = [
  { title: '大连海边日落慢直播', anchor: '海风日记', cover: 'images/douyin-cover-sunset.png', viewers: 12800, category: '旅行', tags: ['慢直播', '日落'], status: 'living' },
  { title: '校园自习室一起学', anchor: '学长笔记', cover: 'images/douyin-cover-study.png', viewers: 8600, category: '校园', tags: ['陪伴学习'], status: 'living' },
  { title: '美食探店直播', anchor: '糖糖探店', cover: 'images/douyin-cover-malatang.png', viewers: 15400, category: '美食', tags: ['探店'], status: 'living' },
  { title: '舞蹈跟练直播间', anchor: '小鹿同学', cover: 'images/douyin-cover-dance.png', viewers: 9200, category: '舞蹈', tags: ['跟练'], status: 'living' },
  { title: '数码新品开箱', anchor: '数码严选', cover: 'images/douyin-cover-campus-vlog.png', viewers: 6700, category: '数码', tags: ['开箱'], status: 'living' },
  { title: '户外徒步实况回放', anchor: '山海慢行', cover: 'images/douyin-cover-hiking.png', viewers: 4300, category: '旅行', tags: ['户外'], status: 'replay' },
  { title: '期末复习答疑', anchor: '认真但不焦虑', cover: 'images/douyin-cover-cat.png', viewers: 11200, category: '知识', tags: ['答疑'], status: 'living' },
  { title: '猫咪日常陪伴直播', anchor: '猫猫观察员', cover: 'images/douyin-cover-dalian-cafe.png', viewers: 7800, category: '萌宠', tags: ['云吸猫'], status: 'living' }
];

const demoUsers = [
  { name: '小鹿同学', email: 'xiaolu@douyin.local', role: 'user', status: 'active', avatar: 'images/avatar02.png' },
  { name: '海风日记', email: 'haifeng@douyin.local', role: 'user', status: 'active', avatar: 'images/avatar03.png' },
  { name: '阿欣的镜头', email: 'axin@douyin.local', role: 'user', status: 'active', avatar: 'images/avatar01.png' },
  { name: '山海慢行', email: 'shanhai@douyin.local', role: 'user', status: 'active', avatar: 'images/avatar02.png' },
  { name: '猫猫观察员', email: 'maomao@douyin.local', role: 'user', status: 'active', avatar: 'images/avatar03.png' },
  { name: '糖糖探店', email: 'tangtang@douyin.local', role: 'user', status: 'disabled', avatar: 'images/avatar01.png' },
  { name: '学长笔记', email: 'xuezhang@douyin.local', role: 'user', status: 'active', avatar: 'images/avatar02.png' }
];

const demoNews = [
  { title: '国产大模型推理成本再降，端侧部署成新焦点', summary: '多家厂商公布新一代推理方案，单位 Token 成本继续下降。', content: '在本周的行业沟通会上，多家国产大模型厂商公布了面向端侧设备的推理优化方案，通过量化、蒸馏与算子融合，把常见问答场景的推理成本进一步压低。业内认为，端侧部署将率先在输入法、相册检索与离线客服等场景落地。', source: '科技日报', published_at: '2026-11-24 09:30:00' },
  { title: '开源社区发布新一代前端构建工具', summary: '冷启动速度提升，原生支持按路由拆包。', content: '开源社区本周发布新一代前端构建工具，主打更快的冷启动与更细粒度的按路由拆包。项目维护者表示，新版本在不引入额外运行时依赖的前提下，把中型项目的构建时间缩短了约三成。', source: 'InfoQ', published_at: '2026-11-23 15:10:00' },
  { title: '高校实验室推出低功耗边缘计算芯片', summary: '面向视觉识别场景，功耗控制在毫瓦级。', content: '某高校实验室公开了一款面向视觉识别场景的低功耗边缘计算芯片，在保持毫瓦级功耗的同时支持常见卷积网络推理。研究团队计划开放开发板与示例代码，用于教学与课程设计。', source: '中国科学报', published_at: '2026-11-22 11:05:00' },
  { title: '浏览器原生 AI 接口进入实验阶段', summary: '开发者可在前端直接调用本地模型能力。', content: '浏览器厂商在最新实验版本中开放了原生 AI 接口，开发者可以在用户授权后调用本地模型完成摘要、翻译等任务。规范仍处于草案阶段，厂商提醒生产环境需做好能力探测与降级处理。', source: 'MDN 观察', published_at: '2026-11-21 18:20:00' },
  { title: '数据库厂商发布向量检索新版本', summary: '支持混合查询与更细的资源隔离。', content: '数据库厂商发布向量检索新版本，新增向量与关键词混合查询能力，并改进了多租户下的资源隔离。官方基准显示，在千万级向量规模下，Top-K 查询延迟保持稳定。', source: '数据库周刊', published_at: '2026-11-20 10:00:00' },
  { title: '多模态语音识别在课堂场景落地', summary: '结合板书画面提升专业术语识别率。', content: '教育技术团队公布了一项课堂场景的多模态语音识别实践，通过结合板书画面与课程词表，专业术语识别率明显提升。系统支持实时字幕与课后逐字稿导出。', source: '教育技术观察', published_at: '2026-11-19 16:40:00' },
  { title: '国内云计算厂商上线 Serverless GPU', summary: '按秒计费，适合短时推理任务。', content: '国内云计算厂商上线 Serverless GPU 服务，支持按秒计费与自动缩容，适合图像生成、语音转写等短时推理任务。平台同时提供冷启动优化与队列管理能力。', source: '云原生社区', published_at: '2026-11-18 14:15:00' },
  { title: '网络安全周提醒：接口密钥不得写入前端', summary: '密钥泄露仍是常见安全风险。', content: '网络安全周发布提醒，接口密钥、数据库口令等敏感信息不得写入前端代码或提交到公开仓库，应统一放在服务端环境变量中，并配合最小权限与访问日志进行管理。', source: '网络安全办', published_at: '2026-11-17 09:00:00' }
];

const demoGallery = [
  { title: '海边日落的橘粉色天空', image: 'images/douyin-cover-sunset.png', category: '旅行', description: '傍晚沿海边散步拍下的日落机位。', sort_order: 1 },
  { title: '校门口麻辣烫探店记录', image: 'images/douyin-cover-malatang.png', category: '美食', description: '人均不到三十元的下课食堂。', sort_order: 2 },
  { title: '周末山野徒步路线', image: 'images/douyin-cover-hiking.png', category: '旅行', description: '新手也能轻松出片的轻徒步路线。', sort_order: 3 },
  { title: '校园 vlog 拍摄练习', image: 'images/douyin-cover-campus-vlog.png', category: '校园', description: '自然光与近远景交替的拍摄练习。', sort_order: 4 },
  { title: '副歌卡点舞蹈翻跳', image: 'images/douyin-cover-dance.png', category: '舞蹈', description: '把副歌拆成四拍慢速练习。', sort_order: 5 },
  { title: '猫咪与自动逗猫玩具', image: 'images/douyin-cover-cat.png', category: '校园', description: '观察五分钟后的第一次互动。', sort_order: 6 },
  { title: '海边到咖啡馆的散步地图', image: 'images/douyin-cover-dalian-cafe.png', category: '旅行', description: '慢节奏城市路线与咖啡馆记录。', sort_order: 7 },
  { title: '期末周复习时间表', image: 'images/douyin-cover-study.png', category: '校园', description: '把任务拆小、按区块推进的复习方法。', sort_order: 8 }
];

const legacyCoverMap = {
  'images/cover01.png': 'images/douyin-cover-sunset.png',
  'images/cover02.png': 'images/douyin-cover-malatang.png',
  'images/cover03.png': 'images/douyin-cover-hiking.png',
  'images/cover04.png': 'images/douyin-cover-campus-vlog.png',
  'images/cover05.png': 'images/douyin-cover-dance.png',
  'images/cover06.png': 'images/douyin-cover-cat.png',
  'images/cover07.png': 'images/douyin-cover-dalian-cafe.png',
  'images/cover08.png': 'images/douyin-cover-study.png'
};

/* 字段迁移：表已存在时安全补列（MySQL 查 information_schema，SQLite 查 PRAGMA） */
async function columnExists(table, column) {
  if (mode === 'sqlite') {
    const [cols] = await pool.query(`PRAGMA table_info(${table})`);
    return Array.isArray(cols) && cols.some((c) => c.name === column);
  }
  const [[row]] = await pool.query('SELECT COUNT(*) AS c FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?', [table, column]);
  return Number(row.c) > 0;
}
async function ensureColumn(table, column, definition) {
  if (await columnExists(table, column)) return;
  await pool.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}
/* 旧库补列后，把空的 video_url / location 回填为演示值 */
async function backfillVideoMedia() {
  if (!isSql()) return;
  const poolUrls = ['videos/zyx_video01.mp4', 'videos/zyx_video02.mp4', 'videos/zyx_video03.mp4'];
  const poolCities = ['大连', '大连', '上海', '北京', '广州', '深圳', '成都', '大连'];
  const [rows] = await pool.query("SELECT id FROM zyx_videos WHERE video_url = '' OR location = ''");
  for (const row of rows) {
    const idx = (Number(row.id) - 1) % 3;
    const cityIdx = (Number(row.id) - 1) % poolCities.length;
    await pool.query('UPDATE zyx_videos SET video_url = ?, location = ? WHERE id = ?', [poolUrls[idx], poolCities[cityIdx], row.id]);
  }
}
async function ensureVideoColumns() {
  if (!isSql()) return;
  await ensureColumn('zyx_videos', 'video_url', "VARCHAR(255) NOT NULL DEFAULT ''");
  await ensureColumn('zyx_videos', 'location', "VARCHAR(80) NOT NULL DEFAULT ''");
  await backfillVideoMedia();
}

/* 个人资料扩展列：老库启动时自动补齐，保证编辑资料可持久化 */
async function ensureUserColumns() {
  if (!isSql()) return;
  await ensureColumn('zyx_app_users', 'bio', "VARCHAR(120) NOT NULL DEFAULT ''");
  await ensureColumn('zyx_app_users', 'cover', "VARCHAR(255) NOT NULL DEFAULT 'images/zyx_me_cover.png'");
  await ensureColumn('zyx_app_users', 'douyin_id', "VARCHAR(40) NOT NULL DEFAULT ''");
  await ensureColumn('zyx_app_users', 'gender', "VARCHAR(10) NOT NULL DEFAULT ''");
  await ensureColumn('zyx_app_users', 'birthday', "VARCHAR(20) NOT NULL DEFAULT ''");
  await ensureColumn('zyx_app_users', 'location', "VARCHAR(80) NOT NULL DEFAULT ''");
  await ensureColumn('zyx_app_users', 'phone', "VARCHAR(30) NOT NULL DEFAULT ''");
  await backfillUserProfile();
}

/* 老账号补默认抖音号：取邮箱 @ 前面的部分 */
async function backfillUserProfile() {
  const [rows] = await pool.query("SELECT id, email FROM zyx_app_users WHERE douyin_id = '' OR douyin_id IS NULL");
  for (const row of rows) {
    const local = String(row.email || '').split('@')[0].replace(/[^A-Za-z0-9_.-]/g, '') || ('user' + row.id);
    await pool.query('UPDATE zyx_app_users SET douyin_id = ? WHERE id = ?', [local, row.id]);
  }
}

function nowSql() { return new Date().toISOString().slice(0, 19).replace('T', ' '); }
function parseJson(value, fallback = []) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return fallback;
  try { return JSON.parse(value); } catch (_) { return fallback; }
}
function safeUser(row) {
  if (!row) return null;
  const { password_hash, ...user } = row;
  return { ...user, id: Number(user.id) };
}
function normalizeVideo(row) {
  if (!row) return null;
  return { ...row, cover: legacyCoverMap[row.cover] || row.cover, id: Number(row.id), category_id: Number(row.category_id), views: Number(row.views || 0), likes: Number(row.likes || 0), tags: parseJson(row.tags) };
}

async function init(storageMode) {
  if (storageMode === 'mysql') {
    mode = 'mysql';
    pool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'douyin_llm', charset: 'utf8mb4', timezone: '+08:00',
      waitForConnections: true, connectionLimit: 8
    });
    await createMysqlTables();
    await seedMysql();
  } else if (storageMode === 'supabase') {
    mode = 'supabase';
    await supabase.select('zyx_categories', { limit: 1 });
    await supabase.select('zyx_videos', { limit: 1 });
    await supabase.select('zyx_app_users', { limit: 1 });
    await seedSupabase();
  } else if (storageMode === 'sqlite') {
    mode = 'sqlite';
    pool = require('./sqlite');
    await createMysqlTables();
    await seedMysql();
  } else {
    mode = 'memory';
    await seedMemory();
  }
  console.log(`[content-store] ${mode} 数据层已就绪`);
}

async function createMysqlTables() {
  await pool.query(`CREATE TABLE IF NOT EXISTS zyx_categories (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(60) NOT NULL UNIQUE, description VARCHAR(255) NOT NULL DEFAULT '',
    color VARCHAR(16) NOT NULL DEFAULT '#FE2C55', sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS zyx_app_users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(60) NOT NULL, email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(180) NOT NULL, role ENUM('admin','user') NOT NULL DEFAULT 'user',
    status ENUM('active','disabled') NOT NULL DEFAULT 'active', avatar VARCHAR(255) NOT NULL DEFAULT 'images/avatar01.png',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS zyx_videos (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL, description TEXT NOT NULL, cover VARCHAR(255) NOT NULL,
    author_name VARCHAR(80) NOT NULL, category_id BIGINT UNSIGNED NOT NULL,
    views BIGINT UNSIGNED NOT NULL DEFAULT 0, likes BIGINT UNSIGNED NOT NULL DEFAULT 0,
    status ENUM('published','draft') NOT NULL DEFAULT 'published', tags JSON NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_video_category (category_id), KEY idx_video_status (status),
    CONSTRAINT fk_videos_category FOREIGN KEY (category_id) REFERENCES zyx_categories(id) ON DELETE RESTRICT
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await ensureVideoColumns();
  await ensureUserColumns();

  await pool.query(`CREATE TABLE IF NOT EXISTS zyx_music (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(120) NOT NULL, artist VARCHAR(80) NOT NULL DEFAULT '',
    cover VARCHAR(255) NOT NULL DEFAULT '', duration INT NOT NULL DEFAULT 0,
    hot BIGINT UNSIGNED NOT NULL DEFAULT 0, tags JSON NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await pool.query(`CREATE TABLE IF NOT EXISTS zyx_products (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL, price DECIMAL(10,2) NOT NULL DEFAULT 0,
    cover VARCHAR(255) NOT NULL DEFAULT '', sales BIGINT UNSIGNED NOT NULL DEFAULT 0,
    shop VARCHAR(80) NOT NULL DEFAULT '', tags JSON NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await pool.query(`CREATE TABLE IF NOT EXISTS zyx_lives (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL, anchor VARCHAR(80) NOT NULL DEFAULT '',
    cover VARCHAR(255) NOT NULL DEFAULT '', viewers BIGINT UNSIGNED NOT NULL DEFAULT 0,
    category VARCHAR(60) NOT NULL DEFAULT '', tags JSON NOT NULL,
    status ENUM('living','replay') NOT NULL DEFAULT 'living',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await pool.query(`CREATE TABLE IF NOT EXISTS zyx_news (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    summary VARCHAR(255) NOT NULL DEFAULT '',
    content TEXT NOT NULL,
    source VARCHAR(80) NOT NULL DEFAULT '',
    published_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await pool.query(`CREATE TABLE IF NOT EXISTS zyx_gallery (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(120) NOT NULL,
    image VARCHAR(255) NOT NULL,
    category VARCHAR(60) NOT NULL DEFAULT '',
    description VARCHAR(255) NOT NULL DEFAULT '',
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
}

async function seedMysql() {
  for (const category of demoCategories) {
    const [existing] = await pool.query('SELECT id FROM zyx_categories WHERE name = ? LIMIT 1', [category.name]);
    if (!existing.length) await pool.query('INSERT INTO zyx_categories (name, description, color, sort_order) VALUES (?, ?, ?, ?)', [category.name, category.description, category.color, category.sort_order]);
  }
  const [[videoCount]] = await pool.query('SELECT COUNT(*) AS total FROM zyx_videos');
  if (!Number(videoCount.total)) {
    const [categories] = await pool.query('SELECT id, name FROM zyx_categories');
    const categoryByName = new Map(categories.map((row) => [row.name, Number(row.id)]));
    for (const video of demoVideos) {
      const categoryName = demoCategories[video.category_id - 1].name;
      await pool.query('INSERT INTO zyx_videos (title, description, cover, author_name, category_id, views, likes, status, tags, video_url, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [video.title, video.description, video.cover, video.author_name, categoryByName.get(categoryName), video.views, video.likes, video.status, JSON.stringify(video.tags), video.video_url, video.location]);
    }
  }
  const [[newsCount]] = await pool.query('SELECT COUNT(*) AS total FROM zyx_news');
  if (!Number(newsCount.total)) {
    for (const item of demoNews) {
      await pool.query('INSERT INTO zyx_news (title, summary, content, source, published_at) VALUES (?, ?, ?, ?, ?)', [item.title, item.summary, item.content, item.source, item.published_at]);
    }
  }
  const [[galleryCount]] = await pool.query('SELECT COUNT(*) AS total FROM zyx_gallery');
  if (!Number(galleryCount.total)) {
    for (const item of demoGallery) {
      await pool.query('INSERT INTO zyx_gallery (title, image, category, description, sort_order) VALUES (?, ?, ?, ?, ?)', [item.title, item.image, item.category, item.description, item.sort_order]);
    }
  }
  const [[musicCount]] = await pool.query('SELECT COUNT(*) AS total FROM zyx_music');
  if (!Number(musicCount.total)) {
    for (const item of demoMusic) {
      await pool.query('INSERT INTO zyx_music (title, artist, cover, duration, hot, tags) VALUES (?, ?, ?, ?, ?, ?)', [item.title, item.artist, item.cover, item.duration, item.hot, JSON.stringify(item.tags)]);
    }
  }
  const [[productCount]] = await pool.query('SELECT COUNT(*) AS total FROM zyx_products');
  if (!Number(productCount.total)) {
    for (const item of demoProducts) {
      await pool.query('INSERT INTO zyx_products (title, price, cover, sales, shop, tags) VALUES (?, ?, ?, ?, ?, ?)', [item.title, item.price, item.cover, item.sales, item.shop, JSON.stringify(item.tags)]);
    }
  }
  const [[liveCount]] = await pool.query('SELECT COUNT(*) AS total FROM zyx_lives');
  if (!Number(liveCount.total)) {
    for (const item of demoLives) {
      await pool.query('INSERT INTO zyx_lives (title, anchor, cover, viewers, category, tags, status) VALUES (?, ?, ?, ?, ?, ?, ?)', [item.title, item.anchor, item.cover, item.viewers, item.category, JSON.stringify(item.tags), item.status]);
    }
  }
  await seedDemoUsers();
  await ensureAdmin();
}

async function seedSupabase() {
  let cats = await supabase.select('zyx_categories', { limit: 1000 });
  for (const category of demoCategories) {
    if (!cats.some((row) => row.name === category.name)) {
      const inserted = await supabase.insert('zyx_categories', category);
      cats = cats.concat(inserted);
    }
  }
  const videos = await supabase.select('zyx_videos', { limit: 1 });
  if (!videos.length) {
    for (const video of demoVideos) {
      const categoryName = demoCategories[video.category_id - 1].name;
      const category = cats.find((row) => row.name === categoryName);
      await supabase.insert('zyx_videos', { ...video, category_id: category.id });
    }
  }
  const news = await supabase.select('zyx_news', { limit: 1 });
  if (!news.length) for (const item of demoNews) await supabase.insert('zyx_news', item);
  const gallery = await supabase.select('zyx_gallery', { limit: 1 });
  if (!gallery.length) for (const item of demoGallery) await supabase.insert('zyx_gallery', item);
  const music = await supabase.select('zyx_music', { limit: 1 });
  if (!music.length) for (const item of demoMusic) await supabase.insert('zyx_music', item);
  const products = await supabase.select('zyx_products', { limit: 1 });
  if (!products.length) for (const item of demoProducts) await supabase.insert('zyx_products', item);
  const lives = await supabase.select('zyx_lives', { limit: 1 });
  if (!lives.length) for (const item of demoLives) await supabase.insert('zyx_lives', item);
  await seedDemoUsers();
  await ensureAdmin();
}

async function seedMemory() {
  if (!memory.categories.length) {
    for (const row of demoCategories) memory.categories.push({ id: ++memory.seq.category, ...row, created_at: nowSql() });
  }
  if (!memory.videos.length) {
    for (const video of demoVideos) memory.videos.push({ id: ++memory.seq.video, ...video, created_at: nowSql(), updated_at: nowSql() });
  }
  if (!memory.news.length) {
    for (const item of demoNews) memory.news.push({ id: ++memory.seq.news, ...item, created_at: nowSql() });
  }
  if (!memory.gallery.length) {
    for (const item of demoGallery) memory.gallery.push({ id: ++memory.seq.gallery, ...item, created_at: nowSql() });
  }
  if (!memory.music.length) {
    for (const item of demoMusic) memory.music.push({ id: ++memory.seq.music, ...item, created_at: nowSql() });
  }
  if (!memory.products.length) {
    for (const item of demoProducts) memory.products.push({ id: ++memory.seq.product, ...item, created_at: nowSql() });
  }
  if (!memory.lives.length) {
    for (const item of demoLives) memory.lives.push({ id: ++memory.seq.live, ...item, created_at: nowSql() });
  }
  await seedDemoUsers();
  await ensureAdmin();
}

/* 预置 7 个普通测试账号，连同管理员共 8 行；统一密码 Douyin2026! */
async function seedDemoUsers() {
  for (const user of demoUsers) {
    const exists = await findUserByEmail(user.email);
    if (!exists) await createUser({ ...user, password_hash: hashPassword('Douyin2026!') });
  }
}

async function ensureAdmin() {
  const email = String(process.env.ADMIN_EMAIL || 'admin@douyin.local').trim().toLowerCase();
  const exists = await findUserByEmail(email);
  if (exists) {
    if (exists.role !== 'admin') {
      console.warn(`[content-store] 管理员邮箱 ${email} 已被普通账号占用；不会自动提升该账号，请更换 ADMIN_EMAIL`);
    }
    return;
  }
  const password = process.env.ADMIN_PASSWORD || 'Douyin2026!';
  await createUser({ name: '抖音项目管理员', email, password_hash: hashPassword(password), role: 'admin', status: 'active', avatar: 'images/avatar01.png' });
  console.log(`[content-store] 已创建管理员账号 ${email}（请在 backend/.env 中设置 ADMIN_PASSWORD）`);
}

async function listCategories({ q = '', page = 1, pageSize = 100 } = {}) {
  const query = String(q).trim().toLowerCase();
  let rows;
  if (isSql()) {
    const [result] = await pool.query('SELECT * FROM zyx_categories ORDER BY sort_order ASC, id ASC'); rows = result;
  } else if (mode === 'supabase') rows = await supabase.select('zyx_categories', { order: 'sort_order.asc,id.asc', limit: 1000 });
  else rows = memory.categories;
  const filtered = rows.filter((row) => !query || `${row.name} ${row.description}`.toLowerCase().includes(query));
  const start = (page - 1) * pageSize;
  return { list: filtered.slice(start, start + pageSize), total: filtered.length, page, pageSize };
}

async function getCategory(id) {
  if (isSql()) { const [rows] = await pool.query('SELECT * FROM zyx_categories WHERE id = ?', [id]); return rows[0] || null; }
  if (mode === 'supabase') return (await supabase.select('zyx_categories', { filters: { id: `eq.${id}` }, limit: 1 }))[0] || null;
  return memory.categories.find((row) => row.id === Number(id)) || null;
}

async function createCategory(data) {
  if (isSql()) { const [r] = await pool.query('INSERT INTO zyx_categories (name, description, color, sort_order) VALUES (?, ?, ?, ?)', [data.name, data.description || '', data.color || '#FE2C55', Number(data.sort_order) || 0]); return getCategory(r.insertId); }
  if (mode === 'supabase') return (await supabase.insert('zyx_categories', { name: data.name, description: data.description || '', color: data.color || '#FE2C55', sort_order: Number(data.sort_order) || 0 }))[0];
  const row = { id: ++memory.seq.category, name: data.name, description: data.description || '', color: data.color || '#FE2C55', sort_order: Number(data.sort_order) || 0, created_at: nowSql() }; memory.categories.push(row); return row;
}

async function updateCategory(id, data) {
  const current = await getCategory(id); if (!current) return null;
  const next = { ...current, ...data, id: Number(id) };
  if (isSql()) await pool.query('UPDATE zyx_categories SET name = ?, description = ?, color = ?, sort_order = ? WHERE id = ?', [next.name, next.description || '', next.color || '#FE2C55', Number(next.sort_order) || 0, id]);
  else if (mode === 'supabase') await supabase.update('zyx_categories', id, { name: next.name, description: next.description || '', color: next.color || '#FE2C55', sort_order: Number(next.sort_order) || 0 });
  else Object.assign(current, next);
  return getCategory(id);
}

async function deleteCategory(id) {
  const current = await getCategory(id); if (!current) return false;
  if (isSql()) await pool.query('DELETE FROM zyx_categories WHERE id = ?', [id]);
  else if (mode === 'supabase') await supabase.remove('zyx_categories', id);
  else {
    if (memory.videos.some((row) => Number(row.category_id) === Number(id))) throw new Error('该分类仍有关联作品');
    memory.categories = memory.categories.filter((row) => row.id !== Number(id));
  }
  return true;
}

async function listVideos({ page = 1, pageSize = 12, q = '', categoryId = '', status = 'published', location = '' } = {}) {
  const search = String(q).trim().toLowerCase();
  const cat = Number(categoryId) || 0;
  const city = String(location || '').trim();
  let rows;
  if (isSql()) {
    const where = []; const args = [];
    if (status) { where.push('v.status = ?'); args.push(status); }
    if (cat) { where.push('v.category_id = ?'); args.push(cat); }
    if (city) { where.push('v.location = ?'); args.push(city); }
    if (search) { where.push('(v.title LIKE ? OR v.description LIKE ? OR v.author_name LIKE ?)'); args.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[count]] = await pool.query(`SELECT COUNT(*) AS total FROM zyx_videos v ${clause}`, args);
    const [data] = await pool.query(`SELECT v.*, c.name AS category_name FROM zyx_videos v LEFT JOIN zyx_categories c ON c.id = v.category_id ${clause} ORDER BY v.created_at DESC, v.id DESC LIMIT ? OFFSET ?`, [...args, pageSize, (page - 1) * pageSize]);
    return { list: data.map(normalizeVideo), total: Number(count.total), page, pageSize };
  }
  if (mode === 'supabase') rows = await supabase.select('zyx_videos', { order: 'created_at.desc,id.desc', limit: 5000, filters: status ? { status: `eq.${status}` } : undefined });
  else rows = memory.videos;
  const categoryMap = new Map((await listCategories({ pageSize: 1000 })).list.map((row) => [Number(row.id), row.name]));
  const filtered = rows.filter((row) => (!status || row.status === status) && (!cat || Number(row.category_id) === cat) && (!city || row.location === city) && (!search || `${row.title} ${row.description} ${row.author_name} ${(row.tags || []).join(' ')}`.toLowerCase().includes(search)))
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)) || Number(b.id) - Number(a.id))
    .map((row) => ({ ...normalizeVideo(row), category_name: categoryMap.get(Number(row.category_id)) || '' }));
  const start = (page - 1) * pageSize;
  return { list: filtered.slice(start, start + pageSize), total: filtered.length, page, pageSize };
}

async function getVideo(id, publishedOnly = false) {
  if (isSql()) {
    const [rows] = await pool.query(`SELECT v.*, c.name AS category_name FROM zyx_videos v LEFT JOIN zyx_categories c ON c.id = v.category_id WHERE v.id = ?${publishedOnly ? " AND v.status = 'published'" : ''}`, [id]);
    return normalizeVideo(rows[0]);
  }
  let row;
  if (mode === 'supabase') row = (await supabase.select('zyx_videos', { filters: { id: `eq.${id}` }, limit: 1 }))[0];
  else row = memory.videos.find((item) => Number(item.id) === Number(id));
  if (!row || (publishedOnly && row.status !== 'published')) return null;
  const category = await getCategory(row.category_id);
  return { ...normalizeVideo(row), category_name: category ? category.name : '' };
}

async function createVideo(data) {
  const row = { title: data.title, description: data.description || '', cover: data.cover || 'images/douyin-cover-sunset.png', author_name: data.author_name || '抖音创作者', category_id: Number(data.category_id), views: Number(data.views) || 0, likes: Number(data.likes) || 0, status: data.status || 'published', tags: data.tags || [], video_url: data.video_url || '', location: data.location || '' };
  if (isSql()) { const [r] = await pool.query('INSERT INTO zyx_videos (title, description, cover, author_name, category_id, views, likes, status, tags, video_url, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [row.title, row.description, row.cover, row.author_name, row.category_id, row.views, row.likes, row.status, JSON.stringify(row.tags), row.video_url, row.location]); return getVideo(r.insertId); }
  if (mode === 'supabase') return normalizeVideo((await supabase.insert('zyx_videos', row))[0]);
  const saved = { id: ++memory.seq.video, ...row, created_at: nowSql(), updated_at: nowSql() }; memory.videos.push(saved); return getVideo(saved.id);
}

async function updateVideo(id, data) {
  const current = await getVideo(id); if (!current) return null;
  const next = { ...current, ...data, id: Number(id), tags: data.tags === undefined ? current.tags : data.tags, video_url: data.video_url === undefined ? current.video_url : data.video_url, location: data.location === undefined ? current.location : data.location };
  if (isSql()) await pool.query('UPDATE zyx_videos SET title = ?, description = ?, cover = ?, author_name = ?, category_id = ?, views = ?, likes = ?, status = ?, tags = ?, video_url = ?, location = ? WHERE id = ?', [next.title, next.description || '', next.cover, next.author_name, Number(next.category_id), Number(next.views) || 0, Number(next.likes) || 0, next.status, JSON.stringify(next.tags || []), next.video_url || '', next.location || '', id]);
  else if (mode === 'supabase') await supabase.update('zyx_videos', id, { title: next.title, description: next.description || '', cover: next.cover, author_name: next.author_name, category_id: Number(next.category_id), views: Number(next.views) || 0, likes: Number(next.likes) || 0, status: next.status, tags: next.tags || [], video_url: next.video_url || '', location: next.location || '' });
  else Object.assign(memory.videos.find((row) => Number(row.id) === Number(id)), next, { updated_at: nowSql() });
  return getVideo(id);
}

async function deleteVideo(id) {
  const row = await getVideo(id); if (!row) return false;
  if (isSql()) await pool.query('DELETE FROM zyx_videos WHERE id = ?', [id]);
  else if (mode === 'supabase') await supabase.remove('zyx_videos', id);
  else memory.videos = memory.videos.filter((item) => Number(item.id) !== Number(id));
  return true;
}

async function findUserByEmail(email) {
  const normalized = String(email).trim().toLowerCase();
  if (isSql()) { const [rows] = await pool.query('SELECT * FROM zyx_app_users WHERE email = ?', [normalized]); return rows[0] || null; }
  if (mode === 'supabase') return (await supabase.select('zyx_app_users', { filters: { email: `eq.${normalized}` }, limit: 1 }))[0] || null;
  return memory.users.find((row) => row.email === normalized) || null;
}

async function getUser(id) {
  if (isSql()) { const [rows] = await pool.query('SELECT * FROM zyx_app_users WHERE id = ?', [id]); return rows[0] || null; }
  if (mode === 'supabase') return (await supabase.select('zyx_app_users', { filters: { id: `eq.${id}` }, limit: 1 }))[0] || null;
  return memory.users.find((row) => Number(row.id) === Number(id)) || null;
}

async function createUser(data) {
  const email = String(data.email).trim().toLowerCase();
  const user = {
    name: data.name, email, password_hash: data.password_hash,
    role: data.role || 'user', status: data.status || 'active',
    avatar: data.avatar || 'images/avatar01.png',
    bio: data.bio || '', cover: data.cover || 'images/zyx_me_cover.png',
    douyin_id: data.douyin_id || email.split('@')[0], gender: data.gender || '',
    birthday: data.birthday || '', location: data.location || '', phone: data.phone || ''
  };
  if (isSql()) {
    const [r] = await pool.query(
      'INSERT INTO zyx_app_users (name, email, password_hash, role, status, avatar, bio, cover, douyin_id, gender, birthday, location, phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [user.name, user.email, user.password_hash, user.role, user.status, user.avatar, user.bio, user.cover, user.douyin_id, user.gender, user.birthday, user.location, user.phone]
    );
    return getUser(r.insertId);
  }
  if (mode === 'supabase') return (await supabase.insert('zyx_app_users', user))[0];
  const saved = { id: ++memory.seq.user, ...user, created_at: nowSql(), updated_at: nowSql() }; memory.users.push(saved); return saved;
}

async function updateUser(id, data) {
  const current = await getUser(id); if (!current) return null;
  const next = { ...current, ...data };
  if (isSql()) await pool.query('UPDATE zyx_app_users SET name = ?, email = ?, role = ?, status = ?, avatar = ?, password_hash = ? WHERE id = ?', [next.name, String(next.email).toLowerCase(), next.role, next.status, next.avatar || 'images/avatar01.png', next.password_hash || current.password_hash, id]);
  else if (mode === 'supabase') await supabase.update('zyx_app_users', id, { name: next.name, email: String(next.email).toLowerCase(), role: next.role, status: next.status, avatar: next.avatar || 'images/avatar01.png', ...(data.password_hash ? { password_hash: data.password_hash } : {}) });
  else Object.assign(current, next, { updated_at: nowSql() });
  return getUser(id);
}

async function deleteUser(id) {
  if (!(await getUser(id))) return false;
  if (isSql()) await pool.query('DELETE FROM zyx_app_users WHERE id = ?', [id]);
  else if (mode === 'supabase') await supabase.remove('zyx_app_users', id);
  else memory.users = memory.users.filter((row) => Number(row.id) !== Number(id));
  return true;
}

/* 当前登录用户更新个人资料：头像、封面、名字、简介、性别、生日、所在地、抖音号、手机号 */
async function updateProfile(id, data) {
  const current = await getUser(id);
  if (!current) return null;
  const next = { ...current, ...data };
  const row = {
    name: String(next.name || current.name).slice(0, 30),
    avatar: next.avatar || current.avatar || 'images/avatar01.png',
    bio: String(next.bio || '').slice(0, 120),
    cover: next.cover || current.cover || 'images/zyx_me_cover.png',
    douyin_id: String(next.douyin_id || current.douyin_id || '').slice(0, 40),
    gender: String(next.gender || '').slice(0, 10),
    birthday: String(next.birthday || '').slice(0, 20),
    location: String(next.location || '').slice(0, 80),
    phone: String(next.phone || '').slice(0, 30)
  };
  if (isSql()) {
    await pool.query(
      'UPDATE zyx_app_users SET name = ?, avatar = ?, bio = ?, cover = ?, douyin_id = ?, gender = ?, birthday = ?, location = ?, phone = ? WHERE id = ?',
      [row.name, row.avatar, row.bio, row.cover, row.douyin_id, row.gender, row.birthday, row.location, row.phone, id]
    );
  } else if (mode === 'supabase') {
    await supabase.update('zyx_app_users', id, row);
  } else {
    Object.assign(current, row, { updated_at: nowSql() });
  }
  return safeUser(await getUser(id));
}

async function listUsers({ page = 1, pageSize = 10, q = '' } = {}) {
  const search = String(q).trim().toLowerCase();
  let rows;
  if (isSql()) {
    const like = `%${search}%`;
    const where = search ? 'WHERE name LIKE ? OR email LIKE ?' : '';
    const args = search ? [like, like] : [];
    const [[count]] = await pool.query(`SELECT COUNT(*) AS total FROM zyx_app_users ${where}`, args);
    const [data] = await pool.query(`SELECT * FROM zyx_app_users ${where} ORDER BY id DESC LIMIT ? OFFSET ?`, [...args, pageSize, (page - 1) * pageSize]);
    return { list: data.map(safeUser), total: Number(count.total), page, pageSize };
  }
  if (mode === 'supabase') rows = await supabase.select('zyx_app_users', { order: 'id.desc', limit: 5000 });
  else rows = memory.users;
  const filtered = rows.filter((row) => !search || `${row.name} ${row.email}`.toLowerCase().includes(search)).sort((a, b) => Number(b.id) - Number(a.id));
  const start = (page - 1) * pageSize;
  return { list: filtered.slice(start, start + pageSize).map(safeUser), total: filtered.length, page, pageSize };
}

async function dashboardStats() {
  let videos, categories, users;
  if (isSql()) {
    const [videoRows] = await pool.query('SELECT status, category_id, created_at FROM zyx_videos');
    const [categoryRows] = await pool.query('SELECT id, name FROM zyx_categories ORDER BY sort_order, id');
    const [[userCount]] = await pool.query('SELECT COUNT(*) AS total FROM zyx_app_users');
    videos = videoRows; categories = categoryRows; users = Number(userCount.total);
  } else {
    videos = mode === 'supabase' ? await supabase.select('zyx_videos', { limit: 10000 }) : memory.videos;
    categories = mode === 'supabase' ? await supabase.select('zyx_categories', { order: 'sort_order.asc', limit: 1000 }) : memory.categories;
    const userRows = mode === 'supabase' ? await supabase.select('zyx_app_users', { limit: 10000 }) : memory.users;
    users = userRows.length;
  }
  const published = videos.filter((row) => row.status === 'published');
  const draft = videos.filter((row) => row.status === 'draft');
  const byCategory = categories.map((category) => ({ label: category.name, value: videos.filter((row) => Number(row.category_id) === Number(category.id)).length }));
  const dateKey = (value) => {
    if (value instanceof Date) {
      const pad = (part) => String(part).padStart(2, '0');
      return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
    }
    return String(value || '').slice(0, 10);
  };
  const last7Days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setDate(date.getDate() - (6 - index));
    const pad = (part) => String(part).padStart(2, '0');
    const key = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const count = videos.filter((row) => dateKey(row.created_at) === key).length;
    return { label: `${date.getMonth() + 1}/${date.getDate()}`, value: count };
  });
  return { totals: { videos: videos.length, published: published.length, drafts: draft.length, categories: categories.length, users }, byCategory, last7Days };
}

/* ---------------- 科技新闻（zyx_news） ---------------- */
async function listNews({ page = 1, pageSize = 8 } = {}) {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const size = Math.min(50, Math.max(1, Math.floor(Number(pageSize) || 8)));
  if (isSql()) {
    const [[count]] = await pool.query('SELECT COUNT(*) AS total FROM zyx_news');
    const [rows] = await pool.query(
      'SELECT * FROM zyx_news ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?',
      [size, (safePage - 1) * size]
    );
    return { list: rows, total: Number(count.total), page: safePage, pageSize: size };
  }
  if (mode === 'supabase') {
    const rows = await supabase.select('zyx_news', { order: 'published_at.desc', limit: size });
    return { list: rows, total: rows.length, page: safePage, pageSize: size };
  }
  const sorted = memory.news.slice().sort((a, b) => String(b.published_at).localeCompare(String(a.published_at)));
  return { list: sorted.slice((safePage - 1) * size, safePage * size), total: sorted.length, page: safePage, pageSize: size };
}

async function getNews(id) {
  if (isSql()) {
    const [rows] = await pool.query('SELECT * FROM zyx_news WHERE id = ?', [id]);
    return rows[0] || null;
  }
  if (mode === 'supabase') return (await supabase.select('zyx_news', { filters: { id: `eq.${id}` }, limit: 1 }))[0] || null;
  return memory.news.find((row) => Number(row.id) === Number(id)) || null;
}

/* ---------------- 图文列表（zyx_gallery） ---------------- */
async function listGallery({ category = '' } = {}) {
  const keyword = String(category).trim();
  if (isSql()) {
    const [rows] = keyword
      ? await pool.query('SELECT * FROM zyx_gallery WHERE category = ? ORDER BY sort_order ASC, id ASC', [keyword])
      : await pool.query('SELECT * FROM zyx_gallery ORDER BY sort_order ASC, id ASC');
    return rows;
  }
  if (mode === 'supabase') {
    const rows = await supabase.select('zyx_gallery', {
      order: 'sort_order.asc,id.asc',
      limit: 200,
      filters: keyword ? { category: `eq.${keyword}` } : undefined
    });
    return rows;
  }
  return memory.gallery
    .filter((row) => !keyword || row.category === keyword)
    .sort((a, b) => Number(a.sort_order) - Number(b.sort_order));
}

/* ---------------- 搜索资源：音乐 / 商品 / 直播 ---------------- */
async function listMusic({ page = 1, pageSize = 20, q = '' } = {}) {
  const search = String(q).trim().toLowerCase();
  let rows;
  if (isSql()) {
    const where = search ? 'WHERE title LIKE ? OR artist LIKE ?' : '';
    const args = search ? [`%${search}%`, `%${search}%`] : [];
    const [[count]] = await pool.query(`SELECT COUNT(*) AS total FROM zyx_music ${where}`, args);
    const [data] = await pool.query(`SELECT * FROM zyx_music ${where} ORDER BY hot DESC, id DESC LIMIT ? OFFSET ?`, [...args, pageSize, (page - 1) * pageSize]);
    return { list: data.map((r) => ({ ...r, id: Number(r.id), duration: Number(r.duration), hot: Number(r.hot), tags: parseJson(r.tags) })), total: Number(count.total), page, pageSize };
  }
  if (mode === 'supabase') rows = await supabase.select('zyx_music', { order: 'hot.desc', limit: 5000 });
  else rows = memory.music;
  const filtered = rows.filter((row) => !search || `${row.title} ${row.artist} ${(row.tags || []).join(' ')}`.toLowerCase().includes(search))
    .map((row) => ({ ...row, id: Number(row.id), duration: Number(row.duration), hot: Number(row.hot), tags: parseJson(row.tags) }))
    .sort((a, b) => b.hot - a.hot);
  const start = (page - 1) * pageSize;
  return { list: filtered.slice(start, start + pageSize), total: filtered.length, page, pageSize };
}

async function listProducts({ page = 1, pageSize = 20, q = '' } = {}) {
  const search = String(q).trim().toLowerCase();
  let rows;
  if (isSql()) {
    const where = search ? 'WHERE title LIKE ? OR shop LIKE ?' : '';
    const args = search ? [`%${search}%`, `%${search}%`] : [];
    const [[count]] = await pool.query(`SELECT COUNT(*) AS total FROM zyx_products ${where}`, args);
    const [data] = await pool.query(`SELECT * FROM zyx_products ${where} ORDER BY sales DESC, id DESC LIMIT ? OFFSET ?`, [...args, pageSize, (page - 1) * pageSize]);
    return { list: data.map((r) => ({ ...r, id: Number(r.id), price: Number(r.price), sales: Number(r.sales), tags: parseJson(r.tags) })), total: Number(count.total), page, pageSize };
  }
  if (mode === 'supabase') rows = await supabase.select('zyx_products', { order: 'sales.desc', limit: 5000 });
  else rows = memory.products;
  const filtered = rows.filter((row) => !search || `${row.title} ${row.shop} ${(row.tags || []).join(' ')}`.toLowerCase().includes(search))
    .map((row) => ({ ...row, id: Number(row.id), price: Number(row.price), sales: Number(row.sales), tags: parseJson(row.tags) }))
    .sort((a, b) => b.sales - a.sales);
  const start = (page - 1) * pageSize;
  return { list: filtered.slice(start, start + pageSize), total: filtered.length, page, pageSize };
}

async function listLives({ page = 1, pageSize = 20, q = '' } = {}) {
  const search = String(q).trim().toLowerCase();
  let rows;
  if (isSql()) {
    const where = search ? 'WHERE title LIKE ? OR anchor LIKE ? OR category LIKE ?' : '';
    const args = search ? [`%${search}%`, `%${search}%`, `%${search}%`] : [];
    const [[count]] = await pool.query(`SELECT COUNT(*) AS total FROM zyx_lives ${where}`, args);
    const [data] = await pool.query(`SELECT * FROM zyx_lives ${where} ORDER BY viewers DESC, id DESC LIMIT ? OFFSET ?`, [...args, pageSize, (page - 1) * pageSize]);
    return { list: data.map((r) => ({ ...r, id: Number(r.id), viewers: Number(r.viewers), tags: parseJson(r.tags) })), total: Number(count.total), page, pageSize };
  }
  if (mode === 'supabase') rows = await supabase.select('zyx_lives', { order: 'viewers.desc', limit: 5000 });
  else rows = memory.lives;
  const filtered = rows.filter((row) => !search || `${row.title} ${row.anchor} ${row.category} ${(row.tags || []).join(' ')}`.toLowerCase().includes(search))
    .map((row) => ({ ...row, id: Number(row.id), viewers: Number(row.viewers), tags: parseJson(row.tags) }))
    .sort((a, b) => b.viewers - a.viewers);
  const start = (page - 1) * pageSize;
  return { list: filtered.slice(start, start + pageSize), total: filtered.length, page, pageSize };
}

/* 聚合搜索：视频 / 用户 / 话题(分类) / 音乐 / 商品 / 直播 */
async function searchAll({ q = '', type = 'all', pageSize = 10 } = {}) {
  const query = String(q).trim();
  const size = Math.min(30, Math.max(1, Number(pageSize) || 10));
  const result = { q: query, type };
  if (type === 'all' || type === 'video') result.videos = (await listVideos({ q: query, pageSize: size, status: 'published' })).list;
  if (type === 'all' || type === 'user') result.users = (await listUsers({ q: query, pageSize: size })).list.map((u) => ({ id: u.id, name: u.name, avatar: u.avatar, role: u.role }));
  if (type === 'all' || type === 'topic') {
    const cats = (await listCategories({ q: query, pageSize: size })).list;
    result.topics = cats.map((c) => ({ id: c.id, name: c.name, description: c.description, color: c.color }));
  }
  if (type === 'all' || type === 'music') result.music = (await listMusic({ q: query, pageSize: size })).list;
  if (type === 'all' || type === 'product') result.products = (await listProducts({ q: query, pageSize: size })).list;
  if (type === 'all' || type === 'live') result.lives = (await listLives({ q: query, pageSize: size })).list;
  return result;
}

module.exports = {
  init, listCategories, getCategory, createCategory, updateCategory, deleteCategory,
  listVideos, getVideo, createVideo, updateVideo, deleteVideo,
  findUserByEmail, getUser, createUser, updateUser, updateProfile, deleteUser, listUsers,
  listNews, getNews, listGallery,
  listMusic, listProducts, listLives, searchAll,
  dashboardStats, get mode() { return mode; }
};
