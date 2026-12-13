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
  `bio` VARCHAR(120) NOT NULL DEFAULT '',
  `cover` VARCHAR(255) NOT NULL DEFAULT 'images/zyx_me_cover.png',
  `douyin_id` VARCHAR(40) NOT NULL DEFAULT '',
  `gender` VARCHAR(10) NOT NULL DEFAULT '',
  `birthday` VARCHAR(20) NOT NULL DEFAULT '',
  `location` VARCHAR(80) NOT NULL DEFAULT '',
  `phone` VARCHAR(30) NOT NULL DEFAULT '',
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
| zyx_sessions | 13 | AI 对话会话 |
| zyx_messages | 28 | 会话消息（含多轮改需求） |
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

## 10. 2026-12-12 完善四项核心功能：视频字段扩展 + 音乐 / 商品 / 直播表

### 10.1 zyx_videos 新增字段

为支持同城换流与真实视频地址播放，`zyx_videos` 表新增两列。旧库通过 `ensureColumn` 自动迁移，旧行空值由 `backfillVideoMedia` 回填为演示值：

```sql
ALTER TABLE `zyx_videos`
  ADD COLUMN `video_url` VARCHAR(255) NOT NULL DEFAULT '',
  ADD COLUMN `location` VARCHAR(80) NOT NULL DEFAULT '';
```

- `video_url`：视频播放地址，8 条演示数据循环映射 `videos/zyx_video01.mp4`、`zyx_video02.mp4`、`zyx_video03.mp4`。
- `location`：作品所在城市，用于「同城」流过滤；演示城市依次为 大连 / 大连 / 上海 / 北京 / 广州 / 深圳 / 成都 / 大连。

### 10.2 zyx_music（音乐库，供搜索与拍摄页配乐选择）

```sql
CREATE TABLE IF NOT EXISTS `zyx_music` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(120) NOT NULL,
  `artist` VARCHAR(80) NOT NULL DEFAULT '',
  `cover` VARCHAR(255) NOT NULL DEFAULT '',
  `duration` INT NOT NULL DEFAULT 0,
  `hot` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `tags` JSON NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `zyx_music` (`title`, `artist`, `cover`, `duration`, `hot`, `tags`) VALUES
('起风了', '买辣椒也用券', 'images/douyin-cover-sunset.png', 326, 9820000, JSON_ARRAY('治愈','民谣')),
('晴天', '周杰伦', 'images/douyin-cover-campus-vlog.png', 269, 12500000, JSON_ARRAY('经典','流行')),
('小城夏天', 'LBI利比', 'images/douyin-cover-malatang.png', 198, 5600000, JSON_ARRAY('夏日','轻快')),
('海阔天空', 'Beyond', 'images/douyin-cover-hiking.png', 326, 8900000, JSON_ARRAY('励志','摇滚')),
('光年之外', '邓紫棋', 'images/douyin-cover-dance.png', 235, 7300000, JSON_ARRAY('影视','抒情')),
('孤勇者', '陈奕迅', 'images/douyin-cover-cat.png', 262, 15600000, JSON_ARRAY('热血','游戏')),
('夜曲', '周杰伦', 'images/douyin-cover-dalian-cafe.png', 232, 6700000, JSON_ARRAY('经典','R&B')),
('成都', '赵雷', 'images/douyin-cover-study.png', 328, 8100000, JSON_ARRAY('民谣','城市'));
```

### 10.3 zyx_products（商品库，供搜索商品结果）

