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

- `GET /api/health` 的 `data.mode` 取值：`supabase` / `mysql` / `sqlite` / `memory`。
- 优先级：Supabase（路径 B）→ MySQL 8.0（路径 A）→ SQLite（路径 A）→ 内存。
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
