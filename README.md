# 抖音 App 界面复刻 + LLM 应用 —— 高级网页设计 I 三级项目

学号：24001011029　姓名：赵雨欣　班级：计算机24010班

**当前规模（2026-12-14）**：前台页面 53 个 · 后端路由 110 个 · MySQL 表 36 张（每表 ≥8 条数据）· 提示词记录 85 条 · 全部资源本地、无 CDN。

在原有「抖音 App 界面复刻」静态页面基础上，增加 Node.js + Express 中间层，调用大语言模型 API，实现两个可演示的 AI 功能：

1. **AI 创作助手**（选题方向：基础 AI 聊天）——多轮对话、会话持久化、历史压缩、流式输出与中断、Markdown / 代码块渲染。
2. **评论情感分析**（选题方向：Harness Engineering）——把抖音评论转成结构化 JSON，包含解析、字段校验、失败重试与兜底。

## 功能清单

| 模块 | 功能 |
|---|---|
| AI 创作助手 | 多轮对话、上下文按字符预算裁剪、早期消息压缩为摘要、流式打字、停止生成、快捷提示词 |
| 会话管理 | 会话列表、新建、重命名、删除、历史消息回放 |
| 评论分析 | 批量粘贴评论逐条分析、情感/置信度/维度/实体/摘要展示、人工复核标记、原始 JSON 查看、历史记录 |
| 在线客服 | 中华美食街人设、平台切换、营业时间/招牌菜/配送范围问答、拒答演示 |
| 抖音商城客服 | 流式多轮对话、订单上下文（物流/退款/订单问题）、模拟模式兜底 |
| 多平台切换 | 火山引擎方舟 / 硅基流动 / 七牛云，前端下拉框切换 |
| 工程能力 | 统一响应格式、跨域、超时控制、请求日志、错误码映射、本地模拟模式 |
| 数据持久化 | 路径 A：MySQL 8.0 → SQLite → 内存（自动降级） |
| 全栈功能 | 登录注册、JWT 鉴权、作品列表/搜索/详情、后台三实体 CRUD、搜索分页、仪表盘图表 |
| 观看体验（2026-12-12 补全） | 稍后再看、收藏夹分组（新建/重命名/删除/移除）、倍速与清晰度偏好、投屏记录、合集连播 |
| 电商与直播（2026-12-12 补全） | 商品详情与评价、购物车（勾选/改量/全选）、订单（下单/支付/发货/收货/退款流转）、本地团购（购买/核销码）、直播间（弹幕/礼物/钱包扣款） |
| 创作与消息（2026-12-12 补全） | 视频字幕（读写分段）、跟拍模板（使用计数）、作品数据看板（7 天趋势）、互动消息（已读）、群聊、设置、钱包（充值/提现/流水） |
| 个人资料与账号（2026-12-13 补全） | 头像/封面本地上传、名字/简介/性别/生日/所在地/抖音号/手机号编辑、个人主页同步显示、修改密码、字体大小/时间管理/第三方绑定设置 |

## 环境要求

- Node.js 24 及以上
- npm 11 及以上（也可用 cnpm / pnpm）
- **数据存储（路径 A，自动降级）**：
  - **MySQL 8.0**：本地数据库，需在 `.env` 填入 `DB_PASSWORD`
  - **SQLite**（默认降级）：使用 Node 24 内置 `node:sqlite`，无需安装数据库，数据保存到 `backend/data/douyin.db`
  - 内存降级：以上均不可用时自动启用（数据不持久化）
- Chrome 或 Edge 浏览器
- 大模型服务：硅基流动 SiliconFlow / 火山引擎方舟 / 七牛云

## 启动步骤

```bash
# 1. 安装依赖
cd 24001011029-赵雨欣/backend
npm install

# 2. 配置环境变量（首次使用先复制模板）
copy .env.example .env

# 3. 配置数据存储（自动降级：MySQL → SQLite → 内存）
#    方案A：MySQL —— 填入 DB_PASSWORD
#    方案B：SQLite —— 什么都不填，自动使用 backend/data/douyin.db
#    方案C：内存 —— SQLite 也失败时才降级

# 4. 建表（可选，服务启动也会自动建表）
#    MySQL：mysql -u root -p < sql/init.sql
#    SQLite：无需操作，启动时自动建表并写入种子数据

# 5. 启动服务
npm start
```