```sql
CREATE TABLE IF NOT EXISTS `zyx_products` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(160) NOT NULL,
  `price` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `cover` VARCHAR(255) NOT NULL DEFAULT '',
  `sales` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `shop` VARCHAR(80) NOT NULL DEFAULT '',
  `tags` JSON NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `zyx_products` (`title`, `price`, `cover`, `sales`, `shop`, `tags`) VALUES
('无线蓝牙耳机 主动降噪', 199.0, 'images/douyin-cover-campus-vlog.png', 12800, '数码严选', JSON_ARRAY('数码','耳机')),
('便携三脚架 手机直播支架', 49.9, 'images/douyin-cover-hiking.png', 8600, '影像配件铺', JSON_ARRAY('摄影','支架')),
('校园风百搭双肩背包', 129.0, 'images/douyin-cover-study.png', 23400, '青春背包馆', JSON_ARRAY('校园','箱包')),
('手持云台稳定器', 359.0, 'images/douyin-cover-dance.png', 5400, '影像配件铺', JSON_ARRAY('摄影','稳定器')),
('大容量运动水壶', 39.9, 'images/douyin-cover-cat.png', 15600, '户外生活馆', JSON_ARRAY('运动','户外')),
('桌面 LED 补光灯', 79.0, 'images/douyin-cover-sunset.png', 9800, '影像配件铺', JSON_ARRAY('摄影','灯光')),
('机械键盘 青轴 87 键', 249.0, 'images/douyin-cover-malatang.png', 11200, '数码严选', JSON_ARRAY('数码','键盘')),
('大连特产海鲜零食礼包', 89.0, 'images/douyin-cover-dalian-cafe.png', 18700, '大连味道', JSON_ARRAY('美食','特产'));
```

### 10.4 zyx_lives（直播库，供搜索直播结果）

```sql
CREATE TABLE IF NOT EXISTS `zyx_lives` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(160) NOT NULL,
  `anchor` VARCHAR(80) NOT NULL DEFAULT '',
  `cover` VARCHAR(255) NOT NULL DEFAULT '',
  `viewers` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `category` VARCHAR(60) NOT NULL DEFAULT '',
  `tags` JSON NOT NULL,
  `status` ENUM('living','replay') NOT NULL DEFAULT 'living',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `zyx_lives` (`title`, `anchor`, `cover`, `viewers`, `category`, `tags`, `status`) VALUES
('大连海边日落慢直播', '海风日记', 'images/douyin-cover-sunset.png', 12800, '旅行', JSON_ARRAY('慢直播','日落'), 'living'),
('校园自习室一起学', '学长笔记', 'images/douyin-cover-study.png', 8600, '校园', JSON_ARRAY('陪伴学习'), 'living'),
('美食探店直播', '糖糖探店', 'images/douyin-cover-malatang.png', 15400, '美食', JSON_ARRAY('探店'), 'living'),
('舞蹈跟练直播间', '小鹿同学', 'images/douyin-cover-dance.png', 9200, '舞蹈', JSON_ARRAY('跟练'), 'living'),
('数码新品开箱', '数码严选', 'images/douyin-cover-campus-vlog.png', 6700, '数码', JSON_ARRAY('开箱'), 'living'),
('户外徒步实况回放', '山海慢行', 'images/douyin-cover-hiking.png', 4300, '旅行', JSON_ARRAY('户外'), 'replay'),
('期末复习答疑', '认真但不焦虑', 'images/douyin-cover-cat.png', 11200, '知识', JSON_ARRAY('答疑'), 'living'),
('猫咪日常陪伴直播', '猫猫观察员', 'images/douyin-cover-dalian-cafe.png', 7800, '萌宠', JSON_ARRAY('云吸猫'), 'living');
```

### 10.5 当前数据规模（核心内容表 11 张）

> 全库共 36 张表：本节 11 张核心表 + 第 11 节 25 张扩展表。

| 表名 | 行数 | 说明 |
|---|---|---|
| zyx_videos | 8 | 新增 video_url / location 字段 |
| zyx_music | 8 | 音乐库 |
| zyx_products | 8 | 商品库 |
| zyx_lives | 8 | 直播库 |

## 11. 抖音功能补全扩展表（25 张）

> 建表与种子数据统一由 `backend/ext-store.js` 在服务启动时自动执行：MySQL 模式下直接在主库建表并写入演示数据；Supabase / 内存模式下回落到 `backend/data/zyx-ext.db`（SQLite）。每张表均写入 ≥8 条演示数据，`zyx_work_metrics` 为 8 个作品 × 7 天 = 56 条。

