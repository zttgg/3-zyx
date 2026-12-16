# -*- coding: utf-8 -*-
"""
姓名：赵雨欣 | 学号：24001011029 |
时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
"""
"""
gen_report_template.py —— 严格按《高级网页设计I 三级项目报告2026》模板生成报告
只填写模板要求的内容：封面信息、项目信息表、页面截图与说明、佐证截图、AI 使用说明与项目总结。
输出：项目根目录 24001011029-赵雨欣-项目报告.docx / .pdf
"""
import os
import tempfile

from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_ALIGN_VERTICAL
from docx.oxml.ns import qn

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.path.join(ROOT, 'screenshots')
TEMPLATE = os.path.join(ROOT, '高级网页设计I 三级项目报告2026.doc')
OUT_DOCX = os.path.join(ROOT, '24001011029-赵雨欣-项目报告.docx')
OUT_PDF = os.path.join(ROOT, '24001011029-赵雨欣-项目报告.pdf')


# ------------------------------------------------------------
# 模板加载：.doc 先另存为 .docx，保留页眉校徽、页脚页码和全部样式
# ------------------------------------------------------------
def load_template():
    tmp = os.path.join(tempfile.gettempdir(), 'zyx_report_template.docx')
    if os.path.exists(tmp) and os.path.getmtime(tmp) >= os.path.getmtime(TEMPLATE):
        return Document(tmp)

    import win32com.client
    app = None
    for prog in ('KWPS.Application', 'Word.Application'):
        try:
            app = win32com.client.DispatchEx(prog)
            break
        except Exception:
            continue
    if app is None:
        raise RuntimeError('未找到 WPS 或 Word，无法转换 .doc 模板')

    doc = app.Documents.Open(TEMPLATE, ReadOnly=True, AddToRecentFiles=False)
    doc.SaveAs2(tmp, FileFormat=16)  # wdFormatXMLDocument
    doc.Close(False)
    app.Quit()
    return Document(tmp)


doc = load_template()


# ------------------------------------------------------------
# 基础格式工具
# ------------------------------------------------------------
def set_font(run, east='宋体', latin='Times New Roman', size=10.5, bold=None, color=None):
    run.font.name = latin
    run._element.get_or_add_rPr().rFonts.set(qn('w:eastAsia'), east)
    run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if color is not None:
        run.font.color.rgb = color
    return run


def clear_indent(paragraph):
    """清掉模板空单元格/空段落里以字符为单位的缩进，避免首行缩进错位。"""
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


def add_picture(paragraph, filename, width_cm):
    path = os.path.join(SHOT, filename)
    if not os.path.exists(path):
        raise FileNotFoundError(path)
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.paragraph_format.first_line_indent = Pt(0)
    paragraph.paragraph_format.left_indent = Pt(0)
    paragraph.paragraph_format.space_before = Pt(2)
    paragraph.paragraph_format.space_after = Pt(2)
    paragraph.paragraph_format.line_spacing = 1.0
    clear_indent(paragraph)
    paragraph.add_run().add_picture(path, width=Cm(width_cm))
    paragraph.paragraph_format.keep_with_next = True


def new_after(anchor, text='', style=None):
    """在 anchor 段之后插入一个新段落。"""
    p = doc.add_paragraph(style=style)
    anchor._p.addnext(p._p)
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.0
    clear_indent(p)
    if text:
        set_font(p.add_run(text), size=10.5)
    return p


def add_body_after(anchor, text, after=6):
    p = new_after(anchor, text)
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.first_line_indent = Pt(21)
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.line_spacing = 1.0
    set_font(p.runs[0], size=10.5)
    return p


def add_label_after(anchor, text):
    p = new_after(anchor, text)
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    set_font(p.runs[0], size=10.5, bold=True)
    return p


def add_caption_after(anchor, text):
    p = new_after(anchor, text)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(8)
    set_font(p.runs[0], size=9, color=RGBColor(0x59, 0x59, 0x59))
    return p


# ------------------------------------------------------------
# 封面：学号 / 姓名
# ------------------------------------------------------------
cover = doc.tables[0]
set_cell_text(cover.cell(0, 1), '24001011029', size=9, bold=False,
              align=WD_ALIGN_PARAGRAPH.CENTER, east='思源黑体 CN')
set_cell_text(cover.cell(0, 3), '赵雨欣', size=9, bold=False,
              align=WD_ALIGN_PARAGRAPH.CENTER, east='思源黑体 CN')


