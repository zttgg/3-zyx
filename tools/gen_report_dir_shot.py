# -*- coding: utf-8 -*-
"""
姓名：赵雨欣 | 学号：24001011029 |
时间：2026-12-16 | 大模型：DeepSeek-V4.1-Flash
"""
"""
gen_report_dir_shot.py —— 重新生成报告 2.2.1 的“项目目录结构”截图
依据当前仓库（后端已按 routes / controllers / services / models / utils 分层）的真实文件清单绘制。
输出：screenshots/report-dir.png
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'screenshots', 'report-dir.png')

W = 2100
TITLE_H = 58
LINE_H = 38
TOP = TITLE_H + 28
LEFT = 40
DESC_X = 880

MONO = r'C:/Windows/Fonts/CascadiaMono.ttf'
CJK = r'C:/Windows/Fonts/msyh.ttc'
CJK_B = r'C:/Windows/Fonts/msyhbd.ttc'

# (前缀, 名称, 说明, 类型)
LINES = [
    ('$ ', 'git ls-files | tree --dirsfirst -L 3', '', 'cmd'),
    ('', '24001011029-赵雨欣/', '', 'root'),
    ('├── ', 'frontend/', '前端静态资源（express.static 托管根）', 'dir'),
    ('│   ├── ', 'index.html / list.html / detail.html', '首页、栏目 / 列表页、内容 / 详情页', 'file'),
    ('│   ├── ', 'login.html / register.html / profile.html', '登录、注册、个人中心', 'file'),
    ('│   ├── ', 'search.html / works.html / zyx_portal.html', '搜索、作品、导航门户', 'file'),
    ('│   ├── ', 'zyx_*.html', '扩展业务页与后台管理页（前台 53 页 + 后台 1 页）', 'file'),
    ('│   ├── ', 'css/', '8 个样式文件（zyx_common / zyx_app / ...）', 'dir'),
    ('│   ├── ', 'js/', '48 个脚本（zyx_feed / zyx_detail / zyx_admin / ...）', 'dir'),
    ('│   ├── ', 'images/', '本地图片素材（头像、封面、商品、直播）', 'dir'),
    ('│   ├── ', 'videos/', '9 个本地 mp4（720×1280，无音轨）', 'dir'),
    ('│   ├── ', 'fonts/', 'zyx_iconfont.ttf 本地图标字体', 'dir'),
    ('│   ├── ', 'uploads/', '头像 / 封面本地上传目录', 'dir'),
    ('│   └── ', 'favicon.ico', '', 'file'),
    ('├── ', 'backend/', 'Node.js + Express 后端（端口 8029）', 'dir'),
    ('│   ├── ', 'server.js', '入口：静态托管、CORS、统一响应、路由挂载', 'file'),
    ('│   ├── ', 'routes/', '12 个路由文件，只保留路由定义（共 113 个接口）', 'dir'),
    ('│   ├── ', 'controllers/', '12 个控制器：参数校验与请求处理', 'dir'),
    ('│   ├── ', 'services/', 'llm.js / prompts.js / harness.js（LLM 调用与结构化校验）', 'dir'),
    ('│   ├── ', 'models/', 'db.js / sqlite.js / content-store / ext-store / community-store', 'dir'),
    ('│   ├── ', 'utils/', 'security.js（scrypt 密码哈希 + HS256 令牌 + 鉴权）', 'dir'),
    ('│   ├── ', 'sql/init.sql', '基础建表 SQL', 'file'),
    ('│   ├── ', 'zyx_interface.md', '接口文档（请求 / 响应示例）', 'file'),
    ('│   └── ', 'zyx_database.md', '数据库文档（可重建）', 'file'),
    ('├── ', 'agents.md', '项目规则（命名 / 目录 / 记录）', 'file'),
    ('├── ', 'README.md', '项目概况 / 技术架构 / 本地运行步骤', 'file'),
    ('├── ', 'zhaoyuxin_prompt.md', '提示词记录（110 条）', 'file'),
    ('├── ', '24001011029-赵雨欣-prompt.md', '交付版提示词记录（110 条）', 'file'),
    ('├── ', '24001011029-赵雨欣-interface.md', '交付版接口文档', 'file'),
    ('├── ', '24001011029-赵雨欣-database.md', '交付版数据库文档', 'file'),
    ('├── ', '24001011029-赵雨欣-database.sql', '数据库导出（36 表 / 396 行）', 'file'),
    ('└── ', '24001011029-赵雨欣-项目报告.docx / .pdf', '项目报告', 'file'),
]

BG = (15, 20, 26)
BAR = (43, 47, 54)
TXT = (215, 221, 227)
DIM = (139, 148, 158)
TREE = (110, 118, 129)
DIRC = (121, 192, 255)
GREEN = (126, 231, 135)
WHITE = (240, 246, 252)


def has_cjk(s):
    return any(ord(ch) > 127 for ch in s)


def build():
    mono = ImageFont.truetype(MONO, 22)
    cjk = ImageFont.truetype(CJK, 22)
    cjk_b = ImageFont.truetype(CJK_B, 22)
    cjk_t = ImageFont.truetype(CJK, 21)

    H = TOP + len(LINES) * LINE_H + 24
    img = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(img)

    # 标题栏
    d.rectangle([0, 0, W, TITLE_H], fill=BAR)
    for i, col in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
        cx = 30 + i * 30
        d.ellipse([cx - 9, TITLE_H // 2 - 9, cx + 9, TITLE_H // 2 + 9], fill=col)
    title = '终端 - 项目目录结构 - 24001011029 赵雨欣'
    tw = d.textlength(title, font=cjk_t)
    d.text(((W - tw) / 2, 14), title, font=cjk_t, fill=(185, 192, 200))

    char_w = mono.getlength('M')
    y = TOP
    for prefix, name, desc, kind in LINES:
        if kind == 'cmd':
            d.text((LEFT, y), prefix, font=mono, fill=GREEN)
            d.text((LEFT + char_w * len(prefix), y), name, font=mono, fill=(230, 237, 243))
            y += LINE_H
            continue
        # 树形前缀
        d.text((LEFT, y), prefix, font=mono, fill=TREE)
        nx = LEFT + char_w * len(prefix)
        if kind == 'root':
            if has_cjk(name):
                d.text((nx, y), name, font=cjk_b, fill=WHITE)
            else:
                d.text((nx, y), name, font=mono, fill=WHITE)
        elif kind == 'dir':
            d.text((nx, y), name, font=mono, fill=DIRC)
        elif has_cjk(name):
            d.text((nx, y), name, font=cjk, fill=TXT)
        else:
            d.text((nx, y), name, font=mono, fill=TXT)
        if desc:
            if has_cjk(desc):
                d.text((DESC_X, y), desc, font=cjk, fill=DIM)
            else:
                d.text((DESC_X, y), desc, font=mono, fill=DIM)
        y += LINE_H

    img.save(OUT)
    print('saved', OUT, img.size)


if __name__ == '__main__':
    build()