### 11.1 扩展表清单与当前行数

| 表名 | 行数 | 说明 |
|---|---|---|
| zyx_watch_later | 8 | 稍后再看：用户 + 作品 + 播放进度 |
| zyx_favorite_folders | 9 | 收藏夹分组：名称、简介、封面、是否默认、条目数 |
| zyx_favorite_items | 11 | 收藏夹条目：分组 + 作品（唯一约束去重） |
| zyx_playback_settings | 8 | 播放设置：倍速、清晰度、静音、上次播放位置 |
| zyx_cast_logs | 9 | 投屏记录：设备名 / 类型 / 状态 |
| zyx_collections | 8 | 合集：标题、简介、作者、作品数、播放量、标签 |
| zyx_collection_items | 17 | 合集条目：合集 + 作品 + 排序 |
| zyx_cart | 8 | 购物车：用户 + 商品 + 数量 + 是否勾选（唯一约束） |
| zyx_orders | 9 | 订单主表：订单号、金额、状态、收货信息、支付方式 |
| zyx_order_items | 12 | 订单明细：下单时的标题 / 封面 / 单价快照 |
| zyx_product_reviews | 10 | 商品评价：评分、内容、评价人 |
| zyx_groupbuy | 8 | 本地团购：价格、门市价、已售、分类、地址、评分 |
| zyx_groupbuy_orders | 9 | 团购订单：订单号、数量、金额、状态、核销码 |
| zyx_live_gifts | 8 | 直播礼物：名称、图标、单价 |
| zyx_live_messages | 12 | 直播间弹幕：内容、类型（聊天 / 进场 / 点赞） |
| zyx_live_gift_logs | 9 | 直播送礼流水：礼物、数量、金额 |
| zyx_subtitles | 8 | 视频字幕：语言、分段 JSON、来源、状态 |
| zyx_templates | 8 | 跟拍模板：封面、时长、使用数、配乐、分类 |
| zyx_notifications | 8 | 互动消息：类型、触发人、内容、已读标记 |
| zyx_group_chats | 8 | 群聊：名称、群主、人数、简介 |
| zyx_group_messages | 11 | 群消息：发送人、内容 |
| zyx_user_settings | 10 | 用户设置：青少年模式、私密账号、下载、通知、深色、语言 |
| zyx_wallet | 8 | 钱包：余额、抖币、累计收入 / 支出 |
| zyx_wallet_logs | 11 | 钱包流水：类型（充值 / 提现 / 送礼）、金额、状态 |
| zyx_work_metrics | 56 | 作品每日数据：播放、点赞、评论、转发（按日期唯一） |

### 11.2 建表语句（MySQL 8.0，可直接执行）

#### zyx_watch_later

```sql
CREATE TABLE `zyx_watch_later` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `video_id` bigint unsigned NOT NULL,
  `progress` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`,`video_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_favorite_folders

```sql
CREATE TABLE `zyx_favorite_folders` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `name` varchar(60) NOT NULL,
  `description` varchar(255) NOT NULL DEFAULT '',
  `cover` varchar(255) NOT NULL DEFAULT '',
  `is_default` tinyint NOT NULL DEFAULT '0',
  `item_count` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_favorite_items

