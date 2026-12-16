# 接口文档（zyx_interface.md）

- 项目：抖音主题 LLM 应用（LLM 应用设计实验）
- 作者：24001011029 赵雨欣
- 服务地址：`http://localhost:8029`
- 统一响应格式：

```json
{ "code": 0, "msg": "ok", "data": {} }
```

`code = 0` 表示成功，非 0 表示失败：`4001` 参数错误、`4004` 资源不存在、`4040` 接口不存在、`5000` 服务/数据库异常、`5001` 大模型调用失败、`5002` 未配置 API Key。

所有接口以 `/api/` 为前缀；前端不传递、也不接触任何 API Key。

---

## 1. 健康检查

`GET /api/health`

响应：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "service": "douyin-llm-backend",
    "mode": "mysql",
    "mock": false,
    "model": "deepseek-ai/DeepSeek-V4-Flash",
    "time": "2026-12-03T06:12:03.757Z"
  }
}
```

- `mode`：`mysql` 表示已连数据库，`memory` 表示降级为内存存储。
- `mock`：`true` 表示本地模拟模式，未调用真实大模型。

---

## 2. 多轮对话（非流式）

`POST /api/ai/chat`

请求：

```json
{ "sessionId": 3, "content": "帮我把第 2 条标题再短一点" }
```

- `sessionId` 可省略；省略时后端自动新建会话，并在响应的 `sessionId` 中返回。
- `content` 必填，上限 4000 字。

响应：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "sessionId": 3,
    "reply": "## 缩短版\n1. 本地人私藏日落机位",
    "mock": false,
    "model": "deepseek-ai/DeepSeek-V4-Flash"
  }
}
```

---

## 3. 多轮对话（流式，SSE）

`POST /api/ai/chat/stream`

请求体同上。响应头 `Content-Type: text/event-stream`，事件如下：

| 事件 | data 示例 | 说明 |
|---|---|---|
| `meta` | `{"sessionId":3,"mock":false,"model":"..."}` | 首帧，返回会话 ID |
| `delta` | `{"text":"## 缩短"}` | 增量文本，逐块推送 |
| `done` | `{"sessionId":3,"reply":"完整回复","mock":false}` | 结束帧 |
| `error` | `{"code":5001,"msg":"大模型调用失败：..."}` | 出错帧 |

前端使用 `fetch` 读取 `response.body`，以 `AbortController` 实现「停止生成」。

---

## 4. 评论结构化分析

`POST /api/ai/analyze`

请求：

```json
{ "text": "物流太慢了，等了六天才到，不过衣服质量是真的好。" }
```

响应：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": 12,
    "raw_text": "物流太慢了，等了六天才到，不过衣服质量是真的好。",
    "analysis": {
      "sentiment": "neutral",
      "confidence": 0.72,
      "aspects": ["物流", "质量"],
      "entities": [],
      "summary": "物流慢但衣服质量满意",
      "need_review": false
    },
    "attempts": 1,
    "latency_ms": 1840,
    "source": "llm",
    "mock": false,
    "model": "deepseek-ai/DeepSeek-V4-Flash",
    "raw_output": "{\"sentiment\":\"neutral\",...}"
  }
}
```

- `attempts`：本次解析通过校验所用的调用次数（最多 3 次）。
- `source`：`llm` 表示模型输出通过校验，`fallback` 表示重试仍失败、返回兜底结果并标记人工复核。

---

## 5. 分析历史

`GET /api/ai/analyses?limit=10`

响应 `data` 为数组，元素结构：

```json
{
  "id": 12,
  "raw_text": "物流太慢了……",
  "sentiment": "neutral",
  "confidence": 0.72,
  "aspects": ["物流", "质量"],
  "entities": [],
  "summary": "物流慢但衣服质量满意",
  "need_review": false,
  "model": "deepseek-ai/DeepSeek-V4-Flash",
  "latency_ms": 1840,
  "created_at": "2026-12-03 14:20:11"
}
```

---

## 6. 会话管理

| 方法 | 路径 | 说明 | 请求体 |
|---|---|---|---|
| GET | `/api/sessions` | 会话列表（按更新时间倒序，最多 50 条） | - |
| POST | `/api/sessions` | 新建会话 | `{"title":"探店脚本"}` |
| PATCH | `/api/sessions/:id` | 重命名 | `{"title":"新标题"}` |
| DELETE | `/api/sessions/:id` | 删除会话（级联删除消息） | - |
| GET | `/api/sessions/:id/messages` | 历史消息回放 | - |

`GET /api/sessions` 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": [
    { "id": 3, "title": "评论区舆情归纳", "summary": null, "message_count": 2, "created_at": "2026-12-02 10:05:00", "updated_at": "2026-12-02 10:09:00" }
  ]
}
```

