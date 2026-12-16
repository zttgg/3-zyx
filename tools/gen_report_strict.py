# -*- coding: utf-8 -*-
"""
姓名：赵雨欣 | 学号：24001011029 |
时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
"""
"""
gen_report_strict.py —— 严格按《高级网页设计I 三级项目报告2026》模板原件生成项目报告

做法：
  1. 以模板原件 .doc（父目录未修改的版本）为底稿，经 Word 另存为 .docx，保留页眉校徽、页脚页码与全部样式；
  2. 填写封面（学号 / 姓名）与“一、项目需求和实现”信息表；
  3. 逐字保留模板 2.1 / 2.2 的每一个标题与占位标签（首页原图、首页实现图、……、AI 工具使用截图），
     在每个标签下方放入对应截图、图注与说明；
  4. 按模板顺序写“三、AI 使用说明与项目总结”。
输出：项目根目录 24001011029-赵雨欣-项目报告.docx / .pdf
"""
import copy
import os
import sys
import tempfile

from docx import Document
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from docx.table import Table
from docx.text.paragraph import Paragraph

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.path.join(ROOT, 'screenshots')
OUT_DOCX = os.path.join(ROOT, '24001011029-赵雨欣-项目报告.docx')
OUT_PDF = os.path.join(ROOT, '24001011029-赵雨欣-项目报告.pdf')

# 模板原件：从项目目录向上查找；原件 53464 字节（50 段），项目目录内的旧副本（53428 字节）被改过，仅在找不到原件时使用
def pick_template():
    cands = []
    cur = ROOT
    for _ in range(6):
        p = os.path.join(cur, '高级网页设计I 三级项目报告2026.doc')
        if os.path.exists(p):
            cands.append(p)
        nxt = os.path.dirname(cur)
        if nxt == cur:
            break
        cur = nxt
    if not cands:
        raise FileNotFoundError('未找到报告模板')
    for p in cands:
        if os.path.getsize(p) == 53464:
            return p
    return cands[0]


TEMPLATE = pick_template()


# ============================================================
# 模板加载：.doc → .docx（Word），保留页眉校徽、页脚页码与样式
# ============================================================
def load_template_docx():
    tmp = os.path.join(tempfile.gettempdir(), 'zyx_report_template_strict.docx')
    import win32com.client
    word = win32com.client.DispatchEx('Word.Application')
    word.Visible = False
    word.DisplayAlerts = 0
    d = word.Documents.Open(os.path.abspath(TEMPLATE), ReadOnly=True, AddToRecentFiles=False)
    d.SaveAs2(tmp, FileFormat=16)  # wdFormatXMLDocument
    d.Close(False)
    word.Quit()
    return Document(tmp)


doc = load_template_docx()
body = doc.element.body
sectPr = body.find(qn('w:sectPr'))


# ============================================================
# 基础工具
# ============================================================
def set_font(run, east='宋体', latin='Times New Roman', size=10.5, bold=None, color=None):
    run.font.name = latin
    rPr = run._element.get_or_add_rPr()
    rFonts = rPr.get_or_add_rFonts()
    rFonts.set(qn('w:eastAsia'), east)
    run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if color is not None:
        run.font.color.rgb = color
    return run


def clear_indent(paragraph):
    pPr = paragraph._p.pPr
    if pPr is None:
        return
    ind = pPr.find(qn('w:ind'))
    if ind is None:
        return
    for attr in ('w:firstLineChars', 'w:leftChars', 'w:rightChars', 'w:hangingChars'):
        if ind.get(qn(attr)) is not None:
            del ind.attrib[qn(attr)]


def set_cell_text(cell, text, size=10.5, bold=False, align=WD_ALIGN_PARAGRAPH.LEFT,
                  east='宋体', latin='Times New Roman'):
    p = cell.paragraphs[0]
    p.alignment = align
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.0
    clear_indent(p)
    for r in list(p.runs):
        r._element.getparent().remove(r._element)
    set_font(p.add_run(str(text)), east=east, latin=latin, size=size, bold=bold)
    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER


# ============================================================
# 1. 封面：学号 / 姓名
# ============================================================
cover = doc.tables[0]
set_cell_text(cover.cell(0, 1), '24001011029', size=9, align=WD_ALIGN_PARAGRAPH.CENTER, east='黑体')
set_cell_text(cover.cell(0, 3), '赵雨欣', size=9, align=WD_ALIGN_PARAGRAPH.CENTER, east='黑体')


