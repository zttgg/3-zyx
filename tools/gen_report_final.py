# -*- coding: utf-8 -*-
"""
姓名：赵雨欣 | 学号：24001011029 |
时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
"""
"""
gen_report_final.py —— 按《高级网页设计I 三级项目报告2026》模板生成项目报告
输出：项目根目录 24001011029-赵雨欣-项目报告.docx
"""
import os
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_ALIGN_VERTICAL
from docx.enum.section import WD_SECTION
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.path.join(ROOT, 'screenshots')
OUT = os.path.join(ROOT, '24001011029-赵雨欣-项目报告.docx')

doc = Document()

# ---------- 页面设置 ----------
for section in doc.sections:
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(2.54)
    section.bottom_margin = Cm(2.54)
    section.left_margin = Cm(3.17)
    section.right_margin = Cm(3.17)

# ---------- 全局样式 ----------
normal = doc.styles['Normal']
normal.font.name = 'Times New Roman'
normal.font.size = Pt(10.5)
normal.font.color.rgb = RGBColor(0, 0, 0)
normal._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
normal.paragraph_format.line_spacing = 1.5
normal.paragraph_format.space_after = Pt(0)

h1 = doc.styles['Heading 1']
h1.font.name = 'Times New Roman'
h1.font.size = Pt(12)
h1.font.bold = True
h1.font.color.rgb = RGBColor(0, 0, 0)
h1._element.rPr.rFonts.set(qn('w:eastAsia'), '华文仿宋')
h1.paragraph_format.space_before = Pt(14)
h1.paragraph_format.space_after = Pt(6)
h1.paragraph_format.first_line_indent = Pt(0)

# ---------- 工具函数 ----------
def zyx_font(run, east='宋体', latin='Times New Roman', size=10.5, bold=None, color=None):
    run.font.name = latin
    run._element.rPr.rFonts.set(qn('w:eastAsia'), east)
    run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if color is not None:
        run.font.color.rgb = color
    return run

def zyx_body(text, indent=True, size=10.5, bold=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY,
             before=0, after=3, line=1.5):
    p = doc.add_paragraph()
    p.alignment = align
    pf = p.paragraph_format
    pf.first_line_indent = Pt(21) if indent else Pt(0)
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.line_spacing = line
    zyx_font(p.add_run(text), size=size, bold=bold)
    return p

def zyx_heading(text, level=1):
    if level == 1:
        p = doc.add_paragraph(style='Heading 1')
        p.paragraph_format.first_line_indent = Pt(0)
        zyx_font(p.add_run(text), east='华文仿宋', size=12, bold=True)
    elif level == 2:
        p = doc.add_paragraph()
        p.paragraph_format.first_line_indent = Pt(0)
        p.paragraph_format.space_before = Pt(10)
        p.paragraph_format.space_after = Pt(4)
        zyx_font(p.add_run(text), east='黑体', size=11, bold=True)
    else:
        p = doc.add_paragraph()
        p.paragraph_format.first_line_indent = Pt(0)
        p.paragraph_format.space_before = Pt(6)
        p.paragraph_format.space_after = Pt(2)
        zyx_font(p.add_run(text), east='黑体', size=10.5, bold=True)
    p.paragraph_format.keep_with_next = True
    return p

def zyx_bullet(text, level=0):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf = p.paragraph_format
    pf.left_indent = Pt(21 + 18 * level)
    pf.first_line_indent = Pt(-12)
    pf.space_after = Pt(2)
    pf.line_spacing = 1.5
    zyx_font(p.add_run(('• ' if level == 0 else '– ') + text), size=10.5)
    return p

def zyx_caption(text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.line_spacing = 1.0
    zyx_font(p.add_run(text), size=9, color=RGBColor(0x59, 0x59, 0x59))
    return p

def zyx_image(path, width_cm, caption=None):
    if not os.path.exists(path):
        print('[missing image]', path)
        zyx_body('（缺少图片：' + os.path.basename(path) + '）', indent=False)
        return
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.0
    p.add_run().add_picture(path, width=Cm(width_cm))
    p.paragraph_format.keep_with_next = True
    if caption:
        zyx_caption(caption)

def zyx_shade(cell, color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), color)
    tcPr.append(shd)