`GET /api/sessions/3/messages` 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "session": { "id": 3, "title": "评论区舆情归纳", "summary": null },
    "messages": [
      { "id": 9, "role": "user", "content": "我的视频评论区有人说……", "created_at": "2026-12-02 10:05:00" },
      { "id": 10, "role": "assistant", "content": "## 差评维度……", "created_at": "2026-12-02 10:06:10" }
    ]
  }
}
```

---

## 8. 平台切换

### 8.1 可用平台列表

`GET /api/ai/platforms`

响应 `data` 为数组：

```json
[
  { "id": "ark", "name": "火山引擎方舟（豆包）", "model": "doubao-seed-2-1-turbo-260628" }
]
```

只返回配置了 API Key 的平台。

### 8.2 多平台请求

聊天、流式聊天、评论分析、客服接口均支持 `platform` 参数：

```json
{ "content": "你好", "platform": "siliconflow" }
```

---

## 9. 中华美食街在线客服

`POST /api/ai/service`

请求体：

```json
{ "sessionId": 0, "content": "你们几点开门？", "platform": "ark" }
```

响应 `data` 与 `/api/ai/chat` 一致。使用 `SERVICE_SYSTEM` 人设，只回答营业时间、招牌菜、配送范围，其他问题礼貌拒答。

---

## 10. 抖音商城官方客服（流式）

`POST /api/ai/mall-service/stream`

请求体：

```json
{
  "sessionId": 0,
  "content": "快递到哪里了",
  "platform": "ark",
  "order": {
    "shop": "花校长官方旗舰店",
    "title": "【花校长】水汪汪猫眼百搭美甲贴",
    "status": "待收货",
    "price": "21.60",
    "count": "1",
    "tracking": "79213328819221",
    "logistics": "快件已发往大连转运中心"
  }
}
```

- `sessionId` 为空时自动新建会话（标题「商城客服：…」），消息继续写入 `zyx_sessions` / `zyx_messages` 表。
- `order` 可选，后端只按白名单取 `shop / title / status / price / count / tracking / logistics` 并截断，整理成系统提示，不直接透传前端原文。
- 使用 `MALL_SERVICE_SYSTEM` 人设，聚焦物流、订单、退款退货、优惠券；超出范围时引导人工或拨打 95152。
- 响应为 SSE，事件与 `/api/ai/chat/stream` 相同：`meta` / `delta` / `done` / `error`。

---

## 11. 错误响应示例

```json
{ "code": 4001, "msg": "content 不能为空", "data": null }
{ "code": 4004, "msg": "会话不存在", "data": null }
{ "code": 5002, "msg": "平台 siliconflow 未配置 API Key，请在 backend/.env 中填写 PLATFORM_siliconflow_KEY", "data": null }
```

---

## 12. 变更记录

| 日期 | 变更 |
|---|---|
| 2026-12-03 | 新增在线客服接口、平台列表接口、多平台切换支持 |
| 2026-12-03 | 新建接口文档：健康检查、对话（含 SSE）、评论分析、分析历史、会话管理 |
| 2026-12-05 | 新增抖音商城官方客服流式接口 `/api/ai/mall-service/stream`，支持订单上下文 |
| 2026-12-07 | 补全登录注册、前台内容、后台管理接口与 SQLite 存储说明 |

## 13. 登录与注册

### 13.1 注册

`POST /api/auth/register`

```json
{ "name": "赵雨欣", "email": "user@douyin.local", "password": "Test12345" }
```

响应（201）：

```json
{ "code": 0, "msg": "注册成功", "data": { "token": "xxx.yyy.zzz", "user": { "id": 2, "name": "赵雨欣", "email": "user@douyin.local", "role": "user" } } }
```

校验：昵称 2–30 字符；邮箱格式合法且唯一；密码 8–72 字符。

### 13.2 登录

`POST /api/auth/login`

```json
{ "email": "admin@douyin.local", "password": "Douyin2026!" }
```

响应 `data` 同上；密码错误返回 401 / `code 4011`。

### 13.3 当前用户

`GET /api/auth/me`，请求头 `x-session-token: <token>`

```json
{ "code": 0, "msg": "ok", "data": { "id": 1, "name": "抖音项目管理员", "email": "admin@douyin.local", "role": "admin", "avatar": "images/avatar01.png" } }
```

## 14. 前台内容接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/categories` | 分类列表 |
| GET | `/api/videos?page=1&pageSize=8&categoryId=1` | 作品分页列表 |
| GET | `/api/videos/search?q=日落&page=1&pageSize=8` | 关键词搜索（`q` 必填） |
| GET | `/api/videos/:id` | 作品详情 |

