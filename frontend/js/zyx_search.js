/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_search.js —— 发现页真实搜索结果层
 * 调用后端 /api/search，支持「综合 / 视频 / 用户 / 话题 / 音乐 / 商品 / 直播」七类结果分 tab 展示。
 * 由 zyx_discover-search.js 的 zyxGo 调用 window.zyxDoSearch 触发。
 */
(function () {
  'use strict';

  var zyxBody = document.querySelector('.zyx_app_body');
  if (!zyxBody) return;

  var zyxResults = document.createElement('div');
  zyxResults.className = 'zyx_search_results';
  zyxResults.hidden = true;
  var zyxBar = zyxBody.querySelector('.zyx_search_bar');
  if (zyxBar && zyxBar.nextSibling) zyxBody.insertBefore(zyxResults, zyxBar.nextSibling);
  else zyxBody.appendChild(zyxResults);

  var zyxOriginals = [];
  function zyxCollectOriginals() {
    zyxOriginals = [];
    Array.prototype.forEach.call(zyxBody.children, function (el) {
      if (el === zyxResults || el.classList.contains('zyx_search_bar')) return;
      zyxOriginals.push(el);
    });
  }
  function zyxShowResults(on) {
    if (on) {
      zyxCollectOriginals();
      zyxOriginals.forEach(function (el) { el.style.display = 'none'; });
      zyxResults.hidden = false;
    } else {
      zyxOriginals.forEach(function (el) { el.style.display = ''; });
      zyxResults.hidden = true;
    }
  }

  var zyxTabs = [
    { key: 'all', label: '综合' }, { key: 'video', label: '视频' }, { key: 'user', label: '用户' },
    { key: 'topic', label: '话题' }, { key: 'music', label: '音乐' }, { key: 'product', label: '商品' }, { key: 'live', label: '直播' }
  ];
  var zyxType = 'all';
  var zyxQ = '';

  function zyxFmt(n) {
    n = Number(n) || 0;
    if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + '万';
    return String(n);
  }
  function zyxAvatar(id) { return 'images/avatar0' + ((Number(id) || 0) % 6 + 1) + '.png'; }

  function zyxCard(img, title, sub, link) {
    var a = document.createElement('a');
    a.href = link || 'zyx_video.html';
    a.setAttribute('style', 'display:flex;gap:10px;padding:10px 12px;border-bottom:1px solid #f2f2f2;align-items:center;text-decoration:none;color:inherit;');
    if (img) {
      var im = document.createElement('img');
      im.src = img;
      im.setAttribute('style', 'width:48px;height:48px;border-radius:8px;object-fit:cover;flex-shrink:0;background:#eee;');
      a.appendChild(im);
    } else {
      var ph = document.createElement('span');
      ph.textContent = '#';
      ph.setAttribute('style', 'width:48px;height:48px;border-radius:8px;background:linear-gradient(135deg,#FE2C55,#FF7A00);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;flex-shrink:0;');
      a.appendChild(ph);
    }
    var meta = document.createElement('div');
    meta.setAttribute('style', 'flex:1;min-width:0;');
    var t = document.createElement('div');
    t.textContent = title;
    t.setAttribute('style', 'font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;');
    meta.appendChild(t);
    if (sub) {
      var s = document.createElement('div');
      s.textContent = sub;
      s.setAttribute('style', 'font-size:11px;color:#999;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;');
      meta.appendChild(s);
    }
    a.appendChild(meta);
    return a;
  }

  function zyxRender(data) {
    zyxResults.innerHTML = '';
    var tb = document.createElement('div');
    tb.className = 'zyx_hide_scrollbar';
    tb.setAttribute('style', 'display:flex;gap:8px;overflow-x:auto;padding:10px 12px;border-bottom:1px solid #eee;');
    zyxTabs.forEach(function (t) {
      var active = t.key === zyxType;
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = t.label;
      b.setAttribute('style', 'border:none;background:' + (active ? '#FE2C55' : '#f2f2f2') + ';color:' + (active ? '#fff' : '#333') + ';border-radius:14px;padding:5px 12px;font-size:12px;white-space:nowrap;cursor:pointer;');
      b.addEventListener('click', function () { zyxType = t.key; zyxDoSearch(zyxQ); });
      tb.appendChild(b);
    });
    zyxResults.appendChild(tb);

    var wrap = document.createElement('div');
    wrap.setAttribute('style', 'max-height:calc(100vh - 230px);overflow-y:auto;');
    var any = false;
    function zyxSection(label, list, render) {
      if (!list || !list.length) return;
      any = true;
      var h = document.createElement('div');
      h.textContent = label;
      h.setAttribute('style', 'padding:8px 12px 4px;font-size:12px;color:#999;font-weight:600;');
      wrap.appendChild(h);
      list.forEach(render);
    }
    if (zyxType === 'all' || zyxType === 'video') zyxSection('视频', data.videos, function (v) { wrap.appendChild(zyxCard(v.cover, v.title, '@' + (v.author_name || '') + ' · ' + zyxFmt(v.likes) + '赞', 'zyx_video.html')); });
    if (zyxType === 'all' || zyxType === 'user') zyxSection('用户', data.users, function (u) { wrap.appendChild(zyxCard(zyxAvatar(u.id), u.name, (u.role || '用户'), 'profile.html')); });
    if (zyxType === 'all' || zyxType === 'topic') zyxSection('话题', data.topics, function (t) { wrap.appendChild(zyxCard('', '#' + t.name, t.description || '', 'index.html')); });
    if (zyxType === 'all' || zyxType === 'music') zyxSection('音乐', data.music, function (m) { wrap.appendChild(zyxCard(m.cover, m.title, (m.artist || '') + ' · ' + zyxFmt(m.hot), 'zyx_music.html')); });
    if (zyxType === 'all' || zyxType === 'product') zyxSection('商品', data.products, function (p) { wrap.appendChild(zyxCard(p.cover, p.title, '¥' + p.price + ' · ' + zyxFmt(p.sales) + '人付款', 'zyx_mall.html')); });
    if (zyxType === 'all' || zyxType === 'live') zyxSection('直播', data.lives, function (l) { wrap.appendChild(zyxCard(l.cover, l.title, (l.anchor || '') + ' · ' + zyxFmt(l.viewers) + '观看', 'zyx_live.html')); });
    if (!any) {
      var empty = document.createElement('div');
      empty.textContent = '没有找到“' + zyxQ + '”相关结果';
      empty.setAttribute('style', 'padding:40px 12px;text-align:center;color:#999;font-size:13px;');
      wrap.appendChild(empty);
    }
    zyxResults.appendChild(wrap);
  }

  function zyxDoSearch(q) {
    q = String(q || '').trim();
    if (!q) { zyxShowResults(false); return; }
    zyxQ = q;
    zyxShowResults(true);
    zyxResults.innerHTML = '<div style="padding:30px;text-align:center;color:#999;font-size:13px;">搜索中...</div>';
    fetch('/api/search?q=' + encodeURIComponent(q) + '&type=' + zyxType + '&pageSize=20')
      .then(function (r) { return r.json().catch(function () { return { code: -1, msg: '服务器返回了无效 JSON', data: null }; }); })
      .then(function (d) {
        if (d && d.code === 0) zyxRender(d.data);
        else zyxResults.innerHTML = '<div style="padding:30px;text-align:center;color:#999;">搜索失败</div>';
      })
      .catch(function () { zyxResults.innerHTML = '<div style="padding:30px;text-align:center;color:#999;">网络错误</div>'; });
  }

  window.zyxDoSearch = zyxDoSearch;

  /* 支持从 URL ?q= 直接进入搜索（其他页跳转过来） */
  var zyxMatch = location.search.match(/[?&]q=([^&]+)/);
  if (zyxMatch) {
    var zyxInitQ = decodeURIComponent(zyxMatch[1]);
    var zyxInput = document.querySelector('.zyx_search_box input');
    if (zyxInput) zyxInput.value = zyxInitQ;
    zyxDoSearch(zyxInitQ);
  }
})();