# ------------------------------------------------------------
# 一、项目需求和实现：只填模板自带的信息表
# ------------------------------------------------------------
meta = [
    '抖音 App 界面复刻与 LLM 全栈应用',
    '□ 给定题目　　■ 自拟题目（原型：抖音 App 真机截图）',
    '□ PC 端　　■ 移动端',
    '■ 全栈（Node.js + Express + MySQL 8.0）　□ Baas　□ mock',
    'Trae、Codex、豆包（Doubao）',
    'DeepSeek-V4.1-Flash、Doubao-Seed-2.1、GPT-6 (Codex)、Tencent Hunyuan Hy',
    'https://zttgg.github.io/3-zyx/',
    '53 个（不含后台管理页 zyx_admin.html）',
    '10 个，包括：频道 tab 切换、上下滑视频切换、点赞/收藏/关注、评论弹层、'
    '聚合搜索、表单校验、localStorage 登录态、后台搜索分页、Canvas 仪表盘、SSE 流式输出',
    '8 处',
    '83 个（后端共 111 个 /api/ 路由）',
    '3 个（作品、分类、用户）',
    'SSE 流式对话、评论结构化分析、JWT + scrypt 鉴权、Canvas 仪表盘、'
    '商城 / 直播 / 团购业务闭环',
    '2026 年 11 月 19 日　至　2026 年 12 月 14 日',
]
info = doc.tables[1]
for row, value in zip(info.rows, meta):
    set_cell_text(row.cells[1], value, size=10.5, bold=False,
                  align=WD_ALIGN_PARAGRAPH.LEFT)
    # 行内容较多，禁止单行跨页断开
    trPr = row._tr.get_or_add_trPr()
    trPr.append(trPr.makeelement(qn('w:cantSplit'), {}))


# ------------------------------------------------------------
# 预先取出模板正文段落，按模板顺序插入图片和说明
# ------------------------------------------------------------
P = doc.paragraphs

# 模板中的截图标签必须与下面的图片同页，避免标签孤零零留在页尾
for idx in (6, 8, 11, 12, 15, 16, 19, 20, 23, 26,
            30, 33, 36, 39, 42, 45, 47, 50):
    P[idx].paragraph_format.keep_with_next = True

# 封面与项目信息表单独占第一页，第二页从“二、项目实现与发布”开始
P[3].paragraph_format.page_break_before = True

p_home_orig = P[7]
p_home_impl = P[9]
p_list_proto = P[11]
p_list_impl = P[13]
p_detail_proto = P[15]
p_detail_impl = P[17]
p_profile_proto = P[19]
p_profile_impl = P[21]
p_login_impl = P[24]
p_other_impl = P[27]
p_dir = P[31]
p_prompt = P[34]
p_db = P[37]
p_api = P[40]
p_admin = P[43]
p_git = P[46]
p_online = P[48]
p_ai_tool = P[51]
p_summary = P[52]

# 2.1.1 首页
add_picture(p_home_orig, 'prototype-home-clean.png', 5.2)
add_picture(p_home_impl, 'report-index.png', 14.6)
add_body_after(p_home_impl,
               '首页按抖音推荐流还原顶部频道、右侧作者与互动栏、底部文案和五栏导航。'
               '页面通过 GET /api/videos 获取视频列表，切换频道时按 location 重新请求；'
               '点赞、收藏、关注、评论调用 /api/community/* 并持久化。')

# 2.1.2 栏目 / 列表页
list_proto_img = new_after(p_list_proto)
add_picture(list_proto_img, 'prototype-list-clean.png', 5.2)
add_picture(p_list_impl, 'report-list.png', 14.6)
add_body_after(p_list_impl,
               '列表页采用搜索框、分类胶囊、双列卡片和分页结构，数据来自 GET /api/videos，'
               '支持 q、category、page、pageSize 参数；点击卡片跳转 detail.html?id=，'
               '由详情页按 id 加载数据。')

# 2.1.3 内容 / 详情页
detail_proto_img = new_after(p_detail_proto)
add_picture(detail_proto_img, 'prototype-detail-clean.png', 5.2)
add_picture(p_detail_impl, 'report-detail.png', 14.6)
add_body_after(p_detail_impl,
               '详情页通过 URLSearchParams 读取 id，调用 GET /api/videos/:id 加载标题、简介、'
               '作者、封面、视频、标签和相关推荐；点赞、收藏、评论、关注均写入数据库。')

# 2.1.4 个人中心（我的）
profile_proto_img = new_after(p_profile_proto)
add_picture(profile_proto_img, 'prototype-profile.png', 5.2)
add_picture(p_profile_impl, 'report-profile.png', 14.6)
add_body_after(p_profile_impl,
               '个人中心展示封面、头像、获赞 / 关注 / 粉丝等统计和功能宫格，资料来自 '
               '/api/auth/me；编辑资料、修改密码、收藏、观看历史、钱包等入口均接入对应接口。')