浏览器访问：

- AI 创作助手：<http://localhost:8029/zyx_ai-chat.html>
- 评论分析：<http://localhost:8029/zyx_ai-analyze.html>
- 中华美食街客服：<http://localhost:8029/zyx_ai-service.html>
- 抖音商城官方客服：<http://localhost:8029/zyx_mall-service.html>
- 后台管理：<http://localhost:8029/zyx_admin.html>（默认管理员 `admin@douyin.local` / `Douyin2026!`，可用 `.env` 的 `ADMIN_EMAIL`、`ADMIN_PASSWORD` 覆盖）
- 首页：<http://localhost:8029/index.html>

## 配置项（backend/.env）

| 变量 | 说明 |
|---|---|
| `PORT` | 服务端口，固定 8029 |
| `LLM_API_KEY` | 默认大模型平台密钥（火山引擎方舟） |
| `LLM_BASE_URL` | 默认接口地址 |
| `LLM_MODEL` | 默认模型名 |
| `LLM_TEMPERATURE` | 采样温度，默认 0.7 |
| `LLM_MOCK` | `1` = 本地模拟（无 Key 时联调），填好 Key 后改为 `0` |
| `MAX_CONTEXT_CHARS` | 上下文预算（字符），超出后压缩早期消息 |
| **多平台切换** | |
| `PLATFORM_ark_KEY` | 火山引擎方舟 Key |
| `PLATFORM_ark_BASE_URL` | 火山引擎方舟地址 |
| `PLATFORM_ark_MODEL` | 火山引擎方舟模型 |
| `PLATFORM_siliconflow_KEY` | 硅基流动 Key（填入后即可切换） |
| `PLATFORM_qiniu_KEY` | 七牛云 Key（填入后即可切换） |
| **数据存储（自动降级）** | |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | MySQL 连接信息 |
| `SQLITE_FILE` | SQLite 文件路径，默认 `backend/data/douyin.db` |
| `AUTH_SECRET` | 登录令牌签名密钥（≥32 位随机值，必填） |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | 后台管理员账号，默认 `admin@douyin.local` / `Douyin2026!` |

> 首次运行默认 `LLM_MOCK=1`，页面顶部会显示「本地模拟模式」提示，避免误把模拟数据当成真实模型结果。填入 `LLM_API_KEY` 后必须把 `LLM_MOCK` 改为 `0`。

## 接口一览

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | 健康检查（存储模式、是否模拟） |
| GET/PATCH | `/api/auth/me` | 读取 / 更新当前登录用户资料 |
| POST | `/api/auth/upload` | 上传头像 / 封面到 `frontend/uploads/` |
| PATCH | `/api/auth/password` | 校验当前密码后修改密码 |
| POST | `/api/ai/chat` | 多轮对话（非流式） |
| POST | `/api/ai/chat/stream` | 多轮对话（SSE 流式） |
| POST | `/api/ai/analyze` | 评论结构化分析 |
| POST | `/api/ai/mall-service/stream` | 抖音商城客服（SSE 流式，支持订单上下文） |
| GET | `/api/ai/analyses` | 分析历史 |
| GET/POST | `/api/sessions` | 会话列表 / 新建 |
| PATCH/DELETE | `/api/sessions/:id` | 重命名 / 删除 |
| GET | `/api/sessions/:id/messages` | 历史消息 |
| GET | `/api/zyx_news` | 科技新闻分页列表 |
| GET | `/api/zyx_news/:id` | 新闻详情 |
| GET | `/api/zyx_gallery?category=旅行` | 图文列表（可按分类筛选） |
| POST | `/api/chat` | 通用聊天（兼容历史文档） |
| POST | `/api/zyx_ai_chat` | 通用聊天历史别名 |

详细请求与响应见 [backend/zyx_interface.md](backend/zyx_interface.md)。

### 功能补全扩展接口（40+ 个，2026-12-12）