列表响应结构：

```json
{
  "code": 0, "msg": "ok",
  "data": {
    "list": [ { "id": 1, "title": "大连海边日落", "cover": "images/douyin-cover-sunset.png", "author_name": "赵雨欣", "category_name": "旅行风景", "views": 986200, "likes": 36400, "tags": ["大连", "日落"] } ],
    "total": 8, "page": 1, "pageSize": 8
  }
}
```

## 15. 后台管理接口

均需 `x-session-token` 且 `role = admin`；未登录 401，非管理员 403。

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/stats` | 仪表盘统计（总数、分类分布、近 7 天新增） |
| GET | `/api/admin/videos?page=1&pageSize=10&q=日落&status=published` | 作品列表 + 搜索 + 分页 |
| POST | `/api/admin/videos` | 新增作品 |
| PATCH | `/api/admin/videos/:id` | 修改作品 |
| DELETE | `/api/admin/videos/:id` | 删除作品 |
| GET/POST/PATCH/DELETE | `/api/admin/categories`、`/api/admin/categories/:id` | 分类 CRUD |
| GET/POST/PATCH/DELETE | `/api/admin/users`、`/api/admin/users/:id` | 用户 CRUD |

作品新增/修改请求体：

```json
{ "title": "作品标题", "description": "简介", "cover": "images/douyin-cover-sunset.png", "author_name": "作者", "category_id": 1, "views": 0, "likes": 0, "status": "published", "tags": ["日落", "大连"] }
```

## 16. 存储与降级

- `GET /api/health` 的 `data.mode` 取值：`mysql` / `sqlite` / `memory`。
- 优先级：MySQL 8.0（路径 A）→ SQLite（路径 A）→ 内存。
- SQLite 文件默认 `backend/data/douyin.db`；首次启动自动建表并写入 8 张/条级别的种子数据：8 个分类、8 个用户、8 个作品、8 个会话、17 条消息、8 条评论分析。
- 实测：SQLite 模式下登录、作品列表/详情/搜索、后台 CRUD、会话创建均返回 `code=0`，重启后数据保留。

## 17. 变更记录（2026-12-07）

- 服务端口由 `8325` 调整为 `8029`，静态资源根目录改为 `frontend/`。
- 数据表统一为 `zyx_sessions`、`zyx_messages`、`zyx_comment_analyses`、`zyx_categories`、`zyx_app_users`、`zyx_videos`。
- 演示账号：`admin@douyin.local`（管理员）及 7 个普通账号，统一密码 `Douyin2026!`。

## 18. 科技新闻 / 图文列表 / 通用聊天（2026-12-07 补建）

| 方法 | 路径 | 说明 | 请求参数 |
|---|---|---|---|
| GET | `/api/zyx_news` | 科技新闻分页列表 | `?page=1&pageSize=8` |
| GET | `/api/zyx_news/:id` | 新闻详情 | 路径参数 `id` |
| GET | `/api/zyx_gallery` | 图文列表，可按分类筛选 | `?category=旅行` |
| POST | `/api/chat` | 通用聊天（兼容历史文档） | `{"messages":[{"role":"user","content":"你好"}]}` |
| POST | `/api/zyx_ai_chat` | 上述接口的历史别名 | 同上，也兼容 `zyx_messages` |

`GET /api/zyx_news?page=1&pageSize=2` 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "list": [
      { "id": 1, "title": "国产大模型推理成本再降，端侧部署成新焦点", "summary": "多家厂商公布新一代推理方案……", "source": "科技日报", "published_at": "2026-11-24 09:30:00" }
    ],
    "total": 8,
    "page": 1,
    "pageSize": 2
  }
}
```

