# 数据库设计（zyx_database.md）

- 项目：抖音主题 LLM 应用（LLM 应用设计实验）
- 作者：24001011029 赵雨欣
- 数据库：MySQL 8.0，库名 `douyin_llm`，字符集 `utf8mb4`
- 建表脚本：[sql/init.sql](file:///d:/高级网页三级大作业/24001011029-赵雨欣/backend/sql/init.sql)（MySQL）
- SQLite（路径 A 默认）：`backend/data/douyin.db`，启动时自动建表并写入种子数据

## 1. 表关系

```
sessions (1) ──< messages (N)      会话下挂多条消息，删除会话级联删除消息
comment_analyses                    评论分析留档，独立表（不依赖会话）
```

## 2. sessions（会话表）

| 字段 | 类型 | 允许空 | 说明 |
|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | 否 | 主键 |
| title | VARCHAR(100) | 否 | 会话标题，默认「新的对话」，首条消息前 16 字 |
| summary | TEXT | 是 | 早期消息压缩后的摘要，超出 Token 预算时写入 |
| created_at | DATETIME | 否 | 创建时间，默认当前时间 |
| updated_at | DATETIME | 否 | 更新时间，消息写入时刷新 |

## 3. messages（消息表）

| 字段 | 类型 | 允许空 | 说明 |
|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | 否 | 主键 |
| session_id | BIGINT UNSIGNED | 否 | 外键 → sessions.id，`ON DELETE CASCADE` |
| role | ENUM('system','user','assistant') | 否 | 消息角色 |
| content | MEDIUMTEXT | 否 | 消息正文 |
| tokens | INT | 否 | 估算 Token（按字符数 / 1.6 估算），默认 0 |
| created_at | DATETIME | 否 | 创建时间 |

索引：`idx_session (session_id, id)`，用于按会话顺序回放历史。

## 4. comment_analyses（评论结构化分析表）

| 字段 | 类型 | 允许空 | 说明 |
|---|---|---|---|
| id | BIGINT UNSIGNED AUTO_INCREMENT | 否 | 主键 |
| raw_text | VARCHAR(1000) | 否 | 原始评论 |
| sentiment | ENUM('positive','neutral','negative') | 否 | 情感极性 |
| confidence | DECIMAL(4,3) | 否 | 置信度 0~1 |
| aspects | JSON | 否 | 评价维度数组，如 `["物流","包装"]` |
| entities | JSON | 否 | 实体数组，如 `[{"name":"某品牌","type":"brand"}]` |
| summary | VARCHAR(255) | 否 | 一句话摘要（≤30 字） |
| need_review | TINYINT(1) | 否 | 1 = 需要人工复核（置信度 < 0.6 或反讽） |
| model | VARCHAR(80) | 否 | 本次调用的模型名 |
| latency_ms | INT | 否 | 本次调用耗时（毫秒） |
| created_at | DATETIME | 否 | 创建时间 |

## 5. 测试数据

建表脚本内已内置：

- `sessions` 3 条：标题生成、探店脚本、舆情归纳；
- `messages` 10 条：覆盖多轮问答与中途改需求的场景；
- `comment_analyses` 8 条：覆盖 positive / neutral / negative、低置信度人工复核、实体抽取等情形。

## 6. 重建步骤

```bash
# 方式一：命令行
mysql -u root -p < backend/sql/init.sql

# 方式二：在 DataGrip / Navicat / Apifox 中整段执行 backend/sql/init.sql
```

执行后把 `backend/.env` 中的 `DB_USER`、`DB_PASSWORD` 改成本机账号，再启动服务。服务启动时会自动 `CREATE DATABASE IF NOT EXISTS` 与 `CREATE TABLE IF NOT EXISTS`，因此空库也能跑通；手工执行脚本可同时获得测试数据。

> 若本机 MySQL 未启动或密码不正确，后端会降级为内存存储（终端会打印 `[db] MySQL 连接失败，降级为内存存储`），页面仍可演示，但数据不会持久化，正式验收请确保使用 MySQL。

## 7. 变更记录

| 日期 | 变更 |
|---|---|
| 2026-12-03 | 初始化 sessions / messages / comment_analyses 三张表，写入 21 条测试数据 |
| 2026-12-07 | 补充内容三表与 SQLite 持久化说明 |

## 8. 内容三表（前台展示 + 后台管理）

### 8.1 categories（分类）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | 自增主键 | 分类 ID |
| name | VARCHAR(60) UNIQUE | 分类名 |
| description | VARCHAR(255) | 分类简介 |
| color | VARCHAR(16) | 主题色，默认 `#FE2C55` |
| sort_order | INT | 排序序号 |
| created_at / updated_at | DATETIME | 创建/更新时间 |

### 8.2 app_users（用户）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | 自增主键 | 用户 ID |
| name | VARCHAR(60) | 昵称 |
| email | VARCHAR(190) UNIQUE | 登录邮箱 |
| password_hash | VARCHAR(180) | `scrypt$salt$digest` |
| role | ENUM('admin','user') | 角色 |
| status | ENUM('active','disabled') | 状态 |
| avatar | VARCHAR(255) | 头像路径 |
| created_at / updated_at | DATETIME | 创建/更新时间 |

### 8.3 videos（作品）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | 自增主键 | 作品 ID |
| title | VARCHAR(160) | 标题 |
| description | TEXT | 简介 |
| cover | VARCHAR(255) | 本地封面路径 |
| author_name | VARCHAR(80) | 作者昵称 |
| category_id | 外键 → categories.id | 所属分类，`ON DELETE RESTRICT` |
| views / likes | BIGINT | 播放量 / 点赞数 |
| status | ENUM('published','draft') | 发布状态 |
| tags | JSON | 话题标签数组 |
| created_at / updated_at | DATETIME | 创建/更新时间 |

种子数据：5 个分类、8 个作品、1 个管理员；登录后可在后台继续增删改查。

## 9. SQLite 持久化（路径 A）

- 使用 Node 24 内置 `node:sqlite`，无需单独安装数据库。
- 文件位置：`backend/data/douyin.db`（已加入 `.gitignore`）。
- 启动顺序：Supabase → MySQL → SQLite → 内存；MySQL 密码未配置时自动落到 SQLite。
- 首次启动自动建 6 张表并写入种子数据；重启后数据保留，已实测登录用户、会话、分类修改均可持久化。

## 10. 重建与验收

```bash
# MySQL 路径 A
mysql -u root -p < backend/sql/init.sql

# SQLite 路径 A（删除旧库后重启即可重建）
del backend\data\douyin.db
npm start
```

## 8. 2026-12-07 重构：表名统一 zyx_ 前缀

### 8.1 已有库升级语句（可选）

```sql
RENAME TABLE `sessions` TO `zyx_sessions`,
             `messages` TO `zyx_messages`,
             `comment_analyses` TO `zyx_comment_analyses`,
             `categories` TO `zyx_categories`,
             `app_users` TO `zyx_app_users`,
             `videos` TO `zyx_videos`;
```

### 8.2 完整重建 SQL（仅凭本节即可重建整个数据库）

```sql
-- ============================================================
-- 姓名：赵雨欣 | 学号：24001011029 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
-- 抖音 AI 应用（LLM 应用设计实验）数据库脚本
-- 说明：本脚本可直接重建数据库、表结构与测试数据（6 张表，每表不少于 8 条）
-- 执行：mysql -u root -p < backend/sql/init.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS `douyin_llm`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE `douyin_llm`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `zyx_messages`;
DROP TABLE IF EXISTS `zyx_sessions`;
DROP TABLE IF EXISTS `zyx_comment_analyses`;
DROP TABLE IF EXISTS `zyx_videos`;
DROP TABLE IF EXISTS `zyx_categories`;
DROP TABLE IF EXISTS `zyx_app_users`;

SET FOREIGN_KEY_CHECKS = 1;

-- ------------------------------------------------------------
-- 1. 会话表：一次连续对话
-- ------------------------------------------------------------
CREATE TABLE `zyx_sessions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '会话ID',
  `title` VARCHAR(100) NOT NULL DEFAULT '新的对话' COMMENT '会话标题（取首条消息前16字）',
  `summary` TEXT NULL COMMENT '早期消息压缩后的摘要',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='会话表';

-- ------------------------------------------------------------
-- 2. 消息表：会话内每一轮消息
-- ------------------------------------------------------------
CREATE TABLE `zyx_messages` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `session_id` BIGINT UNSIGNED NOT NULL COMMENT '所属会话',
  `role` ENUM('system','user','assistant') NOT NULL COMMENT '消息角色',
  `content` MEDIUMTEXT NOT NULL COMMENT '消息正文',
  `tokens` INT NOT NULL DEFAULT 0 COMMENT '估算 Token 数',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_session` (`session_id`, `id`),
  CONSTRAINT `fk_messages_session` FOREIGN KEY (`session_id`)
    REFERENCES `zyx_sessions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='消息表';

-- ------------------------------------------------------------
-- 3. 评论分析表：Harness Engineering 结构化输出留档
-- ------------------------------------------------------------
CREATE TABLE `zyx_comment_analyses` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `raw_text` VARCHAR(1000) NOT NULL COMMENT '原始评论',
  `sentiment` ENUM('positive','neutral','negative') NOT NULL COMMENT '情感极性',
  `confidence` DECIMAL(4,3) NOT NULL COMMENT '置信度 0~1',
  `aspects` JSON NOT NULL COMMENT '评价维度数组',
  `entities` JSON NOT NULL COMMENT '实体数组 [{name,type}]',
  `summary` VARCHAR(255) NOT NULL COMMENT '一句话摘要',
  `need_review` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否需要人工复核',
  `model` VARCHAR(80) NOT NULL DEFAULT '' COMMENT '使用的模型',
  `latency_ms` INT NOT NULL DEFAULT 0 COMMENT '本次调用耗时',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='评论结构化分析表';

-- ------------------------------------------------------------
-- 4. 分类表
-- ------------------------------------------------------------
CREATE TABLE `zyx_categories` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(60) NOT NULL UNIQUE,
  `description` VARCHAR(255) NOT NULL DEFAULT '',
  `color` VARCHAR(16) NOT NULL DEFAULT '#FE2C55',
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='作品分类表';

-- ------------------------------------------------------------
-- 5. 用户表（密码为 scrypt 哈希，明文统一为 Douyin2026!）
-- ------------------------------------------------------------
CREATE TABLE `zyx_app_users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(60) NOT NULL,
  `email` VARCHAR(190) NOT NULL UNIQUE,
  `password_hash` VARCHAR(180) NOT NULL,
  `role` ENUM('admin','user') NOT NULL DEFAULT 'user',
  `status` ENUM('active','disabled') NOT NULL DEFAULT 'active',
  `avatar` VARCHAR(255) NOT NULL DEFAULT 'images/avatar01.png',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='前台用户表';

-- ------------------------------------------------------------
-- 6. 作品表
-- ------------------------------------------------------------
CREATE TABLE `zyx_videos` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(160) NOT NULL,
  `description` TEXT NOT NULL,
  `cover` VARCHAR(255) NOT NULL,
  `author_name` VARCHAR(80) NOT NULL,
  `category_id` BIGINT UNSIGNED NOT NULL,
  `views` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `likes` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `status` ENUM('published','draft') NOT NULL DEFAULT 'published',
  `tags` JSON NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_video_category` (`category_id`),
  KEY `idx_video_status` (`status`),
  CONSTRAINT `fk_videos_category` FOREIGN KEY (`category_id`)
    REFERENCES `zyx_categories` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='短视频作品表';

-- ------------------------------------------------------------
-- 7. 测试数据：分类 8 条
-- ------------------------------------------------------------
INSERT INTO `zyx_categories` (`id`, `name`, `description`, `color`, `sort_order`) VALUES
(1, '校园生活', '校园日常与学习记录', '#FE2C55', 1),
(2, '大连美食', '大连本地探店与美食分享', '#FF8A34', 2),
(3, '旅行风景', '城市漫游、徒步与自然风光', '#25BFD0', 3),
(4, '音乐舞蹈', '音乐、舞蹈与创意演绎', '#9B6BFF', 4),
(5, '知识分享', '实用技巧与经验分享', '#2DB872', 5),
(6, '影视剪辑', '剪辑技巧与影视二创', '#F45B9B', 6),
(7, '运动健身', '健身动作、跑步与户外运动', '#3D7BFF', 7),
(8, '好物推荐', '数码、美妆与生活好物测评', '#E5A100', 8);

-- ------------------------------------------------------------
-- 8. 测试数据：用户 8 条
-- ------------------------------------------------------------
INSERT INTO `zyx_app_users` (`id`, `name`, `email`, `password_hash`, `role`, `status`, `avatar`) VALUES
(1, '抖音项目管理员', 'admin@douyin.local', 'scrypt$Z54oIXhEOzaxAgXa9kEmew$Z8W5W6tDtGzp7xy9I2VsMc4r8KbPgDwWjeOSJd6D7paYXuP4-sSpPDZw9o_k_DdMobud96wuqe8wP53uNRkf2Q', 'admin', 'active', 'images/avatar01.png'),
(2, '小鹿同学', 'xiaolu@douyin.local', 'scrypt$4Z-UJK_o0YneMIwVP6tIxA$UJ1sCiLJwqI8BQyG3tn32N4XtaVf1LADlMQRevmOU99DpER_wEUNqV-gx7RAme--NE4BfF8O-waTSUzBQ5kQAA', 'user', 'active', 'images/avatar02.png'),
(3, '海风日记', 'haifeng@douyin.local', 'scrypt$yXOIbR7eZ7G2S1E962lrbg$BqSll7aDe3AZfmwm5y-C8tTt3iLK7Ul0A4fZiUVM8m16a3ZATKNzo37k418tabEqX-FzePTGp3yPFl46sRo8uw', 'user', 'active', 'images/avatar03.png'),
(4, '阿欣的镜头', 'axin@douyin.local', 'scrypt$lIBLQ0m71fCsKDhYndyHkw$IeHJZpCtha3usVm2-hXqOseoF6MV6R2Amo0yssAAoHwmD_ZCqnmJXMDFQ6T8OPt8OPRt-XxlPHS6FDt4xmc14g', 'user', 'active', 'images/avatar01.png'),
(5, '山海慢行', 'shanhai@douyin.local', 'scrypt$aZ7jV_J2dLUkLPeyU7NeNA$uQfUAOmq_57NgG3_1vtOk_waKguU4F41V8XnlfeEZqBQJu-mRw8jvNNx-dQTDROWUFrK48BdleGKEpWllTayCw', 'user', 'active', 'images/avatar02.png'),
(6, '猫猫观察员', 'maomao@douyin.local', 'scrypt$W-mQXfxO2Q4K-l4QRa0Ecg$g-_Xprq_2iN9gSdde7nYLDUq1ULezY9sjnuPjhyWm7evKdLtct313NFp7bLPnfTY39Fzkp_cYQDZkQHtslYyiw', 'user', 'active', 'images/avatar03.png'),
(7, '糖糖探店', 'tangtang@douyin.local', 'scrypt$QkAUMo58ScdHaQ0-posT7A$rmroTI82i7kfEOOFqu0q9wD1iQhXleqK0lu1xMt5MLopdK6xQe35N4kH9akRgwtSKgsWq8sjbCmFizKQGwuoBg', 'user', 'disabled', 'images/avatar01.png'),
(8, '学长笔记', 'xuezhang@douyin.local', 'scrypt$nJjQnyxlckpGAK0uenTOpQ$hwWCfEpwNjLqGQ8rN_SftApsEUNe-G3GUWvwojSgpRDX6QyLEhdPBg1GqLVPVtxFnwqf3vSTIvD42ViXC8LYxA', 'user', 'active', 'images/avatar02.png');

-- ------------------------------------------------------------
-- 9. 测试数据：作品 8 条
-- ------------------------------------------------------------
INSERT INTO `zyx_videos` (`id`, `title`, `description`, `cover`, `author_name`, `category_id`, `views`, `likes`, `status`, `tags`) VALUES
(1, '大连海边日落，像给城市加了一层滤镜', '傍晚沿着海边慢慢走，等到天空变成橘粉色。分享一个适合周末散步的日落机位。', 'images/douyin-cover-sunset.png', '赵雨欣', 3, 986200, 36400, 'published', '["大连","日落","旅行"]'),
(2, '深夜食堂探店：校门口这碗麻辣烫太满足', '从选菜、称重到出锅都拍给你看，人均不到三十元，适合下课后来一碗。', 'images/douyin-cover-malatang.png', '拽爸吴喊喊', 2, 752400, 28100, 'published', '["美食","探店","校园"]'),
(3, '周末山野徒步路线，新手也能轻松出片', '路线、补水点和拍照位置一次说清楚。建议穿防滑鞋，出发前查看天气。', 'images/douyin-cover-hiking.png', '山海慢行', 3, 631800, 19900, 'published', '["徒步","旅行","攻略"]'),
(4, '一分钟学会拍出干净的校园 vlog', '先找一束自然光，再用近景和远景交替剪辑，普通校园也能拍得很有故事感。', 'images/douyin-cover-campus-vlog.png', '阿欣的镜头', 1, 528500, 17200, 'published', '["校园","摄影","vlog"]'),
(5, '这段舞蹈翻跳，副歌卡点也太舒服了', '练习记录：把副歌节奏拆成四拍，先慢速熟悉动作，再跟音乐完整跳一遍。', 'images/douyin-cover-dance.png', '小鹿同学', 4, 470100, 15800, 'published', '["舞蹈","音乐","翻跳"]'),
(6, '猫咪第一次见到自动逗猫玩具的反应', '本来想让它运动一下，没想到它先观察了五分钟，最后把玩具当成了新朋友。', 'images/douyin-cover-cat.png', '猫猫观察员', 1, 412700, 14600, 'published', '["萌宠","日常"]'),
(7, '大连周末散步地图：海边到咖啡馆', '一条慢节奏城市路线，适合拍照、散步和找一家喜欢的咖啡馆坐一会儿。', 'images/douyin-cover-dalian-cafe.png', '海风日记', 3, 388900, 12100, 'published', '["大连","城市漫步"]'),
(8, '期末周复习怎么安排？试试这张时间表', '把任务拆小，先完成最重要的一项，每学习一段时间就起来活动一下。', 'images/douyin-cover-study.png', '认真但不焦虑', 5, 305300, 9800, 'published', '["学习","效率","校园"]');

-- ------------------------------------------------------------
-- 10. 测试数据：会话 8 条 + 消息 16 条 + 分析记录 8 条
-- ------------------------------------------------------------
INSERT INTO `zyx_sessions` (`id`, `title`, `summary`, `created_at`, `updated_at`) VALUES
(1, '大连秋天海边日落标题', NULL, '2026-12-01 09:12:00', '2026-12-01 09:15:00'),
(2, '探店口播脚本', '用户目标：30 秒探店口播；受众：同城大学生；风格：口语化、带节奏。', '2026-12-01 14:20:00', '2026-12-01 14:28:00'),
(3, '评论区舆情归纳', NULL, '2026-12-02 10:05:00', '2026-12-02 10:09:00'),
(4, '校园 vlog 开头怎么拍', NULL, '2026-12-03 08:40:00', '2026-12-03 08:45:00'),
(5, '直播带货话术优化', '用户目标：提升直播间停留时长与转化率。', '2026-12-03 19:10:00', '2026-12-03 19:20:00'),
(6, '健身账号选题规划', NULL, '2026-12-04 07:30:00', '2026-12-04 07:36:00'),
(7, '猫咪视频配文', NULL, '2026-12-05 21:02:00', '2026-12-05 21:06:00'),
(8, '期末复习时间表', NULL, '2026-12-06 16:15:00', '2026-12-06 16:22:00');

INSERT INTO `zyx_messages` (`session_id`, `role`, `content`, `tokens`, `created_at`) VALUES
(1, 'user', '帮我给一条「大连秋天海边日落」的短视频起 3 条爆款标题。', 30, '2026-12-01 09:12:00'),
(1, 'assistant', '## 3 条备选标题\n1. 大连秋天的海，落日是免费滤镜（推荐：场景具体，「免费滤镜」有反差）\n2. 本地人才知道的日落机位，人少出片（推荐：制造信息差）\n3. 秋天的海风有点凉，落日很烫（推荐：情绪化表达，适合慢镜头）', 96, '2026-12-01 09:12:40'),
(1, 'user', '第 2 条再短一点，最好 12 个字以内。', 18, '2026-12-01 09:14:00'),
(2, 'user', '写一条 30 秒的探店短视频口播脚本，店是学校门口新开的麻辣烫。', 33, '2026-12-01 14:20:00'),
(2, 'assistant', '【钩子】0-3 秒：镜头怼向冒热气的锅，「校门口这家麻辣烫，我连吃三天」\n【正文】4-20 秒：先给菜品特写，再拍自选称重过程，口播说价格\n【结尾】21-30 秒：「地址我扔评论区了，饭点咱能早去就早去」', 88, '2026-12-01 14:21:10'),
(3, 'user', '我的视频评论区有人说「包装压烂了，客服还不回复」，帮我归纳问题并给改进建议。', 40, '2026-12-02 10:05:00'),
(3, 'assistant', '## 差评维度\n1. 包装：外包装受压变形\n2. 客服：已读不回，响应慢\n## 改进建议\n- 增加气泡柱或加厚纸箱\n- 设置 2 小时首响机制', 72, '2026-12-02 10:06:10'),
(4, 'user', '校园 vlog 开头 3 秒怎么抓人？', 15, '2026-12-03 08:40:00'),
(4, 'assistant', '先用最有反差的画面：清晨空教室 + 一句「今天要在 8 点前拍完一支 vlog」，再补环境声。', 48, '2026-12-03 08:41:20'),
(5, 'user', '直播间留人话术能不能给个三段式？', 18, '2026-12-03 19:10:00'),
(5, 'assistant', '【停留】「刚进来的先别走，下一波福利 60 秒后上」\n【信任】展示质检与实拍\n【行动】「想要同款的打 1，我按顺序报库存」', 66, '2026-12-03 19:12:30'),
(6, 'user', '新手健身账号一周发几条比较合适？', 17, '2026-12-04 07:30:00'),
(6, 'assistant', '建议每周 3-4 条：1 条动作教学、1 条误区纠正、1 条跟练、1 条日常记录，先保证稳定更新。', 58, '2026-12-04 07:32:00'),
(7, 'user', '猫咪第一次见自动逗猫玩具，配一句文案。', 20, '2026-12-05 21:02:00'),
(7, 'assistant', '「它观察了五分钟，最后把玩具当成了新朋友。」配合近景和尾巴特写更自然。', 42, '2026-12-05 21:03:10'),
(8, 'user', '期末周复习时间表怎么排更不容易崩？', 18, '2026-12-06 16:15:00');

INSERT INTO `zyx_comment_analyses`
(`raw_text`, `sentiment`, `confidence`, `aspects`, `entities`, `summary`, `need_review`, `model`, `latency_ms`, `created_at`) VALUES
('物流太慢了，等了六天才到，不过衣服质量是真的好，版型也显瘦。', 'neutral', 0.720, '["物流","质量","版型"]', '[]', '物流慢但衣服质量与版型满意', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1840, '2026-12-01 09:30:00'),
('笑死，这就是你们说的次日达？包装都压烂了，客服还一直已读不回。', 'negative', 0.880, '["物流","包装","客服"]', '[]', '物流与包装差，客服不回复', 0, 'deepseek-ai/DeepSeek-V4-Flash', 2110, '2026-12-01 09:31:00'),
('姐妹们这个粉底真的可以，上脸通透不假白，已经回购第二瓶了。', 'positive', 0.910, '["妆效","质量"]', '[{"name":"粉底","type":"product"}]', '粉底妆效自然，已回购', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1760, '2026-12-01 09:32:00'),
('直播间说的赠品呢？收到货只有主体，客服说活动结束了，有点失望。', 'negative', 0.840, '["客服","活动","包装"]', '[{"name":"直播间","type":"place"}]', '赠品未发，活动解释令人失望', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1980, '2026-12-01 09:33:00'),
('这家店在大连高新园区，味道一般，但环境干净，适合带家里人。', 'neutral', 0.660, '["口味","环境"]', '[{"name":"大连高新园区","type":"place"}]', '口味一般但环境干净适合家庭', 0, 'deepseek-ai/DeepSeek-V4-Flash', 2050, '2026-12-01 15:10:00'),
('呵呵，真好，买完第二天就降价三十，客服说不能补差价。', 'negative', 0.520, '["价格","客服"]', '[]', '怀疑反讽：降价不补差价', 1, 'deepseek-ai/DeepSeek-V4-Flash', 2240, '2026-12-01 15:12:00'),
('画面太治愈了，海边日落这段我来回看了五遍。', 'positive', 0.930, '["画质","内容"]', '[]', '画面治愈，重复观看', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1680, '2026-12-02 10:20:00'),
('求同款链接！！已经蹲了两天直播了，今天终于抢到。', 'positive', 0.860, '["直播","商品"]', '[{"name":"直播间","type":"place"}]', '蹲直播两天成功抢到商品', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1710, '2026-12-02 10:22:00');
```

### 8.3 测试数据规模

| 表名 | 行数 | 说明 |
|---|---|---|
| zyx_sessions | 8 | AI 对话会话 |
| zyx_messages | 17 | 会话消息（含多轮改需求） |
| zyx_comment_analyses | 8 | 评论情感分析留档 |
| zyx_categories | 8 | 作品分类 |
| zyx_app_users | 8 | 管理员 1 + 普通用户 7 |
| zyx_videos | 8 | 短视频作品 |

## 9. 2026-12-07 补建：科技新闻与图文列表

在 8.2 全量脚本基础上追加以下两张表（已在 `backend/sql/init.sql` 中同步）。

### 9.1 zyx_news（科技新闻）

```sql
CREATE TABLE IF NOT EXISTS `zyx_news` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(160) NOT NULL,
  `summary` VARCHAR(255) NOT NULL DEFAULT '',
  `content` TEXT NOT NULL,
  `source` VARCHAR(80) NOT NULL DEFAULT '',
  `published_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='科技新闻表';

INSERT INTO `zyx_news` (`title`, `summary`, `content`, `source`, `published_at`) VALUES
('国产大模型推理成本再降，端侧部署成新焦点', '多家厂商公布新一代推理方案，单位 Token 成本继续下降。', '多家国产大模型厂商公布了面向端侧设备的推理优化方案，通过量化、蒸馏与算子融合压低推理成本。', '科技日报', '2026-11-24 09:30:00'),
('开源社区发布新一代前端构建工具', '冷启动速度提升，原生支持按路由拆包。', '新版本在不引入额外运行时依赖的前提下，把中型项目的构建时间缩短了约三成。', 'InfoQ', '2026-11-23 15:10:00'),
('高校实验室推出低功耗边缘计算芯片', '面向视觉识别场景，功耗控制在毫瓦级。', '芯片在保持毫瓦级功耗的同时支持常见卷积网络推理，团队计划开放开发板与示例代码。', '中国科学报', '2026-11-22 11:05:00'),
('浏览器原生 AI 接口进入实验阶段', '开发者可在前端直接调用本地模型能力。', '开发者可在用户授权后调用本地模型完成摘要、翻译等任务，生产环境需做好能力探测与降级。', 'MDN 观察', '2026-11-21 18:20:00'),
('数据库厂商发布向量检索新版本', '支持混合查询与更细的资源隔离。', '新增向量与关键词混合查询能力，千万级向量规模下 Top-K 查询延迟保持稳定。', '数据库周刊', '2026-11-20 10:00:00'),
('多模态语音识别在课堂场景落地', '结合板书画面提升专业术语识别率。', '通过结合板书画面与课程词表，专业术语识别率明显提升，支持实时字幕与逐字稿导出。', '教育技术观察', '2026-11-19 16:40:00'),
('国内云计算厂商上线 Serverless GPU', '按秒计费，适合短时推理任务。', '支持按秒计费与自动缩容，适合图像生成、语音转写等短时推理任务。', '云原生社区', '2026-11-18 14:15:00'),
('网络安全周提醒：接口密钥不得写入前端', '密钥泄露仍是常见安全风险。', '接口密钥、数据库口令应统一放在服务端环境变量中，并配合最小权限与访问日志管理。', '网络安全办', '2026-11-17 09:00:00');
```

### 9.2 zyx_gallery（图文列表）

```sql
CREATE TABLE IF NOT EXISTS `zyx_gallery` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(120) NOT NULL,
  `image` VARCHAR(255) NOT NULL,
  `category` VARCHAR(60) NOT NULL DEFAULT '',
  `description` VARCHAR(255) NOT NULL DEFAULT '',
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='图文列表';

INSERT INTO `zyx_gallery` (`title`, `image`, `category`, `description`, `sort_order`) VALUES
('海边日落的橘粉色天空', 'images/douyin-cover-sunset.png', '旅行', '傍晚沿海边散步拍下的日落机位。', 1),
('校门口麻辣烫探店记录', 'images/douyin-cover-malatang.png', '美食', '人均不到三十元的下课食堂。', 2),
('周末山野徒步路线', 'images/douyin-cover-hiking.png', '旅行', '新手也能轻松出片的轻徒步路线。', 3),
('校园 vlog 拍摄练习', 'images/douyin-cover-campus-vlog.png', '校园', '自然光与近远景交替的拍摄练习。', 4),
('副歌卡点舞蹈翻跳', 'images/douyin-cover-dance.png', '舞蹈', '把副歌拆成四拍慢速练习。', 5),
('猫咪与自动逗猫玩具', 'images/douyin-cover-cat.png', '校园', '观察五分钟后的第一次互动。', 6),
('海边到咖啡馆的散步地图', 'images/douyin-cover-dalian-cafe.png', '旅行', '慢节奏城市路线与咖啡馆记录。', 7),
('期末周复习时间表', 'images/douyin-cover-study.png', '校园', '把任务拆小、按区块推进的复习方法。', 8);
```

### 9.3 当前数据规模

| 表名 | 行数 |
|---|---|
| zyx_news | 8 |
| zyx_gallery | 8 |