# 2.1.5 登录 / 注册页
add_picture(p_login_impl, 'report-login.png', 14.6)
login_cap = add_caption_after(p_login_impl, '登录页')
reg_label = add_label_after(login_cap, '注册页实现图')
reg_img = new_after(reg_label)
add_picture(reg_img, 'report-register.png', 14.6)
add_body_after(reg_img,
               '登录页支持手机号 + 密码登录，注册页校验手机号、昵称、密码和确认密码；'
               '登录成功后返回令牌并写入 localStorage，刷新页面仍保持登录态。'
               '密码使用 scrypt 加盐哈希存储，数据库中不保存明文。')

# 2.1.6 其他页面
add_picture(p_other_impl, 'report-ai-chat.png', 14.6)
cap_ai_chat = add_caption_after(p_other_impl, 'AI 创作助手')
lab_ai_analyze = add_label_after(cap_ai_chat, '评论情感分析')
img_ai_analyze = new_after(lab_ai_analyze)
add_picture(img_ai_analyze, 'report-ai-analyze.png', 14.6)
cap_ai_analyze = add_caption_after(img_ai_analyze, '评论情感分析页面')
add_body_after(cap_ai_analyze,
               '其他页面包括 AI 创作助手、评论情感分析和搜索等；AI 页面通过后端 '
               '/api/ai/* 调用真实模型，支持流式输出和结构化结果展示。')

# 2.2.1 项目目录结构
add_picture(p_dir, 'report-dir.png', 14.6)
add_body_after(p_dir,
               '项目采用前后端分离目录：frontend/ 存放页面、CSS、JS、图片、视频和字体，'
               'backend/ 存放 Express 入口、路由、数据访问和 SQL，根目录存放 README、'
               '大作业规则文件以及提示词、接口、数据库三份记录文档。')

# 2.2.2 提示词记录文件
add_picture(p_prompt, 'report-prompt.png', 14.6)
add_body_after(p_prompt,
               '提示词记录文件 zhaoyuxin_prompt.md 按“时间 | 提示词全文 | 大模型名称”'
               '追加记录，共 101 条，覆盖需求梳理、页面还原、接口实现、问题修复和文档整理。')

# 2.2.3 数据库记录 / 数据文件
add_picture(p_db, 'report-db.png', 14.6)
add_body_after(p_db,
               '数据库使用 MySQL，共 36 张 zyx_ 前缀表，测试数据合计 396 行，每表不少于 8 条；'
               '建表与 INSERT 语句按执行顺序记录在 backend/zyx_database.md。')

# 2.2.4 接口测试
add_picture(p_api, 'postman-videos-list.png', 14.6)
cap_api1 = add_caption_after(p_api, 'GET /api/videos：200 OK，返回分页列表')
img_api2 = new_after(cap_api1)
add_picture(img_api2, 'postman-admin-no-token.png', 14.6)
cap_api2 = add_caption_after(img_api2, 'GET /api/admin/videos 未带令牌：401 拦截')
img_api3 = new_after(cap_api2)
add_picture(img_api3, 'postman-admin-stats.png', 14.6)
cap_api3 = add_caption_after(img_api3, 'GET /api/admin/stats：200 OK，仪表盘真实数据')
add_body_after(cap_api3,
               '接口统一返回 { code, msg, data }，code=0 表示成功；未登录访问后台接口返回 401，'
               '非管理员返回 403。列表、详情、搜索、登录、后台统计等接口均使用 Postman 测试。')

# 2.2.5 后台管理与仪表盘
add_picture(p_admin, 'report-admin.png', 14.6)
add_body_after(p_admin,
               '后台管理页包含统计卡片、分类分布和近 7 天新增图表，以及作品、分类、用户三个'
               '实体的列表、搜索、分页、新增、编辑、删除；未登录访问后台接口会被拦截。')

# 2.2.6 项目发布（二选一）
add_picture(p_git, 'report-git.png', 14.6)
cap_git = add_caption_after(p_git, 'Git 提交记录')
add_picture(p_online, 'report-pages-online.png', 5.0)
cap_online = add_caption_after(p_online, 'https://zttgg.github.io/3-zyx/')
add_body_after(cap_online,
               '项目使用 Git 管理版本并推送至 GitHub，frontend/ 通过 GitHub Pages 发布，'
               '外网可访问地址为 https://zttgg.github.io/3-zyx/；'
               '后端需在支持 Node.js 的环境中运行。')