```sql
CREATE TABLE `zyx_favorite_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `folder_id` bigint unsigned NOT NULL,
  `video_id` bigint unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `folder_id` (`folder_id`,`video_id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_playback_settings

```sql
CREATE TABLE `zyx_playback_settings` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `video_id` bigint unsigned NOT NULL,
  `speed` decimal(4,2) NOT NULL DEFAULT '1.00',
  `quality` varchar(20) NOT NULL DEFAULT '高清 720P',
  `muted` tinyint NOT NULL DEFAULT '0',
  `position_sec` int NOT NULL DEFAULT '0',
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`,`video_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_cast_logs

```sql
CREATE TABLE `zyx_cast_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `video_id` bigint unsigned NOT NULL DEFAULT '0',
  `device_name` varchar(80) NOT NULL DEFAULT '',
  `device_type` varchar(40) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'connected',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_collections

```sql
CREATE TABLE `zyx_collections` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(120) NOT NULL,
  `description` varchar(255) NOT NULL DEFAULT '',
  `cover` varchar(255) NOT NULL DEFAULT '',
  `author_name` varchar(80) NOT NULL DEFAULT '',
  `video_count` int NOT NULL DEFAULT '0',
  `play_count` bigint unsigned NOT NULL DEFAULT '0',
  `tags` json NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_collection_items

```sql
CREATE TABLE `zyx_collection_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `collection_id` bigint unsigned NOT NULL,
  `video_id` bigint unsigned NOT NULL,
  `sort_order` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_cart

```sql
CREATE TABLE `zyx_cart` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `selected` tinyint NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`,`product_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_orders

```sql
CREATE TABLE `zyx_orders` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_no` varchar(40) NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `total_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `receiver_name` varchar(60) NOT NULL DEFAULT '',
  `receiver_phone` varchar(30) NOT NULL DEFAULT '',
  `address` varchar(255) NOT NULL DEFAULT '',
  `remark` varchar(255) NOT NULL DEFAULT '',
  `pay_method` varchar(20) NOT NULL DEFAULT 'douyin_pay',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `order_no` (`order_no`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_order_items

```sql
CREATE TABLE `zyx_order_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned NOT NULL,
  `title` varchar(160) NOT NULL,
  `cover` varchar(255) NOT NULL DEFAULT '',
  `price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `quantity` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_product_reviews

```sql
CREATE TABLE `zyx_product_reviews` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint unsigned NOT NULL,
  `user_name` varchar(60) NOT NULL,
  `avatar` varchar(255) NOT NULL DEFAULT '',
  `rating` tinyint NOT NULL DEFAULT '5',
  `content` varchar(500) NOT NULL DEFAULT '',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_groupbuy

```sql
CREATE TABLE `zyx_groupbuy` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(160) NOT NULL,
  `shop_name` varchar(80) NOT NULL DEFAULT '',
  `cover` varchar(255) NOT NULL DEFAULT '',
  `price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `origin_price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `sold` int NOT NULL DEFAULT '0',
  `category` varchar(40) NOT NULL DEFAULT '',
  `address` varchar(200) NOT NULL DEFAULT '',
  `distance` varchar(20) NOT NULL DEFAULT '',
  `rating` decimal(2,1) NOT NULL DEFAULT '5.0',
  `tags` json NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_groupbuy_orders

```sql
CREATE TABLE `zyx_groupbuy_orders` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_no` varchar(40) NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `groupbuy_id` bigint unsigned NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `status` varchar(20) NOT NULL DEFAULT 'unused',
  `code` varchar(20) NOT NULL DEFAULT '',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `order_no` (`order_no`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_live_gifts

```sql
CREATE TABLE `zyx_live_gifts` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(40) NOT NULL,
  `icon` varchar(20) NOT NULL DEFAULT '?',
  `price` int NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_live_messages

```sql
CREATE TABLE `zyx_live_messages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `live_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL DEFAULT '0',
  `user_name` varchar(60) NOT NULL DEFAULT '',
  `avatar` varchar(255) NOT NULL DEFAULT '',
  `content` varchar(300) NOT NULL DEFAULT '',
  `type` varchar(20) NOT NULL DEFAULT 'chat',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_live_gift_logs

```sql
CREATE TABLE `zyx_live_gift_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `live_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `user_name` varchar(60) NOT NULL DEFAULT '',
  `gift_id` bigint unsigned NOT NULL,
  `gift_name` varchar(40) NOT NULL DEFAULT '',
  `count` int NOT NULL DEFAULT '1',
  `amount` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_subtitles

```sql
CREATE TABLE `zyx_subtitles` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `video_id` bigint unsigned NOT NULL,
  `language` varchar(20) NOT NULL DEFAULT 'zh',
  `segments` json NOT NULL,
  `source` varchar(20) NOT NULL DEFAULT 'asr',
  `status` varchar(20) NOT NULL DEFAULT 'done',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_templates

```sql
CREATE TABLE `zyx_templates` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(120) NOT NULL,
  `cover` varchar(255) NOT NULL DEFAULT '',
  `duration` int NOT NULL DEFAULT '15',
  `use_count` int NOT NULL DEFAULT '0',
  `music_title` varchar(120) NOT NULL DEFAULT '',
  `category` varchar(40) NOT NULL DEFAULT '',
  `video_id` bigint unsigned NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_notifications

```sql
CREATE TABLE `zyx_notifications` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `type` varchar(20) NOT NULL DEFAULT 'system',
  `actor_name` varchar(80) NOT NULL DEFAULT '',
  `actor_avatar` varchar(255) NOT NULL DEFAULT '',
  `content` varchar(300) NOT NULL DEFAULT '',
  `video_id` bigint unsigned NOT NULL DEFAULT '0',
  `is_read` tinyint NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_group_chats

```sql
CREATE TABLE `zyx_group_chats` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(80) NOT NULL,
  `avatar` varchar(255) NOT NULL DEFAULT '',
  `owner_id` bigint unsigned NOT NULL DEFAULT '0',
  `member_count` int NOT NULL DEFAULT '1',
  `description` varchar(255) NOT NULL DEFAULT '',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_group_messages

```sql
CREATE TABLE `zyx_group_messages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `group_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL DEFAULT '0',
  `user_name` varchar(60) NOT NULL DEFAULT '',
  `avatar` varchar(255) NOT NULL DEFAULT '',
  `content` varchar(500) NOT NULL DEFAULT '',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_user_settings

```sql
CREATE TABLE `zyx_user_settings` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `teen_mode` tinyint NOT NULL DEFAULT '0',
  `private_account` tinyint NOT NULL DEFAULT '0',
  `allow_download` tinyint NOT NULL DEFAULT '1',
  `notify_like` tinyint NOT NULL DEFAULT '1',
  `notify_comment` tinyint NOT NULL DEFAULT '1',
  `notify_follow` tinyint NOT NULL DEFAULT '1',
  `dark_mode` varchar(10) NOT NULL DEFAULT 'auto',
  `language` varchar(20) NOT NULL DEFAULT 'zh-CN',
  `font_size` varchar(10) NOT NULL DEFAULT 'standard',
  `screen_time_limit` int NOT NULL DEFAULT '0',
  `bind_wechat` tinyint NOT NULL DEFAULT '0',
  `bind_qq` tinyint NOT NULL DEFAULT '0',
  `bind_weibo` tinyint NOT NULL DEFAULT '0',
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_wallet

```sql
CREATE TABLE `zyx_wallet` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `balance` decimal(10,2) NOT NULL DEFAULT '0.00',
  `coin` int NOT NULL DEFAULT '0',
  `total_income` decimal(10,2) NOT NULL DEFAULT '0.00',
  `total_expense` decimal(10,2) NOT NULL DEFAULT '0.00',
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_wallet_logs

```sql
CREATE TABLE `zyx_wallet_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `type` varchar(20) NOT NULL DEFAULT 'expense',
  `amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `title` varchar(120) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'success',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### zyx_work_metrics

```sql
CREATE TABLE `zyx_work_metrics` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `video_id` bigint unsigned NOT NULL,
  `stat_date` date NOT NULL,
  `views` int NOT NULL DEFAULT '0',
  `likes` int NOT NULL DEFAULT '0',
  `comments` int NOT NULL DEFAULT '0',
  `shares` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `video_id` (`video_id`,`stat_date`)
) ENGINE=InnoDB AUTO_INCREMENT=57 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

### 11.3 种子数据说明

- 种子数据写在 `backend/ext-store.js` 的 `seed()` 中，仅在「表为空」时写入，重复启动不会重复插入。
- 覆盖场景：稍后再看 4 条、收藏夹 9 个（含默认收藏夹）、收藏条目 12 条、合集 4 个、购物车 3 条、订单 8 单、商品评价 9 条、团购 8 个、团购订单 8 单、直播礼物 8 种、直播弹幕 10 条、送礼流水 3 条、字幕 2 条、模板 8 个、互动消息 8 条、群聊 4 个、群消息 12 条、用户设置 1 条、钱包 1 条、钱包流水 6 条、作品数据 56 条。

### 11.4 个人资料与设置扩展（2026-12-13）

编辑资料页需要持久化头像、封面、简介等字段，设置页新增字体大小、时间管理与第三方绑定。老库启动时由 `content-store.js` 的 `ensureUserColumns()` 与 `ext-store.js` 的 `migrateSettingsColumns()` 自动补列；手工重建时可执行：

```sql
ALTER TABLE `zyx_app_users`
  ADD COLUMN `bio` VARCHAR(120) NOT NULL DEFAULT '',
  ADD COLUMN `cover` VARCHAR(255) NOT NULL DEFAULT 'images/zyx_me_cover.png',
  ADD COLUMN `douyin_id` VARCHAR(40) NOT NULL DEFAULT '',
  ADD COLUMN `gender` VARCHAR(10) NOT NULL DEFAULT '',
  ADD COLUMN `birthday` VARCHAR(20) NOT NULL DEFAULT '',
  ADD COLUMN `location` VARCHAR(80) NOT NULL DEFAULT '',
  ADD COLUMN `phone` VARCHAR(30) NOT NULL DEFAULT '';

ALTER TABLE `zyx_user_settings`
  ADD COLUMN `font_size` VARCHAR(10) NOT NULL DEFAULT 'standard',
  ADD COLUMN `screen_time_limit` INT NOT NULL DEFAULT 0,
  ADD COLUMN `bind_wechat` TINYINT NOT NULL DEFAULT 0,
  ADD COLUMN `bind_qq` TINYINT NOT NULL DEFAULT 0,
  ADD COLUMN `bind_weibo` TINYINT NOT NULL DEFAULT 0;

-- 老账号补默认抖音号（邮箱 @ 前的部分）
UPDATE `zyx_app_users`
SET `douyin_id` = SUBSTRING_INDEX(`email`, '@', 1)
WHERE `douyin_id` = '' OR `douyin_id` IS NULL;
```

- 资料更新接口：`PATCH /api/auth/me`，只允许修改当前登录用户；头像/封面可走 `POST /api/auth/upload` 上传到 `frontend/uploads/`。
- 设置更新接口：`PATCH /api/me/settings`，新增字段会与原有开关一起保存。
- 修改密码接口：`PATCH /api/auth/password`，校验当前密码后写入新的 scrypt 哈希。


## 12. 2026-12-13 完整数据导出

- 导出文件：`24001011029-赵雨欣-database.sql`（与 `backend/zyx_database.md` 同目录的 `24001011029-赵雨欣-database.md` 同步维护）。
- 导出内容：MySQL 8.0 全库 **36 张表、396 行数据**，每张表均包含 `DROP TABLE IF EXISTS` + `CREATE TABLE` + `INSERT`，可直接执行重建。
- 重建命令：

```bash
mysql -u root -p < 24001011029-赵雨欣-database.sql
```

- 当前运行模式：MySQL（`douyin_llm`）。若本机没有 MySQL，后端会按 `Supabase → MySQL → SQLite → 内存` 自动降级，SQLite 文件为 `backend/data/douyin.db`，启动时自动建表并写入同样的种子数据。
- 扩展表种子数据由 `backend/ext-store.js` 在服务启动时写入，每表 ≥8 条；本导出文件已包含运行后的实际数据，因此不依赖启动脚本也能还原演示环境。