`GET /api/zyx_gallery?category=旅行` 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": [
    { "id": 1, "title": "海边日落的橘粉色天空", "image": "images/douyin-cover-sunset.png", "category": "旅行", "description": "傍晚沿海边散步拍下的日落机位。", "sort_order": 1 }
  ]
}
```

`POST /api/chat` 请求与响应示例：

```json
{ "messages": [ { "role": "system", "content": "你是一个有用的助手" }, { "role": "user", "content": "你好，请介绍一下你自己" } ], "temperature": 0.7 }
```

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "zyx_reply": "你好，我是……",
    "zyx_raw": { "model": "doubao-seed-2-1-turbo-260628", "usage": null, "mock": false }
  }
}
```

校验规则：`messages` 最多 20 条、单条正文最多 4000 字符、总长度最多 20000 字符；空数组返回 `4001`，超限返回 `4002`，模型调用失败返回 `5002`。密钥只在后端 `.env` 读取，前端不接触。

---

## 社区互动与发布接口（2026-12-10 新增）

前缀：`/api/community`。点赞、收藏、关注、评论、私信、发布等写操作及状态查询均需登录（请求头 `X-Session-Token`），未登录返回 401（`code=4010`）；仅 `GET /uploads` 为公开数据。

- `GET /state?videoId=...&target=...`：返回指定视频的点赞、收藏状态、增量、评论列表及关注状态
- `POST /like`：`{ videoId, liked }`，切换点赞
- `POST /favorite`：`{ videoId, favorited }`，切换收藏
- `POST /follow`：`{ target, following }`，关注或取消关注用户
- `POST /comment`：`{ videoId, content }`，发表评论（最多 300 字）
- `GET /messages?withUser=...`：查询与指定用户的私信历史
- `POST /messages`：`{ to, content }`，发送私信（最多 500 字）
- `POST /upload`：`{ fileName, dataUrl, title }`，以 base64 上传视频，服务端保存到 `frontend/uploads/`，单文件上限 80MB
- `GET /uploads`：查询最近 50 条上传记录

互动与私信数据保存在 `backend/data/zyx_community.json`，重启服务后仍然保留。

---

## 内容搜索与扩展资源接口（2026-12-12 新增）

### 聚合搜索 `GET /api/search`

查询参数：`q`（必填，搜索词）、`type`（可选，`all` / `video` / `user` / `topic` / `music` / `product` / `live`，默认 `all`）、`pageSize`。

