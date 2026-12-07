# 数据库设计（yuan_database.md）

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