| 模块 | 路径前缀 | 代表接口 |
|---|---|---|
| 观看体验 | `/api` | `GET/POST/DELETE /api/watchlater`、`/api/favorites/folders`、`/api/favorites/items`、`GET/PUT /api/playback/:videoId`、`/api/cast/devices`、`/api/collections` |
| 电商 | `/api` | `GET /api/products/:id`、`POST /api/products/:id/reviews`、`/api/cart`、`/api/orders`、`POST /api/orders/:id/:action`、`/api/groupbuy` |
| 直播 | `/api/live` | `GET /api/live/gifts`、`GET /api/live/rooms/:id`、`POST /api/live/rooms/:id/messages`、`POST /api/live/rooms/:id/gifts` |
| 创作 | `/api/creator` | `/api/creator/subtitles/:videoId`、`/api/creator/templates`、`POST /api/creator/templates/:id/use`、`GET /api/creator/works-stats` |
| 消息与个人 | `/api/me` | `/api/me/notifications`、`/api/me/groups`、`GET/PATCH /api/me/settings`、`/api/me/wallet`、`/api/me/wallet/recharge` |

扩展接口中的个人信息与个人操作（收藏夹、稍后再看、购物车、订单、钱包、消息、设置、字幕、投屏记录、点赞 / 评论 / 私信 / 发布等）**必须登录**：请求头携带 `X-Session-Token`，未登录或令牌失效统一返回 401（`code=4010`），前端跳转登录页或提示先登录。作品列表、分类、搜索、商品与团购、合集、模板、直播间公开信息等公开接口无需登录。完整清单见 `backend/zyx_interface.md` 第 12 节。

## 数据流

```
浏览器页面 → fetch /api/ai/chat/stream
           → Express 中间层（校验 → 组装 messages → 附 Key 转发）
           → 大模型 chat/completions（SSE）
           → 逐块回传前端渲染 + 写入 zyx_messages 表
```

## 目录结构

```
24001011029-赵雨欣/
├── frontend/                 # 前端静态资源（express.static 托管根）
│   ├── index.html / login.html / register.html / profile.html / works.html / detail.html
│   ├── zyx_*.html             # 其余页面统一 zyx_ 前缀
│   ├── zyx_ai-chat.html       # AI 创作助手
│   ├── zyx_ai-analyze.html    # 评论情感分析
│   └── css/  js/  fonts/  images/
├── backend/                   # Node.js + Express 中间层
├── agents.md                  # 项目规则（命名/目录/代码风格）
├── zhaoyuxin_prompt.md        # AI 开发指令记录
└── README.md
```

## 页面清单补充（2026-12-12 新增 15 页）

| 页面 | 说明 | 数据接口 |
|---|---|---|
| zyx_watch-later.html | 稍后再看 | `/api/watchlater` |
| zyx_favorites.html | 收藏夹分组管理 | `/api/favorites/folders`、`/api/favorites/items` |
| zyx_collection.html | 合集连播 | `/api/collections`、`/api/collections/:id` |
| zyx_live-room.html | 直播间（弹幕 + 礼物） | `/api/live/rooms/:id`、`/api/live/gifts` |
| zyx_goods.html | 商品详情 + 评价 | `/api/products/:id` |
| zyx_cart.html | 购物车 | `/api/cart` |
| zyx_orders.html | 订单列表与状态流转 | `/api/orders` |
| zyx_groupbuy.html | 本地团购 | `/api/groupbuy` |
| zyx_notifications.html | 互动消息 | `/api/me/notifications` |
| zyx_group-chat.html | 群聊 | `/api/me/groups` |
| zyx_settings.html | 设置 | `/api/me/settings` |
| zyx_wallet.html | 钱包 | `/api/me/wallet` |
| zyx_templates.html | 模板跟拍 | `/api/creator/templates` |
| zyx_works-data.html | 作品数据看板 | `/api/creator/works-stats` |
| zyx_music.html | 我的音乐（配乐库） | `/api/music` |

入口位置：首页底部「扩展功能页面」入口区、`profile.html` 功能宫格第二行、`zyx_functions.html` 的「扩展功能」分组、`zyx_publish.html` 的「创作工具」卡片、`zyx_camera.html` 的「模板 / 配乐」按钮。

## 测试要点

