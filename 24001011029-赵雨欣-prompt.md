<!--
姓名：赵雨欣 | 学号：24001011029 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
-->

# AI 开发指令记录（zhaoyuxin_prompt.md）

- 项目：抖音 App 界面复刻 + LLM 应用（高级网页设计 I 三级项目）
- 作者：24001011029 赵雨欣
- 格式：`时间 | 提示词全文 | 大模型名称`

> 说明：本文件按实验要求记录每次向 AI 发出开发指令的完整提示词，用于复盘提示词工程效果。

| 时间 | 提示词全文 | 大模型名称 |
|---|---|---|
| 2026-12-03 14:05 | 了解实验指导书 `LLM应用设计-实验指导书.docx`，梳理实验目的、任务、环境、过程、交付物与考核标准。 | DeepSeek-V4.1-Flash |
| 2026-12-03 14:18 | 帮我实现抖音主题的内容（在 24001011029-赵雨欣 三级项目基础上，按实验指导书实现 LLM 应用）。 | DeepSeek-V4.1-Flash |
| 2026-12-03 14:20 | 选题方向：Harness + 智能聊天；代码位置：改造 24001011029-赵雨欣/。要求：AI 创作助手多轮对话页 + 评论情感分析结构化输出，后端用 Express 代理并保存 API Key，MySQL 持久化会话与分析记录。 | DeepSeek-V4.1-Flash |
| 2026-12-03 14:32 | 补充要求：结构化输出必须先定义 JSON 结构、写少样本提示词，后端做解析与字段类型校验，失败重试，低置信度标记人工复核；前端所有请求响应打印到控制台；新页面在首页加入口。 | DeepSeek-V4.1-Flash |
| 2026-12-03 15:30 | 接入火山引擎方舟 API，模型 doubao-seed-2-1-turbo-260628，测试真实调用。 | DeepSeek-V4.1-Flash |
| 2026-12-03 16:00 | 按课堂讲义新增功能：①中华美食街在线客服页面；②多平台热切换（火山引擎/硅基流动/七牛云）；③平台列表接口。 | DeepSeek-V4.1-Flash |
| 2026-12-03 16:20 | 按 Supabase 讲义改造项目：新增 Supabase REST API 封装，db.js 支持三级降级（Supabase→MySQL→内存），新增前端直接调 Supabase 的演示页面。 | DeepSeek-V4.1-Flash |
| 2026-12-05 14:20 | 帮我实现（附抖音 App 三张截图）：①观看历史页——返回/标题/搜索/清空、用户·视频·影视综·直播 tabs、未看完/已看完筛选、三列封面点赞栅格；②抖音客服中心页——渐变头部+吉祥物、10 个功能宫格、订单横向卡片、常见问题 chips 与编号列表、底部发起新服务；③「我」页侧边抽屉——设置/扫一扫、四组菜单、更多功能，点遮罩关闭。沿用 zyx_ 前缀与纯 HTML/CSS，新页面从「我」页与更多页可达。 | DeepSeek-V4.1-Flash |
| 2026-12-05 14:30 | 帮我实现（附抖音 App 五张截图）：①选择订单页——返回/标题、商品关键词搜索、待收货与交易关闭订单卡片（商品图、¥28.80、x1、极速退款成功）、底部“没有想要咨询的订单”；②抖音商城官方客服聊天页——粉紫头部、智能客服提示、4 条推荐问题、用户/客服气泡、咨询的订单卡片、物流回复、输入中状态、底部发送订单/领券中心/国家补贴与输入条；③编辑资料页——封面+更换封面、圆形头像+更换头像、资料完成度 100%、名字/简介/性别/生日/所在地/抖音号列表与简介提示气泡。新页面与既有客服中心、我页互相打通。 | DeepSeek-V4.1-Flash |
| 2026-12-05 14:40 | 根据《LLM应用设计-实验指导书》实现抖音功能：把抖音商城官方客服页接入 Express 中间层与大模型 SSE 流式接口；新增 MALL_SERVICE_SYSTEM 人设与订单上下文（白名单字段截断）；复用会话表持久化多轮消息；前端支持推荐问题点击、Enter 发送、已读/输入中状态、Markdown 渲染、模拟模式与后端离线提示；同步接口文档与 README。 | DeepSeek-V4.1-Flash |
| 2026-12-05 15:10 | 帮我实现（附抖音 App 两张截图）：①作者助手页——返回/双标签切换/新建与更多、能力说明横幅、用户与助手气泡（账号现状与新手变现路径）、底部发布预检/找灵感/分析作品/趋势洞察、圆形加号输入条与「内容由 AI 生成」；②创作者中心页——返回/双标签/设置、头像+☀0119、创作阶段卡片（发布首个原创作品 0/1）、数据分析三列、五个彩色快捷入口、创作灵感 tabs 与话题列表（高热标签、收藏、去发布）、悬浮作者助手入口。两页互相跳转，并从更多页与「我」页抽屉进入。 | DeepSeek-V4.1-Flash |
| 2026-12-07 13:40 | 重新通读《高级网页设计 I 三级项目实验指导书》、项目报告模板、README、AGENTS、接口文档与数据库文档，提取评分项、交付物要求和当前项目差距。 | DeepSeek-V4.1-Flash |
| 2026-12-07 15:05 | 提示词记录统一改为写入 zyx_prompt.md；补全未完成功能与文档，保证项目可运行、交付物命名规范。 | DeepSeek-V4.1-Flash |
| 2026-12-07 15:40 | 实现所有没完成的功能；项目为全栈，后端路径 A（Node.js + MySQL/SQLite）或 B（Supabase）均可。要求补全后端数据层、接口、页面交互与文档。 | DeepSeek-V4.1-Flash |
| 2026-12-07 16:10 | 使用 Node 24 内置 SQLite 落地路径 A 真实数据库，保持 Supabase/MySQL/SQLite/内存四级降级，并补全报告、交付物命名与 Git 提交。 | DeepSeek-V4.1-Flash |
| 2026-12-07 17:20 | 按 AGENTS 模板完整重构：前端页面与 css/js/images 迁入 frontend/ 并由 express.static 托管；后端端口固定 8029；数据库表统一 zyx_ 前缀且每表至少 8 条测试数据；提示词记录文件改名 zhaoyuxin_prompt.md；所有 HTML/CSS/JS/后端源文件补充姓名、学号、时间、大模型头部注释。 | DeepSeek-V4.1-Flash |
| 2026-12-07 18:10 | 补建历史文档中的数据库与接口：新增 zyx_news、zyx_gallery 两张表（各 8 条测试数据），实现 /api/zyx_news、/api/zyx_news/:id、/api/zyx_gallery、/api/chat、/api/zyx_ai_chat，并同步接口文档、数据库文档、README 与报告。 | DeepSeek-V4.1-Flash |
| 2026-12-07 18:35 | 按建议创建 zyx_portal.html 导航门户：canvas 粒子背景动画、姓名学号、项目名称与类别（自选、模仿）、全部 25 个页面超链接，并在 index.html 页脚追加导航门户入口。 | DeepSeek-V4.1-Flash |
| 2026-12-07 18:45 | 在当前项目根目录创建 AGENTS.md，写入项目结构与技术栈、命名与注释、记录文件、前端约定四组规则（frontend/、backend/ 8029 端口、zyx_ 前缀、每表至少 8 条测试数据、记录文件与统一响应格式）。 | DeepSeek-V4.1-Flash |

