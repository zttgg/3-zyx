-- 姓名：赵雨欣 | 学号：24001011029 | 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
-- 数据库完整导出（MySQL 8.0）：douyin_llm，共 36 张表
-- 用法：mysql -u root -p < 24001011029-赵雨欣-database.sql
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------
-- Table: zyx_app_users  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_app_users`;
CREATE TABLE `zyx_app_users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(60) NOT NULL,
  `email` varchar(190) NOT NULL,
  `password_hash` varchar(180) NOT NULL,
  `role` enum('admin','user') NOT NULL DEFAULT 'user',
  `status` enum('active','disabled') NOT NULL DEFAULT 'active',
  `avatar` varchar(255) NOT NULL DEFAULT 'images/avatar01.png',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `bio` varchar(120) NOT NULL DEFAULT '',
  `cover` varchar(255) NOT NULL DEFAULT 'images/zyx_me_cover.png',
  `douyin_id` varchar(40) NOT NULL DEFAULT '',
  `gender` varchar(10) NOT NULL DEFAULT '',
  `birthday` varchar(20) NOT NULL DEFAULT '',
  `location` varchar(80) NOT NULL DEFAULT '',
  `phone` varchar(30) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_app_users` (`id`, `name`, `email`, `password_hash`, `role`, `status`, `avatar`, `created_at`, `updated_at`, `bio`, `cover`, `douyin_id`, `gender`, `birthday`, `location`, `phone`) VALUES
(1, '小鹿同学', 'xiaolu@douyin.local', 'scrypt$Haw1iEwDzDt8xbGBK_FeWw$U7yNCvXd8ra7_kplLEARtjv5xB4Gt16rXLAUWJ3Gp7ifg3yN4xjzwYoQWEKXCqLn4z6kUkqLvqsCPh28vwYkKg', 'user', 'active', 'images/avatar02.png', '2026-12-10 13:33:44', '2026-12-13 21:15:23', '', 'images/zyx_me_cover.png', 'xiaolu', '', '', '', ''),
(2, '海风日记', 'haifeng@douyin.local', 'scrypt$iPreawGofa5YW6dYGn8FyQ$pXwWDwH0uInEueFQDW40GMSWwFNV3nvLCptloSl76F7rqPpMJ_r4XBQvGpfV83ffVEe_2k4dOVIeSP6yE-wxjw', 'user', 'active', 'images/avatar03.png', '2026-12-10 13:33:44', '2026-12-13 21:15:23', '', 'images/zyx_me_cover.png', 'haifeng', '', '', '', ''),
(3, '阿欣的镜头', 'axin@douyin.local', 'scrypt$pxSQkwKEzOJfpv3psiJQvg$OkNcKz0WlWFx3GnFS-1NCoLq_ABNmMoo8Qls7ouB5aDpSMDJJBaeIsPp6HzURnVW68k9Qv_dvKS6P77IG4F3IA', 'user', 'active', 'images/avatar01.png', '2026-12-10 13:33:44', '2026-12-13 21:15:23', '', 'images/zyx_me_cover.png', 'axin', '', '', '', ''),
(4, '山海慢行', 'shanhai@douyin.local', 'scrypt$MTPDomRTTeycmaOZ4odWJg$5pkKFiln5dHUdOFKkuHE7KP9p1ICaCDSQcH-j2UkgLYAS_rHgRP5_5NKN1MmOQ3x770nQVtW-xw_hoDnN_BAsQ', 'user', 'active', 'images/avatar02.png', '2026-12-10 13:33:44', '2026-12-13 21:15:23', '', 'images/zyx_me_cover.png', 'shanhai', '', '', '', ''),
(5, '猫猫观察员', 'maomao@douyin.local', 'scrypt$Ie-Kd2wX1S00uko35NPN9w$wrPZeLmsFlCl-BLrpk-acfvYa7wHNPBB0vG_Eadeb35A1ws9kaTflVX9J9e3-5U54ivbcwejBx75NR7MSuI_6A', 'user', 'active', 'images/avatar03.png', '2026-12-10 13:33:45', '2026-12-13 21:15:23', '', 'images/zyx_me_cover.png', 'maomao', '', '', '', ''),
(6, '糖糖探店', 'tangtang@douyin.local', 'scrypt$j0Fhx43LqI-8w8aKc0_wmA$NHmABYL6BGh6pC3ptY6mnzZB8RMcM1XpD-7M1ZnHyJbC0-pmyVATwlkcB_DV-DX5IavdTxs5QSu_3CVAfodALg', 'user', 'disabled', 'images/avatar01.png', '2026-12-10 13:33:45', '2026-12-13 21:15:23', '', 'images/zyx_me_cover.png', 'tangtang', '', '', '', ''),
(7, '学长笔记', 'xuezhang@douyin.local', 'scrypt$X2w0u4h8gsMtqA1PPEcmRQ$YnMLGpz4Ev9nLfLF5ynHUIrwzghsBfz8SOtXSXIvDU5fHi5uTWHKpw_PeLyVn5tHYiFdFzm4PwD4bDoXHy3L9Q', 'user', 'active', 'images/avatar02.png', '2026-12-10 13:33:45', '2026-12-13 21:15:23', '', 'images/zyx_me_cover.png', 'xuezhang', '', '', '', ''),
(8, '抖音项目管理员', 'admin@douyin.local', 'scrypt$IEDpIS_Jn_UDS5eEUqGZjA$Bc9GqVwL23YGlHncYE5ltXqlfmysgEWVu0moYJt5zlWV4zjZRx9Pbq7c4ls5bsyOYqeWUaIY6uIKNFOHudvYCw', 'admin', 'active', 'images/avatar01.png', '2026-12-10 13:33:45', '2026-12-13 21:15:23', '', 'images/zyx_me_cover.png', 'admin', '', '', '', '');

-- ----------------------------
-- Table: zyx_cart  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_cart`;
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
INSERT INTO `zyx_cart` (`id`, `user_id`, `product_id`, `quantity`, `selected`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 2, 0, '2026-12-12 23:02:50', '2026-12-12 15:03:33'),
(2, 1, 2, 1, 1, '2026-12-12 23:02:50', '2026-12-12 23:02:50'),
(3, 1, 3, 4, 1, '2026-12-12 23:02:50', '2026-12-12 15:03:33'),
(4, 1, 4, 1, 1, '2026-12-12 23:02:50', '2026-12-12 23:02:50'),
(5, 1, 5, 1, 1, '2026-12-12 23:02:50', '2026-12-12 23:02:50'),
(6, 1, 6, 2, 0, '2026-12-12 23:02:50', '2026-12-12 23:02:50'),
(7, 1, 7, 1, 0, '2026-12-12 23:02:50', '2026-12-12 23:02:50'),
(8, 1, 8, 1, 0, '2026-12-12 23:02:50', '2026-12-12 23:02:50');