`GET /api/search?q=大连&type=all` 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "q": "大连",
    "type": "all",
    "videos": [ { "id": 1, "title": "大连海边日落，像给城市加了一层滤镜", "cover": "images/douyin-cover-sunset.png", "author_name": "赵雨欣", "likes": 36400 } ],
    "users": [],
    "topics": [ { "id": 1, "name": "大连美食", "description": "分享大连本地好吃的店" } ],
    "music": [],
    "products": [ { "id": 8, "title": "大连特产海鲜零食礼包", "price": 89.0, "cover": "images/douyin-cover-dalian-cafe.png", "sales": 18700 } ],
    "lives": [ { "id": 1, "title": "大连海边日落慢直播", "anchor": "海风日记", "cover": "images/douyin-cover-sunset.png", "viewers": 12800 } ]
  }
}
```

### 独立列表接口

- `GET /api/music?pageSize=8&q=周`：音乐列表，按热度倒序，支持 `q` 模糊匹配歌名 / 歌手（拍摄页配乐选择使用）。
- `GET /api/products?pageSize=8&q=耳机`：商品列表，按销量倒序，支持 `q` 模糊匹配标题。
- `GET /api/lives?pageSize=8&q=大连`：直播列表，按观看数倒序，支持 `q` 模糊匹配标题 / 主播。
- `GET /api/users?pageSize=20&q=小`：用户列表，供评论 `@好友` 自动补全与搜索页用户结果。
- `GET /api/videos?location=大连`：作品列表新增 `location` 查询参数，用于首页「同城」流过滤。

### 社区扩展接口（前缀 `/api/community`）

- `GET /following`：返回当前登录用户已关注的用户名列表，用于「关注」流过滤（需登录）。
- `POST /forward`：请求体 `{ "videoId": "1" }`，转发作品，返回转发后计数。

统一响应格式 `{ code, msg, data }`，`code = 0` 表示成功。

---

## 12. 抖音功能补全扩展接口（2026-12-12）

本轮在原有接口基础上补齐「观看体验 / 电商直播 / 创作与消息」三大板块，共新增 5 个路由文件、40+ 个接口。所有扩展接口遵循以下约定：

- 统一响应 `{ code, msg, data }`，`code = 0` 表示成功；分页列表返回 `{ list, total, page, pageSize }`。
- **必须登录**：个人数据与个人操作接口要求请求头携带 `X-Session-Token`，未登录或令牌失效返回 401（`code=4010`），不再回退演示账号；公开浏览类接口（列表、详情、搜索、商品、团购、合集、模板、直播间信息等）无需登录。
- 数据表前缀统一 `zyx_`，建表语句见 `zyx_database.md` 第 11 节。
- 路由挂载：`routes/watch.js`、`routes/shop.js` → `/api`；`routes/live.js` → `/api/live`；`routes/creator.js` → `/api/creator`；`routes/me.js` → `/api/me`（路由文件只保留路由定义，处理函数位于 `controllers/`，数据访问位于 `models/`，鉴权工具位于 `utils/`）。

### 12.1 观看体验（routes/watch.js）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/watchlater` | 稍后再看列表（带播放进度、时长、作者） |
| POST | `/api/watchlater` | 加入稍后再看，请求体 `{ videoId, progress }`，重复加入走更新 |
| DELETE | `/api/watchlater/:videoId` | 移除单条 |
| DELETE | `/api/watchlater` | 清空稍后再看 |
| GET | `/api/favorites/folders` | 收藏夹列表（含 `item_count`、`is_default`） |
| POST | `/api/favorites/folders` | 新建收藏夹，请求体 `{ name, description }` |
| PATCH | `/api/favorites/folders/:id` | 重命名 / 改简介 / 改封面 |
| DELETE | `/api/favorites/folders/:id` | 删除收藏夹（默认收藏夹拒绝删除） |
| GET | `/api/favorites/folders/:id/videos` | 该分组下的作品列表 |
| POST | `/api/favorites/items` | 作品加入分组，请求体 `{ folderId, videoId }` |
| DELETE | `/api/favorites/folders/:folderId/items/:videoId` | 从分组移除作品 |
| GET | `/api/playback/:videoId` | 读取播放设置（倍速、清晰度、静音、上次位置） |
| PUT | `/api/playback/:videoId` | 保存播放设置，请求体 `{ speed, quality, muted, position }`，返回可选清晰度 `qualities` |
| GET | `/api/cast/devices` | 可投屏设备列表（模拟局域网设备） |
| GET | `/api/cast/logs` | 投屏历史 |
| POST | `/api/cast/logs` | 记录一次投屏，请求体 `{ videoId, deviceName, deviceType, status }` |
| GET | `/api/collections?q=` | 合集列表，支持标题模糊搜索 |
| GET | `/api/collections/:id` | 合集详情 + 合集内作品（按 `sort_order`） |

投屏 / 清晰度说明：本项目仅一份 MP4 源文件，清晰度切换记录的是**用户偏好**（写入 `zyx_playback_settings`），不改变实际码率；投屏为**演示实现**，只记录设备与状态，不真正推流。答辩口径按此说明即可。