def zyx_row_cant_split(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement('w:cantSplit')
    trPr.append(el)

def zyx_repeat_header(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement('w:tblHeader')
    el.set(qn('w:val'), 'true')
    trPr.append(el)

def zyx_keep_with_next(paragraph):
    paragraph.paragraph_format.keep_with_next = True

def zyx_cell_text(cell, text, size=9, bold=False, align=WD_ALIGN_PARAGRAPH.LEFT, east='宋体'):
    cell.text = ''
    p = cell.paragraphs[0]
    p.alignment = align
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.line_spacing = 1.15
    zyx_font(p.add_run(str(text)), east=east, size=size, bold=bold)

def zyx_table(headers, rows, widths=None, font_size=9, header_bg='F2F2F2', align=None):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = 'Table Grid'
    t.alignment = 1
    t.autofit = False
    for i, h in enumerate(headers):
        c = t.rows[0].cells[i]
        zyx_cell_text(c, h, size=font_size, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER)
        zyx_shade(c, header_bg)
        c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        if widths:
            c.width = Cm(widths[i])
    zyx_repeat_header(t.rows[0])
    zyx_row_cant_split(t.rows[0])
    for row in rows:
        cells = t.add_row().cells
        for i, val in enumerate(row):
            a = WD_ALIGN_PARAGRAPH.LEFT
            if align and align[i] == 'c':
                a = WD_ALIGN_PARAGRAPH.CENTER
            zyx_cell_text(cells[i], val, size=font_size, align=a)
            cells[i].vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            if widths:
                cells[i].width = Cm(widths[i])
        zyx_row_cant_split(t.rows[-1])
    # 表头不单独落在页尾；最后一行与表题保持在一起
    for c in t.rows[0].cells:
        for para in c.paragraphs:
            para.paragraph_format.keep_with_next = True
    for c in t.rows[-1].cells:
        for para in c.paragraphs:
            para.paragraph_format.keep_with_next = True
    return t

def zyx_code(text, size=8):
    t = doc.add_table(rows=1, cols=1)
    t.style = 'Table Grid'
    t.autofit = False
    cell = t.cell(0, 0)
    cell.width = Cm(14.6)
    zyx_shade(cell, 'F6F8FA')
    cell.text = ''
    p = cell.paragraphs[0]
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1.0
    zyx_row_cant_split(t.rows[0])
    p.paragraph_format.keep_with_next = True
    for i, line in enumerate(text.split('\n')):
        run = p.add_run(line + ('\n' if i < len(text.split('\n')) - 1 else ''))
        zyx_font(run, east='宋体', latin='Consolas', size=size)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)

def zyx_page_break():
    doc.add_page_break()

def zyx_page_number(paragraph):
    run = paragraph.add_run()
    f1 = OxmlElement('w:fldChar'); f1.set(qn('w:fldCharType'), 'begin')
    it = OxmlElement('w:instrText'); it.set(qn('xml:space'), 'preserve'); it.text = 'PAGE'
    f2 = OxmlElement('w:fldChar'); f2.set(qn('w:fldCharType'), 'end')
    run._r.append(f1); run._r.append(it); run._r.append(f2)
    zyx_font(run, size=9, color=RGBColor(0x66, 0x66, 0x66))

# ---------- 页脚 ----------
footer = doc.sections[0].footer
fp = footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
zyx_font(fp.add_run('24001011029 赵雨欣 · 《高级网页设计I》三级项目报告 · 第 '), size=9, color=RGBColor(0x66,0x66,0x66))
zyx_page_number(fp)
zyx_font(fp.add_run(' 页'), size=9, color=RGBColor(0x66,0x66,0x66))

# ============================================================
# 封面
# ============================================================
for _ in range(4):
    doc.add_paragraph()

p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.first_line_indent = Pt(0)
zyx_font(p.add_run('《高级网页设计I》'), east='华文楷体', size=24, bold=True)

p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.first_line_indent = Pt(0)
p.paragraph_format.space_after = Pt(4)
zyx_font(p.add_run('三级项目  项目报告'), east='华文楷体', size=20, bold=True)

p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.first_line_indent = Pt(0)
p.paragraph_format.space_after = Pt(28)
zyx_font(p.add_run('抖音 App 界面复刻与 LLM 全栈应用'), east='华文楷体', size=14, bold=False)

# 学号姓名表
t = doc.add_table(rows=1, cols=4)
t.style = 'Table Grid'
t.alignment = 1
vals = ['学号', '24001011029', '姓名', '赵雨欣']
widths = [3.0, 5.0, 2.6, 4.0]
for i, v in enumerate(vals):
    c = t.rows[0].cells[i]
    c.width = Cm(widths[i])
    zyx_cell_text(c, v, size=10.5, bold=(i % 2 == 0), align=WD_ALIGN_PARAGRAPH.CENTER)
    c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER

doc.add_paragraph().paragraph_format.space_after = Pt(10)

# 项目信息表
meta = [
    ('项目名称', '抖音 App 界面复刻与 LLM 全栈应用'),
    ('选题来源', '□ 给定题目　　■ 自拟题目（原型：抖音 App 真机截图）'),
    ('所选端', '□ PC 端　　■ 移动端'),
    ('后端路径', '■ 全栈（Node.js + Express + MySQL 8.0，可降级 SQLite）　□ Baas　□ mock'),
    ('AI 编程工具', 'Trae、Codex、豆包（Doubao）'),
    ('使用大模型', 'DeepSeek-V4.1-Flash、Doubao-Seed-2.1、GPT-6 (Codex)、Tencent Hunyuan Hy'),
    ('发布地址', 'https://github.com/zttgg/3-zyx'),
    ('前台页面数量', '54 个（含首页、列表、详情、登录、注册、个人中心）'),
    ('JavaScript 效果数量和名称', '10 个，包括：频道 tab 切换、上下滑视频切换、点赞/收藏/关注、评论弹层、聚合搜索、表单校验、localStorage 登录态、后台搜索分页、Canvas 仪表盘、SSE 流式输出'),
    ('动画数量', '8 处：Canvas 图表生长、唱片旋转、双击点赞红心、评论弹层过渡、按钮反馈、骨架脉冲、页面淡入、直播状态闪烁'),
    ('前端使用接口数量', '110 个（含列表、详情、搜索、登录注册、后台、LLM）'),
    ('后台管理实体数量', '3 个（作品 zyx_videos、分类 zyx_categories、用户 zyx_app_users）'),
    ('扩展功能或技术', 'SSE 流式对话、评论结构化分析（校验/重试/兜底）、四级存储降级、JWT + scrypt、Canvas 图表、商城/直播/团购/钱包业务闭环'),
    ('开发起止时间', '2026 年 11 月 19 日　至　2026 年 12 月 14 日'),
]
t = doc.add_table(rows=len(meta), cols=2)
t.style = 'Table Grid'
t.alignment = 1
t.autofit = False
for i, (k, v) in enumerate(meta):
    c0, c1 = t.rows[i].cells
    c0.width = Cm(4.2); c1.width = Cm(10.4)
    zyx_cell_text(c0, k, size=9.5, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER)
    zyx_shade(c0, 'F2F2F2')
    zyx_cell_text(c1, v, size=9.5, align=WD_ALIGN_PARAGRAPH.LEFT)
    c0.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    c1.vertical_alignment = WD_ALIGN_VERTICAL.CENTER

p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_before = Pt(26)
p.paragraph_format.first_line_indent = Pt(0)
zyx_font(p.add_run('计算机 24010 班　·　2026 年 12 月'), size=11)

zyx_page_break()

# ============================================================
# 一、项目需求和实现
# ============================================================
zyx_heading('一、项目需求和实现', 1)

zyx_heading('1.1　项目背景与选题', 2)
zyx_body('本项目以抖音 App 移动端为还原与扩展对象。前期四级项目已经完成首页、列表、详情、个人中心等静态页面的界面复刻；'
         '三级项目按照《高级网页设计I 三级项目实验指导书》“完整网站”的要求，补齐前后端分离、真实数据库、登录鉴权、'
         '后台三实体 CRUD、搜索分页、仪表盘图表、LLM 调用、Git 发布与开发过程文档。')
zyx_body('选题为自拟题目，原型参考为抖音 App 真机截图 6 张（首页、团购列表、视频详情、个人主页、登录页、更多页），'
         '报告 2.1 节逐页给出原图与实现图对照。项目选择“还原已有实现”路径：移动端不要求响应式，页面按 440×956 手机视口设计，'
         '并在 375、768、1440 三种宽度下做了显示检查。')
zyx_body('项目最终规模为：前台 54 个 HTML 页面、后端 110 个接口、MySQL 36 张 zyx_ 前缀表（396 行测试数据，每表至少 8 条）、'
         '提示词记录 85 条。前端全部使用原生 HTML、CSS、JavaScript，图片、视频、图标字体均放在本地，未引入任何框架、组件库或 CDN。')

zyx_heading('1.2　需求分析', 2)
zyx_body('按照“完整网站”的评分项，项目需求分为前台页面、数据与接口、登录鉴权、后台管理、LLM 应用、发布与文档六部分。'
         '核心功能需求见表 1-1。', after=4)
zyx_table(
    ['模块', '需求要点', '对应页面 / 接口'],
    [
        ('内容浏览', '首页推荐 / 关注 / 大连三档切换，上下滑视频、点赞、收藏、关注、评论、转发', 'index.html；GET /api/videos、/api/community/*'),
        ('列表与详情', '分类筛选、关键词搜索、分页；点击卡片通过 URL 传参加载详情', 'list.html、detail.html；GET /api/videos、/api/videos/search、/api/videos/:id'),
        ('登录注册', '表单校验、密码加密、登录态保持、用户 / 管理员角色区分', 'login.html、register.html；POST /api/auth/login、/api/auth/register'),
        ('个人中心', '资料展示与编辑、头像 / 封面本地上传、收藏、观看历史、设置、修改密码', 'profile.html、zyx_edit-profile.html 等；/api/auth/me、/api/auth/upload'),
        ('后台管理', '作品、分类、用户三实体增删改查；搜索、分页；仪表盘图表；未登录拦截', 'zyx_admin.html；/api/admin/*'),
        ('电商与直播', '商品详情与评价、购物车、订单流转、团购核销、直播间弹幕与礼物', 'zyx_shop.html、zyx_cart.html、zyx_orders.html、zyx_live-room.html 等'),
        ('消息与创作', '通知、群聊、钱包、字幕、跟拍模板、作品数据看板', 'zyx_message.html、zyx_wallet.html、zyx_templates.html 等；/api/me/*、/api/creator/*'),
        ('LLM 应用', '多轮对话、SSE 流式输出、停止生成；评论结构化分析；两套客服人设', 'zyx_ai-chat.html、zyx_ai-analyze.html、zyx_ai-service.html、zyx_mall-service.html'),
    ],
    widths=[2.3, 7.4, 4.9], font_size=8.5
)
zyx_caption('表 1-1　功能需求与实现对应表')

zyx_body('前台页面共 54 个，必选的首页、栏目 / 列表页、内容 / 详情页、登录页、注册页、个人中心全部具备，其余为业务扩展页。'
         '页面分组见表 1-2。', after=4)
zyx_table(
    ['页面分组', '数量', '代表页面'],
    [
        ('必选页面', '6', 'index、list、detail、login、register、profile'),
        ('内容浏览', '8', 'discover、video、search、works、about、more、experience、music'),
        ('互动与收藏', '6', 'collection、favorites、watch-later、watch-history、contacts、friends'),
        ('发布与创作', '7', 'publish、camera、creator-center、templates、works-data、appointment、author-assistant'),
        ('商城与直播', '8', 'shop、goods、cart、orders、order-select、groupbuy、live、live-room'),
        ('消息与钱包', '6', 'message、chat、group-chat、notifications、wallet、private'),
        ('账号与设置', '5', 'edit-profile、change-password、settings、switch-account、functions'),
        ('AI 与客服', '5', 'ai-chat、ai-analyze、ai-service、mall-service、customer-service'),
        ('平台与演示', '3', 'admin、portal、supabase-demo'),
        ('合计', '54', '——'),
    ],
    widths=[3.2, 1.6, 9.8], font_size=9, align=['l', 'c', 'l']
)
zyx_caption('表 1-2　前台页面清单（54 个）')

zyx_body('数据需求方面，项目使用 MySQL 8.0 的 36 张 zyx_ 前缀表保存业务数据，测试数据合计 396 行；'
         '基础内容按业务规模各准备 8 条：8 条视频对应 8 个本地 mp4 文件，另有 8 个分类、8 个商品、8 个团购套餐、'
         '8 个直播间、8 首配乐、8 条新闻、8 条图文。视频、封面、头像、商品图等资源路径直接保存在表中，页面按接口返回的路径加载。')
zyx_body('非功能需求包括：移动端 440×956 视口优先，375 / 768 / 1440 宽度可正常浏览；所有图片、视频、字体本地存放；'
         '接口统一返回 { code, msg, data }；前端把请求与响应输出到浏览器控制台；密码加密存储、接口鉴权、'
         '上传文件类型与大小校验；Git 按功能拆分提交，保留完整开发过程。')

zyx_heading('1.3　总体设计', 2)
zyx_body('项目采用前后端分离结构：前端只负责页面结构、样式与交互，通过 fetch 调用 /api/ 接口获取 JSON；'
         '后端使用 Node.js 24 + Express 4，端口固定 8029，用 express.static 托管 frontend/ 目录，'
         '用 cors 开放跨域（仅用于课程作业），用 mysql2 连接 MySQL 8.0。技术选型见表 1-3。', after=4)
zyx_table(
    ['层次', '技术 / 文件', '说明'],
    [
        ('表现层', 'HTML5 + CSS3 + 原生 ES6+', '54 个页面；无 Vue / React / jQuery / Bootstrap，无 CDN'),
        ('布局与动效', 'Flex / Grid、transition、animation、Canvas', '移动端单列布局；唱片旋转、点赞红心、图表生长等'),
        ('接口层', 'Express 4、cors、express.json', 'server.js 挂载 12 个路由文件；统一响应与请求日志'),
        ('业务与数据访问', 'content-store.js、ext-store.js、community-store.js', 'SQL 查询、分页、搜索、关联数据、种子数据'),
        ('存储', 'MySQL 8.0（mysql2）、SQLite（node:sqlite）、Supabase', 'Supabase → MySQL → SQLite → 内存四级降级'),
        ('鉴权', 'scrypt、HS256 JWT、X-Session-Token', '密码加盐哈希；令牌 12 小时有效；管理员角色校验'),
        ('LLM', '火山方舟 / 硅基流动 / 七牛云、SSE', 'Key 只在后端 .env；前端通过 /api/ai/* 间接调用'),
        ('工具', 'Git、Postman、Chrome / Edge DevTools、VS Code / Trae', '版本管理、接口测试、移动端调试、AI 辅助开发'),
    ],
    widths=[2.8, 5.4, 6.4], font_size=8.5
)
zyx_caption('表 1-3　技术选型')

zyx_body('整体数据流如下：浏览器页面通过相对路径请求 /api/*；Express 完成参数校验、鉴权、组装数据或转发大模型请求；'
         '业务数据由 store 模块读写 MySQL，MySQL 不可用时按 SQLite、Supabase、内存顺序降级；'
         'LLM 请求由 llm.js 附加服务端密钥后转发，流式结果按 SSE 逐块回传前端。', after=4)
zyx_code(
'''浏览器（54 个 HTML 页面）
   │  fetch('/api/...')  —— JSON / text/event-stream
   ▼
Express 8029（server.js）
   ├─ /api/auth     注册、登录、当前用户、资料、上传、改密
   ├─ /api/admin    作品 / 分类 / 用户 CRUD、统计
   ├─ /api/ai       对话、SSE 流式、评论分析、客服
   ├─ /api/sessions 会话与历史消息
   ├─ /api/videos /api/search /api/community  内容与互动
   └─ /api/shop /api/live /api/creator /api/me  扩展业务
   │
   ├─ content-store / ext-store / community-store   业务与数据访问
   ├─ db.js：Supabase → MySQL → SQLite → 内存
   ├─ security.js：scrypt + HS256 + 角色校验
   └─ llm.js → 火山方舟 / 硅基流动 / 七牛云''', size=8
)
zyx_caption('图 1-1　项目整体数据流')

zyx_body('后端按职责分为四层：routes/ 只保留路由定义、参数校验与统一响应；*-store.js 负责 SQL、分页、搜索和关联查询；'
         'db.js、sqlite.js、supabase.js、security.js、llm.js 等属于基础设施层；配置集中在 backend/.env。'
         '前端按 css/、js/、images/、videos/、fonts/、uploads/ 分类存放，公共样式与页面脚本分离。目录结构见 2.2.1。')

zyx_body('数据库按业务域分为账号与鉴权、内容、AI 会话、互动、电商、直播、创作、消息与钱包八组，共 36 张表。'
         '核心表及关键字段见表 1-4。', after=4)
zyx_table(
    ['表名', '关键字段', '用途 / 关联'],
    [
        ('zyx_videos', 'id、title、cover、author_name、category_id、views、likes、tags、video_url、location', '作品主表；category_id 关联 zyx_categories'),
        ('zyx_categories', 'id、name、description、color、sort_order', '栏目 / 分类；被作品、新闻等引用'),
        ('zyx_app_users', 'id、name、email、password_hash、role、status、avatar、bio、cover', '用户表；role=admin/user 区分角色'),
        ('zyx_sessions / zyx_messages', 'session_id、role、content、tokens', 'AI 会话与消息；一对多'),
        ('zyx_comment_analyses', 'raw_text、sentiment、confidence、aspects、entities、need_review', '评论分析历史'),
        ('zyx_orders / zyx_order_items', 'order_no、status、total、product_id、quantity', '订单与明细；下单、支付、发货、收货、退款'),
    ],
    widths=[4.2, 7.2, 3.2], font_size=8.5
)
zyx_caption('表 1-4　核心数据表')

zyx_body('接口按 RESTful 风格设计，统一以 /api/ 为前缀，共 110 个。列表接口返回 total、page、pageSize、list；'
         '详情接口按 id 返回单条完整数据；写操作使用 POST / PATCH / DELETE。代表性接口见表 1-5。', after=4)
zyx_table(
    ['方法', '路径', '说明', '鉴权'],
    [
        ('GET', '/api/health', '健康检查，返回存储模式与是否 Mock', '否'),
        ('GET', '/api/videos?page=1&pageSize=8', '作品分页列表，支持 category、q、location', '否'),
        ('GET', '/api/videos/:id', '作品详情（详情页 URL 传参后调用）', '否'),
        ('GET', '/api/videos/search?q=日落', '作品关键词搜索', '否'),
        ('GET', '/api/search?q=&type=all', '聚合搜索：视频 / 用户 / 话题 / 音乐 / 商品 / 直播', '否'),
        ('POST', '/api/auth/register', '注册，密码 scrypt 哈希，role 固定 user', '否'),
        ('POST', '/api/auth/login', '登录，返回 HS256 令牌与用户信息', '否'),
        ('GET / PATCH', '/api/auth/me', '读取 / 更新当前登录用户资料', '是'),
        ('GET', '/api/admin/stats', '仪表盘统计（分类数量、近 7 天新增）', '管理员'),
        ('GET / POST / PATCH / DELETE', '/api/admin/videos、/categories、/users', '三实体 CRUD、搜索、分页', '管理员'),
        ('POST', '/api/ai/chat/stream', '多轮对话 SSE 流式输出', '否'),
        ('POST', '/api/ai/analyze', '评论结构化分析（JSON 校验、重试、兜底）', '否'),
    ],
    widths=[2.7, 5.4, 5.0, 1.5], font_size=8.3
)
zyx_caption('表 1-5　代表性接口')

zyx_body('统一响应格式为 { "code": 0, "msg": "提示信息", "data": {...} }，code=0 表示成功。'
         '错误码约定：4001 参数错误、4010 / 4011 未登录或令牌失效、4030 无管理员权限、4040 资源不存在、'
         '4090 冲突（如邮箱已注册）、5000 服务器错误。示例：', after=4)
zyx_code(
'''// 成功：GET /api/videos?page=1&pageSize=2
{ "code": 0, "msg": "ok",
  "data": { "total": 8, "page": 1, "pageSize": 2,
            "list": [ { "id": 1, "title": "大连海边日落，像给城市加了一层滤镜", ... } ] } }

// 失败：未携带令牌访问后台
{ "code": 4010, "msg": "登录状态无效或已过期", "data": null }''', size=8
)
zyx_caption('图 1-2　统一响应格式示例')

zyx_body('登录与鉴权设计：注册时用 crypto.scryptSync 生成 16 字节随机盐的哈希，数据库中只保存 password_hash；'
         '登录成功后签发 HS256 令牌，载荷包含 sub、email、role、iat、exp，有效期 12 小时；'
         '前端把令牌存入 localStorage 的 douyin_session_token，后续请求通过 X-Session-Token 头携带。'
         '后台路由先 authenticate 再 requireAdmin：普通用户访问返回 403，未登录返回 401；'
         '后台页面 zyx_admin.js 在加载时读取 /api/auth/me，role 不是 admin 时跳回首页，未登录则跳转登录页。')

zyx_heading('1.4　关键功能实现', 2)

zyx_heading('1.4.1　首页视频流与频道切换', 3)
zyx_body('首页初始 DOM 中保留 3 条骨架视频，避免接口返回前白屏；zyx_feed.js 加载后调用 GET /api/videos，'
         '先清空 .zyx_feed_media，再按接口返回的 8 条数据逐条创建 video 节点，标题、作者、封面、点赞数、'
         '位置、背景音乐全部从接口字段写入 data-* 属性。推荐 / 关注 / 大连三档分别请求全量、关注关系过滤、'
         'location=大连 的数据；接口失败时才使用本地兜底数组，保证演示不白屏。')
zyx_body('上下滑切换由 zyx_video-player.js 监听 wheel 与 touchstart 实现，切换后自动播放当前视频、暂停其他视频；'
         '点赞、收藏、关注、评论通过 /api/community/* 持久化，评论弹层由 zyx_cmt-sheet.js 渲染。')
zyx_code(
'''fetch('/api/videos?pageSize=12')
  .then(r => r.json())
  .then(d => {
    const list = d.data.list;
    media.innerHTML = '';                 // 清空骨架，全部由接口数据重建
    list.forEach(v => media.appendChild(buildNode(v)));
  });''', size=8
)
zyx_caption('图 1-3　首页视频流数据驱动渲染（节选）')

zyx_heading('1.4.2　列表、详情与 URL 传参', 3)
zyx_body('list.html 通过 /api/videos 获取分页列表，支持关键词 q、分类 category、页码 page 与每页数量 pageSize；'
         '卡片点击后跳转 detail.html?id=视频 id。detail.html 用 URLSearchParams 读取 id，再调用 /api/videos/:id 加载详情，'
         '同时请求相关推荐。详情内容包含简介、作者、分类、播放量、标签、视频地址与相关推荐，信息量多于列表卡片。')
zyx_code(
'''const id = new URLSearchParams(location.search).get('id');
fetch('/api/videos/' + encodeURIComponent(id))
  .then(r => r.json())
  .then(d => renderDetail(d.data));''', size=8
)
zyx_caption('图 1-4　详情页 URL 传参与接口加载（节选）')

zyx_heading('1.4.3　登录、注册与角色权限', 3)
zyx_body('登录 / 注册页包含手机号、昵称、密码、确认密码等控件，使用 HTML5 约束与 JavaScript 自定义校验：'
         '昵称 2–30 字符、邮箱格式、密码 8–72 位、两次密码一致。注册成功后直接返回令牌并保持登录态；'
         '刷新页面后前端读取 localStorage 中的令牌，调用 /api/auth/me 恢复用户信息。密码使用 scrypt 加盐哈希，'
         '不保存明文；普通用户与管理员通过 zyx_app_users.role 区分。')
zyx_code(
'''// security.js：密码哈希与校验
const salt = crypto.randomBytes(16);
const digest = crypto.scryptSync(password, salt, 64);
return `scrypt$${salt.toString('base64url')}$${digest.toString('base64url')}`;

// 登录后前端保存令牌
localStorage.setItem('douyin_session_token', data.token);
// 后续请求统一携带
headers['X-Session-Token'] = token;''', size=8
)
zyx_caption('图 1-5　密码哈希与登录态保持（节选）')

zyx_heading('1.4.4　后台管理与仪表盘', 3)
zyx_body('后台管理页 zyx_admin.html 管理三个实体：作品、分类、用户。每个实体均具备列表、搜索、分页、新增、编辑、删除；'
         '作品表单覆盖标题、简介、封面、作者、分类、播放量、点赞、状态、标签、视频地址、地点等前台列表与详情使用的主要字段；'
         '用户表单可设置角色（admin / user）与状态（active / disabled）。仪表盘调用 GET /api/admin/stats，'
         '返回总数卡片、各分类作品数量与近 7 天新增数量，前端用 Canvas 绘制柱状图，数据全部来自接口。')
zyx_body('后台接口整体挂载 authenticate + requireAdmin，未登录返回 401、非管理员返回 403；'
         '前端在 401 时清除本地令牌并跳转登录页，避免“未登录也能进后台”的问题。')

zyx_heading('1.4.5　LLM 应用', 3)
zyx_body('项目实际调用大模型实现三类功能：①AI 创作助手：多轮对话、按字符预算裁剪上下文、早期消息压缩为摘要、'
         'SSE 流式输出、停止生成、Markdown / 代码块渲染；②评论情感分析：把评论转成固定 JSON，'
         '包含 sentiment、confidence、aspects、entities、summary，服务端做字段校验，失败最多重试 3 次并兜底；'
         '③在线客服：中华美食街与抖音商城两套人设，商城客服支持订单上下文（物流、退款、订单问题）。')
zyx_body('所有调用统一经过后端 /api/ai/*，API Key 只保存在 backend/.env，前端拿不到密钥；'
         '支持火山引擎方舟、硅基流动、七牛云三个平台切换，未配置 Key 时可切换本地模拟模式（LLM_MOCK=1）用于联调。'
         '流式接口使用 text/event-stream，逐块发送 meta、delta、done、error 事件。')
zyx_code(
'''// 评论分析的结构化输出要求（服务端校验字段与类型）
{
  "sentiment": "positive | neutral | negative",
  "confidence": 0.0 ~ 1.0,
  "aspects": ["物流", "包装", "质量"],
  "entities": ["商品", "品牌"],
  "summary": "一句话摘要"
}''', size=8
)
zyx_caption('图 1-6　评论分析 JSON 结构')

zyx_heading('1.4.6　业务闭环', 3)
zyx_body('除内容浏览外，项目还实现了可演示的业务闭环：商城（商品详情、评价、购物车勾选与改量、下单、支付、发货、收货、退款）、'
         '本地团购（套餐购买、核销码）、直播间（弹幕、礼物、钱包扣款）、创作工具（字幕读写、跟拍模板使用计数、作品 7 天数据看板）、'
         '消息与个人（通知已读、群聊、设置、钱包充值 / 提现 / 流水）。这些模块的图片路径、价格、状态、时间等字段均来自接口，'
         '切换对象时标题、图片、价格一起更新。')

zyx_heading('1.5　数据来源与接口完整性说明', 2)
zyx_body('为便于答辩时说明“哪些数据写死、哪些来自接口”，逐页整理数据来源见表 1-6。原则是：页面框架、'
         '按钮文案、分类标签等静态内容写在 HTML / CSS 中；业务对象（标题、图片、作者、价格、状态、统计值）全部来自接口。', after=4)
zyx_table(
    ['页面', '业务数据来源接口', '写死内容及位置', '说明'],
    [
        ('首页 index.html', 'GET /api/videos、/api/community/state、/api/community/following', '首屏 3 条骨架 video（index.html 第 35–37 行）与界面文案', '加载后 media.innerHTML 清空并按接口数据重建；仅接口失败时使用 zyx_feed.js 的兜底数组'),
        ('列表 list.html', 'GET /api/videos?q=&category=&page=', '页面标题、筛选标签', '卡片标题、封面、作者、播放量均来自接口'),
        ('详情 detail.html', 'GET /api/videos/:id', '页面框架、按钮文案', 'id 由 URLSearchParams 读取，详情与相关推荐均按 id 查询'),
        ('个人中心 profile.html', 'GET /api/auth/me、GET /api/videos?author=', '未登录时的默认昵称 / 头像', '登录后由接口数据覆盖；未登录不请求个人信息'),
        ('登录 / 注册', 'POST /api/auth/login、/api/auth/register', '表单占位文案', '校验与错误提示均由前端 + 接口返回共同完成'),
        ('搜索 search.html', 'GET /api/search?q=&type=', '七类 tab 名称', '视频、用户、话题、音乐、商品、直播结果均来自接口'),
        ('后台 zyx_admin.html', 'GET /api/admin/stats、/api/admin/{entity}', '表格列名', '统计、列表、增删改均走接口；未登录 401、非管理员 403'),
        ('AI 页面', 'POST /api/ai/*、GET /api/sessions', '快捷提示词按钮', '消息、分析结果、会话历史均来自接口'),
    ],
    widths=[3.2, 5.3, 3.2, 3.0], font_size=8.0
)
zyx_caption('表 1-6　页面数据来源说明')

zyx_body('接口地址全部使用相对路径：zyx_api.js 中 BASE = \'\'，其余页面直接 fetch(\'/api/...\')，没有把接口域名写死为 localhost。'
         '因此部署到任意域名或端口后，只要前端与后端同源即可正常调用；代码中唯一出现 localhost 的地方是'
         ' zyx_mall-service.js 的“后端未连接”提示文案，不参与实际请求。')
zyx_body('关联数据成套获取：作品与分类、订单与订单明细、商品与评价、直播与礼物、团购与核销记录均按主表 id 关联查询，'
         '切换对象时标题、图片、价格、状态一起更新，避免“图换了字没换”。视频文件的 video_url、封面的 cover、'
         '头像的 avatar 等字段也保存在数据库中，由接口返回后统一渲染。')
zyx_body('资源合规说明：项目没有引入任何第三方 JavaScript / CSS 库、UI 组件库或 CDN 资源；图标使用本地 ttf 图标字体与内联 SVG；'
         '图片和视频全部存放在 frontend/images、frontend/videos。视频与照片主要来自 Pexels（Pexels License，可免费用于学习与演示）；'
         '商品耳机图取自图虫创意，仅用于课程界面演示；2.1 节的抖音 App 原型截图仅作为还原对照，不被页面加载。'
         'zyx_supabase-demo.html 是可选的 Supabase 连接演示页，需要手动填入项目 URL 与 Key，默认不参与主流程。')

zyx_heading('1.6　安全、规范与文档', 2)
zyx_bullet('密钥与配置：数据库、LLM、管理员账号等敏感信息只写在 backend/.env，.env 已加入 .gitignore；前端源码与 Git 记录中不含 API Key。')
zyx_bullet('密码与令牌：密码使用 scrypt 加盐哈希；令牌使用 HS256 签名，12 小时过期；令牌通过自定义头 X-Session-Token 传递，不写入 URL。')
zyx_bullet('权限：后台接口统一 authenticate + requireAdmin；普通用户只能访问前台与个人接口，管理员才能进入后台。')
zyx_bullet('输入与上传：接口对 id、分页、邮箱、密码长度等做校验；上传接口限制图片类型与大小，只允许保存到 frontend/uploads；前端渲染用户内容时做 HTML 转义。')
zyx_bullet('命名与注释：CSS 类名、JS 变量 / 函数、数据库表名统一以 zyx_ 开头；每个源码文件头部含姓名、学号、时间、大模型注释块。')
zyx_bullet('过程文档：zhaoyuxin_prompt.md 记录 85 条提示词；backend/zyx_interface.md 记录接口；backend/zyx_database.md 记录建表与测试数据；README.md 写明运行步骤与发布方式。')

# ============================================================
# 二、项目实现与发布
# ============================================================
zyx_heading('二、项目实现与发布', 1)
zyx_body('本章按模板要求给出页面原图 / 原型图与实现图对照，以及目录、提示词、数据库、接口测试、后台、发布、AI 使用等佐证截图。'
         '所有实现图均为本机真实运行截图，DevTools 截图顶部显示访问 URL 与设备型号 iPhone 16 Pro Max 440×956。')

zyx_heading('2.1　页面截图与说明（一个页面有原图）', 2)
zyx_heading('2.1.1　首页', 3)
zyx_body('首页是抖音 App 的核心页面，包含顶部频道导航、右侧作者与互动栏、底部文案与背景音乐、底部五栏导航。'
         '实现时保留了“热点 / 直播 / 大连 / 团购 / 关注 / 商城 / 推荐”频道结构、右侧点赞 / 评论 / 收藏 / 转发 / 拍同款、'
         '左下作者与话题、底部导航的首页交换图标与空心加号。原图为本机抖音 App 真机截图，实现图为 index.html 在 Edge DevTools 手机模式下的运行效果。')
zyx_image(os.path.join(SHOT, 'prototype-home-clean.png'), 5.2, '图 2-1　抖音 App 首页原图（真机截图）')
zyx_image(os.path.join(SHOT, 'report-index.png'), 14.6, '图 2-2　首页实现图（http://localhost:8029/index.html，iPhone 16 Pro Max 440×956）')
zyx_body('首页数据由 GET /api/videos 驱动，8 条视频分别对应 8 个本地 mp4；点赞、收藏、关注、评论调用 /api/community/*；'
         '频道切换会重新请求并按 location、关注关系过滤。')

zyx_heading('2.1.2　栏目 / 列表页', 3)
zyx_body('列表页参考抖音团购频道的“搜索 + 分类 + 双列卡片”信息结构，改写为作品列表：顶部提供返回、搜索结果、'
         '回到首页、登录 / 注册、内容后台入口；主体提供关键词搜索、分类筛选、精选作品双列卡片与分页。'
         '卡片中的标题、作者、播放量、标签均来自 GET /api/videos，不写死在 HTML 中。')
zyx_image(os.path.join(SHOT, 'prototype-list-clean.png'), 5.2, '图 2-3　抖音团购列表原型图（真机截图）')
zyx_image(os.path.join(SHOT, 'report-list.png'), 14.6, '图 2-4　列表页实现图（http://localhost:8029/list.html）')
zyx_body('列表页支持关键词 q、分类 category、页码 page、每页数量 pageSize 四个参数；点击卡片跳转 detail.html?id=，'
         '由详情页按 id 加载，符合“一份模板对应多条数据”的要求。')

zyx_heading('2.1.3　内容 / 详情页', 3)
zyx_body('详情页参考抖音视频详情的信息层级：全屏视频 / 封面、右侧互动栏、作者与文案、地点与音乐。'
         '实现页在此基础上增加了标题、简介、分类、播放量、标签与相关推荐，详情内容明显多于列表卡片。'
         '页面通过 URLSearchParams 读取 id，再调用 GET /api/videos/:id 加载，刷新或直接粘贴带 id 的地址都能正确显示。')
zyx_image(os.path.join(SHOT, 'prototype-detail-clean.png'), 5.2, '图 2-5　抖音视频详情原型图（真机截图）')
zyx_image(os.path.join(SHOT, 'report-detail.png'), 14.6, '图 2-6　详情页实现图（http://localhost:8029/detail.html?id=1）')
zyx_body('详情页还提供点赞、收藏、评论、关注与相关推荐；相关推荐按同一分类查询，点击后带新的 id 重新加载。')

zyx_heading('2.1.4　个人中心（我的）', 3)
zyx_body('个人中心参考抖音个人主页的封面、头像、统计、功能宫格、作品标签页结构。实现页保留封面与头像、获赞 / 互关 / 关注 / 粉丝、'
         '编辑主页、我的订单 / 观看历史 / 我的钱包 / 我的预约 / 全部功能、签到横幅、作品 / 日常 / 推荐 / 收藏 / 喜欢标签、'
         '私密作品与草稿箱。登录后通过 GET /api/auth/me 读取当前用户资料并覆盖默认展示。')
zyx_image(os.path.join(SHOT, 'prototype-profile.png'), 5.2, '图 2-7　抖音个人主页原型图（真机截图）')
zyx_image(os.path.join(SHOT, 'report-profile.png'), 14.6, '图 2-8　个人中心实现图（http://localhost:8029/profile.html）')
zyx_body('个人资料支持头像、封面、名字、简介、性别、生日、所在地、抖音号、手机号编辑，保存到 zyx_app_users 后个人主页同步显示；'
         '修改密码需要校验当前密码，成功后清除令牌重新登录。')

zyx_heading('2.1.5　登录 / 注册页', 3)
zyx_body('登录页按抖音登录页还原：关闭 / 帮助、登录标题、手机号输入、密码登录切换、验证并登录按钮、协议勾选、'
         '第三方登录与找回账号、底部数字键盘。注册页包含手机号、昵称、密码、确认密码、协议勾选与注册按钮，'
         '校验规则与后端一致。')
zyx_image(os.path.join(SHOT, 'prototype-login-clean.png'), 5.2, '图 2-9　抖音登录页原型图（真机截图）')
zyx_image(os.path.join(SHOT, 'report-login.png'), 14.6, '图 2-10　登录页实现图（http://localhost:8029/login.html）')
zyx_image(os.path.join(SHOT, 'report-register.png'), 14.6, '图 2-11　注册页实现图（http://localhost:8029/register.html）')
zyx_body('登录成功返回 HS256 令牌与用户信息，令牌保存到 localStorage；注册默认 role=user，管理员账号由后端按 .env 初始化。'
         '密码使用 scrypt 加盐哈希，数据库中不保存明文。')

zyx_heading('2.1.6　其他页面', 3)
zyx_body('除必选页外，项目还实现了 AI 创作助手、评论情感分析、后台管理、搜索页等。下面四张实现图均来自 Edge DevTools 手机模式：'
         '顶部保留访问 URL 与设备型号 iPhone 16 Pro Max 440×956，右侧保留 Elements 元素面板，可直接核对页面结构。')
zyx_image(os.path.join(SHOT, 'report-ai-chat.png'), 14.6, '图 2-12　AI 创作助手（http://localhost:8029/zyx_ai-chat.html）')
zyx_image(os.path.join(SHOT, 'report-ai-analyze.png'), 14.6, '图 2-13　评论情感分析（http://localhost:8029/zyx_ai-analyze.html）')
zyx_image(os.path.join(SHOT, 'report-admin.png'), 14.6, '图 2-14　后台管理与仪表盘（http://localhost:8029/zyx_admin.html）')
zyx_image(os.path.join(SHOT, 'report-search.png'), 14.6, '图 2-15　搜索结果页（http://localhost:8029/search.html）')

# 2.2
zyx_page_break()
zyx_heading('2.2　其他佐证截图', 2)
zyx_heading('2.2.1　项目目录结构', 3)
zyx_body('项目采用前后端分离目录：frontend/ 存放页面、样式、脚本、图片、视频、字体与上传文件；backend/ 存放 Express 入口、'
         '路由、数据访问、基础设施与建表 SQL；根目录存放 agents.md、README.md、提示词 / 接口 / 数据库文档与数据库导出。'
         '源码包不包含 node_modules、.env 与 backend/data。')
zyx_image(os.path.join(SHOT, 'report-dir.png'), 14.6, '图 2-16　项目目录结构（git ls-files 实际输出）')

zyx_heading('2.2.2　提示词记录文件', 3)
zyx_body('提示词记录文件为项目根目录 zhaoyuxin_prompt.md，按“时间 | 提示词全文 | 大模型名称”追加记录，共 85 条，'
         '覆盖需求澄清、页面还原、接口补全、问题修复、报告整理等阶段。交付版另存为 24001011029-赵雨欣-prompt.md。')
zyx_image(os.path.join(SHOT, 'report-prompt.png'), 14.6, '图 2-17　提示词记录文件节选（共 85 条）')
zyx_table(
    ['大模型', '记录条数', '主要用途'],
    [
        ('Tencent Hunyuan Hy', '34', '项目初始化、页面骨架、基础交互'),
        ('DeepSeek-V4.1-Flash', '30', '页面还原、接口与数据层、报告与文档'),
        ('GPT-6 (Codex)', '13', '界面比例调整、个人主页还原、问题修复'),
        ('Doubao-Seed-2.1', '4', '抖音功能清单梳理与补全'),
        ('deepseek-flash', '4', '交付前清理、导出、实测与报告生成'),
        ('合计', '85', '——'),
    ],
    widths=[4.6, 2.4, 7.6], font_size=9, align=['l', 'c', 'l']
)
zyx_caption('表 2-1　提示词记录中的模型分布')

zyx_heading('2.2.3　数据库记录 / 数据文件', 3)
zyx_body('当前运行环境为 MySQL 8.0（库名 douyin_llm），共 36 张 zyx_ 前缀表、396 行测试数据，每张表至少 8 条。'
         '建表与 INSERT 语句按执行顺序记录在 backend/zyx_database.md，另导出 24001011029-赵雨欣-database.sql，'
         '可仅凭文档在新机器上重建数据库。')
zyx_image(os.path.join(SHOT, 'report-db.png'), 14.6, '图 2-18　MySQL 数据表与 zyx_videos 测试数据（实际查询）')
zyx_body('数据分组：账号与鉴权（zyx_app_users、zyx_user_settings、zyx_wallet、zyx_wallet_logs）、内容（zyx_videos、'
         'zyx_categories、zyx_news、zyx_gallery、zyx_music）、AI（zyx_sessions、zyx_messages、zyx_comment_analyses）、'
         '互动（zyx_favorite_folders、zyx_favorite_items、zyx_watch_later、zyx_playback_settings、zyx_cast_logs、'
         'zyx_collections、zyx_collection_items）、电商（zyx_products、zyx_product_reviews、zyx_cart、zyx_orders、'
         'zyx_order_items、zyx_groupbuy、zyx_groupbuy_orders）、直播（zyx_lives、zyx_live_gifts、zyx_live_messages、'
         'zyx_live_gift_logs）、创作（zyx_subtitles、zyx_templates、zyx_work_metrics）、消息（zyx_notifications、'
         'zyx_group_chats、zyx_group_messages）。点赞 / 收藏 / 关注 / 评论 / 私信等演示态互动由 community-store.js 写入'
         ' backend/data/zyx_community.json，便于免登录答辩演示；其余业务数据均在 MySQL。')

zyx_heading('2.2.4　接口测试', 3)
zyx_body('接口使用 Postman 逐个测试，保存请求地址、请求头 / 请求体与响应截图。测试覆盖健康检查、作品列表 / 详情 / 搜索、'
         '登录、后台统计、未登录拦截、评论分析等。主要结果见表 2-2，截图见图 2-19 至图 2-22。')
zyx_table(
    ['方法', '接口', '状态码', '结果'],
    [
        ('GET', '/api/health', '200', 'code=0，mode=mysql，mock=false'),
        ('GET', '/api/videos?page=1&pageSize=3', '200', 'code=0，返回 total 与 list'),
        ('GET', '/api/videos/1', '200', 'code=0，返回“大连海边日落”详情'),
        ('GET', '/api/videos/search?q=日落', '200', 'code=0，命中 id=1'),
        ('POST', '/api/auth/login', '200', 'code=0，返回 token 与 role=admin'),
        ('GET', '/api/admin/stats（带令牌）', '200', 'code=0，返回 8 作品 / 8 分类 / 8 用户'),
        ('GET', '/api/admin/videos（无令牌）', '401', 'code=4010，验证后台鉴权拦截'),
        ('POST', '/api/ai/analyze', '200', 'code=0，sentiment=positive，confidence=0.95'),
    ],
    widths=[1.8, 6.4, 2.0, 4.4], font_size=8.5, align=['c', 'l', 'c', 'l']
)
zyx_caption('表 2-2　接口测试结果')
zyx_image(os.path.join(SHOT, 'postman-health.png'), 14.6, '图 2-19　GET /api/health：200 OK，mode=mysql、mock=false')
zyx_image(os.path.join(SHOT, 'postman-videos-list.png'), 14.6, '图 2-20　GET /api/videos：200 OK，返回分页列表')
zyx_image(os.path.join(SHOT, 'postman-admin-no-token.png'), 14.6, '图 2-21　GET /api/admin/videos 未带令牌：401 拦截')
zyx_image(os.path.join(SHOT, 'postman-admin-stats.png'), 14.6, '图 2-22　GET /api/admin/stats：200 OK，仪表盘真实数据')

zyx_heading('2.2.5　后台管理与仪表盘', 3)
zyx_body('后台 zyx_admin.html 登录后显示统计卡片、分类分布柱状图、近 7 天新增柱状图与作品 / 分类 / 用户三个管理标签页。'
         '每个实体都支持搜索、分页、新增、编辑、删除；作品管理覆盖列表与详情使用的主要字段，用户管理可设置角色与状态。'
         '未登录访问后台接口返回 401，非管理员返回 403，前端会清除令牌并跳转登录页。')
zyx_image(os.path.join(SHOT, 'report-admin.png'), 14.6, '图 2-23　后台管理与仪表盘（统计与 Canvas 图表）')

zyx_heading('2.2.6　项目发布（二选一）', 3)
zyx_body('本项目选择 Git 发布：公开仓库地址为 https://github.com/zttgg/3-zyx，仓库包含 frontend、backend、'
         'agents.md、README.md、提示词 / 接口 / 数据库文档与数据库导出；.env、node_modules、backend/data 已通过 .gitignore 排除。'
         '提交按 feat / fix / docs / refactor / chore 前缀拆分，粒度与功能对应，保留了从初始化到报告整理的完整开发过程。')
zyx_image(os.path.join(SHOT, 'report-git.png'), 14.6, '图 2-24　Git 提交记录（git log --oneline --graph）')
if os.path.exists(os.path.join(SHOT, 'report-github.png')):
    zyx_image(os.path.join(SHOT, 'report-github.png'), 14.6, '图 2-25　GitHub 公开仓库页面（外网可访问）')
if os.path.exists(os.path.join(SHOT, 'report-github-commits.png')):
    zyx_image(os.path.join(SHOT, 'report-github-commits.png'), 14.6, '图 2-26　GitHub 提交历史页面')
zyx_body('本地运行方式：进入 backend 目录执行 npm install，按 .env.example 配置数据库与 LLM Key，执行 npm start 后访问 '
         'http://localhost:8029/index.html。若部署到支持 Node.js 的平台，保持前后端同源即可，接口使用相对路径，不需要修改前端代码。')

zyx_heading('2.2.7　AI 工具使用过程', 3)
zyx_body('开发过程中使用 Trae、Codex、豆包等 AI 编程工具，模型包括 DeepSeek-V4.1-Flash、GPT-6 (Codex)、'
         'Doubao-Seed-2.1、Tencent Hunyuan Hy。每次指令与模型名称追加到 zhaoyuxin_prompt.md，共 85 条；'
         'AI 生成代码没有直接采用，而是经过浏览器控制台、Postman / curl、数据库查询与人工点击验证后再修改。')
zyx_image(os.path.join(SHOT, 'report-ai-chat.png'), 14.6, '图 2-27　AI 创作助手运行效果（LLM 功能页面）')

# ============================================================
# 三、AI 使用说明与项目总结
# ============================================================
zyx_page_break()
zyx_heading('三、AI 使用说明与项目总结', 1)

zyx_heading('3.1　AI 工具使用过程', 2)
zyx_body('本项目使用 Trae、Codex、豆包作为 AI 编程工具，使用的大模型包括 DeepSeek-V4.1-Flash、GPT-6 (Codex)、'
         'Doubao-Seed-2.1 与 Tencent Hunyuan Hy。开发前先在 agents.md 中约定目录结构、zyx_ 命名前缀、'
         '安全红线与文档留证规则；每次向 AI 发出开发指令后，把时间、提示词全文和模型名称追加到 zhaoyuxin_prompt.md。'
         'AI 生成的代码没有直接采用：后端接口用 Postman / curl 请求核对 code、msg、data；前端用浏览器控制台查看请求与响应，'
         '再逐页点击验证；数据库改动后查询表结构与测试数据。')
zyx_body('提示词记录共 85 条，按开发阶段可分为：项目初始化与规则（约 10 条）、页面还原与导航（约 20 条）、'
         '全栈接口与数据库（约 15 条）、功能补全与业务闭环（约 20 条）、问题修复与细节调整（约 12 条）、'
         '文档与报告整理（约 5 条）。典型修正包括：底部导航图标从轮廓改为填充、发布按钮改为白色描边空心加号、'
         '首页视频进度条与左下文案位置反复调整、个人主页作品封面与头像替换为真实素材、消息跳转目标修正等。')

zyx_heading('3.2　LLM 调用说明', 2)
zyx_body('调用目的：为项目增加真实的 AI 能力，而不是只做静态界面。项目实现三类 LLM 功能：'
         '①AI 创作助手，帮助用户生成短视频选题、脚本与文案；②评论情感分析，把非结构化评论转成可统计的结构化 JSON；'
         '③在线客服，用两套人设回答营业时间、招牌菜、配送范围、订单物流 / 退款等问题。')
zyx_body('实现方式：前端只请求后端 /api/ai/*；后端从 .env 读取 LLM_API_KEY、LLM_BASE_URL、LLM_MODEL，'
         '组装 messages 后转发到火山方舟 / 硅基流动 / 七牛云的 chat/completions；流式接口使用 SSE，'
         '逐块解析 delta 并回传；评论分析在服务端做 JSON 字段校验，失败最多重试 3 次，仍失败则返回兜底结果。'
         '未配置 Key 时切换 LLM_MOCK=1 本地模拟模式，页面顶部会显示提示，避免把模拟数据当成真实模型结果。')
zyx_body('实际效果：2026-12-13 通过 POST /api/ai/analyze 真实调用 doubao-seed-2-1-turbo-260628，'
         '输入“物流很快，包装完好，质量很好，推荐购买。”，返回 sentiment=positive、confidence=0.95、'
         'aspects=[物流, 包装, 质量]、attempts=1、source=llm、latency_ms≈10102，页面显示“正面 / 置信度 95% / '
         '评价维度：物流、包装、质量”。截图见 2.1.6 图 2-13。')
if os.path.exists(os.path.join(SHOT, 'llm-analyze-real.png')):
    zyx_image(os.path.join(SHOT, 'llm-analyze-real.png'), 14.6, '图 3-1　评论分析真实模型调用结果（positive / 0.95 / 物流、包装、质量）')

zyx_heading('3.3　项目总结', 2)
zyx_body('本项目完成了从静态界面复刻到全栈应用的完整闭环：前台 54 个页面、后端 110 个接口、MySQL 36 张表、'
         '85 条提示词记录、接口测试与 DevTools 截图、Git 公开仓库。必选的首页、列表、详情、登录、注册、个人中心全部具备；'
         '后台三实体 CRUD、搜索、分页、Canvas 仪表盘、未登录拦截均可现场演示；LLM 三类功能均真实调用后端接口，'
         '密钥不暴露在前端。')
zyx_body('主要难点与解决：①移动端像素级还原：通过 DevTools 440×956 设备模式逐页对照原图，反复调整导航高度、'
         '图标填充、视频比例与文案位置；②详情页 URL 传参与数据驱动：统一用 URLSearchParams 读取 id，'
         '列表与详情共用同一套接口；③登录态与角色：用 scrypt + HS256 令牌 + requireAdmin 中间件，'
         '前端统一处理 401 / 403；④数据一致性：把标题、封面、价格、状态等字段全部放入数据库并由接口返回，'
         '避免切换对象时图文不一致；⑤LLM 稳定性：服务端做字段校验、重试与兜底，并提供 Mock 模式便于无 Key 联调。')

zyx_heading('3.4　JavaScript 效果与动画明细', 2)
zyx_body('JavaScript 效果共 10 个，覆盖 tab 切换、搜索过滤、表单校验、本地存储、滚动 / 滑动监听、分页、'
         'Canvas 图表与 SSE 流式输出等类型。明细见表 3-1。', after=4)
zyx_table(
    ['编号', '效果', '页面 / 文件', '触发方式'],
    [
        ('1', '频道 tab 切换（推荐 / 关注 / 大连）', 'index.html / zyx_feed.js', '点击顶部频道，重新请求 /api/videos'),
        ('2', '上下滑视频切换', 'index.html / zyx_video-player.js', 'wheel、touchstart'),
        ('3', '点赞 / 收藏 / 关注 / 转发', 'zyx_interactions.js', '点击右侧互动按钮，写 /api/community/*'),
        ('4', '评论弹层与评论列表', 'zyx_cmt-sheet.js', '点击评论按钮，打开 / 关闭弹层'),
        ('5', '聚合搜索与分类过滤', 'search.html / zyx_search.js', '输入关键词 + 回车，调用 /api/search'),
        ('6', '登录 / 注册表单校验', 'zyx_auth.js', 'submit 事件，校验昵称、邮箱、密码'),
        ('7', 'localStorage 登录态', 'zyx_fullstack-api.js', '登录写入 token，刷新后读取并恢复'),
        ('8', '后台搜索、分页、CRUD', 'zyx_admin.js', '输入搜索、切换页码、提交表单'),
        ('9', 'Canvas 仪表盘图表', 'zyx_admin.js', '页面加载后按 /api/admin/stats 绘制'),
        ('10', 'SSE 流式输出与停止生成', 'zyx_ai-chat.js', '发送消息 / 点击停止按钮'),
    ],
    widths=[1.3, 5.6, 4.2, 4.1], font_size=8.5, align=['c', 'l', 'l', 'l']
)
zyx_caption('表 3-1　JavaScript 效果清单')

zyx_body('动画共 8 处，覆盖 Canvas、transition、animation 三类。明细见表 3-2。', after=4)
zyx_table(
    ['编号', '动画', '类型', '触发 / 参数'],
    [
        ('1', '后台柱状图生长', 'Canvas + requestAnimationFrame', '进入仪表盘后 0 → 目标值，约 0.6s'),
        ('2', '首页唱片旋转', 'animation zyx_disc_spin', '常驻，6s linear infinite'),
        ('3', '双击点赞红心', 'animation zyx_feed_heart_pop', '双击视频，0.6s ease-out'),
        ('4', '评论弹层滑入', 'transition transform', '点击评论，0.25s ease'),
        ('5', '按钮悬停 / 按下反馈', 'transition', 'hover / active，0.2s ease'),
        ('6', '骨架卡片脉冲', 'animation zyx-pulse', '加载中，1.5s infinite'),
        ('7', '页面淡入', 'animation zyx_x_fade', '页面加载，0.35s ease-out'),
        ('8', '直播状态闪烁', 'animation live-blink', '直播中，1.2s infinite'),
    ],
    widths=[1.3, 4.6, 5.6, 4.7], font_size=8.5, align=['c', 'l', 'l', 'l']
)
zyx_caption('表 3-2　动画清单')

zyx_heading('3.5　页面相似度与创新点', 2)
zyx_body('页面相似度：项目选择“还原已有实现”路径，参考原图为抖音 App 真机截图（首页、团购列表、视频详情、个人主页、'
         '登录页、更多页，见 2.1），实现图与原型图逐页对照。首页、登录页、个人主页、更多页在布局、配色、图标风格、'
         '底部导航上保持较高一致性；列表与详情按抖音的信息层级改写为作品场景。所有页面文字均由 HTML + CSS 实现，'
         '没有用带文字的截图充当页面图片。')
zyx_body('创新点：①AI 创作助手支持多轮对话、SSE 流式输出、停止生成、上下文预算裁剪与早期消息压缩；'
         '②评论情感分析采用 Harness Engineering 思路，固定 JSON 结构、字段校验、最多 3 次重试、低置信度人工复核标记；'
         '③观看、电商、直播、团购、创作、消息、钱包形成完整业务闭环，而不是只有列表与详情；'
         '④存储四级降级（Supabase → MySQL → SQLite → 内存）与多平台 LLM 切换，换机器也能运行；'
         '⑤普通用户 / 管理员角色区分，后台接口未登录 401、非管理员 403，前端页面同步拦截。')

zyx_heading('3.6　测试与兼容性', 2)
zyx_body('功能测试：逐项验证首页三档切换、上下滑、点赞 / 收藏 / 关注、评论、列表搜索与分页、详情 URL 传参、'
         '登录 / 注册 / 刷新保持、个人资料编辑、后台三实体 CRUD、未登录拦截、仪表盘图表、LLM 对话与评论分析。'
         '接口测试使用 Postman 与 curl，核对 code、msg、data 与 HTTP 状态码；数据库改动后查询表结构与行数。')
zyx_body('兼容性测试：在 Chrome 与 Edge 中运行，使用 DevTools 设备模式检查 440×956（iPhone 16 Pro Max）、'
         '375×812、768×1024 与 1440×900 四种视口；页面在 375 宽度下不出现横向滚动，图片与卡片正常缩放。'
         '安全测试：清除 localStorage 后访问 zyx_admin.html 会跳转登录页；不带令牌请求 /api/admin/* 返回 401；'
         '普通用户令牌请求后台返回 403；上传非图片文件被拒绝。')

zyx_heading('3.7　不足与改进', 2)
zyx_body('不足：①部分互动数据（点赞、收藏、关注、评论、私信）使用 JSON 文件持久化，适合演示但并发能力有限，'
         '后续可迁移到 MySQL 表；②AI 客服的知识库以提示词为主，未接入向量检索；③页面以移动端 440 宽度为主，'
         '桌面端只是居中展示，未做完整响应式；④演示视频尚未录制，发布以 Git 仓库为主，未部署可在线调用的后端。')
zyx_body('改进方向：把互动数据迁入数据库并增加索引；为客服增加订单 / 商品知识库与检索；补充桌面端布局；'
         '将后端部署到支持 Node.js 的云平台并配置环境变量，使外网可直接体验完整功能。')

# ============================================================
# 附录 A
# ============================================================
zyx_page_break()
zyx_heading('附录 A　接口测试与移动端运行截图', 1)
zyx_body('说明：以下截图均来自本机真实运行。Postman 截图展示请求地址、请求头 / 请求体与响应；'
         'DevTools 截图顶部显示访问 URL 与设备型号 iPhone 16 Pro Max 440×956。')

zyx_heading('A.1　Postman 接口测试截图', 2)
zyx_image(os.path.join(SHOT, 'postman-health.png'), 14.6, '图 A-1　GET /api/health：200 OK，mode=mysql、mock=false')
zyx_image(os.path.join(SHOT, 'postman-login.png'), 14.6, '图 A-2　POST /api/auth/login：200 OK，返回 token 与管理员用户')
zyx_image(os.path.join(SHOT, 'postman-videos-list.png'), 14.6, '图 A-3　GET /api/videos：200 OK，返回分页列表')
zyx_image(os.path.join(SHOT, 'postman-video-detail.png'), 14.6, '图 A-4　GET /api/videos/1：200 OK，返回详情')
zyx_image(os.path.join(SHOT, 'postman-admin-no-token.png'), 14.6, '图 A-5　GET /api/admin/videos 未带令牌：401 拦截')

zyx_heading('A.2　DevTools 手机模式运行截图', 2)
zyx_image(os.path.join(SHOT, 'report-index.png'), 14.6, '图 A-6　首页 index.html：推荐流、频道导航、底部导航')
zyx_image(os.path.join(SHOT, 'report-list.png'), 14.6, '图 A-7　列表页 list.html：搜索、分类、双列卡片')
zyx_image(os.path.join(SHOT, 'report-detail.png'), 14.6, '图 A-8　详情页 detail.html?id=1：URL 传参加载')
zyx_image(os.path.join(SHOT, 'report-profile.png'), 14.6, '图 A-9　个人中心 profile.html：登录态下的资料与作品')
zyx_image(os.path.join(SHOT, 'report-admin.png'), 14.6, '图 A-10　后台 zyx_admin.html：统计卡片与 Canvas 图表')

# 保存
doc.save(OUT)
print('saved:', OUT, os.path.getsize(OUT))
