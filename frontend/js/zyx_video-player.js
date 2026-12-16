/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-10 | 大模型：Tencent Hunyuan Hy
 */
/**
 * zyx_video-player.js —— 首页推荐流、视频详情、发布预览的双视频轮播控制
 * 支持点击画面、鼠标滚轮、上下滑动和方向键切换，并在页面隐藏时暂停播放
 */
(function () {
  'use strict';

  const zyxPlayers = document.querySelectorAll('[data-zyx-video-player]');

  zyxPlayers.forEach(function (zyxPlayer) {
    let zyxVideos = Array.prototype.slice.call(zyxPlayer.querySelectorAll('[data-zyx-video]'));
    if (zyxVideos.length < 2) return;

    const zyxCounter = zyxPlayer.querySelector('[data-zyx-video-counter]');
    const zyxNextButton = zyxPlayer.querySelector('[data-zyx-video-next]');
    const zyxAuthorTarget = document.querySelector('[data-zyx-video-author]');
    const zyxCaptionTarget = document.querySelector('[data-zyx-video-caption]');
    const zyxTopicTarget = document.querySelector('[data-zyx-video-topic]');
    const zyxTitleTarget = document.querySelector('[data-zyx-video-title]');
    const zyxAvatarTarget = document.querySelector('[data-zyx-video-avatar]');
    const zyxLikesTarget = document.querySelector('[data-zyx-video-likes]');
    const zyxCommentsTarget = document.querySelector('[data-zyx-video-comments]');
    const zyxFavoritesTarget = document.querySelector('[data-zyx-video-favorites]');
    const zyxSharesTarget = document.querySelector('[data-zyx-video-shares]');
    const zyxLocationTarget = document.querySelector('[data-zyx-video-location]');
    const zyxMusicTarget = document.querySelector('[data-zyx-video-music]');
    const zyxMoreTarget = zyxPlayer.querySelector('.zyx_feed_more');
    const zyxCaptionText = zyxCaptionTarget && zyxCaptionTarget.closest('.zyx_feed_text');
    const zyxDisc = zyxPlayer.querySelector('[data-zyx-disc]');
    const zyxPlayState = zyxPlayer.querySelector('[data-zyx-play-state]');
    const zyxTapHeart = zyxPlayer.querySelector('[data-zyx-tap-heart]');
    /* 进度条位于视频流之外（紧贴底部导航上沿），故从文档中获取 */
    const zyxProgressBar = document.querySelector('[data-zyx-progress-bar]');
    let zyxCurrent = 0;
    let zyxWheelLocked = false;
    let zyxTouchStartY = null;
    let zyxLastTap = 0;
    let zyxTapTimer = null;
    let zyxIgnoreTapUntil = 0;

    zyxVideos.forEach(function (zyxVideo, zyxIndex) {
      zyxVideo.muted = true;
      zyxVideo.loop = true;
      zyxVideo.playsInline = true;
      zyxVideo.setAttribute('playsinline', '');
      zyxVideo.preload = zyxIndex === 0 ? 'auto' : 'metadata';
    });

    function zyxField(zyxVideo, zyxName) {
      const zyxIsFollow = (zyxPlayer.dataset.zyxFeedMode || 'rec') === 'follow';
      const zyxKey = zyxIsFollow ? 'zyxFollow' + zyxName : 'zyx' + zyxName;
      return zyxVideo.dataset[zyxKey] || zyxVideo.dataset['zyx' + zyxName];
    }

    function zyxUpdatePlaybackUi() {
      const zyxActiveVideo = zyxVideos[zyxCurrent];
      if (!zyxActiveVideo) return;
      const zyxPaused = zyxActiveVideo.paused;
      if (zyxPlayState) {
        zyxPlayState.classList.toggle('is-visible', zyxPaused && zyxActiveVideo.tagName === 'VIDEO');
        zyxPlayState.setAttribute('aria-hidden', String(!zyxPaused));
      }
      if (zyxDisc) zyxDisc.classList.toggle('is-paused', zyxPaused);
    }

    /* 进度条：按当前视频的 currentTime / duration 换算百分比 */
    function zyxSetProgress(zyxRatio) {
      if (!zyxProgressBar) return;
      const zyxValid = isFinite(zyxRatio) && zyxRatio > 0 ? zyxRatio : 0;
      zyxProgressBar.style.width = (Math.min(zyxValid, 1) * 100).toFixed(2) + '%';
    }

    function zyxSyncProgress() {
      const zyxActiveVideo = zyxVideos[zyxCurrent];
      zyxSetProgress(zyxActiveVideo && zyxActiveVideo.duration ? zyxActiveVideo.currentTime / zyxActiveVideo.duration : 0);
    }

    /* 为每个视频绑定 timeupdate：只更新当前正在播放那一条的进度 */
    function zyxBindProgress() {
      if (!zyxProgressBar) return;
      zyxVideos.forEach(function (zyxVideo) {
        if (zyxVideo.dataset.zyxProgressBound) return;
        zyxVideo.dataset.zyxProgressBound = '1';
        zyxVideo.addEventListener('timeupdate', function () {
          if (zyxVideo !== zyxVideos[zyxCurrent]) return;
          zyxSetProgress(zyxVideo.duration ? zyxVideo.currentTime / zyxVideo.duration : 0);
        });
        /* loop 播放回到起点时同步归零 */
        zyxVideo.addEventListener('seeked', function () {
          if (zyxVideo === zyxVideos[zyxCurrent]) zyxSyncProgress();
        });
      });
    }

    function zyxTogglePlayback() {
      const zyxActiveVideo = zyxVideos[zyxCurrent];
      if (!zyxActiveVideo) return;
      if (zyxActiveVideo.paused) {
        zyxActiveVideo.play().then(zyxUpdatePlaybackUi).catch(zyxUpdatePlaybackUi);
      } else {
        zyxActiveVideo.pause();
        zyxUpdatePlaybackUi();
      }
    }

    function zyxDoubleTapLike() {
      const zyxLikeButton = zyxPlayer.querySelector('.zyx_feed_act');
      if (zyxLikeButton && !zyxLikeButton.classList.contains('zyx_is_on')) zyxLikeButton.click();
      if (!zyxTapHeart) return;
      zyxTapHeart.classList.remove('is-show');
      void zyxTapHeart.offsetWidth;
      zyxTapHeart.classList.add('is-show');
      window.setTimeout(function () { zyxTapHeart.classList.remove('is-show'); }, 760);
    }

    function zyxShowVideo(zyxIndex) {
      if (!zyxVideos.length) {
        zyxCurrent = 0;
        if (zyxCounter) zyxCounter.textContent = '';
        if (zyxPlayState) {
          zyxPlayState.classList.remove('is-visible');
          zyxPlayState.setAttribute('aria-hidden', 'true');
        }
        if (zyxDisc) zyxDisc.classList.add('is-paused');
        return;
      }
      zyxCurrent = (zyxIndex + zyxVideos.length) % zyxVideos.length;
      zyxVideos.forEach(function (zyxVideo, zyxIndexItem) {
        const zyxIsActive = zyxIndexItem === zyxCurrent;
        zyxVideo.classList.toggle('zyx_is_active', zyxIsActive);
        if (zyxIsActive) {
          zyxVideo.play().then(zyxUpdatePlaybackUi).catch(zyxUpdatePlaybackUi);
        } else {
          zyxVideo.pause();
        }
      });
      if (zyxCounter) zyxCounter.textContent = (zyxCurrent + 1) + '/' + zyxVideos.length;

      const zyxActiveVideo = zyxVideos[zyxCurrent];
      const zyxAuthor = zyxField(zyxActiveVideo, 'Author');
      const zyxCaption = zyxField(zyxActiveVideo, 'Caption');
      const zyxTopic = zyxField(zyxActiveVideo, 'Topic');
      const zyxTitle = zyxField(zyxActiveVideo, 'Title');
      const zyxAvatar = zyxField(zyxActiveVideo, 'Avatar');
      const zyxLikes = zyxField(zyxActiveVideo, 'Likes');
      const zyxComments = zyxField(zyxActiveVideo, 'Comments');
      const zyxFavorites = zyxField(zyxActiveVideo, 'Favorites');
      const zyxShares = zyxField(zyxActiveVideo, 'Shares');
      const zyxLocation = zyxField(zyxActiveVideo, 'Location');
      const zyxMusic = zyxField(zyxActiveVideo, 'Music');
      const zyxCover = zyxField(zyxActiveVideo, 'Cover') || zyxActiveVideo.poster;
      if (zyxAuthorTarget && zyxAuthor) zyxAuthorTarget.textContent = zyxAuthor;
      if (zyxCaptionTarget && zyxCaption) {
        zyxCaptionTarget.textContent = zyxCaption;
        if (zyxCaptionText) zyxCaptionText.classList.remove('is-expanded');
        if (zyxMoreTarget) zyxMoreTarget.textContent = '展开';
      }
      if (zyxTopicTarget && zyxTopic) zyxTopicTarget.textContent = zyxTopic;
      if (zyxTitleTarget && zyxTitle) zyxTitleTarget.value = zyxTitle;
      if (zyxAvatarTarget && zyxAvatar) zyxAvatarTarget.src = zyxAvatar;
      if (zyxLikesTarget && zyxLikes) zyxLikesTarget.textContent = zyxLikes;
      if (zyxCommentsTarget && zyxComments) zyxCommentsTarget.textContent = zyxComments;
      if (zyxFavoritesTarget && zyxFavorites) zyxFavoritesTarget.textContent = zyxFavorites;
      if (zyxSharesTarget && zyxShares) zyxSharesTarget.textContent = zyxShares;
      if (zyxLocationTarget) zyxLocationTarget.textContent = zyxLocation ? (zyxLocation === '大连' ? '附近 · 大连' : zyxLocation) : '附近';
      if (zyxMusicTarget) zyxMusicTarget.textContent = zyxMusic || ('原声 - ' + String(zyxAuthor || '视频作者').replace(/^@/, ''));
      if (zyxDisc && zyxCover) {
        const zyxDiscCover = zyxDisc.querySelector('img');
        if (zyxDiscCover) zyxDiscCover.src = zyxCover;
      }
      zyxUpdatePlaybackUi();
      zyxSyncProgress();

      zyxPlayer.dispatchEvent(new CustomEvent('zyx:videochange', {
        detail: {
          videoId: zyxActiveVideo.dataset.zyxVideoId || zyxActiveVideo.getAttribute('src'),
          author: zyxAuthor || ''
        }
      }));
    }

    function zyxSwitchVideo(zyxStep) {
      zyxShowVideo(zyxCurrent + zyxStep);
    }

    zyxShowVideo(0);
    zyxBindProgress();

    zyxPlayer.addEventListener('zyx:modechange', function () {
      zyxShowVideo(zyxCurrent);
    });

    if (zyxNextButton) {
      zyxNextButton.addEventListener('click', function (zyxEvent) {
        zyxEvent.stopPropagation();
        zyxSwitchVideo(1);
      });
    }

    if (zyxMoreTarget && zyxCaptionText) {
      zyxMoreTarget.addEventListener('click', function (zyxEvent) {
        zyxEvent.stopPropagation();
        const zyxExpanded = zyxCaptionText.classList.toggle('is-expanded');
        zyxMoreTarget.textContent = zyxExpanded ? '收起' : '展开';
      });
    }

    zyxPlayer.addEventListener('click', function (zyxEvent) {
      if (Date.now() < zyxIgnoreTapUntil) return;
      if (zyxEvent.target.closest('a, button, input, textarea, select, label')) return;
      if (!zyxEvent.target.closest('.zyx_feed_media')) return;
      const zyxNow = Date.now();
      if (zyxNow - zyxLastTap < 280) {
        window.clearTimeout(zyxTapTimer);
        zyxLastTap = 0;
        zyxDoubleTapLike();
        return;
      }
      zyxLastTap = zyxNow;
      window.clearTimeout(zyxTapTimer);
      zyxTapTimer = window.setTimeout(function () {
        zyxLastTap = 0;
        zyxTogglePlayback();
      }, 280);
    });

    zyxPlayer.addEventListener('wheel', function (zyxEvent) {
      if (zyxWheelLocked) return;
      zyxWheelLocked = true;
      zyxSwitchVideo(zyxEvent.deltaY > 0 ? 1 : -1);
      window.setTimeout(function () { zyxWheelLocked = false; }, 500);
    }, { passive: true });

    zyxPlayer.addEventListener('touchstart', function (zyxEvent) {
      zyxTouchStartY = zyxEvent.touches[0].clientY;
    }, { passive: true });

    zyxPlayer.addEventListener('touchend', function (zyxEvent) {
      if (zyxTouchStartY === null) return;
      const zyxDistance = zyxTouchStartY - zyxEvent.changedTouches[0].clientY;
      zyxTouchStartY = null;
      if (Math.abs(zyxDistance) > 40) {
        window.clearTimeout(zyxTapTimer);
        zyxLastTap = 0;
        zyxIgnoreTapUntil = Date.now() + 420;
        zyxSwitchVideo(zyxDistance > 0 ? 1 : -1);
      }
    }, { passive: true });

    document.addEventListener('keydown', function (zyxEvent) {
      if (zyxEvent.key === 'ArrowDown') zyxSwitchVideo(1);
      if (zyxEvent.key === 'ArrowUp') zyxSwitchVideo(-1);
    });

    document.addEventListener('visibilitychange', function () {
      zyxVideos.forEach(function (zyxVideo) {
        if (document.hidden) {
          zyxVideo.pause();
        } else if (zyxVideo.classList.contains('zyx_is_active')) {
          zyxVideo.play().then(zyxUpdatePlaybackUi).catch(zyxUpdatePlaybackUi);
        }
      });
    });

    /* 数据驱动：后端拉取新列表后重建 video 节点并重置播放 */
    zyxPlayer.zyxReload = function () {
      zyxVideos = Array.prototype.slice.call(zyxPlayer.querySelectorAll('[data-zyx-video]'));
      zyxVideos.forEach(function (zyxVideo, zyxIndex) {
        zyxVideo.muted = true;
        zyxVideo.loop = true;
        zyxVideo.playsInline = true;
        zyxVideo.setAttribute('playsinline', '');
        zyxVideo.preload = zyxIndex === 0 ? 'auto' : 'metadata';
      });
      zyxCurrent = 0;
      zyxShowVideo(0);
      zyxBindProgress();
    };
  });

  window.zyxFeedReload = function () {
    document.querySelectorAll('[data-zyx-video-player]').forEach(function (zyxPlayer) {
      if (zyxPlayer.zyxReload) zyxPlayer.zyxReload();
    });
  };

  window.zyxSetFeedMode = function (zyxMode) {
    document.querySelectorAll('[data-zyx-video-player]').forEach(function (zyxPlayer) {
      zyxPlayer.dataset.zyxFeedMode = zyxMode;
      zyxPlayer.dispatchEvent(new CustomEvent('zyx:modechange'));
    });
    document.querySelectorAll('[data-zyx-feed-tab]').forEach(function (zyxTab) {
      zyxTab.classList.toggle('zyx_is_active', zyxTab.dataset.zyxFeedTab === zyxMode);
    });
    console.log('[首页频道]', zyxMode === 'follow' ? '关注' : zyxMode === 'city' ? '大连' : '推荐');
  };
})();
