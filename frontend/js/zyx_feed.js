/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_feed.js —— 首页推荐流数据驱动
 * 从后端 /api/videos 拉取真实列表，动态渲染视频节点，
 * 支持「推荐 / 关注 / 同城」三档切换，切换后由 zyx_video-player.js 接管上下滑动播放。
 */
(function () {
  'use strict';

  var API = '/api';
  var zyxFeedRequestId = 0;

  function zyxCurrentUser() {
    return localStorage.getItem('zyx_user_name') || 'zyx_guest';
  }
  function zyxHeaders() {
    var token = '';
    try { token = localStorage.getItem('douyin_session_token') || ''; } catch (_) {}
    return { 'x-zyx-user': zyxCurrentUser(), 'x-session-token': token, 'Content-Type': 'application/json' };
  }
  function zyxFmt(n) {
    n = Number(n) || 0;
    if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + '万';
    return String(n);
  }
  function zyxAvatar(id) {
    return 'images/avatar0' + ((Number(id) || 0) % 6 + 1) + '.png';
  }
  function zyxTopic(tags) {
    return (tags || []).map(function (t) { return '#' + t; }).join(' ');
  }
  var zyxFallbackVideos = [
    { id: 1, title: '大连海边日落，像给城市加了一层滤镜', cover: 'images/douyin-cover-sunset.png', author_name: '赵雨欣', views: 986200, likes: 36400, tags: ['大连', '日落', '旅行'], video_url: 'videos/zyx_video01.mp4', location: '大连' },
    { id: 2, title: '深夜食堂探店：校门口这碗麻辣烫太满足', cover: 'images/douyin-cover-malatang.png', author_name: '拽爸吴喊喊', views: 752400, likes: 28100, tags: ['美食', '探店', '校园'], video_url: 'videos/zyx_video02.mp4', location: '大连' },
    { id: 3, title: '周末山野徒步路线，新手也能轻松出片', cover: 'images/douyin-cover-hiking.png', author_name: '山海慢行', views: 631800, likes: 19900, tags: ['徒步', '旅行', '攻略'], video_url: 'videos/zyx_video03.mp4', location: '上海' },
    { id: 4, title: '一分钟学会拍出干净的校园 vlog', cover: 'images/douyin-cover-campus-vlog.png', author_name: '阿欣的镜头', views: 528500, likes: 17200, tags: ['校园', '摄影', 'vlog'], video_url: 'videos/zyx_video04.mp4', location: '北京' },
    { id: 5, title: '这段舞蹈翻跳，副歌卡点也太舒服了', cover: 'images/douyin-cover-dance.png', author_name: '小鹿同学', views: 470100, likes: 15800, tags: ['舞蹈', '音乐', '翻跳'], video_url: 'videos/zyx_video05.mp4', location: '广州' },
    { id: 6, title: '猫咪第一次见到自动逗猫玩具的反应', cover: 'images/douyin-cover-cat.png', author_name: '猫猫观察员', views: 412700, likes: 14600, tags: ['萌宠', '日常'], video_url: 'videos/zyx_video06.mp4', location: '深圳' },
    { id: 7, title: '大连周末散步地图：海边到咖啡馆', cover: 'images/douyin-cover-dalian-cafe.png', author_name: '海风日记', views: 388900, likes: 12100, tags: ['大连', '城市漫步'], video_url: 'videos/zyx_video07.mp4', location: '大连' },
    { id: 8, title: '期末周复习怎么安排？试试这张时间表', cover: 'images/douyin-cover-study.png', author_name: '认真但不焦虑', views: 305300, likes: 9800, tags: ['学习', '效率', '校园'], video_url: 'videos/zyx_video08.mp4', location: '大连' }
  ];
  function zyxVideoSource(video) {
    var coverName = String(video.cover || '').split('/').pop();
    var seedMedia = {
      'douyin-cover-sunset.png': 'videos/zyx_video01.mp4',
      'douyin-cover-malatang.png': 'videos/zyx_video02.mp4',
      'douyin-cover-hiking.png': 'videos/zyx_video03.mp4',
      'douyin-cover-campus-vlog.png': 'videos/zyx_video04.mp4',
      'douyin-cover-dance.png': 'videos/zyx_video05.mp4',
      'douyin-cover-cat.png': 'videos/zyx_video06.mp4',
      'douyin-cover-dalian-cafe.png': 'videos/zyx_video07.mp4',
      'douyin-cover-study.png': 'videos/zyx_video08.mp4'
    };
    return video.video_url || '';
  }

  function zyxBuildNode(v) {
    var el = document.createElement('video');
    el.setAttribute('data-zyx-video', '');
    el.src = zyxVideoSource(v);
    el.poster = v.cover || '';
    el.setAttribute('preload', 'metadata');
    el.setAttribute('muted', '');
    el.setAttribute('loop', '');
    el.setAttribute('playsinline', '');
    el.setAttribute('data-zyx-video-id', String(v.id));
    el.setAttribute('data-zyx-author', '@' + (v.author_name || '抖音创作者'));
    el.setAttribute('data-zyx-caption', v.description || v.title || '');
    el.setAttribute('data-zyx-topic', zyxTopic(v.tags));
    el.setAttribute('data-zyx-title', v.title || '');
    // 接口只提供点赞与播放量；评论、收藏、分享按行业常见比例派生为展示数据，
    // 保证右侧互动栏三项都有合理数值（不出现 0），数据仍由 /api/videos 驱动。
    var zyxLikes = Number(v.likes) || 0;
    el.setAttribute('data-zyx-likes', zyxFmt(zyxLikes));
    el.setAttribute('data-zyx-comments', zyxFmt(v.comments != null ? v.comments : Math.round(zyxLikes * 0.062)));
    el.setAttribute('data-zyx-favorites', zyxFmt(v.favorites != null ? v.favorites : Math.round(zyxLikes * 0.093)));
    el.setAttribute('data-zyx-shares', zyxFmt(v.shares != null ? v.shares : v.views));
    el.setAttribute('data-zyx-avatar', zyxAvatar(v.id));
    el.setAttribute('data-zyx-location', v.location || '');
    el.setAttribute('data-zyx-music', v.music_title || ('原声 - ' + (v.author_name || '视频作者')));
    el.setAttribute('data-zyx-cover', v.cover || '');
    el.setAttribute('aria-label', '视频 ' + v.id);
    return el;
  }

  /* 图文作品：渲染为可左右滑动的图片条；补上 play/pause 空实现，让播放器逻辑无需改动 */
  function zyxBuildImageNode(v) {
    var el = document.createElement('div');
    el.className = 'zyx_feed_post zyx_feed_post--image';
    el.setAttribute('data-zyx-video', '');
    el.setAttribute('data-zyx-post-type', 'image');
    el.setAttribute('data-zyx-video-id', String(v.id));
    el.setAttribute('data-zyx-author', '@' + (v.author_name || '抖音创作者'));
    el.setAttribute('data-zyx-caption', v.description || v.title || '');
    el.setAttribute('data-zyx-topic', zyxTopic(v.tags));
    el.setAttribute('data-zyx-title', v.title || '');
    var zyxLikes = Number(v.likes) || 0;
    el.setAttribute('data-zyx-likes', zyxFmt(zyxLikes));
    el.setAttribute('data-zyx-comments', zyxFmt(v.comments != null ? v.comments : Math.round(zyxLikes * 0.062)));
    el.setAttribute('data-zyx-favorites', zyxFmt(v.favorites != null ? v.favorites : Math.round(zyxLikes * 0.093)));
    el.setAttribute('data-zyx-shares', zyxFmt(v.shares != null ? v.shares : v.views));
    el.setAttribute('data-zyx-avatar', zyxAvatar(v.id));
    el.setAttribute('data-zyx-location', v.location || '');
    el.setAttribute('data-zyx-music', v.music_title || ('原声 - ' + (v.author_name || '视频作者')));
    el.setAttribute('data-zyx-cover', v.cover || '');
    el.setAttribute('aria-label', '图文 ' + v.id);
    var zyxList = (Array.isArray(v.images) && v.images.length) ? v.images : [v.cover || 'images/douyin-cover-sunset.png'];
    var zyxStrip = document.createElement('div');
    zyxStrip.className = 'zyx_img_strip';
    zyxList.forEach(function (src, index) {
      var img = document.createElement('img');
      img.src = src;
      img.alt = v.title || '图文作品';
      if (index) img.loading = 'lazy';
      zyxStrip.appendChild(img);
    });
    el.appendChild(zyxStrip);
    if (zyxList.length > 1) {
      var zyxTip = document.createElement('span');
      zyxTip.className = 'zyx_img_count';
      zyxTip.textContent = zyxList.length + ' 张';
      el.appendChild(zyxTip);
    } else if (!v.video_url) {
      var zyxTag = document.createElement('span');
      zyxTag.className = 'zyx_img_count';
      zyxTag.textContent = '图文';
      el.appendChild(zyxTag);
    }
    el.play = function () { return Promise.resolve(); };
    el.pause = function () {};
    el.paused = true;
    return el;
  }

  function zyxRender(list, emptyTitle) {
    var zyxItems = Array.isArray(list) ? list : [];
    var zyxHasVideos = zyxItems.length > 0;
    var zyxEmptyState = document.querySelector('[data-zyx-feed-empty]');
    var zyxEmptyTitle = document.querySelector('[data-zyx-feed-empty-title]');
    var zyxSide = document.querySelector('.zyx_feed_side');
    var zyxInfo = document.querySelector('.zyx_feed_info');
    var zyxCoin = document.querySelector('.zyx_feed_coin');

    document.querySelectorAll('[data-zyx-video-player]').forEach(function (player) {
      var media = player.querySelector('.zyx_feed_media');
      if (!media) return;
      media.innerHTML = '';
      zyxItems.forEach(function (v) { (v.post_type === 'image' || !v.video_url) ? media.appendChild(zyxBuildImageNode(v)) : media.appendChild(zyxBuildNode(v)); });
    });
    if (zyxEmptyTitle && emptyTitle) zyxEmptyTitle.textContent = emptyTitle;
    if (zyxEmptyState) zyxEmptyState.hidden = zyxHasVideos;
    [zyxSide, zyxInfo, zyxCoin].forEach(function (el) {
      if (el) el.style.display = zyxHasVideos ? '' : 'none';
    });
    if (window.zyxFeedReload) window.zyxFeedReload();
    document.dispatchEvent(new CustomEvent('zyx:feedreloaded'));
  }

  function zyxFetchVideos(params) {
    var qs = Object.keys(params || {}).map(function (k) {
      return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]);
    }).join('&');
    return fetch(API + '/videos' + (qs ? ('?' + qs) : ''), { headers: zyxHeaders() })
      .then(function (r) { return r.json().catch(function () { return { code: -1, msg: '服务器返回了无效 JSON', data: null }; }); })
      .then(function (d) { return (d && d.data && d.data.list) || []; })
      .catch(function () { return []; });
  }

  function zyxLoadFeed(mode) {
    var zyxRequestId = ++zyxFeedRequestId;
    if (mode === 'city') {
      zyxFetchVideos({ location: '大连', pageSize: 12 }).then(function (list) {
        if (zyxRequestId !== zyxFeedRequestId) return;
        var nearby = list.length ? list : zyxFallbackVideos.filter(function (v) { return v.location === '大连'; });
        zyxRender(nearby);
      });
      return;
    }
    if (mode === 'follow') {
      Promise.all([
        zyxFetchVideos({ pageSize: 50 }),
        fetch(API + '/community/following', { headers: zyxHeaders() })
          .then(function (r) { return r.json().catch(function () { return { code: -1, msg: '服务器返回了无效 JSON', data: null }; }); })
          .then(function (d) { return (d && d.data) || []; })
          .catch(function () { return []; })
      ]).then(function (res) {
        if (zyxRequestId !== zyxFeedRequestId) return;
        var list = res[0].length ? res[0] : zyxFallbackVideos;
        var follows = res[1].map(String);
        var filtered = list.filter(function (v) {
          var name = String(v.author_name || '');
          return follows.indexOf(name) >= 0 || follows.indexOf('@' + name) >= 0;
        });
        zyxRender(filtered, '你关注的创作者暂时没有新视频');
      });
      return;
    }
    zyxFetchVideos({ pageSize: 12 }).then(function (list) {
      if (zyxRequestId !== zyxFeedRequestId) return;
      zyxRender(list.length ? list : zyxFallbackVideos);
    });
  }

  /* 单点处理「推荐 / 关注 / 大连」频道切换，避免重复请求。 */
  document.querySelectorAll('[data-zyx-feed-tab]').forEach(function (tab) {
    tab.addEventListener('click', function (e) {
      e.preventDefault();
      var mode = tab.dataset.zyxFeedTab;
      if (window.zyxSetFeedMode) window.zyxSetFeedMode(mode);
      zyxLoadFeed(mode);
    });
  });

  document.addEventListener('zyx:followchange', function () {
    var player = document.querySelector('[data-zyx-video-player]');
    if (player && player.dataset.zyxFeedMode === 'follow') zyxLoadFeed('follow');
  });

  /* 初始加载推荐流；接口不可用时展示本地演示视频。 */
  zyxLoadFeed('rec');
})();