-- ----------------------------
-- Table: zyx_cast_logs  (9 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_cast_logs`;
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
INSERT INTO `zyx_cast_logs` (`id`, `user_id`, `video_id`, `device_name`, `device_type`, `status`, `created_at`) VALUES
(1, 1, 1, '客厅电视', '电视', 'connected', '2026-12-12 23:02:50'),
(2, 1, 2, '宿舍投影仪', '投影仪', 'connected', '2026-12-12 23:02:50'),
(3, 1, 3, '书房电视', '电视', 'connected', '2026-12-12 23:02:50'),
(4, 1, 4, '客厅电视', '电视', 'connected', '2026-12-12 23:02:50'),
(5, 1, 5, '会议室大屏', '电视', 'connected', '2026-12-12 23:02:50'),
(6, 1, 6, '宿舍投影仪', '投影仪', 'connected', '2026-12-12 23:02:50'),
(7, 1, 7, '书房电视', '电视', 'ended', '2026-12-12 23:02:50'),
(8, 1, 8, '客厅电视', '电视', 'connected', '2026-12-12 23:02:50'),
(9, 1, 1, '客厅电视', '电视', 'connected', '2026-12-12 23:03:33');

-- ----------------------------
-- Table: zyx_categories  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_categories`;
CREATE TABLE `zyx_categories` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(60) NOT NULL,
  `description` varchar(255) NOT NULL DEFAULT '',
  `color` varchar(16) NOT NULL DEFAULT '#FE2C55',
  `sort_order` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_categories` (`id`, `name`, `description`, `color`, `sort_order`, `created_at`, `updated_at`) VALUES
(1, '校园生活', '校园日常与学习记录', '#FE2C55', 1, '2026-12-10 13:33:44', '2026-12-10 13:33:44'),
(2, '大连美食', '大连本地探店与美食分享', '#FF8A34', 2, '2026-12-10 13:33:44', '2026-12-10 13:33:44'),
(3, '旅行风景', '城市漫游、徒步与自然风光', '#25BFD0', 3, '2026-12-10 13:33:44', '2026-12-10 13:33:44'),
(4, '音乐舞蹈', '音乐、舞蹈与创意演绎', '#9B6BFF', 4, '2026-12-10 13:33:44', '2026-12-10 13:33:44'),
(5, '知识分享', '实用技巧与经验分享', '#2DB872', 5, '2026-12-10 13:33:44', '2026-12-10 13:33:44'),
(6, '影视剪辑', '剪辑技巧与影视二创', '#F45B9B', 6, '2026-12-10 13:33:44', '2026-12-10 13:33:44'),
(7, '运动健身', '健身动作、跑步与户外运动', '#3D7BFF', 7, '2026-12-10 13:33:44', '2026-12-10 13:33:44'),
(8, '好物推荐', '数码、美妆与生活好物测评', '#E5A100', 8, '2026-12-10 13:33:44', '2026-12-10 13:33:44');

-- ----------------------------
-- Table: zyx_collection_items  (17 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_collection_items`;
CREATE TABLE `zyx_collection_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `collection_id` bigint unsigned NOT NULL,
  `video_id` bigint unsigned NOT NULL,
  `sort_order` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_collection_items` (`id`, `collection_id`, `video_id`, `sort_order`) VALUES
(1, 1, 1, 1),
(2, 1, 7, 2),
(3, 1, 3, 3),
(4, 2, 4, 1),
(5, 2, 1, 2),
(6, 3, 8, 1),
(7, 3, 5, 2),
(8, 4, 2, 1),
(9, 4, 7, 2),
(10, 5, 3, 1),
(11, 5, 6, 2),
(12, 6, 5, 1),
(13, 6, 2, 2),
(14, 7, 6, 1),
(15, 7, 8, 2),
(16, 8, 7, 1),
(17, 8, 4, 2);

-- ----------------------------
-- Table: zyx_collections  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_collections`;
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
INSERT INTO `zyx_collections` (`id`, `title`, `description`, `cover`, `author_name`, `video_count`, `play_count`, `tags`, `created_at`) VALUES
(1, '大连一日游：海边到日落', '从早到晚的大连城市漫游路线', 'images/douyin-cover-sunset.png', '海风日记', 3, 128600, '旅行,大连', '2026-12-12 23:02:50'),
(2, '校园 vlog 拍摄入门', '光线、构图与剪辑的入门三课', 'images/douyin-cover-malatang.png', '阿欣的镜头', 2, 86400, '校园,拍摄', '2026-12-12 23:02:50'),
(3, '期末周自救指南', '复习计划与时间管理', 'images/douyin-cover-hiking.png', '认真但不焦虑', 2, 64200, '学习,效率', '2026-12-12 23:02:50'),
(4, '校门口美食地图', '人均三十元以内的快乐', 'images/douyin-cover-campus-vlog.png', '拽爸吴喊喊', 2, 152300, '美食,探店', '2026-12-12 23:02:50'),
(5, '新手徒步装备清单', '路线、补水点与装备一次说清', 'images/douyin-cover-dance.png', '山海慢行', 2, 45800, '户外,徒步', '2026-12-12 23:02:50'),
(6, '副歌卡点速成', '四拍拆解跟练', 'images/douyin-cover-cat.png', '小鹿同学', 2, 92300, '舞蹈,音乐', '2026-12-12 23:02:50'),
(7, '云吸猫日常', '每天一分钟的治愈时刻', 'images/douyin-cover-dalian-cafe.png', '猫猫观察员', 2, 210500, '萌宠', '2026-12-12 23:02:50'),
(8, '城市咖啡馆地图', '适合带电脑待一下午', 'images/douyin-cover-study.png', '海风日记', 2, 37100, '城市漫步,咖啡', '2026-12-12 23:02:50');

-- ----------------------------
-- Table: zyx_comment_analyses  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_comment_analyses`;
CREATE TABLE `zyx_comment_analyses` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `raw_text` varchar(1000) NOT NULL,
  `sentiment` enum('positive','neutral','negative') NOT NULL,
  `confidence` decimal(4,3) NOT NULL,
  `aspects` json NOT NULL,
  `entities` json NOT NULL,
  `summary` varchar(255) NOT NULL,
  `need_review` tinyint(1) NOT NULL DEFAULT '0',
  `model` varchar(80) NOT NULL DEFAULT '',
  `latency_ms` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_comment_analyses` (`id`, `raw_text`, `sentiment`, `confidence`, `aspects`, `entities`, `summary`, `need_review`, `model`, `latency_ms`, `created_at`) VALUES
(1, '物流太慢了，等了六天才到，不过衣服质量是真的好，版型也显瘦。', 'neutral', '0.720', '物流,质量,版型', '', '物流慢但衣服质量与版型满意', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1840, '2026-12-01 09:30:00'),
(2, '笑死，这就是你们说的次日达？包装都压烂了，客服还一直已读不回。', 'negative', '0.880', '物流,包装,客服', '', '物流与包装差，客服不回复', 0, 'deepseek-ai/DeepSeek-V4-Flash', 2110, '2026-12-01 09:31:00'),
(3, '姐妹们这个粉底真的可以，上脸通透不假白，已经回购第二瓶了。', 'positive', '0.910', '妆效,质量', '[object Object]', '粉底妆效自然，已回购', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1760, '2026-12-01 09:32:00'),
(4, '直播间说的赠品呢？收到货只有主体，客服说活动结束了，有点失望。', 'negative', '0.840', '客服,活动,包装', '[object Object]', '赠品未发，活动解释令人失望', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1980, '2026-12-01 09:33:00'),
(5, '这家店在大连高新园区，味道一般，但环境干净，适合带家里人。', 'neutral', '0.660', '口味,环境', '[object Object]', '口味一般但环境干净适合家庭', 0, 'deepseek-ai/DeepSeek-V4-Flash', 2050, '2026-12-01 15:10:00'),
(6, '呵呵，真好，买完第二天就降价三十，客服说不能补差价。', 'negative', '0.520', '价格,客服', '', '怀疑反讽：降价不补差价', 1, 'deepseek-ai/DeepSeek-V4-Flash', 2240, '2026-12-01 15:12:00'),
(7, '画面太治愈了，海边日落这段我来回看了五遍。', 'positive', '0.930', '画质,内容', '', '画面治愈，重复观看', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1680, '2026-12-02 10:20:00'),
(8, '求同款链接！！已经蹲了两天直播了，今天终于抢到。', 'positive', '0.860', '直播,商品', '[object Object]', '蹲直播两天成功抢到商品', 0, 'deepseek-ai/DeepSeek-V4-Flash', 1710, '2026-12-02 10:22:00');

-- ----------------------------
-- Table: zyx_favorite_folders  (9 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_favorite_folders`;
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
INSERT INTO `zyx_favorite_folders` (`id`, `user_id`, `name`, `description`, `cover`, `is_default`, `item_count`, `created_at`) VALUES
(1, 1, '默认收藏', '随手收藏的作品都会先放在这里', 'images/douyin-cover-sunset.png', 1, 1, '2026-12-12 23:02:50'),
(2, 1, '大连旅行清单', '海边、日落与城市漫步路线', 'images/douyin-cover-malatang.png', 0, 3, '2026-12-12 23:02:50'),
(3, 1, '期末复习资料', '学习方法与效率技巧', 'images/douyin-cover-hiking.png', 0, 1, '2026-12-12 23:02:50'),
(4, 1, '美食探店', '校门口与大连日料探店', 'images/douyin-cover-campus-vlog.png', 0, 1, '2026-12-12 23:02:50'),
(5, 1, '健身打卡', '跟练动作与拉伸放松', 'images/douyin-cover-dance.png', 0, 1, '2026-12-12 23:02:50'),
(6, 1, '拍摄教程', '运镜、光线与剪辑技巧', 'images/douyin-cover-cat.png', 0, 1, '2026-12-12 23:02:50'),
(7, 1, '音乐收藏', '循环很多遍的 BGM', 'images/douyin-cover-dalian-cafe.png', 0, 1, '2026-12-12 23:02:50'),
(8, 1, '以后再看', '长视频与直播回放', 'images/douyin-cover-study.png', 0, 2, '2026-12-12 23:02:50'),
(9, 1, '答辩演示夹', '现场演示用', 'images/douyin-cover-campus-vlog.png', 0, 0, '2026-12-12 23:03:33');

-- ----------------------------
-- Table: zyx_favorite_items  (11 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_favorite_items`;
CREATE TABLE `zyx_favorite_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `folder_id` bigint unsigned NOT NULL,
  `video_id` bigint unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `folder_id` (`folder_id`,`video_id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_favorite_items` (`id`, `user_id`, `folder_id`, `video_id`, `created_at`) VALUES
(1, 1, 1, 1, '2026-12-12 23:02:50'),
(2, 1, 2, 1, '2026-12-12 23:02:50'),
(3, 1, 2, 7, '2026-12-12 23:02:50'),
(4, 1, 3, 8, '2026-12-12 23:02:50'),
(5, 1, 4, 2, '2026-12-12 23:02:50'),
(6, 1, 5, 5, '2026-12-12 23:02:50'),
(7, 1, 6, 4, '2026-12-12 23:02:50'),
(8, 1, 7, 5, '2026-12-12 23:02:50'),
(9, 1, 8, 3, '2026-12-12 23:02:50'),
(10, 1, 8, 6, '2026-12-12 23:02:50'),
(11, 1, 2, 3, '2026-12-12 23:03:33');

-- ----------------------------
-- Table: zyx_gallery  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_gallery`;
CREATE TABLE `zyx_gallery` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(120) NOT NULL,
  `image` varchar(255) NOT NULL,
  `category` varchar(60) NOT NULL DEFAULT '',
  `description` varchar(255) NOT NULL DEFAULT '',
  `sort_order` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_gallery` (`id`, `title`, `image`, `category`, `description`, `sort_order`, `created_at`) VALUES
(1, '穿红裙子去沙丘跳一支舞', 'images/zyx_cn_01.png', '旅行', '入夜后从高处俯拍，城市灯火一路铺到海边。', 1, '2026-12-10 13:33:44'),
(2, '出街随手拍，滤镜都省了', 'images/zyx_cn_02.png', '美食', '蒸汽、手擀面和一碗热汤，深夜食堂的标准配置。', 2, '2026-12-10 13:33:44'),
(3, '把今天的情绪写进本子里', 'images/zyx_cn_03.png', '生活', '一杯拿铁占座一下午，效率靠氛围撑着。', 3, '2026-12-10 13:33:44'),
(4, '国风穿搭，氛围感直接拉满', 'images/zyx_cn_04.png', '校园', '把镜头放低一点，咖啡馆的光线刚好。', 4, '2026-12-10 13:33:44'),
(5, '换季衣柜整理，先试为敬', 'images/zyx_cn_05.png', '美食', '窗口前的一勺浇头，是最实在的快乐。', 5, '2026-12-10 13:33:44'),
(6, '周末去公园晒晒太阳', 'images/zyx_cn_06.png', '美食', '手擀面的纹理，隔着屏幕都能闻到香。', 6, '2026-12-10 13:33:44'),
(7, '红裙子配老街，出片率百分之百', 'images/zyx_cn_07.png', '生活', '课间十分钟，一杯拿铁充电。', 7, '2026-12-10 13:33:44'),
(8, '照镜子也要美美的', 'images/zyx_cn_08.png', '校园', '把一天拆成四段，番茄钟配咖啡。', 8, '2026-12-10 13:33:44');

-- ----------------------------
-- Table: zyx_group_chats  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_group_chats`;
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
INSERT INTO `zyx_group_chats` (`id`, `name`, `avatar`, `owner_id`, `member_count`, `description`, `created_at`) VALUES
(1, '计算机24010班', 'images/douyin-cover-campus-vlog.png', 1, 42, '班级通知与作业互助', '2026-12-12 23:02:50'),
(2, '期末复习搭子', 'images/douyin-cover-study.png', 1, 8, '每天打卡学习时长', '2026-12-12 23:02:50'),
(3, '大连探店小分队', 'images/douyin-cover-malatang.png', 1, 15, '周末探店 AA', '2026-12-12 23:02:50'),
(4, '校园拍摄互助', 'images/zyx-goods-02.png', 1, 12, '互拍 vlog、借设备', '2026-12-12 23:02:50'),
(5, '健身打卡群', 'images/zyx-deal-05.png', 1, 23, '每天运动截图', '2026-12-12 23:02:50'),
(6, '海风日记粉丝群', 'images/zyx-live-02.png', 1, 186, '主播粉丝交流', '2026-12-12 23:02:50'),
(7, '大创项目组', 'images/zyx-goods-07.png', 1, 6, '农知智绘项目讨论', '2026-12-12 23:02:50'),
(8, '室友日常', 'images/douyin-cover-dalian-cafe.png', 1, 4, '宿舍群', '2026-12-12 23:02:50');

-- ----------------------------
-- Table: zyx_group_messages  (11 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_group_messages`;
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
INSERT INTO `zyx_group_messages` (`id`, `group_id`, `user_id`, `user_name`, `avatar`, `content`, `created_at`) VALUES
(1, 1, 0, '赵雨欣', 'images/avatar02.png', '各位，周四的三级项目答辩顺序出来了', '2026-12-12 23:02:50'),
(2, 1, 0, '小鹿同学', 'images/avatar02.png', '收到，我下午第一组', '2026-12-12 23:02:50'),
(3, 1, 0, '学长笔记', 'images/avatar02.png', '有需要借投影仪的可以找我', '2026-12-12 23:02:50'),
(4, 2, 0, '认真但不焦虑', 'images/avatar02.png', '今天自习 3 小时，打卡', '2026-12-12 23:02:50'),
(5, 2, 0, '赵雨欣', 'images/avatar02.png', '打卡 2.5 小时，晚上继续', '2026-12-12 23:02:50'),
(6, 3, 0, '糖糖探店', 'images/avatar02.png', '周六中午探店，还差两个人', '2026-12-12 23:02:50'),
(7, 4, 0, '阿欣的镜头', 'images/avatar02.png', '周末海边拍日落，缺个机位搭子', '2026-12-12 23:02:50'),
(8, 6, 0, '海风日记', 'images/avatar02.png', '今晚八点开播，会讲海边拍摄机位', '2026-12-12 23:02:50'),
(9, 7, 0, '赵雨欣', 'images/avatar02.png', '大创中期材料我整理好了，发群里', '2026-12-12 23:02:50'),
(10, 8, 0, '猫猫观察员', 'images/avatar02.png', '宿舍没纸了，谁顺路带一包', '2026-12-12 23:02:50'),
(11, 1, 1, '赵雨欣', 'images/avatar01.png', '收到，我明天上午过去', '2026-12-12 23:03:33');

-- ----------------------------
-- Table: zyx_groupbuy  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_groupbuy`;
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
INSERT INTO `zyx_groupbuy` (`id`, `title`, `shop_name`, `cover`, `price`, `origin_price`, `sold`, `category`, `address`, `distance`, `rating`, `tags`, `created_at`) VALUES
(1, '双人海鲜烧烤套餐', '海边人家烧烤', 'images/zyx-deal-01.png', '88.00', '168.00', 1260, '美食', '大连市沙河口区星海广场东侧 18 号', '1.2km', '4.8', '烧烤,双人餐', '2026-12-12 23:02:50'),
(2, '单人日料定食', '一期一会日料', 'images/zyx-deal-02.png', '39.90', '68.00', 2382, '美食', '大连市甘井子区软件园路 6 号', '620m', '4.7', '日料,单人', '2026-12-12 23:02:50'),
(3, '校园咖啡买一送一', '拾光咖啡', 'images/zyx-deal-03.png', '25.00', '50.00', 3420, '咖啡', '大连市甘井子区软件园路 12 号', '300m', '4.9', '咖啡,买一送一', '2026-12-12 23:02:50'),
(4, '两小时自助 KTV', '星光量贩 KTV', 'images/zyx-deal-04.png', '59.00', '158.00', 860, '娱乐', '大连市中山区人民路 88 号', '3.4km', '4.6', 'KTV,情侣', '2026-12-12 23:02:50'),
(5, '健身单次体验卡', '力量工厂健身', 'images/zyx-deal-05.png', '19.90', '88.00', 1520, '运动', '大连市沙河口区黄河路 45 号', '900m', '4.8', '健身,体验', '2026-12-12 23:02:50'),
(6, '双人电影通兑', '星美影城', 'images/zyx-deal-06.png', '49.90', '120.00', 2010, '娱乐', '大连市西岗区长江路 21 号', '2.1km', '4.7', '电影,双人', '2026-12-12 23:02:50'),
(7, '海鲜自助晚餐', '海味码头自助', 'images/zyx-deal-07.png', '128.00', '218.00', 640, '美食', '大连市中山区港湾街 9 号', '4.6km', '4.5', '自助,海鲜', '2026-12-12 23:02:50'),
(8, '理发洗剪吹套餐', '木北造型', 'images/zyx-deal-08.png', '39.00', '98.00', 1180, '丽人', '大连市甘井子区软件园路 3 号', '450m', '4.6', '理发,学生价', '2026-12-12 23:02:50');

-- ----------------------------
-- Table: zyx_groupbuy_orders  (9 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_groupbuy_orders`;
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
INSERT INTO `zyx_groupbuy_orders` (`id`, `order_no`, `user_id`, `groupbuy_id`, `quantity`, `amount`, `status`, `code`, `created_at`) VALUES
(1, 'TUAN20261211', 1, 1, 1, '88.00', 'unused', 'T20261210A1', '2026-12-12 23:02:50'),
(2, 'TUAN20261212', 1, 2, 1, '39.90', 'used', 'T20261211A2', '2026-12-12 23:02:50'),
(3, 'TUAN20261213', 1, 3, 1, '25.00', 'unused', 'T20261212A3', '2026-12-12 23:02:50'),
(4, 'TUAN20261214', 1, 4, 1, '59.00', 'refunded', 'T20261213A4', '2026-12-12 23:02:50'),
(5, 'TUAN20261215', 1, 5, 1, '19.90', 'unused', 'T20261214A5', '2026-12-12 23:02:50'),
(6, 'TUAN20261216', 1, 6, 1, '49.90', 'used', 'T20261215A6', '2026-12-12 23:02:50'),
(7, 'TUAN20261217', 1, 7, 1, '128.00', 'unused', 'T20261216A7', '2026-12-12 23:02:50'),
(8, 'TUAN20261218', 1, 8, 1, '39.00', 'unused', 'T20261217A8', '2026-12-12 23:02:50'),
(9, 'TUAN2026121223033366', 1, 2, 2, '79.80', 'unused', 'T7087813919', '2026-12-12 23:03:33');

-- ----------------------------
-- Table: zyx_live_gift_logs  (9 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_live_gift_logs`;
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
INSERT INTO `zyx_live_gift_logs` (`id`, `live_id`, `user_id`, `user_name`, `gift_id`, `gift_name`, `count`, `amount`, `created_at`) VALUES
(1, 1, 1, '赵雨欣', 2, '玫瑰', 5, 25, '2026-12-12 23:02:50'),
(2, 1, 1, '赵雨欣', 4, '棒棒糖', 10, 100, '2026-12-12 23:02:50'),
(3, 1, 1, '赵雨欣', 8, '小星星', 20, 400, '2026-12-12 23:02:50'),
(4, 2, 1, '赵雨欣', 2, '玫瑰', 5, 25, '2026-12-12 23:02:50'),
(5, 3, 1, '赵雨欣', 3, '棒棒糖', 10, 100, '2026-12-12 23:02:50'),
(6, 3, 1, '赵雨欣', 6, '蛋糕', 99, 9801, '2026-12-12 23:02:50'),
(7, 4, 1, '赵雨欣', 1, '小心心', 1, 1, '2026-12-12 23:02:50'),
(8, 5, 1, '赵雨欣', 5, '奶茶', 52, 2704, '2026-12-12 23:02:50'),
(9, 1, 1, '赵雨欣', 2, '玫瑰', 1, 5, '2026-12-12 23:03:33');

-- ----------------------------
-- Table: zyx_live_gifts  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_live_gifts`;
CREATE TABLE `zyx_live_gifts` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(40) NOT NULL,
  `icon` varchar(20) NOT NULL DEFAULT '?',
  `price` int NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_live_gifts` (`id`, `name`, `icon`, `price`, `created_at`) VALUES
(1, '小心心', '💗', 1, '2026-12-12 23:02:50'),
(2, '玫瑰', '🌹', 5, '2026-12-12 23:02:50'),
(3, '棒棒糖', '🍭', 10, '2026-12-12 23:02:50'),
(4, '小星星', '⭐', 20, '2026-12-12 23:02:50'),
(5, '奶茶', '🧋', 52, '2026-12-12 23:02:50'),
(6, '蛋糕', '🎂', 99, '2026-12-12 23:02:50'),
(7, '跑车', '🏎️', 520, '2026-12-12 23:02:50'),
(8, '嘉年华', '🎡', 1888, '2026-12-12 23:02:50');

-- ----------------------------
-- Table: zyx_live_messages  (12 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_live_messages`;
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
INSERT INTO `zyx_live_messages` (`id`, `live_id`, `user_id`, `user_name`, `avatar`, `content`, `type`, `created_at`) VALUES
(1, 1, 0, '海风日记', 'images/avatar02.png', '刚上来，今天的落日比昨天更粉', 'chat', '2026-12-12 23:02:50'),
(2, 1, 0, '小鹿同学', 'images/avatar04.png', '主播用的是哪款相机呀', 'chat', '2026-12-12 23:02:50'),
(3, 1, 0, '猫猫观察员', 'images/avatar05.png', '这段海浪声好治愈', 'chat', '2026-12-12 23:02:50'),
(4, 1, 0, '认真但不焦虑', 'images/avatar01.png', '送了 玫瑰 x1', 'gift', '2026-12-12 23:02:50'),
(5, 2, 0, '学长笔记', 'images/avatar02.png', '晚上八点开始自习打卡', 'chat', '2026-12-12 23:02:50'),
(6, 2, 0, '阿欣的镜头', 'images/avatar04.png', '同学你用的什么计时器', 'chat', '2026-12-12 23:02:50'),
(7, 3, 0, '糖糖探店', 'images/avatar05.png', '这家的麻辣烫我上周刚去过', 'chat', '2026-12-12 23:02:50'),
(8, 3, 0, '拽爸吴喊喊', 'images/avatar01.png', '人均真的不到三十', 'chat', '2026-12-12 23:02:50'),
(9, 1, 0, '山海慢行', 'images/avatar02.png', '关注了，明天还来', 'join', '2026-12-12 23:02:50'),
(10, 1, 0, '小鹿同学', 'images/avatar04.png', '点了个赞', 'like', '2026-12-12 23:02:50'),
(11, 1, 1, '赵雨欣', 'images/avatar05.png', '这个机位我也去过，真的很出片', 'chat', '2026-12-12 23:03:33'),
(12, 1, 1, '赵雨欣', 'images/avatar01.png', '送出 玫瑰 x1', 'gift', '2026-12-12 23:03:33');

-- ----------------------------
-- Table: zyx_lives  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_lives`;
CREATE TABLE `zyx_lives` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(160) NOT NULL,
  `anchor` varchar(80) NOT NULL DEFAULT '',
  `cover` varchar(255) NOT NULL DEFAULT '',
  `viewers` bigint unsigned NOT NULL DEFAULT '0',
  `category` varchar(60) NOT NULL DEFAULT '',
  `tags` json NOT NULL,
  `status` enum('living','replay') NOT NULL DEFAULT 'living',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_lives` (`id`, `title`, `anchor`, `cover`, `viewers`, `category`, `tags`, `status`, `created_at`) VALUES
(1, '大连海边日落慢直播', '海风日记', 'images/douyin-cover-sunset.png', 12800, '旅行', '慢直播,日落', 'living', '2026-12-12 22:29:25'),
(2, '校园自习室一起学', '学长笔记', 'images/douyin-cover-study.png', 8600, '校园', '陪伴学习', 'living', '2026-12-12 22:29:25'),
(3, '美食探店直播', '糖糖探店', 'images/douyin-cover-malatang.png', 15400, '美食', '探店', 'living', '2026-12-12 22:29:25'),
(4, '舞蹈跟练直播间', '小鹿同学', 'images/douyin-cover-dance.png', 9200, '舞蹈', '跟练', 'living', '2026-12-12 22:29:25'),
(5, '数码新品开箱', '数码严选', 'images/zyx-goods-07.png', 6700, '数码', '开箱', 'living', '2026-12-12 22:29:25'),
(6, '户外徒步实况回放', '山海慢行', 'images/douyin-cover-hiking.png', 4300, '旅行', '户外', 'replay', '2026-12-12 22:29:25'),
(7, '期末复习答疑', '认真但不焦虑', 'images/zyx-live-01.png', 11200, '知识', '答疑', 'living', '2026-12-12 22:29:25'),
(8, '猫咪日常陪伴直播', '猫猫观察员', 'images/douyin-cover-cat.png', 7800, '萌宠', '云吸猫', 'living', '2026-12-12 22:29:25');

-- ----------------------------
-- Table: zyx_messages  (28 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_messages`;
CREATE TABLE `zyx_messages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `session_id` bigint unsigned NOT NULL,
  `role` enum('system','user','assistant') NOT NULL,
  `content` mediumtext NOT NULL,
  `tokens` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_session` (`session_id`,`id`),
  CONSTRAINT `fk_messages_session` FOREIGN KEY (`session_id`) REFERENCES `zyx_sessions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_messages` (`id`, `session_id`, `role`, `content`, `tokens`, `created_at`) VALUES
(1, 1, 'user', '帮我给一条「大连秋天海边日落」的短视频起 3 条爆款标题。', 30, '2026-12-01 09:12:00'),
(2, 1, 'assistant', '## 3 条备选标题\n1. 大连秋天的海，落日是免费滤镜\n2. 本地人才知道的日落机位，人少出片\n3. 秋天的海风有点凉，落日很烫', 96, '2026-12-01 09:12:40'),
(3, 1, 'user', '第 2 条再短一点，最好 12 个字以内。', 18, '2026-12-01 09:14:00'),
(4, 2, 'user', '写一条 30 秒的探店短视频口播脚本，店是学校门口新开的麻辣烫。', 33, '2026-12-01 14:20:00'),
(5, 2, 'assistant', '【钩子】0-3 秒：镜头怼向冒热气的锅，「校门口这家麻辣烫，我连吃三天」\n【正文】4-20 秒：菜品特写 + 自选称重过程\n【结尾】21-30 秒：「地址我扔评论区了，饭点咱能早去就早去」', 88, '2026-12-01 14:21:10'),
(6, 3, 'user', '评论区有人说「包装压烂了，客服还不回复」，帮我归纳问题并给改进建议。', 40, '2026-12-02 10:05:00'),
(7, 3, 'assistant', '## 差评维度\n1. 包装：外包装受压变形\n2. 客服：已读不回，响应慢\n## 改进建议\n- 增加气泡柱或加厚纸箱\n- 设置 2 小时首响机制', 72, '2026-12-02 10:06:10'),
(8, 4, 'user', '校园 vlog 开头 3 秒怎么抓人？', 15, '2026-12-03 08:40:00'),
(9, 4, 'assistant', '先用最有反差的画面：清晨空教室 + 一句「今天要在 8 点前拍完一支 vlog」，再补环境声。', 48, '2026-12-03 08:41:20'),
(10, 5, 'user', '直播间留人话术能不能给个三段式？', 18, '2026-12-03 19:10:00'),
(11, 5, 'assistant', '【停留】「刚进来的先别走，下一波福利 60 秒后上」\n【信任】展示质检与实拍\n【行动】「想要同款的打 1，我按顺序报库存」', 66, '2026-12-03 19:12:30'),
(12, 6, 'user', '新手健身账号一周发几条比较合适？', 17, '2026-12-04 07:30:00'),
(13, 6, 'assistant', '建议每周 3-4 条：1 条动作教学、1 条误区纠正、1 条跟练、1 条日常记录，先保证稳定更新。', 58, '2026-12-04 07:32:00'),
(14, 7, 'user', '猫咪第一次见自动逗猫玩具，配一句文案。', 20, '2026-12-05 21:02:00'),
(15, 7, 'assistant', '「它观察了五分钟，最后把玩具当成了新朋友。」配合近景和尾巴特写更自然。', 42, '2026-12-05 21:03:10'),
(16, 8, 'user', '期末周复习时间表怎么排更不容易崩？', 18, '2026-12-06 16:15:00'),
(17, 8, 'assistant', '把一天拆成 3 个 90 分钟区块，先做最重要的一项；每块之间留 20 分钟走动，晚上只复盘不学新内容。', 62, '2026-12-06 16:17:00'),
(18, 9, 'user', '你好，营业时间是什么时候？', 9, '2026-12-10 13:35:42'),
(19, 10, 'user', '你好，营业时间是什么时候？', 9, '2026-12-10 13:35:56'),
(20, 11, 'user', '你好', 2, '2026-12-10 13:36:20'),
(21, 11, 'assistant', '您好呀～欢迎光临中华美食街呢 😊 我是您的专属客服小助手。想了解营业时间、招牌菜，还是配送范围呀？都可以问我哦 🍜', 37, '2026-12-10 13:36:22'),
(22, 12, 'user', '快递到哪里了', 4, '2026-12-13 16:02:52'),
(23, 12, 'assistant', '亲，您的订单正在运输中哦，最新物流进度显示快件已发往大连转运中心，快递单号为79213328819221，您也可以点击订单卡片查看完整物流进度哒📦', 47, '2026-12-13 16:02:57'),
(24, 12, 'user', '为什么物流一直没有更新', 7, '2026-12-13 16:02:59'),
(25, 13, 'user', '快递到哪里了', 4, '2026-12-13 20:40:02'),
(26, 13, 'assistant', '亲，您的订单正在运输中哦，最新物流进度显示快件已发往大连转运中心，快递单号为79213328819221，您也可以点击订单卡片查看完整物流信息哒📦', 47, '2026-12-13 20:40:08'),
(27, 13, 'user', '你好', 2, '2026-12-13 20:40:11'),
(28, 13, 'assistant', '您好呀😊我是抖音商城官方客服小助手，请问您有什么订单、物流或售后相关的问题需要帮忙吗？', 28, '2026-12-13 20:40:20');

-- ----------------------------
-- Table: zyx_music  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_music`;
CREATE TABLE `zyx_music` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(120) NOT NULL,
  `artist` varchar(80) NOT NULL DEFAULT '',
  `cover` varchar(255) NOT NULL DEFAULT '',
  `duration` int NOT NULL DEFAULT '0',
  `hot` bigint unsigned NOT NULL DEFAULT '0',
  `tags` json NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_music` (`id`, `title`, `artist`, `cover`, `duration`, `hot`, `tags`, `created_at`) VALUES
(1, '起风了', '买辣椒也用券', 'images/douyin-cover-sunset.png', 326, 9820000, '治愈,民谣', '2026-12-12 22:29:25'),
(2, '晴天', '周杰伦', 'images/douyin-cover-campus-vlog.png', 269, 12500000, '经典,流行', '2026-12-12 22:29:25'),
(3, '小城夏天', 'LBI利比', 'images/douyin-cover-malatang.png', 198, 5600000, '夏日,轻快', '2026-12-12 22:29:25'),
(4, '海阔天空', 'Beyond', 'images/douyin-cover-hiking.png', 326, 8900000, '励志,摇滚', '2026-12-12 22:29:25'),
(5, '光年之外', '邓紫棋', 'images/douyin-cover-dance.png', 235, 7300000, '影视,抒情', '2026-12-12 22:29:25'),
(6, '孤勇者', '陈奕迅', 'images/douyin-cover-cat.png', 262, 15600000, '热血,游戏', '2026-12-12 22:29:25'),
(7, '夜曲', '周杰伦', 'images/douyin-cover-dalian-cafe.png', 232, 6700000, '经典,R&B', '2026-12-12 22:29:25'),
(8, '成都', '赵雷', 'images/douyin-cover-study.png', 328, 8100000, '民谣,城市', '2026-12-12 22:29:25');

-- ----------------------------
-- Table: zyx_news  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_news`;
CREATE TABLE `zyx_news` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(160) NOT NULL,
  `summary` varchar(255) NOT NULL DEFAULT '',
  `content` text NOT NULL,
  `source` varchar(80) NOT NULL DEFAULT '',
  `published_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_news` (`id`, `title`, `summary`, `content`, `source`, `published_at`, `created_at`) VALUES
(1, '国产大模型推理成本再降，端侧部署成新焦点', '多家厂商公布新一代推理方案，单位 Token 成本继续下降。', '在本周的行业沟通会上，多家国产大模型厂商公布了面向端侧设备的推理优化方案，通过量化、蒸馏与算子融合，把常见问答场景的推理成本进一步压低。业内认为，端侧部署将率先在输入法、相册检索与离线客服等场景落地。', '科技日报', '2026-11-24 09:30:00', '2026-12-10 13:33:44'),
(2, '开源社区发布新一代前端构建工具', '冷启动速度提升，原生支持按路由拆包。', '开源社区本周发布新一代前端构建工具，主打更快的冷启动与更细粒度的按路由拆包。项目维护者表示，新版本在不引入额外运行时依赖的前提下，把中型项目的构建时间缩短了约三成。', 'InfoQ', '2026-11-23 15:10:00', '2026-12-10 13:33:44'),
(3, '高校实验室推出低功耗边缘计算芯片', '面向视觉识别场景，功耗控制在毫瓦级。', '某高校实验室公开了一款面向视觉识别场景的低功耗边缘计算芯片，在保持毫瓦级功耗的同时支持常见卷积网络推理。研究团队计划开放开发板与示例代码，用于教学与课程设计。', '中国科学报', '2026-11-22 11:05:00', '2026-12-10 13:33:44'),
(4, '浏览器原生 AI 接口进入实验阶段', '开发者可在前端直接调用本地模型能力。', '浏览器厂商在最新实验版本中开放了原生 AI 接口，开发者可以在用户授权后调用本地模型完成摘要、翻译等任务。规范仍处于草案阶段，厂商提醒生产环境需做好能力探测与降级处理。', 'MDN 观察', '2026-11-21 18:20:00', '2026-12-10 13:33:44'),
(5, '数据库厂商发布向量检索新版本', '支持混合查询与更细的资源隔离。', '数据库厂商发布向量检索新版本，新增向量与关键词混合查询能力，并改进了多租户下的资源隔离。官方基准显示，在千万级向量规模下，Top-K 查询延迟保持稳定。', '数据库周刊', '2026-11-20 10:00:00', '2026-12-10 13:33:44'),
(6, '多模态语音识别在课堂场景落地', '结合板书画面提升专业术语识别率。', '教育技术团队公布了一项课堂场景的多模态语音识别实践，通过结合板书画面与课程词表，专业术语识别率明显提升。系统支持实时字幕与课后逐字稿导出。', '教育技术观察', '2026-11-19 16:40:00', '2026-12-10 13:33:44'),
(7, '国内云计算厂商上线 Serverless GPU', '按秒计费，适合短时推理任务。', '国内云计算厂商上线 Serverless GPU 服务，支持按秒计费与自动缩容，适合图像生成、语音转写等短时推理任务。平台同时提供冷启动优化与队列管理能力。', '云原生社区', '2026-11-18 14:15:00', '2026-12-10 13:33:44'),
(8, '网络安全周提醒：接口密钥不得写入前端', '密钥泄露仍是常见安全风险。', '网络安全周发布提醒，接口密钥、数据库口令等敏感信息不得写入前端代码或提交到公开仓库，应统一放在服务端环境变量中，并配合最小权限与访问日志进行管理。', '网络安全办', '2026-11-17 09:00:00', '2026-12-10 13:33:44');

-- ----------------------------
-- Table: zyx_notifications  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_notifications`;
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
INSERT INTO `zyx_notifications` (`id`, `user_id`, `type`, `actor_name`, `actor_avatar`, `content`, `video_id`, `is_read`, `created_at`) VALUES
(1, 1, 'like', '小鹿同学', 'images/avatar01.png', '赞了你的作品「大连海边日落」', 1, 1, '2026-12-12 23:02:50'),
(2, 1, 'comment', '海风日记', 'images/avatar01.png', '评论：这个机位在哪呀？求定位', 1, 0, '2026-12-12 23:02:50'),
(3, 1, 'follow', '山海慢行', 'images/avatar01.png', '关注了你', 0, 1, '2026-12-12 23:02:50'),
(4, 1, 'mention', '阿欣的镜头', 'images/avatar01.png', '在评论中 @了你：@赵雨欣 一起拍？', 4, 0, '2026-12-12 23:02:50'),
(5, 1, 'like', '猫猫观察员', 'images/avatar01.png', '赞了你的作品「猫咪第一次见到自动逗猫玩具」', 6, 0, '2026-12-12 23:02:50'),
(6, 1, 'system', '抖音小助手', 'images/avatar01.png', '你的作品已通过审核，开始推荐', 0, 0, '2026-12-12 23:02:50'),
(7, 1, 'comment', '认真但不焦虑', 'images/avatar01.png', '评论：时间表能发一份吗', 8, 0, '2026-12-12 23:02:50'),
(8, 1, 'follow', '糖糖探店', 'images/avatar01.png', '关注了你', 0, 1, '2026-12-12 23:02:50');

-- ----------------------------
-- Table: zyx_order_items  (12 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_order_items`;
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
INSERT INTO `zyx_order_items` (`id`, `order_id`, `product_id`, `title`, `cover`, `price`, `quantity`) VALUES
(1, 1, 1, '无线蓝牙耳机 主动降噪', 'images/zyx-goods-01.png', '199.00', 1),
(2, 1, 2, '便携三脚架 手机直播支架', 'images/zyx-goods-02.png', '49.90', 1),
(3, 2, 2, '便携三脚架 手机直播支架', 'images/zyx-goods-02.png', '49.90', 1),
(4, 3, 3, '校园风百搭双肩背包', 'images/zyx-goods-03.png', '258.00', 2),
(5, 4, 4, '手持云台稳定器', 'images/zyx-goods-04.png', '129.00', 1),
(6, 4, 2, '便携三脚架 手机直播支架', 'images/zyx-goods-02.png', '49.90', 1),
(7, 5, 5, '大容量运动水壶', 'images/zyx-goods-05.png', '39.90', 1),
(8, 6, 6, '桌面 LED 补光灯', 'images/zyx-goods-06.png', '359.00', 1),
(9, 7, 7, '机械键盘 青轴 87 键', 'images/zyx-goods-07.png', '168.00', 1),
(10, 7, 2, '便携三脚架 手机直播支架', 'images/zyx-goods-02.png', '49.90', 1),
(11, 8, 8, '大连特产海鲜零食礼包', 'images/zyx-goods-08.png', '89.00', 1),
(12, 9, 1, '无线蓝牙耳机 主动降噪', 'images/zyx-goods-01.png', '199.00', 1);

-- ----------------------------
-- Table: zyx_orders  (9 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_orders`;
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
INSERT INTO `zyx_orders` (`id`, `order_no`, `user_id`, `total_amount`, `status`, `receiver_name`, `receiver_phone`, `address`, `remark`, `pay_method`, `created_at`, `updated_at`) VALUES
(1, 'ZY202612110001', 1, '199.00', 'paid', '赵雨欣', '138****1029', '辽宁省大连市甘井子区软件园路 8 号 大连东软信息学院', '', 'douyin_pay', '2026-12-12 23:02:50', '2026-12-12 15:03:33'),
(2, 'ZY202612120001', 1, '49.90', 'paid', '赵雨欣', '138****1029', '辽宁省大连市甘井子区软件园路 8 号 大连东软信息学院', '', 'wechat', '2026-12-12 23:02:50', '2026-12-12 23:02:50'),
(3, 'ZY202612130001', 1, '258.00', 'shipped', '赵雨欣', '138****1029', '辽宁省大连市甘井子区软件园路 8 号 大连东软信息学院', '尽快发货，谢谢', 'douyin_pay', '2026-12-12 23:02:50', '2026-12-12 23:02:50'),
(4, 'ZY202612140001', 1, '129.00', 'received', '赵雨欣', '138****1029', '辽宁省大连市甘井子区软件园路 8 号 大连东软信息学院', '', 'wechat', '2026-12-12 23:02:50', '2026-12-12 23:02:50'),
(5, 'ZY202612150001', 1, '39.90', 'closed', '赵雨欣', '138****1029', '辽宁省大连市甘井子区软件园路 8 号 大连东软信息学院', '', 'douyin_pay', '2026-12-12 23:02:50', '2026-12-12 23:02:50'),
(6, 'ZY202612160001', 1, '359.00', 'refunding', '赵雨欣', '138****1029', '辽宁省大连市甘井子区软件园路 8 号 大连东软信息学院', '', 'wechat', '2026-12-12 23:02:50', '2026-12-12 23:02:50'),
(7, 'ZY202612170001', 1, '168.00', 'received', '赵雨欣', '138****1029', '辽宁省大连市甘井子区软件园路 8 号 大连东软信息学院', '', 'douyin_pay', '2026-12-12 23:02:50', '2026-12-12 23:02:50'),
(8, 'ZY202612180001', 1, '89.00', 'paid', '赵雨欣', '138****1029', '辽宁省大连市甘井子区软件园路 8 号 大连东软信息学院', '', 'wechat', '2026-12-12 23:02:50', '2026-12-12 23:02:50'),
(9, 'ZY2026121223033363', 1, '199.00', 'paid', '赵雨欣', '138****1029', '辽宁省大连市甘井子区软件园路 8 号 大连东软信息学院', '', 'wechat', '2026-12-12 23:03:33', '2026-12-12 23:03:33');

-- ----------------------------
-- Table: zyx_playback_settings  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_playback_settings`;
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
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_playback_settings` (`id`, `user_id`, `video_id`, `speed`, `quality`, `muted`, `position_sec`, `updated_at`) VALUES
(1, 1, 1, '1.00', '高清 720P', 0, 0, '2026-12-13 13:19:50'),
(2, 1, 2, '1.50', '超清 1080P', 0, 0, '2026-12-13 13:20:07'),
(3, 1, 3, '1.50', '标清 540P', 0, 6, '2026-12-13 13:22:44'),
(4, 1, 4, '0.75', '超清 1080P', 0, 20, '2026-12-12 23:02:50'),
(5, 1, 5, '2.00', '高清 720P', 0, 25, '2026-12-12 23:02:50'),
(6, 1, 6, '1.00', '蓝光 2K', 0, 30, '2026-12-12 23:02:50'),
(7, 1, 7, '1.25', '高清 720P', 0, 35, '2026-12-12 23:02:50'),
(8, 1, 8, '1.00', '超清 1080P', 0, 40, '2026-12-12 23:02:50');

-- ----------------------------
-- Table: zyx_product_reviews  (10 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_product_reviews`;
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
INSERT INTO `zyx_product_reviews` (`id`, `product_id`, `user_name`, `avatar`, `rating`, `content`, `created_at`) VALUES
(1, 1, '小鹿同学', 'images/avatar01.png', 5, '降噪效果比预期好，地铁上听歌很安静，续航也够一天。', '2026-12-12 23:02:50'),
(2, 1, '海风日记', 'images/avatar02.png', 4, '音质不错，佩戴久了耳朵稍微有点闷，整体值这个价。', '2026-12-12 23:02:50'),
(3, 2, '阿欣的镜头', 'images/avatar03.png', 5, '夹在桌边很稳，俯拍教学视频完全够用。', '2026-12-12 23:02:50'),
(4, 3, '认真但不焦虑', 'images/avatar01.png', 5, '背着电脑和书都不塌肩，容量比想象中大。', '2026-12-12 23:02:50'),
(5, 4, '山海慢行', 'images/avatar02.png', 4, '徒步拍视频很稳，就是收纳包有点紧。', '2026-12-12 23:02:50'),
(6, 5, '猫猫观察员', 'images/avatar03.png', 5, '一升装够喝半天，盖子不漏水。', '2026-12-12 23:02:50'),
(7, 6, '小鹿同学', 'images/avatar01.png', 4, '补光很柔和，拍摄肤色不会发白。', '2026-12-12 23:02:50'),
(8, 7, '学长笔记', 'images/avatar02.png', 5, '青轴手感清脆，写代码敲起来很爽。', '2026-12-12 23:02:50'),
(9, 8, '糖糖探店', 'images/avatar03.png', 5, '海鲜很新鲜，办公室分着吃一抢而空。', '2026-12-12 23:02:50'),
(10, 1, '赵雨欣', 'images/avatar01.png', 5, '降噪很干净，续航一天够用。', '2026-12-12 23:03:33');

-- ----------------------------
-- Table: zyx_products  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_products`;
CREATE TABLE `zyx_products` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(160) NOT NULL,
  `price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `cover` varchar(255) NOT NULL DEFAULT '',
  `sales` bigint unsigned NOT NULL DEFAULT '0',
  `shop` varchar(80) NOT NULL DEFAULT '',
  `tags` json NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_products` (`id`, `title`, `price`, `cover`, `sales`, `shop`, `tags`, `created_at`) VALUES
(1, '无线蓝牙耳机 主动降噪', '199.00', 'images/zyx-goods-01.png', 12800, '数码严选', '数码,耳机', '2026-12-12 22:29:25'),
(2, '便携三脚架 手机直播支架', '49.90', 'images/zyx-goods-02.png', 8600, '影像配件铺', '摄影,支架', '2026-12-12 22:29:25'),
(3, '校园风百搭双肩背包', '129.00', 'images/zyx-goods-03.png', 23400, '青春背包馆', '校园,箱包', '2026-12-12 22:29:25'),
(4, '手持云台稳定器', '359.00', 'images/zyx-goods-04.png', 5400, '影像配件铺', '摄影,稳定器', '2026-12-12 22:29:25'),
(5, '大容量运动水壶', '39.90', 'images/zyx-goods-05.png', 15600, '户外生活馆', '运动,户外', '2026-12-12 22:29:25'),
(6, '桌面 LED 补光灯', '79.00', 'images/zyx-goods-06.png', 9800, '影像配件铺', '摄影,灯光', '2026-12-12 22:29:25'),
(7, '机械键盘 青轴 87 键', '249.00', 'images/zyx-goods-07.png', 11200, '数码严选', '数码,键盘', '2026-12-12 22:29:25'),
(8, '大连特产海鲜零食礼包', '89.00', 'images/zyx-goods-08.png', 18700, '大连味道', '美食,特产', '2026-12-12 22:29:25');

-- ----------------------------
-- Table: zyx_sessions  (13 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_sessions`;
CREATE TABLE `zyx_sessions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(100) NOT NULL DEFAULT '新的对话',
  `summary` text,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_sessions` (`id`, `title`, `summary`, `created_at`, `updated_at`) VALUES
(1, '大连秋天海边日落标题', NULL, '2026-12-01 09:12:00', '2026-12-01 09:15:00'),
(2, '探店口播脚本', '用户目标：30 秒探店口播；受众：同城大学生。', '2026-12-01 14:20:00', '2026-12-01 14:28:00'),
(3, '评论区舆情归纳', NULL, '2026-12-02 10:05:00', '2026-12-02 10:09:00'),
(4, '校园 vlog 开头怎么拍', NULL, '2026-12-03 08:40:00', '2026-12-03 08:45:00'),
(5, '直播带货话术优化', '用户目标：提升直播间停留时长与转化率。', '2026-12-03 19:10:00', '2026-12-03 19:20:00'),
(6, '健身账号选题规划', NULL, '2026-12-04 07:30:00', '2026-12-04 07:36:00'),
(7, '猫咪视频配文', NULL, '2026-12-05 21:02:00', '2026-12-05 21:06:00'),
(8, '期末复习时间表', NULL, '2026-12-06 16:15:00', '2026-12-06 16:22:00'),
(9, '你好，营业时间是什么时候？', NULL, '2026-12-10 13:35:42', '2026-12-10 13:35:42'),
(10, '你好，营业时间是什么时候？', NULL, '2026-12-10 13:35:56', '2026-12-10 13:35:56'),
(11, '你好', NULL, '2026-12-10 13:36:20', '2026-12-10 13:36:22'),
(12, '商城客服：快递到哪里了', NULL, '2026-12-13 16:02:52', '2026-12-13 16:02:59'),
(13, '商城客服：快递到哪里了', NULL, '2026-12-13 20:40:02', '2026-12-13 20:40:20');

-- ----------------------------
-- Table: zyx_subtitles  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_subtitles`;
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
INSERT INTO `zyx_subtitles` (`id`, `video_id`, `language`, `segments`, `source`, `status`, `created_at`) VALUES
(1, 1, 'zh', '[object Object],[object Object],[object Object]', 'asr', 'done', '2026-12-12 23:02:50'),
(2, 2, 'zh', '[object Object]', 'manual', 'done', '2026-12-12 23:02:50'),
(3, 3, 'zh', '[object Object],[object Object],[object Object]', 'manual', 'done', '2026-12-12 23:02:50'),
(4, 4, 'zh', '[object Object],[object Object],[object Object]', 'asr', 'done', '2026-12-12 23:02:50'),
(5, 5, 'zh', '[object Object],[object Object],[object Object]', 'asr', 'done', '2026-12-12 23:02:50'),
(6, 6, 'zh', '[object Object],[object Object],[object Object]', 'manual', 'done', '2026-12-12 23:02:50'),
(7, 7, 'zh', '[object Object],[object Object],[object Object]', 'asr', 'done', '2026-12-12 23:02:50'),
(8, 8, 'zh', '[object Object],[object Object],[object Object]', 'asr', 'done', '2026-12-12 23:02:50');

-- ----------------------------
-- Table: zyx_templates  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_templates`;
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
INSERT INTO `zyx_templates` (`id`, `title`, `cover`, `duration`, `use_count`, `music_title`, `category`, `video_id`, `created_at`) VALUES
(1, '卡点快闪：3 秒开场', 'images/douyin-cover-sunset.png', 15, 128601, '孤勇者', '卡点', 1, '2026-12-12 23:02:50'),
(2, '校园 vlog 通勤日记', 'images/douyin-cover-malatang.png', 30, 86200, '小城夏天', 'vlog', 2, '2026-12-12 23:02:50'),
(3, '美食探店三连拍', 'images/douyin-cover-hiking.png', 20, 64300, '成都', '美食', 3, '2026-12-12 23:02:50'),
(4, '海边日落慢镜头', 'images/douyin-cover-campus-vlog.png', 18, 45100, '起风了', '风景', 4, '2026-12-12 23:02:50'),
(5, '健身跟练 4 组', 'images/douyin-cover-dance.png', 25, 37200, '海阔天空', '运动', 5, '2026-12-12 23:02:50'),
(6, '学习陪伴计时器', 'images/douyin-cover-cat.png', 60, 29800, '晴天', '学习', 6, '2026-12-12 23:02:50'),
(7, '猫咪日常合辑', 'images/douyin-cover-dalian-cafe.png', 12, 51400, '光年之外', '萌宠', 7, '2026-12-12 23:02:50'),
(8, '夜景城市漫游', 'images/douyin-cover-study.png', 22, 33600, '夜曲', '风景', 8, '2026-12-12 23:02:50');

-- ----------------------------
-- Table: zyx_user_settings  (10 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_user_settings`;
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
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `font_size` varchar(10) NOT NULL DEFAULT 'standard',
  `screen_time_limit` int NOT NULL DEFAULT '0',
  `bind_wechat` tinyint NOT NULL DEFAULT '0',
  `bind_qq` tinyint NOT NULL DEFAULT '0',
  `bind_weibo` tinyint NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_user_settings` (`id`, `user_id`, `teen_mode`, `private_account`, `allow_download`, `notify_like`, `notify_comment`, `notify_follow`, `dark_mode`, `language`, `updated_at`, `font_size`, `screen_time_limit`, `bind_wechat`, `bind_qq`, `bind_weibo`) VALUES
(1, 1, 0, 0, 1, 1, 1, 1, 'dark', 'zh-CN', '2026-12-12 15:03:33', 'standard', 0, 0, 0, 0),
(2, 2, 0, 0, 1, 1, 1, 0, 'auto', 'zh-CN', '2026-12-12 23:02:50', 'standard', 0, 0, 0, 0),
(3, 3, 0, 0, 1, 1, 1, 1, 'auto', 'zh-CN', '2026-12-12 23:02:50', 'standard', 0, 0, 0, 0),
(4, 4, 0, 0, 1, 1, 1, 0, 'auto', 'zh-CN', '2026-12-12 23:02:50', 'standard', 0, 0, 0, 0),
(5, 5, 0, 0, 1, 1, 1, 1, 'auto', 'zh-CN', '2026-12-12 23:02:50', 'standard', 0, 0, 0, 0),
(6, 6, 1, 1, 0, 1, 1, 0, 'auto', 'zh-CN', '2026-12-12 23:02:50', 'standard', 0, 0, 0, 0),
(7, 7, 0, 0, 1, 1, 1, 1, 'auto', 'zh-CN', '2026-12-12 23:02:50', 'standard', 0, 0, 0, 0),
(8, 8, 0, 0, 1, 1, 1, 0, 'auto', 'zh-CN', '2026-12-12 23:02:50', 'standard', 0, 0, 0, 0),
(9, 9, 0, 0, 1, 1, 1, 1, 'auto', 'zh-CN', '2026-12-13 13:10:14', 'large', 60, 1, 0, 0),
(10, 11, 0, 0, 1, 1, 1, 1, 'auto', 'zh-CN', '2026-12-13 13:14:04', 'large', 60, 1, 0, 0);

-- ----------------------------
-- Table: zyx_videos  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_videos`;
CREATE TABLE `zyx_videos` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(160) NOT NULL,
  `description` text NOT NULL,
  `cover` varchar(255) NOT NULL,
  `author_name` varchar(80) NOT NULL,
  `category_id` bigint unsigned NOT NULL,
  `views` bigint unsigned NOT NULL DEFAULT '0',
  `likes` bigint unsigned NOT NULL DEFAULT '0',
  `status` enum('published','draft') NOT NULL DEFAULT 'published',
  `tags` json NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `video_url` varchar(255) NOT NULL DEFAULT '',
  `location` varchar(80) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_video_category` (`category_id`),
  KEY `idx_video_status` (`status`),
  CONSTRAINT `fk_videos_category` FOREIGN KEY (`category_id`) REFERENCES `zyx_categories` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_videos` (`id`, `title`, `description`, `cover`, `author_name`, `category_id`, `views`, `likes`, `status`, `tags`, `created_at`, `updated_at`, `video_url`, `location`) VALUES
(1, '大连海边日落，像给城市加了一层滤镜', '傍晚沿着海边慢慢走，等到天空变成橘粉色。分享一个适合周末散步的日落机位。', 'images/douyin-cover-sea-sunset.png', '赵雨欣', 3, 986200, 36400, 'published', '大连,日落,旅行', '2026-12-10 13:33:44', '2026-12-13 13:56:23', 'videos/zyx_video04.mp4', '大连'),
(2, '深夜食堂：夜市摊前的一碗热汤', '下班路过夜市，烟火气最治愈。', 'images/douyin-cover-malatang.png', '拽爸吴喊喊', 2, 752400, 28100, 'published', '美食,探店,校园', '2026-12-10 13:33:44', '2026-12-13 14:24:12', 'videos/zyx_video03.mp4', '大连'),
(3, '周末山野徒步路线，新手也能轻松出片', '路线、补水点和拍照位置一次说清楚。建议穿防滑鞋，出发前查看天气。', 'images/douyin-cover-trail.png', '山海慢行', 3, 631800, 19900, 'published', '徒步,旅行,攻略', '2026-12-10 13:33:44', '2026-12-13 13:56:24', 'videos/zyx_video05.mp4', '上海'),
(4, '下课路上随手拍，冬天也很出片', '黑发被风吹起来的那一秒最好看。', 'images/douyin-cover-campus-vlog.png', '阿欣的镜头', 1, 528500, 9200, 'published', '校园,摄影,vlog', '2026-12-11 14:35:36', '2026-12-13 14:35:36', 'videos/zyx_video02.mp4', '北京'),
(5, '樱花树下跳支舞，风一吹全是花瓣', '随手一段，卡点刚刚好。', 'images/douyin-cover-dance2.png', '小鹿同学', 4, 470100, 8600, 'published', '舞蹈,音乐,翻跳', '2026-12-13 14:35:36', '2026-12-13 14:35:36', 'videos/zyx_video06.mp4', '广州'),
(6, '猫咪第一次见到自动逗猫玩具的反应', '本来想让它运动一下，没想到它先观察了五分钟，最后把玩具当成了新朋友。', 'images/douyin-cover-kitten.png', '猫猫观察员', 1, 412700, 14600, 'published', '萌宠,日常', '2026-12-10 13:33:44', '2026-12-13 13:56:24', 'videos/zyx_video07.mp4', '深圳'),
(7, '大连周末散步地图：海边到咖啡馆', '一条慢节奏城市路线，适合拍照、散步和找一家喜欢的咖啡馆坐一会儿。', 'images/cover01.png', '海风日记', 3, 388900, 12100, 'published', '大连,城市漫步', '2026-12-10 13:33:44', '2026-12-13 13:56:24', 'videos/zyx_video01.mp4', '成都'),
(8, '期末周复习怎么安排？试试这张时间表', '把任务拆小，先完成最重要的一项，每学习一段时间就起来活动一下。', 'images/douyin-cover-desk.png', '认真但不焦虑', 5, 305300, 9800, 'published', '学习,效率,校园', '2026-12-12 14:35:36', '2026-12-13 14:35:36', 'videos/zyx_video08.mp4', '大连');

-- ----------------------------
-- Table: zyx_wallet  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_wallet`;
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
INSERT INTO `zyx_wallet` (`id`, `user_id`, `balance`, `coin`, `total_income`, `total_expense`, `updated_at`) VALUES
(1, 1, '303.50', 1780, '320.00', '56.50', '2026-12-12 15:03:33'),
(2, 2, '70.00', 200, '320.00', '51.50', '2026-12-12 23:02:50'),
(3, 3, '80.00', 300, '320.00', '51.50', '2026-12-12 23:02:50'),
(4, 4, '90.00', 400, '320.00', '51.50', '2026-12-12 23:02:50'),
(5, 5, '100.00', 500, '320.00', '51.50', '2026-12-12 23:02:50'),
(6, 6, '110.00', 600, '320.00', '51.50', '2026-12-12 23:02:50'),
(7, 7, '120.00', 700, '320.00', '51.50', '2026-12-12 23:02:50'),
(8, 8, '130.00', 800, '320.00', '51.50', '2026-12-12 23:02:50');

-- ----------------------------
-- Table: zyx_wallet_logs  (11 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_wallet_logs`;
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
INSERT INTO `zyx_wallet_logs` (`id`, `user_id`, `type`, `amount`, `title`, `status`, `created_at`) VALUES
(1, 1, 'recharge', '100.00', '抖音支付充值', 'success', '2026-12-12 23:02:50'),
(2, 1, 'income', '32.50', '作品流量奖励', 'success', '2026-12-12 23:02:50'),
(3, 1, 'expense', '25.00', '拾光咖啡 团购核销', 'success', '2026-12-12 23:02:50'),
(4, 1, 'income', '66.00', '直播打赏分成', 'success', '2026-12-12 23:02:50'),
(5, 1, 'expense', '88.00', '海边人家烧烤 团购', 'success', '2026-12-12 23:02:50'),
(6, 1, 'withdraw', '50.00', '提现到银行卡', 'success', '2026-12-12 23:02:50'),
(7, 1, 'income', '128.00', '创作激励计划', 'success', '2026-12-12 23:02:50'),
(8, 1, 'expense', '12.00', '直播送出 小心心 x12', 'success', '2026-12-12 23:02:50'),
(9, 1, 'expense', '5.00', '直播送出 玫瑰 x1', 'success', '2026-12-12 23:03:33'),
(10, 1, 'recharge', '50.00', '抖音支付充值', 'success', '2026-12-12 23:03:33'),
(11, 1, 'withdraw', '10.00', '提现到银行卡', 'success', '2026-12-12 23:03:33');

-- ----------------------------
-- Table: zyx_watch_later  (8 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_watch_later`;
CREATE TABLE `zyx_watch_later` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `video_id` bigint unsigned NOT NULL,
  `progress` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`,`video_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO `zyx_watch_later` (`id`, `user_id`, `video_id`, `progress`, `created_at`) VALUES
(1, 1, 1, 12, '2026-12-12 23:02:50'),
(2, 1, 2, 30, '2026-12-12 23:02:50'),
(3, 1, 3, 36, '2026-12-12 23:02:50'),
(4, 1, 4, 48, '2026-12-12 23:02:50'),
(5, 1, 5, 60, '2026-12-12 23:02:50'),
(6, 1, 6, 72, '2026-12-12 23:02:50'),
(7, 1, 7, 84, '2026-12-12 23:02:50'),
(8, 1, 8, 96, '2026-12-12 23:02:50');

-- ----------------------------
-- Table: zyx_work_metrics  (56 rows)
-- ----------------------------
DROP TABLE IF EXISTS `zyx_work_metrics`;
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
INSERT INTO `zyx_work_metrics` (`id`, `video_id`, `stat_date`, `views`, `likes`, `comments`, `shares`) VALUES
(1, 1, '2026-12-06', 4200, 252, 50, 17),
(2, 1, '2026-12-07', 4704, 282, 56, 19),
(3, 1, '2026-12-08', 5208, 312, 62, 21),
(4, 1, '2026-12-09', 5712, 343, 69, 23),
(5, 1, '2026-12-10', 6216, 373, 75, 25),
(6, 1, '2026-12-11', 6720, 403, 81, 27),
(7, 1, '2026-12-12', 7224, 433, 87, 29),
(8, 2, '2026-12-06', 3100, 186, 37, 12),
(9, 2, '2026-12-07', 3472, 208, 42, 14),
(10, 2, '2026-12-08', 3844, 231, 46, 15),
(11, 2, '2026-12-09', 4216, 253, 51, 17),
(12, 2, '2026-12-10', 4588, 275, 55, 18),
(13, 2, '2026-12-11', 4960, 298, 60, 20),
(14, 2, '2026-12-12', 5332, 320, 64, 21),
(15, 3, '2026-12-06', 2800, 168, 34, 11),
(16, 3, '2026-12-07', 3136, 188, 38, 13),
(17, 3, '2026-12-08', 3472, 208, 42, 14),
(18, 3, '2026-12-09', 3808, 228, 46, 15),
(19, 3, '2026-12-10', 4144, 249, 50, 17),
(20, 3, '2026-12-11', 4480, 269, 54, 18),
(21, 3, '2026-12-12', 4816, 289, 58, 19),
(22, 4, '2026-12-06', 2400, 144, 29, 10),
(23, 4, '2026-12-07', 2688, 161, 32, 11),
(24, 4, '2026-12-08', 2976, 179, 36, 12),
(25, 4, '2026-12-09', 3264, 196, 39, 13),
(26, 4, '2026-12-10', 3552, 213, 43, 14),
(27, 4, '2026-12-11', 3840, 230, 46, 15),
(28, 4, '2026-12-12', 4128, 248, 50, 17),
(29, 5, '2026-12-06', 2200, 132, 26, 9),
(30, 5, '2026-12-07', 2464, 148, 30, 10),
(31, 5, '2026-12-08', 2728, 164, 33, 11),
(32, 5, '2026-12-09', 2992, 180, 36, 12),
(33, 5, '2026-12-10', 3256, 195, 39, 13),
(34, 5, '2026-12-11', 3520, 211, 42, 14),
(35, 5, '2026-12-12', 3784, 227, 45, 15),
(36, 6, '2026-12-06', 1900, 114, 23, 8),
(37, 6, '2026-12-07', 2128, 128, 26, 9),
(38, 6, '2026-12-08', 2356, 141, 28, 9),
(39, 6, '2026-12-09', 2584, 155, 31, 10),
(40, 6, '2026-12-10', 2812, 169, 34, 11),
(41, 6, '2026-12-11', 3040, 182, 36, 12),
(42, 6, '2026-12-12', 3268, 196, 39, 13),
(43, 7, '2026-12-06', 1600, 96, 19, 6),
(44, 7, '2026-12-07', 1792, 108, 22, 7),
(45, 7, '2026-12-08', 1984, 119, 24, 8),
(46, 7, '2026-12-09', 2176, 131, 26, 9),
(47, 7, '2026-12-10', 2368, 142, 28, 9),
(48, 7, '2026-12-11', 2560, 154, 31, 10),
(49, 7, '2026-12-12', 2752, 165, 33, 11),
(50, 8, '2026-12-06', 1300, 78, 16, 5),
(51, 8, '2026-12-07', 1456, 87, 17, 6),
(52, 8, '2026-12-08', 1612, 97, 19, 6),
(53, 8, '2026-12-09', 1768, 106, 21, 7),
(54, 8, '2026-12-10', 1924, 115, 23, 8),
(55, 8, '2026-12-11', 2080, 125, 25, 8),
(56, 8, '2026-12-12', 2236, 134, 27, 9);

SET FOREIGN_KEY_CHECKS = 1;