# ============================================================
# 2. “一、项目需求和实现”信息表：按模板 14 行逐项填写
# ============================================================
META = [
    '抖音 App 界面复刻与 LLM 全栈应用',
    '□ 给定题目　　☑ 自拟题目（原型：抖音 App 真机截图）',
    '□ PC 端　　☑ 移动端',
    '☑ 全栈（Node.js + Express + MySQL 8.0）　　□ Baas　　□ mock',
    'Trae、Codex、豆包（Doubao）',
    'DeepSeek-V4.1-Flash、GPT-6 (Codex)、Doubao-Seed-2.1、Tencent Hunyuan Hy'
    '（项目运行调用：火山引擎方舟 doubao-seed-2-1-turbo-260628，可切换硅基流动 / 七牛云）',
    'https://zttgg.github.io/3-zyx/　源码仓库：https://github.com/zttgg/3-zyx',
    '53 个（后台管理页 zyx_admin.html 另计 1 个）',
    '10 个，包括：频道 tab 切换、上下滑视频切换、点赞 / 收藏 / 关注 / 转发、评论弹层与评论列表、'
    '聚合搜索与分类过滤、登录 / 注册表单校验、localStorage 登录态、后台搜索分页 CRUD、'
    'Canvas 仪表盘图表、SSE 流式输出与停止生成（用途与触发方式见 3.4）',
    '8 处（Canvas 图表生长、唱片旋转、双击点赞红心、评论弹层滑入、按钮反馈、骨架脉冲、'
    '页面淡入、直播状态闪烁；触发条件 / 时长 / 缓动见 3.4）',
    '79 个',
    '3 个（作品、分类、用户）',
    'JWT + scrypt 鉴权与用户 / 管理员角色区分、SSE 流式输出与中断、评论结构化分析（校验 / 重试 / 兜底）、'
    'MySQL → SQLite → 内存三级降级、Canvas 手绘图表、多平台 LLM 切换；商城 / 直播 / 团购 / 钱包业务闭环',
    '2026年11月19日　至　2026年12月16日',
]
info = doc.tables[1]
assert len(info.rows) == len(META) == 14
for row, value in zip(info.rows, META):
    set_cell_text(row.cells[1], value, size=10.5, bold=False, align=WD_ALIGN_PARAGRAPH.LEFT)
    trPr = row._tr.get_or_add_trPr()
    trPr.append(trPr.makeelement(qn('w:cantSplit'), {}))


# ============================================================
# 3. 记录模板正文（按原文查找，兼容原版 50 段模板），清空信息表之后的内容
# ============================================================
tpl_paras = {}
for p in doc.paragraphs:
    if p.text not in tpl_paras:
        tpl_paras[p.text] = copy.deepcopy(p._p)

seen_info = False
for child in list(body.iterchildren()):
    if child is info._tbl:
        seen_info = True
        continue
    if seen_info and child.tag != qn('w:sectPr'):
        body.remove(child)

T_LABEL = '首页原图'  # 模板中标签段落的样式样本：黑体加粗、段前 6 磅


def add_tpl(text, new_text=None, keep_next=True, page_break=False):
    """按模板原段落克隆一段（保留模板字体、字号、段距、样式）。"""
    el = copy.deepcopy(tpl_paras[text])
    sectPr.addprevious(el)
    p = Paragraph(el, doc)
    if new_text is not None:
        runs = p.runs
        if runs:
            runs[0].text = new_text
            for r in runs[1:]:
                r._element.getparent().remove(r._element)
        else:
            set_font(p.add_run(new_text), size=10.5)
    p.paragraph_format.first_line_indent = Pt(0)
    if keep_next:
        p.paragraph_format.keep_with_next = True
    if page_break:
        p.paragraph_format.page_break_before = True
    return p


def add_label(text):
    """新增一个与模板标签同样式的加粗小标签（如“原型图”“注册页实现图”）。"""
    return add_tpl(T_LABEL, new_text=text, keep_next=True)


def add_body(text='', indent=True, after=4, bold=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY):
    p = doc.add_paragraph()
    p.alignment = align
    pf = p.paragraph_format
    pf.first_line_indent = Pt(21) if indent else Pt(0)
    pf.space_before = Pt(0)
    pf.space_after = Pt(after)
    clear_indent(p)
    if text:
        set_font(p.add_run(text), size=10.5, bold=bold)
    return p


def add_subhead(text, size=11):
    p = doc.add_paragraph(style='Subhead')
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.keep_with_next = True
    set_font(p.add_run(text), east='黑体', size=size, bold=True)
    return p


def add_picture(paragraph, filename, width_cm):
    path = os.path.join(SHOT, filename)
    if not os.path.exists(path):
        raise FileNotFoundError(path)
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pf = paragraph.paragraph_format
    pf.first_line_indent = Pt(0)
    pf.left_indent = Pt(0)
    pf.space_before = Pt(4)
    pf.space_after = Pt(0)
    pf.line_spacing = 1.0
    pf.keep_with_next = True
    clear_indent(paragraph)
    paragraph.add_run().add_picture(path, width=Cm(width_cm))