- 空输入、超长输入（>4000 字）、特殊字符、连续快速发送、停止生成、网络中断；
- 使用 Apifox / curl 直接请求接口，核对 `code`、`msg`、`data`；
- 浏览器控制台可看到完整请求与响应，终端可看到发送给模型的 messages 与模型返回；
- Chrome / Edge，375 / 768 / 1440 三种视口宽度下页面自适应；
- 确认前端源码与 git 记录中不含 `LLM_API_KEY`，`backend/.env` 未被提交。

## 常见问题

**Q：终端提示「MySQL 连接失败，降级为内存存储」？**
A：检查 `.env` 中的 `DB_USER` / `DB_PASSWORD` 是否正确、MySQL 服务是否启动。内存模式可演示但重启后数据丢失。

**Q：页面提示「本地模拟模式」？**
A：`LLM_MOCK=1` 且未配置 Key。填入 `LLM_API_KEY` 并把 `LLM_MOCK` 改为 `0`，重启服务。

**Q：接口返回 code 5002？**
A：未配置 `LLM_API_KEY`。到硅基流动控制台申请后写入 `.env`。

**Q：端口被占用？**
A：`netstat -ano | findstr 8029` 找到进程并结束，或修改 `PORT`（需同步告知验收人）。

---

## 素材来源与授权说明（2026-12-13 更新）

为保证界面还原度，本项目首页视频流、视频详情页、个人主页作品封面、头像等素材，全部替换为**真实拍摄**的视频与照片，不再使用 AI 生成插画/合成图。

**授权**：视频与照片均来自 Pexels（https://www.pexels.com），遵循 Pexels License，可免费用于学习、演示与商业项目，无需署名。

| 本地文件 | 来源 | 内容 / 处理 |
| --- | --- | --- |
| `videos/zyx_video01.mp4` | Pexels #5829170 | 城市夜景航拍，15s，转码 720×1280 / H.264 / 无音轨 |
| `videos/zyx_video02.mp4` | Pexels #5989753 | 咖啡馆笔记本办公，15s，同上 |
| `videos/zyx_video03.mp4` | Pexels #12837559 | 手工拉面制作特写，14s，同上 |
| `images/cover01.png` `cover02.png` `cover03.png` `cover09.png` | 上列视频抽帧 | 真实画面帧，作为作品封面 / 视频 poster |
| `images/douyin-cover-sunset.png` `-dalian-cafe.png` `-study.png` `-campus-vlog.png` `-hiking.png` `-malatang.png` `-dance.png` `-cat.png` | 上列视频抽帧 | 经验频道图文、个人主页作品网格封面 |
| `images/avatar06.png` | Pexels #15004111 | 本人头像（420×420 方形裁切） |
| `images/avatar03.png` | Pexels #4350179 | 首页作者头像 |

**关于「直接使用抖音 App 内某条视频」的技术说明**：抖音站内视频受 CDN 防盗链与登录态限制，分享页只返回播放页地址，不提供可长期使用的直链，无法稳定下载进本地项目（离线演示会失效）。因此本项目采用「真实实拍素材 + 完整业务流程」的方式还原：界面结构、交互、数据全部为本项目实现，画面使用可离线播放的真实视频。

素材替换后已同步更新 `zyx_gallery` 表中 8 条图文的标题与分类，保证图文与画面一致。
### 第 3 轮：直播 / 商城 / 团购 / 群聊素材（2026-12-13）

上一轮只换了视频、作品封面和两个头像，直播广场、商城商品、团购套餐的图片仍是占位图（出现了「夜景图当耳机」「拉面图当机械键盘」的错配）。本轮把这几处全部换成真实拍摄照片，并按商品名逐一匹配。

