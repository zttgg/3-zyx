/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_contacts.js —— 粉丝与关注列表页：按 URL 参数选中标签并渲染用户列表
 */
(function () {
  'use strict';

  const zyxFans = [
    { name: '爱吃辣的小李', avatar: 'images/avatar02.png', desc: '互相关注 · 来自私信' },
    { name: '摄影阿雨', avatar: 'images/avatar04.png', desc: '粉丝 · 来自大连' },
    { name: '李同学的日常', avatar: 'images/avatar06.png', desc: '互相关注 · 来自评论' },
    { name: '欣欣向荣', avatar: 'images/avatar05.png', desc: '粉丝 · 来自推荐' },
    { name: '司马文硕', avatar: 'images/avatar01.png', desc: '粉丝 · 来自直播' }
  ];

  const zyxFollows = [
    { name: '欣欣向荣', avatar: 'images/avatar05.png', desc: '已关注 3 天' },
    { name: '贾乃亮', avatar: 'images/avatar04.png', desc: '已关注 1 周' },
    { name: '吴悦', avatar: 'images/avatar03.png', desc: '已关注 2 周' },
    { name: '李同学的日常', avatar: 'images/avatar06.png', desc: '互相关注' }
  ];

  const zyxRadios = document.querySelectorAll('input[name="zyx_contacts_tab"]');
  const zyxType = new URLSearchParams(location.search).get('type') === 'follow' ? 'follow' : 'fans';

  function zyxRenderList(zyxKey, zyxPeople) {
    const zyxList = document.querySelector(`[data-zyx-contacts-list="${zyxKey}"]`);
    if (!zyxList) return;
    zyxList.innerHTML = '';
    zyxPeople.forEach(function (zyxPerson) {
      const zyxLi = document.createElement('li');
      zyxLi.className = 'zyx_prof_person';
      const zyxImg = document.createElement('img');
      zyxImg.src = zyxPerson.avatar;
      zyxImg.alt = zyxPerson.name + '头像';
      const zyxBody = document.createElement('span');
      zyxBody.className = 'zyx_prof_person_body';
      const zyxName = document.createElement('b');
      zyxName.textContent = zyxPerson.name;
      const zyxDesc = document.createElement('small');
      zyxDesc.textContent = zyxPerson.desc;
      zyxBody.appendChild(zyxName);
      zyxBody.appendChild(zyxDesc);
      const zyxBtn = document.createElement('button');
      zyxBtn.type = 'button';
      zyxBtn.className = 'zyx_prof_follow';
      zyxBtn.textContent = '已关注';
      zyxBtn.addEventListener('click', function () {
        const zyxIsFollowed = zyxBtn.textContent === '已关注';
        const zyxFollowing = !zyxIsFollowed;
        fetch('/api/community/follow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-zyx-user': localStorage.getItem('zyx_user_id') || 'zyx_guest', 'x-session-token': (function () { try { return localStorage.getItem('douyin_session_token') || ''; } catch (_) { return ''; } })() },
          body: JSON.stringify({ target: zyxPerson.name, following: zyxFollowing })
        }).then(function (zyxResponse) { return zyxResponse.json().catch(function () { return { code: -1, msg: '服务器返回了无效 JSON', data: null }; }); }).then(function (zyxResult) {
          if (!zyxResult || zyxResult.code !== 0) { alert(zyxResult && zyxResult.code === 4010 ? '请先登录后关注' : ((zyxResult && zyxResult.msg) || '操作失败')); return; }
          zyxBtn.textContent = zyxFollowing ? '已关注' : '关注';
          console.log('[粉丝关注页]', zyxPerson.name, zyxFollowing ? '关注' : '取消关注');
        });
      });
      zyxLi.appendChild(zyxImg);
      zyxLi.appendChild(zyxBody);
      zyxLi.appendChild(zyxBtn);
      zyxList.appendChild(zyxLi);
    });
  }

  zyxRenderList('fans', zyxFans);
  zyxRenderList('follow', zyxFollows);

  zyxRadios.forEach(function (zyxRadio) {
    zyxRadio.checked = zyxRadio.value === zyxType;
    zyxRadio.addEventListener('change', function (zyxEvent) {
      const zyxNext = zyxEvent.target.value;
      history.replaceState(null, '', 'zyx_contacts.html?type=' + zyxNext);
      console.log('[粉丝关注页]', zyxNext === 'fans' ? '粉丝' : '关注');
    });
  });

  document.title = (zyxType === 'fans' ? '粉丝' : '关注') + ' · 抖音';
})();