## 提示词优化说明

对比实验建议：

1. 同一问题分别使用「无角色设定」「仅角色设定」「角色 + 约束 + 输出格式」「角色 + 约束 + 输出格式 + 少样本」四版 system prompt，记录输出稳定性差异；
2. 结构化输出分别测试「不加 JSON 约束」「加 JSON 结构」「加 JSON 结构 + 少样本 + temperature=0.2」，统计 10 条评论中一次通过校验的比例；
3. 结论写入此处（不少于 100 字），并附终端截图。

本次实际优化结论：

- 只给角色（“你是抖音创作助手”）时，模型容易输出寒暄和发散内容，标题数量、字数都不稳定；在 `prompts.js` 中加入“输出 3 条、每条不超过 20 字、使用 Markdown 列表”的格式约束后，回复结构基本固定，前端 Markdown 渲染不再出现整段纯文本。
- 评论分析最初直接在提示词里描述“输出情感、维度、摘要”，模型偶尔返回解释性文字或字段缺失。改为在 `harness.js` 中定义固定 JSON 结构、字段类型与取值范围，并配合少样本和较低 temperature 后，解析失败次数明显下降；仍失败的请求会进入最多 3 次重试，最终失败则返回兜底结果并标记 `need_review`，保证页面不会因单条脏数据中断。
- 多轮对话加入“按字符预算裁剪上下文、早期消息压缩为摘要”的策略后，长会话仍能保留开头设定，同时避免请求体无限增长；流式输出配合 60ms 节流渲染，打字观感更平滑。

