/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_interactions.js —— 视频点赞、收藏、评论、分享与后端互动状态同步
 */
(function () {
  'use strict';

  const zyxUser = localStorage.getItem('zyx_user_id') || 'zyx_guest';
  localStorage.setItem('zyx_user_id', zyxUser);
  const zyxPlayer = document.querySelector('[data-zyx-video-player]');
  const zyxActs = document.querySelectorAll('.zyx_feed_act');
  if (!zyxPlayer || !zyxActs.length) return;

  let zyxVideoId = '';
  let zyxAuthor = '';
  let zyxState = { liked: false, favorited: false, comments: [] };
  let zyxStateRequestId = 0;
  let zyxBaseCounts = Array.from(zyxActs).map(function (zyxAct) {
    const zyxB = zyxAct.querySelector('b');
    return zyxB ? zyxB.textContent.trim() : '';
  });
  /* 切换视频后，从 DOM 重新读取当前视频的基础计数（feed 由后端动态渲染） */
  function zyxRefreshBaseCounts() {
    zyxBaseCounts = Array.from(zyxActs).map(function (zyxAct) {
      const zyxB = zyxAct.querySelector('b');
      return zyxB ? zyxB.textContent.trim() : '';
    });
  }

  function zyxToken() {
    try { return localStorage.getItem('douyin_session_token') || ''; } catch (_) { return ''; }
  }
  function zyxFailMsg(zyxResult) {
    if (zyxResult && zyxResult.code === 4010) return '请先登录后操作';
    return (zyxResult && zyxResult.msg) || '操作失败';
  }
  function zyxRequest(zyxPath, zyxOptions) {
    return fetch('/api/community' + zyxPath, Object.assign({
      headers: { 'Content-Type': 'application/json', 'x-zyx-user': zyxUser, 'x-session-token': zyxToken() }
    }, zyxOptions || {})).then(function (zyxResponse) { return zyxResponse.json().catch(function () { return { code: -1, msg: '服务器返回了无效 JSON', data: null }; }); });
  }

  function zyxToast(zyxText) {
    const zyxPhone = document.querySelector('.zyx_phone');
    if (!zyxPhone) return;
    const zyxOld = zyxPhone.querySelector('.zyx_toast');
    if (zyxOld) zyxOld.remove();
    const zyxEl = document.createElement('div');
    zyxEl.className = 'zyx_toast';
    zyxEl.textContent = zyxText;
    zyxPhone.appendChild(zyxEl);
    window.setTimeout(function () { zyxEl.remove(); }, 1200);
  }

  function zyxParseCount(zyxText) {
    const zyxMatch = String(zyxText).match(/^([\d.]+)(万)?$/);
    if (!zyxMatch) return 0;
    return Number(zyxMatch[1]) * (zyxMatch[2] ? 10000 : 1);
  }

  function zyxFormatCount(zyxNumber) {
    if (zyxNumber >= 10000) return (zyxNumber / 10000).toFixed(1).replace(/\.0$/, '') + '万';
    return String(Math.max(0, Math.round(zyxNumber)));
  }

  function zyxSetCount(zyxIndex, zyxNumber) {
    const zyxB = zyxActs[zyxIndex] && zyxActs[zyxIndex].querySelector('b');
    if (zyxB) zyxB.textContent = zyxFormatCount(zyxNumber);
  }

  function zyxApplyState() {
    if (zyxActs[0]) zyxActs[0].classList.toggle('zyx_is_on', zyxState.liked);
    if (zyxActs[2]) zyxActs[2].classList.toggle('zyx_is_on', zyxState.favorited);
    const zyxFollowStateBtn = document.querySelector('.zyx_feed_follow');
    if (zyxFollowStateBtn) zyxFollowStateBtn.classList.toggle('zyx_is_on', Boolean(zyxState.following));
    zyxSetCount(0, zyxParseCount(zyxBaseCounts[0]) + (zyxState.liked ? 1 : 0));
    zyxSetCount(2, zyxParseCount(zyxBaseCounts[2]) + (zyxState.favorited ? 1 : 0));
    const zyxCommentCount = zyxParseCount(zyxBaseCounts[1]) + (zyxState.comments || []).length;
    zyxSetCount(1, zyxCommentCount);
  }

  function zyxLoadState() {
    if (!zyxVideoId) return;
    const zyxRequestedVideoId = zyxVideoId;
    const zyxRequestId = ++zyxStateRequestId;
    zyxRequest('/state?videoId=' + encodeURIComponent(zyxRequestedVideoId) + '&target=' + encodeURIComponent(zyxAuthor))
      .then(function (zyxResult) {
        if (zyxRequestId === zyxStateRequestId && zyxVideoId === zyxRequestedVideoId && zyxResult.code === 0) {
          zyxState = zyxResult.data;
          zyxApplyState();
        }
      })
      .catch(function (zyxError) { console.error('[互动] 状态加载失败：', zyxError); });
  }

  zyxPlayer.addEventListener('zyx:videochange', function (zyxEvent) {
    zyxVideoId = zyxEvent.detail.videoId;
    zyxAuthor = zyxEvent.detail.author;
    zyxRefreshBaseCounts();
    const zyxFollowBtn = document.querySelector('.zyx_feed_follow');
    if (zyxFollowBtn) zyxFollowBtn.classList.remove('zyx_is_on');
    zyxLoadState();
  });

  if (zyxActs[0]) {
    zyxActs[0].addEventListener('click', function (zyxEvent) {
      zyxEvent.preventDefault();
      const zyxNext = !zyxState.liked;
      zyxRequest('/like', { method: 'POST', body: JSON.stringify({ videoId: zyxVideoId, liked: zyxNext }) })
        .then(function (zyxResult) {
          if (!zyxResult || zyxResult.code !== 0) { zyxToast(zyxFailMsg(zyxResult)); return; }
          zyxState.liked = zyxNext;
          zyxApplyState();
          zyxToast(zyxNext ? '已点赞' : '已取消点赞');
        });
    });
  }

  if (zyxActs[2]) {
    zyxActs[2].addEventListener('click', function (zyxEvent) {
      zyxEvent.preventDefault();
      const zyxNext = !zyxState.favorited;
      zyxRequest('/favorite', { method: 'POST', body: JSON.stringify({ videoId: zyxVideoId, favorited: zyxNext }) })
        .then(function (zyxResult) {
          if (!zyxResult || zyxResult.code !== 0) { zyxToast(zyxFailMsg(zyxResult)); return; }
          zyxState.favorited = zyxNext;
          zyxApplyState();
          zyxToast(zyxNext ? '已收藏' : '已取消收藏');
        });
    });
  }

  /* ---- 关注作者（接后端 /api/community/follow） ---- */
  const zyxFollowBtn = document.querySelector('.zyx_feed_follow');
  if (zyxFollowBtn) {
    zyxFollowBtn.addEventListener('click', function (zyxEvent) {
      zyxEvent.preventDefault();
      const zyxNext = !zyxFollowBtn.classList.contains('zyx_is_on');
      const zyxFollowVideoId = zyxVideoId;
      zyxRequest('/follow', {
        method: 'POST',
        body: JSON.stringify({ videoId: zyxFollowVideoId, target: zyxAuthor, following: zyxNext })
      }).then(function (zyxResult) {
        if (!zyxResult || zyxResult.code !== 0) {
          zyxToast(zyxFailMsg(zyxResult));
          return;
        }
        if (zyxVideoId !== zyxFollowVideoId) return;
        zyxState.following = zyxNext;
        zyxFollowBtn.classList.toggle('zyx_is_on', zyxNext);
        zyxToast(zyxNext ? '关注成功' : '已取消关注');
        document.dispatchEvent(new CustomEvent('zyx:followchange'));
      }).catch(function (zyxError) {
        console.error('[互动] 关注状态更新失败：', zyxError);
        zyxToast('网络开小差了，请稍后重试');
      });
    });
  }

  /* ---- 转发 / 分享面板（转发接后端 /api/community/forward） ---- */
  function zyxShowSharePanel() {
    const zyxOld = document.querySelector('.zyx_share_panel');
    if (zyxOld) zyxOld.remove();
    const zyxPanel = document.createElement('div');
    zyxPanel.className = 'zyx_share_panel';
    zyxPanel.setAttribute('style', 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:#1a1a1a;color:#fff;border-radius:14px;padding:12px 10px;display:flex;gap:8px;z-index:9999;box-shadow:0 6px 24px rgba(0,0,0,.5);');
    const zyxItems = [
      { label: '转发', action: 'forward' }, { label: '微信', action: 'wechat' },
      { label: '朋友圈', action: 'moments' }, { label: 'QQ', action: 'qq' },
      { label: '复制链接', action: 'copy' }
    ];
    zyxItems.forEach(function (it) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = it.label;
      b.setAttribute('style', 'background:#2c2c2c;color:#fff;border:none;border-radius:10px;padding:8px 12px;font-size:12px;cursor:pointer;');
      b.addEventListener('click', function () {
        if (it.action === 'copy') {
          if (navigator.clipboard) navigator.clipboard.writeText(location.href).catch(function () {});
          zyxToast('链接已复制');
        } else if (it.action === 'forward') {
          zyxRequest('/forward', { method: 'POST', body: JSON.stringify({ videoId: zyxVideoId }) })
            .then(function (zyxResult) {
              if (!zyxResult || zyxResult.code !== 0) { zyxToast(zyxFailMsg(zyxResult)); return; }
              zyxToast('转发成功');
            });
        } else {
          zyxToast('已分享到' + it.label);
        }
        zyxPanel.remove();
      });
      zyxPanel.appendChild(b);
    });
    const zyxPhone = document.querySelector('.zyx_phone');
    if (zyxPhone) zyxPhone.appendChild(zyxPanel);
    window.setTimeout(function () { if (zyxPanel.parentNode) zyxPanel.remove(); }, 4000);
  }

  if (zyxActs[3]) {
    zyxActs[3].addEventListener('click', function (zyxEvent) {
      zyxEvent.preventDefault();
      zyxShowSharePanel();
    });
  }

  /* ---- 评论 @好友 自动补全（拉 /api/users） ---- */
  function zyxBindMention(zyxInput) {
    let zyxMenu = null;
    function zyxCloseMenu() { if (zyxMenu) { zyxMenu.remove(); zyxMenu = null; } }
    zyxInput.addEventListener('input', function () {
      const zyxVal = zyxInput.value;
      const zyxAt = zyxVal.lastIndexOf('@');
      if (zyxAt < 0 || /\s/.test(zyxVal.slice(zyxAt + 1))) { zyxCloseMenu(); return; }
      const zyxQ = zyxVal.slice(zyxAt + 1);
      fetch('/api/users?q=' + encodeURIComponent(zyxQ) + '&pageSize=6', { headers: { 'x-zyx-user': zyxUser } })
        .then(function (r) { return r.json().catch(function () { return { code: -1, msg: '服务器返回了无效 JSON', data: null }; }); })
        .then(function (d) {
          const zyxList = (d && d.data && d.data.list) || [];
          if (!zyxList.length) { zyxCloseMenu(); return; }
          zyxCloseMenu();
          zyxMenu = document.createElement('div');
          zyxMenu.className = 'zyx_mention_menu';
          zyxMenu.setAttribute('style', 'position:absolute;left:0;right:0;bottom:46px;background:#fff;color:#111;border-radius:10px;box-shadow:0 -4px 16px rgba(0,0,0,.15);max-height:180px;overflow:auto;z-index:5;');
          zyxList.forEach(function (u) {
            const it = document.createElement('div');
            it.textContent = '@' + (u.name || '');
            it.setAttribute('style', 'padding:8px 12px;cursor:pointer;font-size:13px;border-bottom:1px solid #f0f0f0;');
            it.addEventListener('mousedown', function (e) {
              e.preventDefault();
              zyxInput.value = zyxVal.slice(0, zyxAt) + '@' + (u.name || '') + ' ';
              zyxCloseMenu();
              zyxInput.focus();
            });
            zyxMenu.appendChild(it);
          });
          if (zyxInput.parentNode) zyxInput.parentNode.appendChild(zyxMenu);
        });
    });
    zyxInput.addEventListener('blur', function () { window.setTimeout(zyxCloseMenu, 200); });
  }

  function zyxOpenCommentDrawer() {
    let zyxDrawer = document.querySelector('.zyx_comment_drawer');
    if (zyxDrawer) zyxDrawer.remove();
    zyxDrawer = document.createElement('div');
    zyxDrawer.className = 'zyx_comment_drawer';

    const zyxHead = document.createElement('div');
    zyxHead.className = 'zyx_comment_head';
    const zyxTitle = document.createElement('b');
    zyxTitle.textContent = '评论 ' + ((zyxState.comments || []).length + ' 条');
    const zyxClose = document.createElement('button');
    zyxClose.type = 'button';
    zyxClose.textContent = '关闭';
    zyxClose.addEventListener('click', function () { zyxDrawer.remove(); });
    zyxHead.appendChild(zyxTitle);
    zyxHead.appendChild(zyxClose);

    const zyxList = document.createElement('div');
    zyxList.className = 'zyx_comment_list';
    (zyxState.comments || []).forEach(function (zyxComment) {
      const zyxRow = document.createElement('p');
      zyxRow.textContent = (zyxComment.userId || '游客') + '：' + zyxComment.content;
      zyxList.appendChild(zyxRow);
    });

    const zyxInput = document.createElement('input');
    zyxInput.className = 'zyx_comment_input';
    zyxInput.placeholder = '写下你的评论...';
    const zyxSend = document.createElement('button');
    zyxSend.type = 'button';
    zyxSend.className = 'zyx_comment_send';
    zyxSend.textContent = '发送';
    zyxSend.addEventListener('click', function () {
      const zyxText = zyxInput.value.trim();
      if (!zyxText) return;
      zyxRequest('/comment', {
        method: 'POST',
        body: JSON.stringify({ videoId: zyxVideoId, content: zyxText })
      }).then(function (zyxResult) {
        if (zyxResult.code === 0) {
          zyxState.comments.push(zyxResult.data);
          zyxInput.value = '';
          zyxApplyState();
          zyxOpenCommentDrawer();
        } else {
          zyxToast(zyxFailMsg(zyxResult));
        }
      });
    });

    zyxBindMention(zyxInput);
    zyxDrawer.appendChild(zyxHead);
    zyxDrawer.appendChild(zyxList);
    zyxDrawer.appendChild(zyxInput);
    zyxDrawer.appendChild(zyxSend);
    document.querySelector('.zyx_phone').appendChild(zyxDrawer);
    zyxInput.focus();
  }

  if (zyxActs[1]) {
    zyxActs[1].addEventListener('click', function (zyxEvent) {
      zyxEvent.preventDefault();
      zyxOpenCommentDrawer();
    });
  }

  const zyxInitialVideo = zyxPlayer.querySelector('video.zyx_is_active') || zyxPlayer.querySelector('video[data-zyx-video]');
  if (zyxInitialVideo) {
    zyxVideoId = zyxInitialVideo.dataset.zyxVideoId || zyxInitialVideo.getAttribute('src');
    zyxAuthor = zyxInitialVideo.dataset.zyxAuthor || '';
    zyxLoadState();
  }
})();