| 本地文件 | 来源 | 内容 |
| --- | --- | --- |
| `images/zyx-goods-01.png` | 图虫创意（学习演示用） | 白底无线耳机与充电盒 |
| `images/zyx-goods-02.png` | Pexels #19050774 | 相机三脚架 |
| `images/zyx-goods-03.png` | Pexels #4907459 | 双肩背包（校园场景） |
| `images/zyx-goods-04.png` | Pexels #19818960 | 手持云台 + 手机拍摄 |
| `images/zyx-goods-05.png` | Pexels #9160628 | 户外保温水壶 |
| `images/zyx-goods-06.png` | Pexels #15676108 | 便携 LED 补光灯 |
| `images/zyx-goods-07.png` | Pexels #29593536 | 机械键盘桌面 |
| `images/zyx-goods-08.png` | Pexels #30112813 | 海产干货陈列 |
| `images/zyx-deal-01.png` | Pexels #2862148 | 炭火烤串 |
| `images/zyx-deal-02.png` | Pexels #28701162 | 寿司刺身拼盘 |
| `images/zyx-deal-03.png` | Pexels #14930389 | 拿铁咖啡 |
| `images/zyx-deal-04.png` | Pexels #5648355 | 麦克风演唱 |
| `images/zyx-deal-05.png` | Pexels #3757376 | 健身房哑铃 |
| `images/zyx-deal-06.png` | Pexels #7991318 | 影院观影 |
| `images/zyx-deal-07.png` | Pexels #4997799 | 自助餐台 |
| `images/zyx-deal-08.png` | Pexels #4952625 | 理发店剪发 |
| `images/zyx-live-01.png` `-07.png` | Pexels #12432832 / #12322964 | 主播对镜直播 |
| `images/zyx-live-02.png` `-08.png` | Pexels #7431367 / #7586650 | 女声 / 男声演唱 |
| `images/zyx-live-03.png` | Pexels #3757376 | 健身跟练 |
| `images/zyx-live-04.png` | Pexels #7163067 | 咖啡拉花 |
| `images/zyx-live-05.png` | Pexels #12232800 | 烤虾串 |
| `images/zyx-live-06.png` | Pexels #29750372 | 英短猫特写 |
| `images/zyx-live-09.png` | Pexels #10637411 | 舞蹈房排练 |
| `images/zyx-live-10.png` | Pexels #31647712 | 户外徒步 |
| `images/avatar01.png` `avatar02.png` `avatar04.png` `avatar05.png` | Pexels #1066116 / #7588402 / #24260709 / #15989750 | 真人头像（420×420） |
| `images/cover04.png` `cover05.png` `cover06.png` `cover07.png` `cover08.png` `cover10.png` | 上列三条视频重新抽帧 | 替换最后 6 张占位封面 |

同步改动：

1. `zyx_products`（8 条）、`zyx_groupbuy`（8 条）、`zyx_order_items`、`zyx_lives`、`zyx_group_chats` 的图片字段全部指向上述真实图，商品名与画面一一对应。
2. 首页/视频页/发布页的 `poster` 修正为与视频内容一致的帧（此前 video02、video03 的封面挂了夜景帧）。
3. 新增「抖音商城」列表页 `zyx_shop.html` + `js/zyx_shop.js`：搜索、热销/最新/价格排序、加入购物车、进入商品详情；`zyx_discover.html` 顶部「商城」入口由误指向直播页改为本页。
4. 直播广场卡片布局修正：双列等宽 + 3:4 竖版封面，标题与主播信息正常显示。

授权说明补充：上表中耳机图（`zyx-goods-01.png`）取自图虫创意，仅用于课程作业的界面演示；其余图片均为 Pexels License（可免费用于学习、演示与商业项目，无需署名）。若课程材料需公开发布，建议把该图替换为自摄照片。
### 第 4 轮：视频扩充到 8 条（2026-12-13）

前三轮首页只有 3 条视频，`zyx_videos` 里 8 条记录的 `video_url` 反复指向那 3 个文件，标题与画面经常对不上。本轮再补 5 条 Pexels 实拍竖屏视频，做到 8 条记录各自独立、封面与标题一致。

| 本地文件 | 来源 | 内容 | 对应记录 |
| --- | --- | --- | --- |
| `videos/zyx_video04.mp4` | Pexels #6202759 | 海边日落（9:16，22s 源） | id1 大连海边日落 |
| `videos/zyx_video05.mp4` | Pexels #6026073 | 山野徒步 | id3 周末山野徒步 |
| `videos/zyx_video06.mp4` | Pexels #5871238 | 舞蹈房跳舞（9:16） | id5 舞蹈翻跳 |
| `videos/zyx_video07.mp4` | Pexels #855282 | 小奶猫玩耍 | id6 猫咪逗猫玩具 |
| `videos/zyx_video08.mp4` | Pexels #5184344 | 在家写作业（9:16） | id8 期末复习时间表 |