## 历史记录（2026-11-19 ~ 2026-11-23，Tencent Hunyuan Hy）

> 以下为项目早期开发阶段的完整指令归档，按时间顺序排列；提示词中的密钥、密码已省略，明文仅保存在 `backend/.env`。

| 时间 | 提示词全文 | 大模型名称 |
|---|---|---|
| 2026-11-19 13:47 | 请初始化本项目：1、git init + .gitignore（排除 node_modules、.env）+ 首次提交；2、按 AGENTS.md 规则创建前后端目录骨架、安装依赖；3、创建前端首页 index.html，包括姓名赵雨欣、学号24001011029、项目名称、项目类别（自选、模仿），所有完成的 html 页面的超链接，有 canvas 背景动画，主体是页面链接导航，页面美观；4、创建 README.md，在根目录下，包括学号、姓名。 | Tencent Hunyuan Hy |
| 2026-11-19 13:54 | 在当前项目根目录创建 AGENTS.md，写入项目结构与技术栈（frontend/ 与 backend/、原生 HTML/CSS/JS、Express、8029、cors、express.static、MySQL 凭据写入 .env、每表至少 8 条测试数据）、命名与注释（zyx_ 前缀、文件头注释）、记录文件（zhaoyuxin_prompt.md、zyx_interface.md、zyx_database.md、统一 JSON 响应）、前端约定（控制台输出、新页面在 index.html 加入口）。 | Tencent Hunyuan Hy |
| 2026-11-19 13:55 | 创建运行后台的 bat 文件，在根目录下。 | Tencent Hunyuan Hy |
| 2026-11-19 13:58 | 创建 database.html 页面，输入用户名、密码，连接 MySQL，成功和错误都有提示，默认用户名 root，密码【已省略，见 backend/.env】。 | Tencent Hunyuan Hy |
| 2026-11-19 14:00 | 完成科技新闻列表页面，新闻的数据存在数据库表里。网页显示后端接口链接和数据内容。 | Tencent Hunyuan Hy |
| 2026-11-19 14:03 | 完成图文列表，图片可以使用网络图片或创建图片，创建一个新的表，网页显示后端接口链接和数据内容。 | Tencent Hunyuan Hy |
| 2026-11-19 14:10 | 你帮我替换成真实的图文列表的图片。 | Tencent Hunyuan Hy |
| 2026-11-19 14:20 | 把这个格式加进去（附图：带分类筛选胶囊、图片标题浮层、接口 /api/zyx_gallery 的图文列表样式）。 | Tencent Hunyuan Hy |
| 2026-11-23 13:58 | 使用硅基流动 API key 创建基本 AI 应用：AI 聊天。Api-key：【已省略，见 backend/.env】 | Tencent Hunyuan Hy |
| 2026-11-23 14:02 | curl --request POST --url https://api.siliconflow.cn/v1/chat/completions -H "Content-Type: application/json" -H "Authorization: Bearer 【已省略，见 backend/.env】" -d "{\"model\":\"deepseek-ai/DeepSeek-V4-Flash\",\"messages\":[{\"role\":\"system\",\"content\":\"你是一个有用的助手\"},{\"role\":\"user\",\"content\":\"你好，请介绍一下你自己\"}]}" | Tencent Hunyuan Hy |
| 2026-11-23 14:14 | 把 Key 写进后端 .env：SILICONFLOW_API_KEY=【已省略，见 backend/.env】；SILICONFLOW_BASE_URL=https://api.siliconflow.cn/v1；SILICONFLOW_MODEL=deepseek-ai/DeepSeek-V4-Flash。Key 不要加引号、不要有空格。 | Tencent Hunyuan Hy |
| 2026-11-23 14:20 | 让 Trae 写后端接口 /api/chat（收前端 messages 数组 → 带 Key 转发给硅基流动 → 把模型回答返回前端）；写聊天页面（输入框 + 发送按钮 + 消息区，等待期间显示“正在思考…”）；多轮对话维护 messages 数组，每轮把用户消息和 AI 回复 push 进去并全量发送；测试“你好”和“我刚才问了什么”，把提示词与问题记录到 wangyao_prompt.md；temperature 0.7 适合聊天、0.2 适合查资料，max_tokens 限制回答长度。 | Tencent Hunyuan Hy |
| 2026-11-23 14:33 | 补充完整需求：①接口 /api/chat 做三件事——收 messages 数组、带上 Key 转发硅基流动、把模型回答原样返回前端；②聊天页面包含输入框、发送按钮、消息区，发送后先显示用户消息，再追加 AI 回答，等待期间显示“正在思考…”；③多轮对话由前端维护 messages 数组，每轮把用户消息与 AI 回复 push 进去并全量发送；④测试时先问“你好”，再问“我刚才问了什么”，能答上来说明多轮对话通了，并把提示词和问题记录到 wangyao_prompt.md；⑤参数：temperature 越高回答越发散（0.7 聊天，0.2 查资料），max_tokens 限制回答长度，太小会出现“话说到一半断了”。 | Tencent Hunyuan Hy |
| 2026-11-23 14:36 | 使用七牛的 API key 完成在线客服页面：Model ID：qiniu/conatus-free；Api-key：【已省略，见 backend/.env】；OpenAI BaseURL：https://api.qnaigc.com/v1。 | Tencent Hunyuan Hy |
| 2026-11-23 14:43 | 在课程实践里面加一个 LLM 实践操作痕迹展示：1、页面支持在“硅基流动 / 七牛”之间切换实现 AI 客服（后端读取配置即可，前端加一个下拉框），并现场演示切换后照常对话；2、完成知识库实现（自己上传文件、验证知识库功能）；3、图像识别（上传图片，测试图片识别功能）；4、语音识别（测试语音识别功能）。 | Tencent Hunyuan Hy |

### 早期开发遇到的问题与处理

1. 已有接口是 `/api/zyx_ai_chat`、字段是 `zyx_messages`，与需求的 `/api/chat`、`messages` 不一致；处理：新增 `/api/chat` 与对应控制器，保留旧接口兼容已有页面。
2. 项目规范要求统一 JSON 响应，而需求写“原样返回”；处理：`data.zyx_reply` 保留模型回答原文，同时附 `data.zyx_raw` 保存上游原始响应。
3. PowerShell 直接发送中文 JSON 时未指定 UTF-8 字节会导致模型收到乱码；处理：测试时用 `UTF8.GetBytes` 发送请求体，浏览器 `fetch` 默认 UTF-8 无此问题。
4. 服务重启时旧进程短暂占用 8029 端口，导致新进程未监听；处理：重启后确认端口处于 LISTENING 再测试。
5. 模型不记事，多轮依赖前端维护 `messages` 数组并每轮全量发送；后端只保留最近 20 条并自动补充 system 提示。