### 12.2 电商与直播（routes/shop.js、routes/live.js）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/products/:id` | 商品详情（含评分均值、评价数、评价列表） |
| POST | `/api/products/:id/reviews` | 提交商品评价，请求体 `{ rating, content }`，正文 ≥ 2 字 |
| GET | `/api/cart` | 购物车列表（含小计、合计、勾选状态） |
| POST | `/api/cart` | 加入购物车，请求体 `{ productId, quantity }`，同商品累加 |
| PATCH | `/api/cart/:id` | 改数量 / 勾选，请求体 `{ quantity, selected }` |
| PATCH | `/api/cart/select-all` | 全选 / 全不选，请求体 `{ selected }` |
| DELETE | `/api/cart/:id` | 删除购物车条目 |
| GET | `/api/orders?status=` | 订单列表，`status` 支持 `pending/shipped/done/refund` 与 `all` |
| POST | `/api/orders` | 下单，请求体 `{ items:[{productId,quantity}], receiverName, receiverPhone, address, remark, payMethod }`，会扣减库存并写订单明细快照 |
| GET | `/api/orders/:id` | 订单详情（含明细） |
| POST | `/api/orders/:id/:action` | 订单流转：`pay` 支付、`cancel` 取消、`ship` 发货、`receive` 收货、`refund` 申请退款、`agreeRefund` 同意退款（非法流转返回 4001） |
| GET | `/api/groupbuy?q=&category=` | 本地团购列表（按距离 / 已售排序） |
| GET | `/api/groupbuy/:id` | 团购详情 |
| POST | `/api/groupbuy/:id/orders` | 购买团购，请求体 `{ quantity }`，生成核销码 |
| GET | `/api/groupbuy-orders` | 我的团购订单 |
| GET | `/api/live/gifts` | 礼物列表（名称、图标、单价） |
| GET | `/api/live/rooms/:id` | 直播间信息（主播、在线人数、点赞数、商品） |
| GET | `/api/live/rooms/:id/messages` | 弹幕列表（聊天 / 进场 / 点赞） |
| POST | `/api/live/rooms/:id/messages` | 发送弹幕，请求体 `{ content }` |
| POST | `/api/live/rooms/:id/gifts` | 送礼物，请求体 `{ giftId, count }`，校验钱包余额并写 `zyx_wallet_logs` 流水 |

### 12.3 创作工具（routes/creator.js）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/creator/subtitles/:videoId` | 读取视频字幕（语言、分段 JSON、来源、状态） |
| POST | `/api/creator/subtitles/:videoId` | 保存字幕，请求体 `{ language, segments }`，覆盖同语言旧记录 |
| GET | `/api/creator/templates?q=&category=` | 跟拍模板列表 |
| POST | `/api/creator/templates/:id/use` | 使用模板：使用数 +1，返回模板信息供跳转拍摄 |
| GET | `/api/creator/works-stats` | 作品数据看板：总播放 / 点赞 / 评论 / 转发、近 7 天趋势、单作品明细（数据来自 `zyx_work_metrics`） |

### 12.4 消息、群聊、设置与钱包（routes/me.js）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/me/notifications?type=` | 互动消息，`type` 支持 `like/comment/follow/all` |
| PATCH | `/api/me/notifications/:id/read` | 单条已读 |
| PATCH | `/api/me/notifications/read-all` | 全部已读，返回本次更新条数 |
| GET | `/api/me/groups` | 我的群聊列表（含最后一条消息、未读数） |
| GET | `/api/me/groups/:id` | 群聊详情 + 最近 50 条消息 |
| POST | `/api/me/groups/:id/messages` | 发送群消息，请求体 `{ content }` |
| GET | `/api/me/settings` | 读取设置（青少年模式、私密账号、允许下载、三类通知、深色模式、语言） |
| PATCH | `/api/me/settings` | 保存设置（只更新传入字段） |
| GET | `/api/me/wallet` | 钱包概览：余额、抖币、累计收入 / 支出、最近流水 |
| POST | `/api/me/wallet/recharge` | 充值，请求体 `{ amount }`（0.01–10000） |
| POST | `/api/me/wallet/withdraw` | 提现，请求体 `{ amount }`，余额不足返回 4001 |