# 2.2.7 AI 工具使用过程
add_picture(p_ai_tool, 'report-ai-tool.png', 14.6)
cap_ai_tool = add_caption_after(p_ai_tool, 'Trae 中使用 AI 辅助开发')
add_body_after(cap_ai_tool,
               '开发过程中使用 Trae、Codex、豆包等 AI 工具，按“时间 | 提示词 | 模型”记录'
               '每次指令；对 AI 生成的代码在浏览器 DevTools、Postman 和数据库中进行验证后再提交。')


# ------------------------------------------------------------
# 三、AI 使用说明与项目总结
# ------------------------------------------------------------
section3 = [
    'AI 使用说明：本项目在需求梳理、页面还原、接口与数据库实现、问题修复和文档整理等阶段'
    '使用了 Trae、Codex、豆包等 AI 编程工具，涉及 DeepSeek-V4.1-Flash、Doubao-Seed-2.1、'
    'GPT-6 (Codex)、Tencent Hunyuan Hy 等模型。每次开发指令按“时间 | 提示词全文 | '
    '大模型名称”追加记录在项目根目录 zhaoyuxin_prompt.md，共 101 条。',

    '使用 AI 的方式是：先提供页面截图、接口字段和验收标准，再让 AI 生成或修改代码；'
    '对生成结果在浏览器 DevTools、Postman 和数据库中逐项验证，发现与页面或接口不一致时'
    '继续追问修正。典型修正包括首页底部导航图标由轮廓改为填充、视频切换时右侧作者与互动'
    '数据同步更新、详情页按 URL 参数加载数据、后台图片上传字段类型等。',

    '项目还接入了真实大模型能力：AI 创作助手支持多轮对话、SSE 流式输出和停止生成；'
    '评论情感分析按固定 JSON 结构输出情感、置信度、评价维度和摘要，并做字段校验、失败重试'
    '与低置信度标记；在线客服提供两套人设。所有请求统一由后端 /api/ai/* 代理，API Key 只'
    '保存在 backend/.env，前端不暴露密钥；未配置密钥时可切换本地模拟模式联调。2026-12-13 '
    '通过 /api/ai/analyze 真实调用 doubao-seed-2-1-turbo-260628，输入“物流很快，包装完好，'
    '质量很好，推荐购买。”，返回 sentiment=positive、confidence=0.95、评价维度为物流 / '
    '包装 / 质量。',

    '项目总结：本项目完成了抖音 App 移动端的界面复刻与全栈扩展。前台共 53 个页面'
    '（不含后台管理页），覆盖首页、列表、详情、登录、注册、个人中心以及 AI、商城、直播、'
    '团购、消息、创作等扩展页面；后端使用 Node.js + Express，提供 111 个 /api/ 路由；'
    'MySQL 共 36 张 zyx_ 前缀表，每表不少于 8 条测试数据。项目实现了登录注册、scrypt 密码'
    '哈希、令牌鉴权、用户与管理员角色区分、后台作品 / 分类 / 用户三实体 CRUD、搜索分页和 '
    'Canvas 仪表盘，并通过 GitHub Pages 发布前端、使用 Git 保留提交记录。',

    '通过本项目，掌握了前后端分离、数据驱动渲染、URL 传参、接口鉴权与数据库设计，也'
    '熟悉了使用 AI 工具辅助开发并及时验证生成代码的流程。不足是前端在线发布后仍依赖本地'
    '后端，部分业务页面在纯静态环境下只能展示界面；后续可将后端部署到云服务器或 BAAS，'
    '并补充自动化测试与更完整的错误处理。',
]

anchor = p_summary
for text in section3:
    anchor = add_body_after(anchor, text, after=6)


# ------------------------------------------------------------
# 保存并导出 PDF
# ------------------------------------------------------------
doc.save(OUT_DOCX)
print('saved', OUT_DOCX)

try:
    import win32com.client
    app = None
    for prog in ('KWPS.Application', 'Word.Application'):
        try:
            app = win32com.client.DispatchEx(prog)
            break
        except Exception:
            continue
    if app is not None:
        d = app.Documents.Open(OUT_DOCX, ReadOnly=False, AddToRecentFiles=False)
        # 更新页码域
        try:
            d.Fields.Update()
        except Exception:
            pass
        d.ExportAsFixedFormat(OUT_PDF, 17)  # wdExportFormatPDF
        d.Close(False)
        app.Quit()
        print('saved', OUT_PDF)
    else:
        print('未找到 WPS/Word，跳过 PDF 导出')
except Exception as exc:
    print('PDF 导出失败：', exc)