def add_caption(text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.line_spacing = 1.0
    set_font(p.add_run(text), size=9, color=RGBColor(0x59, 0x59, 0x59))
    return p


def add_image(filename, width_cm, caption=None):
    p = doc.add_paragraph()
    add_picture(p, filename, width_cm)
    if caption:
        add_caption(caption)
    return p


def add_table(headers, rows, widths, font_size=9, aligns=None):
    """带边框、表头底纹的三线风格表格；widths 单位 cm，合计不超过 14.6。"""
    t = doc.add_table(rows=1 + len(rows), cols=len(headers))
    t.style = 'Table Grid'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    if aligns is None:
        aligns = ['c'] * len(headers)
    amap = {'l': WD_ALIGN_PARAGRAPH.LEFT, 'c': WD_ALIGN_PARAGRAPH.CENTER}

    def fill(cell, text, bold=False, shade=None, align='l'):
        cell.width = Cm(widths[cell_idx[0]])
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.alignment = amap[align]
        p.paragraph_format.first_line_indent = Pt(0)
        p.paragraph_format.space_before = Pt(1)
        p.paragraph_format.space_after = Pt(1)
        p.paragraph_format.line_spacing = 1.0
        clear_indent(p)
        set_font(p.add_run(str(text)), size=font_size, bold=bold)
        if shade:
            tcPr = cell._tc.get_or_add_tcPr()
            shd = OxmlElement('w:shd')
            shd.set(qn('w:val'), 'clear')
            shd.set(qn('w:color'), 'auto')
            shd.set(qn('w:fill'), shade)
            tcPr.append(shd)

    cell_idx = [0]
    for ci, h in enumerate(headers):
        cell_idx[0] = ci
        fill(t.rows[0].cells[ci], h, bold=True, shade='F2F2F2', align='c')
    # 表头跨页重复
    trPr = t.rows[0]._tr.get_or_add_trPr()
    trPr.append(trPr.makeelement(qn('w:tblHeader'), {}))
    for ri, row in enumerate(rows, start=1):
        for ci, val in enumerate(row):
            cell_idx[0] = ci
            fill(t.rows[ri].cells[ci], val, align=aligns[ci])
        trPr = t.rows[ri]._tr.get_or_add_trPr()
        trPr.append(trPr.makeelement(qn('w:cantSplit'), {}))
    for ci, w in enumerate(widths):
        for row in t.rows:
            row.cells[ci].width = Cm(w)
    return t


# ============================================================
# 4. 二、项目实现与发布 —— 完全按模板顺序填充
# ============================================================
add_tpl('二、项目实现与发布', page_break=True)
add_tpl('2.1　页面截图与说明（一个页面有原图)')

# ---------- 2.1.1 首页 ----------
add_tpl('2.1.1　首页')
add_tpl('首页原图')
add_image('prototype-home-clean.png', 5.2, '图 2-1　抖音 App 首页原图（真机截图）')
add_tpl('首页实现图')
add_image('report-index.png', 14.6, '图 2-2　首页实现图（http://localhost:8029/index.html，Edge DevTools 手机模式 440×956）')
add_body('首页是抖音 App 的核心页面，包含顶部频道导航、右侧作者与互动栏、底部文案与背景音乐、底部五栏导航。'
         '实现时保留了“热点 / 直播 / 大连 / 团购 / 关注 / 商城 / 推荐”频道结构、右侧点赞 / 评论 / 收藏 / 转发 / 拍同款、'
         '左下作者与话题、底部导航的首页交换图标与空心加号。原图为本机抖音 App 真机截图，实现图为 index.html 在 Edge DevTools 手机模式下的运行效果。')
add_body('首页数据由 GET /api/videos 驱动，视频与 videos/ 目录下的本地 mp4 文件一一对应；点赞、收藏、关注、评论调用 /api/community/*；'
         '频道切换会重新请求并按 location、关注关系过滤。', after=8)

# ---------- 2.1.2 栏目 / 列表页 ----------
add_tpl('2.1.2　栏目 / 列表页')
add_label('原型图')
add_image('prototype-list-clean.png', 5.2, '图 2-3　抖音团购列表原型图（真机截图）')
add_tpl('栏目 / 列表页实现图')
add_image('report-list.png', 14.6, '图 2-4　栏目 / 列表页实现图（http://localhost:8029/list.html）')
add_body('列表页参考抖音团购频道的“搜索 + 分类 + 双列卡片”信息结构，改写为作品列表：顶部提供返回、搜索结果、回到首页、'
         '登录 / 注册、内容后台入口；主体提供关键词搜索、分类筛选、精选作品双列卡片与分页。卡片中的标题、作者、播放量、标签均来自 '
         'GET /api/videos，不写死在 HTML 中。')
add_body('列表页支持关键词 q、分类 category、页码 page、每页数量 pageSize 四个参数；点击卡片跳转 detail.html?id=，'
         '由详情页按 id 加载，符合“一份模板对应多条数据”的要求。', after=8)

# ---------- 2.1.3 内容 / 详情页 ----------
add_tpl('2.1.3　内容 / 详情页')
add_label('原型图')
add_image('prototype-detail-clean.png', 5.2, '图 2-5　抖音视频详情原型图（真机截图）')
add_tpl('内容 / 详情页实现图')
add_image('report-detail.png', 13.4, '图 2-6　内容 / 详情页实现图（http://localhost:8029/detail.html?id=1；左：页面上部，右：详情信息与相关推荐）')
add_body('详情页参考抖音视频详情的信息层级：全屏视频 / 封面、右侧互动栏、作者与文案、地点与音乐。实现页在此基础上增加了标题、简介、分类、'
         '播放量、标签与相关推荐，详情内容明显多于列表卡片。页面通过 URLSearchParams 读取 id，再调用 GET /api/videos/:id 加载，'
         '刷新或直接粘贴带 id 的地址都能正确显示。')
add_body('详情页还提供点赞、收藏、评论、关注与相关推荐；相关推荐按同一分类查询，点击后带新的 id 重新加载。', after=8)

# ---------- 2.1.4 个人中心（我的） ----------
add_tpl('2.1.4　个人中心（我的）')
add_label('原型图')
add_image('prototype-profile.png', 5.2, '图 2-7　抖音个人主页原型图（真机截图）')
add_tpl('个人中心（我的）实现图')
add_image('report-profile.png', 14.6, '图 2-8　个人中心（我的）实现图（http://localhost:8029/profile.html）')
add_body('个人中心参考抖音个人主页的封面、头像、统计、功能宫格、作品标签页结构。实现页保留封面与头像、获赞 / 互关 / 关注 / 粉丝、编辑主页、'
         '我的订单 / 观看历史 / 我的钱包 / 我的预约 / 全部功能、签到横幅、作品 / 日常 / 推荐 / 收藏 / 喜欢标签、私密作品与草稿箱。'
         '登录后通过 GET /api/auth/me 读取当前用户资料并覆盖默认展示。')
add_body('个人资料支持头像、封面、名字、简介、性别、生日、所在地、抖音号、手机号编辑，保存到 zyx_app_users 后个人主页同步显示；'
         '修改密码需要校验当前密码，成功后清除令牌重新登录。', after=8)

# ---------- 2.1.5 登录 / 注册页 ----------
add_tpl('2.1.5　登录 / 注册页')
add_label('登录页原型图')
add_image('prototype-login-clean.png', 5.2, '图 2-9　抖音登录页原型图（真机截图）')
add_tpl('登录 / 注册页实现图')
add_image('report-login.png', 14.6, '图 2-10　登录页实现图（http://localhost:8029/login.html）')
add_label('注册页实现图')
add_image('report-register.png', 14.6, '图 2-11　注册页实现图（http://localhost:8029/register.html）')
add_body('登录页按抖音登录页还原：关闭 / 帮助、登录标题、手机号输入、密码登录切换、验证并登录按钮、协议勾选、第三方登录与找回账号、底部数字键盘。'
         '注册页包含手机号、昵称、密码、确认密码、协议勾选与注册按钮，校验规则与后端一致。')
add_body('说明：抖音登录页注明“未注册的手机号验证通过后将自动注册”，真机原图没有独立注册页；注册页是作业要求的独立页面，'
         '原型沿用抖音登录页的表单风格与校验规则。')
add_body('登录成功返回 HS256 令牌与用户信息，令牌保存到 localStorage；注册默认 role=user，管理员账号由后端按 .env 初始化。'
         '密码使用 scrypt 加盐哈希，数据库中不保存明文。', after=8)

# ---------- 2.1.6 其他页面 ----------
add_tpl('2.1.6　其他页面')
add_tpl('其他页面实现图（如LLM调用）')
add_image('report-search.png', 14.6, '图 2-12　搜索结果页（http://localhost:8029/search.html）')
add_image('report-ai-chat.png', 14.6, '图 2-13　AI 创作助手（LLM 流式多轮对话，http://localhost:8029/zyx_ai-chat.html）')
add_image('report-ai-analyze.png', 14.6, '图 2-14　评论情感分析（LLM 结构化输出，http://localhost:8029/zyx_ai-analyze.html）')
add_image('devtools-mall-service.png', 14.6, '图 2-15　抖音商城在线客服（LLM 多轮问答，http://localhost:8029/zyx_mall-service.html）')
add_body('除必选页面外，项目还实现了搜索、AI 创作助手、评论情感分析、在线客服等页面。搜索结果页调用 GET /api/search 聚合搜索视频、用户、话题、商品与直播；'
         'AI 创作助手、评论情感分析和在线客服通过后端 /api/ai/* 调用大模型，支持流式输出与结构化结果展示。'
         '实现图均来自 Edge DevTools 手机模式（iPhone 16 Pro Max 440×956）。', after=8)

# ---------- 2.2 其他佐证截图 ----------
add_tpl('2.2　其他佐证截图')

# 2.2.1 项目目录结构
add_tpl('2.2.1　项目目录结构')
add_tpl('项目目录结构截图')
add_image('report-dir.png', 14.6, '图 2-16　项目目录结构（git ls-files 实际文件清单）')
add_body('项目采用前后端分离目录：frontend/ 存放页面、样式、脚本、图片、视频、字体与上传文件；backend/ 按 routes（路由定义）、'
         'controllers（请求处理与参数校验）、services（LLM 调用、评论分析、提示词）、models（数据访问与存储）、utils（令牌鉴权与安全工具）分层，'
         '并包含 Express 入口 server.js 与 sql/ 建表脚本；根目录存放 agents.md、README.md、提示词 / 接口 / 数据库三份记录文档及交付副本。'
         '源码包不包含 node_modules、.env 与 backend/data。', after=8)

# 2.2.2 提示词记录文件
add_tpl('2.2.2　提示词记录文件')
add_tpl('提示词记录文件截图')
add_image('report-prompt.png', 14.6, '图 2-17　提示词记录文件节选（zhaoyuxin_prompt.md）')
add_body('提示词记录文件为项目根目录 zhaoyuxin_prompt.md，按“时间 | 提示词全文 | 大模型名称”追加记录，共 110 条，覆盖需求澄清、页面还原、'
         '接口补全、问题修复、报告整理等阶段；交付版另存为 24001011029-赵雨欣-prompt.md。各模型记录条数见表 2-1。')
add_table(
    ['大模型', '记录条数', '主要用途'],
    [
        ('DeepSeek-V4.1-Flash', '55', '页面还原、接口与数据层、问题修复、报告与文档'),
        ('Tencent Hunyuan Hy', '34', '项目初始化、页面骨架、基础交互'),
        ('GPT-6 (Codex)', '13', '界面比例调整、个人主页还原、问题修复'),
        ('Doubao-Seed-2.1', '4', '抖音功能清单梳理与补全'),
        ('deepseek-flash', '4', '交付前清理、导出、实测与报告生成'),
        ('合计', '110', '——'),
    ],
    widths=[4.4, 2.2, 8.0], font_size=9, aligns=['l', 'c', 'l'])
add_caption('表 2-1　提示词记录中的模型分布')

# 2.2.3 数据库记录 / 数据文件
add_tpl('2.2.3　数据库记录 / 数据文件')
add_tpl('数据库表与测试数据截图')
add_image('report-db.png', 14.6, '图 2-18　MySQL 数据表与 zyx_videos 测试数据（实际查询）')
add_body('当前运行环境为 MySQL 8.0（库名 douyin_llm），共 36 张 zyx_ 前缀表；导出的 database.sql 含 396 行测试数据，每张表至少 8 条。'
         '建表与 INSERT 语句按执行顺序记录在 backend/zyx_database.md，另导出 24001011029-赵雨欣-database.sql，可仅凭文档在新机器上重建数据库。')
add_body('数据分组：账号与鉴权（zyx_app_users、zyx_user_settings、zyx_wallet、zyx_wallet_logs）、内容（zyx_videos、zyx_categories、zyx_news、zyx_gallery、zyx_music）、'
         'AI（zyx_sessions、zyx_messages、zyx_comment_analyses）、互动（zyx_favorite_folders、zyx_favorite_items、zyx_watch_later、zyx_playback_settings、zyx_cast_logs、'
         'zyx_collections、zyx_collection_items）、电商（zyx_products、zyx_product_reviews、zyx_cart、zyx_orders、zyx_order_items、zyx_groupbuy、zyx_groupbuy_orders）、'
         '直播（zyx_lives、zyx_live_gifts、zyx_live_messages、zyx_live_gift_logs）、创作（zyx_subtitles、zyx_templates、zyx_work_metrics）、'
         '消息（zyx_notifications、zyx_group_chats、zyx_group_messages）。点赞 / 收藏 / 关注 / 评论 / 私信等演示态互动由 models/community-store.js 写入 '
         'backend/data/zyx_community.json；登录、个人资料、后台管理等涉及个人信息的接口均需登录后访问，其余业务数据均在 MySQL。', after=8)

# 2.2.4 接口测试
add_tpl('2.2.4　接口测试')
add_tpl('接口测试截图')
add_body('接口使用 Postman 逐个测试，保存请求地址、请求头 / 请求体与响应截图。测试覆盖健康检查、作品列表 / 详情 / 搜索、登录、后台统计、'
         '未登录拦截、评论分析等。主要结果见表 2-2，截图见图 2-19 至图 2-22。')
add_table(
    ['方法', '接口', '状态码', '结果'],
    [
        ('GET', '/api/health', '200', 'code=0，mode=mysql，mock=false'),
        ('GET', '/api/videos?page=1&pageSize=3', '200', 'code=0，返回 total 与 list'),
        ('GET', '/api/videos/1', '200', 'code=0，返回“大连海边日落”详情'),
        ('GET', '/api/videos/search?q=日落', '200', 'code=0，命中 id=1'),
        ('POST', '/api/auth/login', '200', 'code=0，返回 token 与 role=admin'),
        ('GET', '/api/admin/stats（带令牌）', '200', 'code=0，返回作品 / 分类 / 用户统计与近 7 天新增'),
        ('GET', '/api/admin/videos（无令牌）', '401', 'code=4010，验证后台鉴权拦截'),
        ('POST', '/api/ai/analyze', '200', 'code=0，sentiment=positive，confidence=0.95'),
    ],
    widths=[1.5, 5.6, 1.5, 6.0], font_size=8.5, aligns=['c', 'l', 'c', 'l'])
add_caption('表 2-2　接口测试结果')
add_image('postman-health.png', 14.6, '图 2-19　GET /api/health：200 OK，mode=mysql、mock=false')
add_image('postman-videos-list.png', 14.6, '图 2-20　GET /api/videos：200 OK，返回分页列表')
add_image('postman-admin-no-token.png', 14.6, '图 2-21　GET /api/admin/videos 未带令牌：401 拦截')
add_image('postman-admin-stats.png', 14.6, '图 2-22　GET /api/admin/stats：200 OK，仪表盘真实数据')
add_body('接口统一返回 { code, msg, data }，code=0 表示成功；未登录访问后台接口返回 401，非管理员返回 403。', after=8)

# 2.2.5 后台管理与仪表盘
add_tpl('2.2.5　后台管理与仪表盘')
add_tpl('后台管理 / 仪表盘截图')
add_image('report-admin.png', 14.6, '图 2-23　后台管理与仪表盘（http://localhost:8029/zyx_admin.html，统计与 Canvas 图表）')
add_body('后台 zyx_admin.html 登录后显示统计卡片、分类分布柱状图、近 7 天新增柱状图与作品 / 分类 / 用户三个管理标签页。每个实体都支持搜索、分页、新增、编辑、删除；'
         '作品管理覆盖列表与详情使用的主要字段，用户管理可设置角色与状态。未登录访问后台接口返回 401，非管理员返回 403，前端会清除令牌并跳转登录页。', after=8)

# 2.2.6 项目发布(二选一）
add_tpl('2.2.6　项目发布(二选一）')
add_body('本项目采用“GitHub Pages 在线发布 + Git 版本管理”。通过 .github/workflows/static-pages.yml，推送 main 分支后自动把 frontend/ 发布到 GitHub Pages，'
         '公开访问地址为 https://zttgg.github.io/3-zyx/，在任意联网设备上都能打开首页、登录 / 注册等静态页面，不依赖本机 localhost；'
         '源码仓库为 https://github.com/zttgg/3-zyx，提交按 feat / fix / docs / refactor / chore 前缀拆分，保留了从初始化到报告整理的完整开发过程。'
         '.env、node_modules、backend/data 已通过 .gitignore 排除。')
add_tpl('Git 提交记录截图')
add_image('report-git.png', 14.6, '图 2-24　Git 提交记录（git log --oneline --graph）')
add_image('report-github-commits.png', 14.6, '图 2-25　GitHub 提交历史页面（https://github.com/zttgg/3-zyx/commits/main）')
add_tpl('发布网址在线访问截图')
add_image('report-pages-online.png', 5.0, '图 2-26　发布网址在线访问（https://zttgg.github.io/3-zyx/，手机浏览器在线打开）')
add_image('report-github.png', 14.6, '图 2-27　GitHub 公开仓库页面（https://github.com/zttgg/3-zyx）')
add_body('部署说明：GitHub Pages 托管 frontend/ 静态资源，HTML、CSS、JavaScript、图片、视频与字体随仓库一起发布；后端 Node.js + Express + MySQL 需运行在支持 Node.js 的环境中，'
         '不能直接运行在静态托管平台。前端接口统一使用相对路径 /api/*，前后端同源部署时无需修改代码；无后端时首页使用本地兜底数据展示，'
         '列表、详情、登录、互动、后台等依赖接口的功能以本地启动后端后的联调结果为准（接口测试见 2.2.4）。')
add_body('本地运行方式：进入 backend 目录执行 npm install，按 .env.example 配置数据库与 LLM Key，执行 npm start 后访问 http://localhost:8029/index.html。'
         '若部署到支持 Node.js 的平台，保持前后端同源即可，接口使用相对路径，不需要修改前端代码。', after=8)

# 2.2.7 AI 工具使用过程
add_tpl('2.2.7　AI 工具使用过程')
add_tpl('AI 工具使用截图')
add_image('report-ai-tool.png', 14.6, '图 2-28　Trae IDE 中使用 AI 编程工具辅助开发（右侧为本地接口预览与调试）')
add_body('开发过程中使用 Trae、Codex、豆包等 AI 编程工具，模型包括 DeepSeek-V4.1-Flash、GPT-6 (Codex)、Doubao-Seed-2.1、Tencent Hunyuan Hy。'
         '每次指令与模型名称追加到 zhaoyuxin_prompt.md，共 110 条；AI 生成代码没有直接采用，而是经过浏览器控制台、Postman / curl、数据库查询与人工点击验证后再修改。'
         'AI 使用说明与项目总结见第三部分。', after=8)

# ============================================================
# 5. 三、AI 使用说明与项目总结
# ============================================================
add_tpl('三、AI 使用说明与项目总结')

add_subhead('3.1　AI 工具使用过程')
add_body('本项目使用 Trae、Codex、豆包作为 AI 编程工具，使用的大模型包括 DeepSeek-V4.1-Flash、GPT-6 (Codex)、Doubao-Seed-2.1 与 Tencent Hunyuan Hy。'
         '开发前先在 agents.md 中约定目录结构、zyx_ 命名前缀、安全红线与文档留证规则；每次向 AI 发出开发指令后，把时间、提示词全文和模型名称追加到 zhaoyuxin_prompt.md。'
         'AI 生成的代码没有直接采用：后端接口用 Postman / curl 请求核对 code、msg、data；前端用浏览器控制台查看请求与响应，再逐页点击验证；数据库改动后查询表结构与测试数据。')
add_body('提示词记录共 110 条，覆盖项目初始化与规则、页面还原与导航、全栈接口与数据库、功能补全与业务闭环、问题修复与细节调整、文档与报告整理等阶段。'
         '典型修正包括：底部导航图标从轮廓改为填充、发布按钮改为白色描边空心加号、首页视频进度条与左下文案位置反复调整、个人主页作品封面与头像替换为真实素材、消息跳转目标修正等。')

add_subhead('3.2　LLM 调用说明')
add_body('调用目的：为项目增加真实的 AI 能力，而不是只做静态界面。项目实现三类 LLM 功能：①AI 创作助手，帮助用户生成短视频选题、脚本与文案；'
         '②评论情感分析，把非结构化评论转成可统计的结构化 JSON；③在线客服，用两套人设回答营业时间、招牌菜、配送范围、订单物流 / 退款等问题。')
add_body('实现方式：前端只请求后端 /api/ai/*；后端由 services/llm.js 从 .env 读取 LLM_API_KEY、LLM_BASE_URL、LLM_MODEL，组装 messages 后转发到火山方舟 / 硅基流动 / 七牛云的 '
         'chat/completions；流式接口使用 SSE，逐块解析 delta 并回传；评论分析在服务端做 JSON 字段校验，失败最多重试 3 次，仍失败则返回兜底结果。'
         '未配置 Key 时切换 LLM_MOCK=1 本地模拟模式，页面顶部会显示提示，避免把模拟数据当成真实模型结果。')
add_body('实际效果：2026-12-13 通过 POST /api/ai/analyze 真实调用 doubao-seed-2-1-turbo-260628，输入“物流很快，包装完好，质量很好，推荐购买。”，'
         '返回 sentiment=positive、confidence=0.95、aspects=[物流, 包装, 质量]、attempts=1、source=llm、latency_ms≈10102，'
         '页面显示“正面 / 置信度 95% / 评价维度：物流、包装、质量”。LLM 功能页面见 2.1.6 图 2-13、图 2-14，真实调用结果见图 3-1。')
add_image('llm-analyze-real.png', 7.2, '图 3-1　评论分析真实模型调用结果（http://localhost:8029/zyx_ai-analyze.html；positive / 0.95 / 物流、包装、质量）')

add_subhead('3.3　项目总结')
add_body('本项目完成了从静态界面复刻到全栈应用的完整闭环：前台 53 个页面、后端 113 个接口（12 个路由文件，只保留路由定义，业务处理拆分到 controllers / services / models / utils）、'
         'MySQL 36 张表、110 条提示词记录、接口测试与 DevTools 截图、演示视频、GitHub Pages 在线发布与 Git 公开仓库。必选的首页、列表、详情、登录、注册、个人中心全部具备；'
         '后台三实体 CRUD、搜索、分页、Canvas 仪表盘、未登录拦截均可现场演示；LLM 三类功能均真实调用后端接口，密钥不暴露在前端。')
add_body('主要难点与解决：①移动端像素级还原：通过 DevTools 440×956 设备模式逐页对照原图，反复调整导航高度、图标填充、视频比例与文案位置；'
         '②详情页 URL 传参与数据驱动：统一用 URLSearchParams 读取 id，列表与详情共用同一套接口；③登录态与角色：用 scrypt + HS256 令牌 + requireAdmin 中间件，前端统一处理 401 / 403；'
         '④数据一致性：把标题、封面、价格、状态等字段全部放入数据库并由接口返回，避免切换对象时图文不一致；⑤LLM 稳定性：服务端做字段校验、重试与兜底，并提供 Mock 模式便于无 Key 联调。')

add_subhead('3.4　JavaScript 效果与动画明细')
add_body('JavaScript 效果共 10 个，覆盖 tab 切换、搜索过滤、表单校验、本地存储、滚动 / 滑动监听、分页、Canvas 图表与 SSE 流式输出等类型，用途与触发方式见表 3-1。')
add_table(
    ['编号', '效果', '页面 / 文件', '触发方式'],
    [
        ('1', '频道 tab 切换（推荐 / 关注 / 大连）', 'index.html / zyx_feed.js', '点击顶部频道，重新请求 /api/videos'),
        ('2', '上下滑视频切换', 'index.html / zyx_video-player.js', 'wheel、touchstart'),
        ('3', '点赞 / 收藏 / 关注 / 转发', 'zyx_interactions.js', '点击右侧互动按钮，写 /api/community/*'),
        ('4', '评论弹层与评论列表', 'zyx_cmt-sheet.js', '点击评论按钮，打开 / 关闭弹层'),
        ('5', '聚合搜索与分类过滤', 'search.html / zyx_search.js', '输入关键词 + 回车，调用 /api/search'),
        ('6', '登录 / 注册表单校验', 'zyx_auth.js', 'submit 事件，校验手机号、昵称、密码、确认密码'),
        ('7', 'localStorage 登录态', 'zyx_fullstack-api.js', '登录写入 token，刷新后读取并恢复'),
        ('8', '后台搜索、分页、CRUD', 'zyx_admin.js', '输入搜索、切换页码、提交表单'),
        ('9', 'Canvas 仪表盘图表', 'zyx_admin.js', '页面加载后按 /api/admin/stats 绘制'),
        ('10', 'SSE 流式输出与停止生成', 'zyx_ai-chat.js', '发送消息 / 点击停止按钮'),
    ],
    widths=[1.2, 4.2, 4.4, 4.8], font_size=8.5, aligns=['c', 'l', 'l', 'l'])
add_caption('表 3-1　JavaScript 效果清单')
add_body('动画共 8 处，覆盖 Canvas、transition、animation 三类，触发条件、时长与缓动方式见表 3-2。')
add_table(
    ['编号', '动画', '类型', '触发条件 / 时长 / 缓动'],
    [
        ('1', '后台柱状图生长', 'Canvas + requestAnimationFrame', '进入仪表盘后 0 → 目标值，约 0.6s，ease-out'),
        ('2', '首页唱片旋转', 'animation zyx_disc_spin', '常驻，6s linear infinite'),
        ('3', '双击点赞红心', 'animation zyx_feed_heart_pop', '双击视频触发，0.6s ease-out'),
        ('4', '评论弹层滑入', 'transition transform', '点击评论触发，0.25s ease'),
        ('5', '按钮悬停 / 按下反馈', 'transition', 'hover / active 触发，0.2s ease'),
        ('6', '骨架卡片脉冲', 'animation zyx-pulse', '加载中，1.5s ease-in-out infinite'),
        ('7', '页面淡入', 'animation zyx_x_fade', '页面加载触发，0.35s ease-out'),
        ('8', '直播状态闪烁', 'animation live-blink', '直播中，1.2s ease-in-out infinite'),
    ],
    widths=[1.2, 3.8, 4.6, 5.0], font_size=8.5, aligns=['c', 'l', 'l', 'l'])
add_caption('表 3-2　动画清单')

add_subhead('3.5　页面相似度与创新点')
add_body('页面相似度：项目选择“还原已有实现”路径，参考原图为抖音 App 真机截图（首页、团购列表、视频详情、个人主页、登录页等，见 2.1），实现图与原型图逐页对照。'
         '首页、登录页、个人主页在布局、配色、图标风格、底部导航上保持较高一致性；列表与详情按抖音的信息层级改写为作品场景。'
         '所有页面文字均由 HTML + CSS 实现，没有用带文字的截图充当页面图片。')
add_body('创新点：①AI 创作助手支持多轮对话、SSE 流式输出、停止生成、上下文预算裁剪与早期消息压缩；②评论情感分析采用 Harness Engineering 思路，固定 JSON 结构、字段校验、'
         '最多 3 次重试、低置信度人工复核标记；③观看、电商、直播、团购、创作、消息、钱包形成完整业务闭环，而不是只有列表与详情；'
         '④存储三级降级（MySQL → SQLite → 内存）与多平台 LLM 切换，换机器也能运行；⑤普通用户 / 管理员角色区分，后台接口未登录 401、非管理员 403，前端页面同步拦截。')

add_subhead('3.6　测试与兼容性')
add_body('功能测试：逐项验证首页三档切换、上下滑、点赞 / 收藏 / 关注、评论、列表搜索与分页、详情 URL 传参、登录 / 注册 / 刷新保持、个人资料编辑、后台三实体 CRUD、未登录拦截、'
         '仪表盘图表、LLM 对话与评论分析。接口测试使用 Postman 与 curl，核对 code、msg、data 与 HTTP 状态码；数据库改动后查询表结构与行数。')
add_body('兼容性测试：在 Chrome 与 Edge 中运行，使用 DevTools 设备模式检查 440×956（iPhone 16 Pro Max）、375×812、768×1024 与 1440×900 四种视口；'
         '页面在 375 宽度下不出现横向滚动，图片与卡片正常缩放。安全测试：清除 localStorage 后访问 zyx_admin.html 会跳转登录页；不带令牌请求 /api/admin/* 返回 401；'
         '普通用户令牌请求后台返回 403；上传非图片文件被拒绝。')

add_subhead('3.7　不足与改进')
add_body('不足：①部分互动数据（点赞、收藏、关注、评论、私信）使用 JSON 文件持久化，并发能力有限，后续可迁移到 MySQL 表；'
         '②AI 客服的知识库以提示词为主，未接入向量检索；③页面以移动端 440 宽度为主，桌面端只是居中展示，未做完整响应式；'
         '④后端尚未部署到支持 Node.js 的云平台，GitHub Pages 在线页面以静态界面为主，登录、互动、后台等接口功能需在本地启动后端后联调；演示视频已录制并随成果物提交（24001011029-赵雨欣.mp4）。')
add_body('改进方向：把互动数据迁入数据库并增加索引；为客服增加订单 / 商品知识库与检索；补充桌面端布局；将后端部署到支持 Node.js 的云平台并配置环境变量，实现外网访问。', after=0)


# ============================================================
# 6. 保存并导出 PDF
# ============================================================
doc.save(OUT_DOCX)
print('saved', OUT_DOCX, os.path.getsize(OUT_DOCX))

import win32com.client
word = win32com.client.DispatchEx('Word.Application')
word.Visible = False
word.DisplayAlerts = 0
d = word.Documents.Open(os.path.abspath(OUT_DOCX), ReadOnly=False, AddToRecentFiles=False)
try:
    d.Fields.Update()
except Exception as e:
    print('field update skipped:', e)
d.ExportAsFixedFormat(os.path.abspath(OUT_PDF), 17)  # wdFormatPDF
d.Close(False)
word.Quit()
print('exported', OUT_PDF, os.path.getsize(OUT_PDF))