同步新增封面：`douyin-cover-sea-sunset.png`、`douyin-cover-trail.png`、`douyin-cover-dance2.png`、`douyin-cover-kitten.png`、`douyin-cover-desk.png`（均为对应视频抽帧，720×1280）。

处理方式与前面一致：ffmpeg 统一转成 `720×1280 / 30fps / H.264 / CRF 26 / 无音轨 / faststart`，单条 0.3–5.2 MB，方便本地演示。至此 `/api/videos` 返回的 8 条记录分别对应 8 个不同视频文件，首页推荐流可以连续下滑 8 条真实内容。
---

## 发布与部署（2026-12-14 更新）

> 指导书评分项 17 二选一：公开 Git 仓库，或网络平台发布。老师会上进一步要求“外网可访问”，因此两者都做。

**当前发布状态**

| 项目 | 地址 / 状态 |
|---|---|
| 前端在线访问（GitHub Pages） | https://zttgg.github.io/3-zyx/ |
| 源码仓库（Git） | https://github.com/zttgg/3-zyx |
| 部署工作流 | `.github/workflows/static-pages.yml`，推送 `main` 后自动发布 `frontend/` |
| 后端 | Node.js + Express + MySQL，需在支持 Node.js 的环境运行；GitHub Pages 为静态托管，不能直接运行后端 |
| 在线功能范围 | 首页、登录 / 注册等静态页面可直接访问；列表、详情、登录、互动、后台等依赖 `/api/*` 的功能需启动本地后端联调 |

### 1. 公开 Git 仓库

1. 在 GitHub / Gitee 新建空仓库（不要勾选自动生成 README）。
2. 本地执行：

```bash
git remote add origin <仓库地址>
git branch -M main
git push -u origin main
```

3. 仓库设为 **Public**，并确认提交内容不含 `.env`、`node_modules/`、`backend/data/`（`.gitignore` 已排除）。

### 2. 外网可访问部署（前端 + 后端一起）

前端由 Express 的 `express.static` 托管，把整个仓库部署到支持 Node.js 24 的平台即可（Render / Railway / 云服务器）。

Render 示例：

- New → Web Service → 连接仓库
- Root Directory：`24001011029-赵雨欣/backend`
- Build Command：`npm install`
- Start Command：`npm start`
- Environment Variables：按 `backend/.env.example` 填 `LLM_API_KEY`、`PLATFORM_*`、`LLM_MOCK=0`；`PORT` 留空由平台注入
- Node 版本：`backend/package.json` 已声明 `>=24`（SQLite 依赖 `node:sqlite`）

部署后访问 `https://<your-app>.onrender.com/index.html`。若平台没有 MySQL，后端会自动降级到 SQLite 并自动建表、写入种子数据；正式演示建议配置 MySQL 持久化。

> 安全提醒：不要提交或截图 `backend/.env`，部署平台用环境变量配置密钥。

## LLM 实测记录（2026-12-13）

- 接口：`POST /api/ai/analyze`（真实模型，`LLM_MOCK=0`）
- 输入：`物流很快，包装完好，质量很好，推荐购买。`
- 返回：`sentiment=positive`，`confidence=0.95`，`aspects=[物流,包装,质量]`，`attempts=1`，`source=llm`，`latency_ms=11607`，`model=doubao-seed-2-1-turbo-260628`
- 页面实测：在 `zyx_ai-analyze.html` 填入同一评论并点击“开始分析”，页面显示“正面 / 置信度 95% / 10102ms / 尝试 1 次 / 评价维度：物流、包装、质量”。
- 证据截图：项目目录 `screenshots/llm-analyze-real.png`（已嵌入项目报告；源码包不重复收录截图目录）。
- 结论：真实大模型调用成功，非本地 Mock。答辩时可现场再跑一次并截图。

## 演示视频录制脚本（1–3 分钟）