### 12.5 扩展接口自测结果（2026-12-12 23:00）

服务运行在 `mode = mysql`、`mock = false`，逐条调用验证：22 个 GET + 20 个写操作全部返回 `code = 0`，返回结构、分页字段、订单状态流转、钱包扣款与流水写入均符合预期。

---

## 13. 个人资料与账号安全（2026-12-13 新增）

以下接口均要求登录，使用请求头 `X-Session-Token`。

### 13.1 读取当前用户资料

`GET /api/auth/me`

响应：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": 1,
    "name": "赵雨欣",
    "email": "admin@douyin.local",
    "role": "admin",
    "avatar": "images/avatar01.png",
    "bio": "记录生活，也记录成长",
    "cover": "images/zyx_me_cover.png",
    "douyin_id": "admin",
    "gender": "female",
    "birthday": "2006-01-19",
    "location": "中国·辽宁·大连",
    "phone": "13800001234"
  }
}
```

### 13.2 更新个人资料

`PATCH /api/auth/me`

请求（字段均可选，只更新传入项）：

```json
{
  "name": "赵雨欣",
  "bio": "记录生活，也记录成长",
  "gender": "female",
  "birthday": "2006-01-19",
  "location": "中国·辽宁·大连",
  "douyin_id": "zhaoyuxin",
  "phone": "13800001234"
}
```

- `name` 2–30 字；`bio` ≤120 字；`gender` 取 `male/female/secret/''`；`birthday` 为 `YYYY-MM-DD`；`douyin_id` 为 2–30 位字母、数字、下划线或点；`phone` 为 11 位手机号；`avatar`/`cover` 必须是 `images/` 下的本地图片。
- 响应 `data.user` 为更新后的完整资料。

### 13.3 上传头像 / 封面

`POST /api/auth/upload`

请求：

```json
{
  "type": "avatar",
  "dataUrl": "data:image/png;base64,iVBORw0KGgo..."
}
```

- `type` 取 `avatar` 或 `cover`；支持 PNG / JPG / WebP，单张 ≤5MB。
- 文件保存到 `frontend/uploads/`，返回 `{ url, user }`，并同步更新用户头像/封面字段。

响应示例：

```json
{
  "code": 0,
  "msg": "头像已更新",
  "data": {
    "url": "/uploads/zyx_avatar_1_1797167414077.png",
    "user": { "id": 1, "avatar": "/uploads/zyx_avatar_1_1797167414077.png" }
  }
}
```

### 13.4 修改密码

`PATCH /api/auth/password`

请求：

```json
{ "currentPassword": "Douyin2026!", "newPassword": "NewPass2026!" }
```

- 新密码须为 8–72 位，且不能与当前密码相同。
- 当前密码错误返回 `401 / 4011`；成功后密码以 scrypt 哈希写入 `zyx_app_users.password_hash`。

### 13.5 设置扩展字段

`GET /api/me/settings` 与 `PATCH /api/me/settings` 在原有字段基础上新增：

| 字段 | 类型 | 说明 |
|---|---|---|
| `font_size` | string | `standard / large / xlarge` |
| `screen_time_limit` | number | 每日使用时长限制（分钟），`0` 表示不限制 |
| `bind_wechat` | boolean | 是否绑定微信 |
| `bind_qq` | boolean | 是否绑定 QQ |
| `bind_weibo` | boolean | 是否绑定微博 |

### 13.6 后台封面上传（2026-12-14 新增）

`POST /api/admin/upload`

| 项目 | 内容 |
|---|---|
| 方法 | POST |
| 鉴权 | 需管理员令牌 `X-Session-Token`；未登录 401，非管理员 403 |
| 请求类型 | `application/json` |
| 请求示例 | `{ "dataUrl": "data:image/png;base64,iVBORw0KGgo...", "fileName": "cover.png" }` |
| 成功响应 | `201` ```{"code":0,"msg":"封面上传成功","data":{"url":"images/zyx_cover_1750000000000_ab12c.png","size":70912}}``` |
| 失败响应 | `400 / 4001` 图片格式或大小不符；`500 / 5000` 写入磁盘失败 |

说明：

- 仅接受 `data:image/(png|jpeg|webp);base64,` 开头的图片，解码后不得超过 5MB（服务端二次校验）。
- 文件名由服务端生成，格式 `zyx_cover_<时间戳>_<5位随机>.<png|jpg|webp>`，写入 `frontend/images/` 目录。
- 返回的 `url` 形如 `images/zyx_cover_xxx.png`，可直接作为 `POST /api/admin/videos` 或 `PATCH /api/admin/videos/:id` 的 `cover` 字段值（满足 `images/` 本地图片校验）。
- 前端调用点：`frontend/js/zyx_admin.js` 的 `bindMediaPicker()`，后台「作品管理 → 新增/编辑作品 → 封面图片」直接选本机图片。

修改时间：2026-12-14

### 13.7 视频上传与作品视频字段（2026-12-14 补充）

同一个上传接口 `POST /api/admin/upload` 现同时接收图片与视频，按 `data:` 前缀自动分流：

| 类型 | 接受格式 | 大小上限 | 落盘目录 | 文件名规则 | 返回 url 示例 |
|---|---|---|---|---|---|
| 图片 | png / jpg / webp | 5MB | `frontend/images/` | `zyx_cover_<时间戳>_<随机>.扩展名` | `images/zyx_cover_1750000000000_ab12c.png` |
| 视频 | mp4 / webm / mov | 60MB | `frontend/videos/` | `zyx_video_<时间戳>_<随机>.扩展名` | `videos/zyx_video_1750000000000_k9d2x.mp4` |

响应新增 `kind` 字段（`image` / `video`）：

```json
{"code":0,"msg":"视频上传成功","data":{"url":"videos/zyx_video_1750000000000_k9d2x.mp4","size":1048576,"kind":"video"}}
```

作品接口同步支持视频与城市字段：

| 接口 | 新增/开放字段 | 校验规则 |
|---|---|---|
| `POST /api/admin/videos` | `video_url`、`location` | `video_url` 必须匹配 `videos/<文件名>.(mp4|webm|mov)` 且不含 `..`，否则 `400/4001`；`location` 最长 80 字符 |
| `PATCH /api/admin/videos/:id` | `video_url`、`location` 加入可更新白名单 | 同上 |

说明：`zyx_videos.video_url` 为空时，服务启动会由回填逻辑自动补成演示视频，因此后台新增作品务必在「视频文件」里选择真实视频，否则前端播放的是演示片。

修改时间：2026-12-14

### 13.8 图文作品（2026-12-14 新增）

`zyx_videos` 新增两列（服务启动时由 `ensureVideoColumns()` 自动补齐）：

| 字段 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `post_type` | `VARCHAR(10)` | `video` | `video` 视频作品 / `image` 图文作品 |
| `images` | `VARCHAR(2000)` | `''` | 图片路径数组的 JSON 字符串，如 `["images/a.png","images/b.png"]` |

`POST /api/admin/videos` 与 `PATCH /api/admin/videos/:id` 支持并校验：

```json
{
  "post_type": "image",
  "images": ["images/zyx_cover_1750000000000_ab12c.png"],
  "cover": "images/zyx_cover_1750000000000_ab12c.png"
}
```

| 校验项 | 规则 | 失败返回 |
|---|---|---|
| `post_type` | 只能为 `video` 或 `image` | `400 / 4001` |
| `images` | 必须为 1–9 个 `images/` 本地图片路径，不含 `..` | `400 / 4001` |
| 新建图文 | `images` 缺省时前端自动用 `cover` 兜底为单图 | — |

`GET /api/videos`、`GET /api/videos/:id` 返回的每条作品都带 `post_type` 与 `images` 字段，前端 `zyx_feed.js` 据此把图文作品渲染成 `.zyx_feed_post--image` 图片条（支持左右滑动），视频作品仍走 `<video>`。

修改时间：2026-12-14