| 时间 | 画面 | 讲解要点 |
|---|---|---|
| 0:00–0:15 | 首页推荐流 | 项目名称、学号姓名、抖音界面复刻 + LLM 全栈 |
| 0:15–0:40 | 首页上下滑、点赞、评论、关注 | 数据来自 `/api/videos`，页面数据驱动 |
| 0:40–1:00 | 登录/注册 → 个人中心 → 编辑资料 | token 保持、scrypt 加密、头像上传 |
| 1:00–1:20 | 后台 `zyx_admin.html` | 未登录跳转、3 实体 CRUD、搜索分页、Canvas 图表 |
| 1:20–1:50 | AI 创作助手 | 多轮对话、SSE 流式、停止生成、上下文压缩 |
| 1:50–2:10 | 评论情感分析 | 结构化 JSON、校验重试、低置信度人工复核 |
| 2:10–2:30 | 商城客服 / 订单上下文 | 订单物流问答、SSE 流式 |
| 2:30–2:45 | 目录/文档/Git 提交记录 | 前后端分离、zyx_ 前缀、接口/数据库文档 |

录制要求：MP4、1–3 分钟、本人出镜或本人语音、真实运行不剪辑拼接；录完命名为 `24001011029-赵雨欣.mp4`。

## 交付物自查（2026-12-13）

| 交付物 | 状态 | 文件 |
|---|---|---|
| 源码包 | 已生成（约 36MB） | `24001011029-赵雨欣.zip`（位于项目上一级目录；排除 node_modules/.env/data/截图/tools，图片已压缩） |
| README + agents.md | 已完成 | `README.md`、`agents.md` |
| 提示词记录 | 已完成（101 条） | `24001011029-赵雨欣-prompt.md` |
| 接口文档 | 已完成（含请求/响应示例） | `24001011029-赵雨欣-interface.md` |
| 数据库文档 | 已完成（36 表 / 重建步骤 / 测试数据） | `24001011029-赵雨欣-database.md` |
| 数据库导出 | 已完成（36 表 / 396 行） | `24001011029-赵雨欣-database.sql` |
| 演示视频 | **待录制** | `24001011029-赵雨欣.mp4` |
| 项目报告 | 已更新（41 页，2.1 原图 / 实现图与 2.2 佐证截图齐全） | `24001011029-赵雨欣-项目报告.docx/.pdf` |
| 截图素材包 | 已生成（10.4MB，39 个文件） | `24001011029-赵雨欣-截图素材.zip` |
| 发布链接 | 已发布（GitHub Pages） | https://zttgg.github.io/3-zyx/ |

## 截图素材（2026-12-13）

### 1. DevTools 手机模式页面截图

目录：`screenshots/devtools-*.png`，共 20 个页面。每张截图顶部均显示访问 URL 与设备工具栏 **iPhone 16 Pro Max 440 × 956**，包含：

- 首页、发现、视频详情、栏目列表、内容详情、搜索
- 登录、注册、个人中心、后台管理
- AI 创作助手、评论分析、商城客服
- 商城、直播、团购、消息、发布、钱包、收藏

### 2. Postman 接口测试截图

目录：`screenshots/postman-*.png`，共 15 张，包含：

- 健康检查、作品列表/详情/搜索、分析历史、会话列表、购物车、钱包、直播礼物、跟拍模板
- 登录 POST、评论分析 POST（真实模型）
- 后台统计、后台作品列表（带 token）
- 未登录访问后台接口 401 拦截

### 3. 报告附录

项目报告附录 A 收录了其中 11 张代表截图（5 张 Postman + 6 张 DevTools）；报告 2.1 各页的“实现图”也已替换为 DevTools 手机型号截图，PDF 共 15 页。
完整截图保留在项目 `screenshots/` 目录；源码包为控制体积未重复收录截图目录。

独立截图素材包：`24001011029-赵雨欣-截图素材.zip`（10.4MB，39 个文件），包含：

- `01-devtools-mobile/`：21 张 DevTools 手机模式截图
- `02-postman-api/`：15 张 Postman 接口测试截图 + 可导入的 Postman Collection
- `03-llm-evidence/`：LLM 真实调用结果截图
- `说明.md`：逐张说明对应页面/接口
