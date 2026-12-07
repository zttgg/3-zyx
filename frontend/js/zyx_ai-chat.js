/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_ai-chat.js —— AI 创作助手：多轮对话、流式输出、中断、会话管理、Markdown 渲染
 * 作者：24001011029 赵雨欣
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const msgsBox = $('zyx_msgs');
  const welcome = $('zyx_welcome');
  const input = $('zyx_input');
  const sendBtn = $('zyx_btn_send');
  const drawer = $('zyx_drawer');
  const drawerMask = $('zyx_drawer_mask');
  const sessionList = $('zyx_session_list');
  const banner = $('zyx_mock_banner');
  const platformSelect = $('zyx_platform');
  const exportBtn = $('zyx_btn_export');

  const state = {
    sessionId: null,
    sending: false,
    controller: null,
    raw: '',
    renderTimer: null,
    sessions: [],
    platform: 'ark',
    usageTotal: 0
  };

  /* ---------------- 初始化 ---------------- */
  async function init() {
    const savedPlatform = window.localStorage.getItem('zyx_platform');
    if (savedPlatform) state.platform = savedPlatform;
    bindEvents();
    await loadHealth();
    await loadPlatforms();
    await refreshSessions();
    if (state.sessions.length) {
      await openSession(state.sessions[0].id, false);
    }
  }

  async function loadHealth() {
    try {
      const h = await API.get('/api/health');
      if (h.mock) {
        banner.hidden = false;
        banner.textContent = `本地模拟模式：当前未调用真实大模型（模型名 ${h.model}）。在 backend/.env 填入 LLM_API_KEY 并把 LLM_MOCK 改为 0 即可切换。`;
      }
    } catch (e) {
      banner.hidden = false;
      banner.textContent = '后端服务未连接：请先在 backend 目录执行 npm start。';
      console.error('健康检查失败：', e);
    }
  }

  async function loadPlatforms() {
    try {
      const platforms = await API.get('/api/ai/platforms');
      platformSelect.innerHTML = '';
      platforms.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = `${p.name} (${p.model})`;
        if (p.id === 'ark') opt.selected = true;
        platformSelect.appendChild(opt);
      });
      if (platforms.length === 0) {
        platformSelect.innerHTML = '<option value="">未配置任何平台</option>';
      }
    } catch (e) {
      console.error('加载平台列表失败：', e);
      platformSelect.innerHTML = '<option value="ark">火山引擎方舟</option>';
    }
  }

  async function refreshSessions() {
    try {
      state.sessions = await API.get('/api/sessions');
      renderSessionList();
    } catch (e) {
      console.error('读取会话列表失败：', e);
    }
  }

  function renderSessionList() {
    sessionList.innerHTML = '';
    if (!state.sessions.length) {
      const li = document.createElement('li');
      li.className = 'zyx_ai_session_empty';
      li.textContent = '还没有会话，发一条消息试试';
      sessionList.appendChild(li);
      return;
    }
    state.sessions.forEach((s) => {
      const li = document.createElement('li');
      li.className = 'zyx_ai_session_item' + (s.id === state.sessionId ? ' zyx_is_active' : '');

      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'zyx_ai_session_open';
      const b = document.createElement('b');
      b.textContent = s.title;
      const meta = document.createElement('span');
      meta.textContent = `${s.message_count} 条消息 · ${String(s.updated_at || '').slice(5, 16)}`;
      open.appendChild(b);
      open.appendChild(meta);
      open.addEventListener('click', () => openSession(s.id, true));

      const rename = document.createElement('button');
      rename.type = 'button';
      rename.className = 'zyx_ai_icon_btn';
      rename.title = '重命名';
      rename.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10-10-4-4L4 16v4z"/><path d="M13 6l4 4"/></svg>';
      rename.addEventListener('click', () => renameSession(s));

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'zyx_ai_icon_btn';
      remove.title = '删除';
      remove.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg>';
      remove.addEventListener('click', () => deleteSession(s));

      li.appendChild(open);
      li.appendChild(rename);
      li.appendChild(remove);
      sessionList.appendChild(li);
    });
  }

  /* ---------------- 会话操作 ---------------- */
  async function openSession(id, closeDrawer) {
    try {
      const data = await API.get(`/api/sessions/${id}/messages`);
      state.sessionId = id;
      state.raw = '';
      msgsBox.innerHTML = '';
      if (!data.messages.length) {
        msgsBox.appendChild(buildWelcome());
      } else {
        data.messages.forEach((m) => appendMessage(m.role, m.content, false));
      }
      if (closeDrawer) toggleDrawer(false);
      refreshSessions();
      scrollBottom();
    } catch (e) {
      console.error('加载会话失败：', e);
    }
  }

  async function renameSession(session) {
    const title = window.prompt('重命名会话', session.title);
    if (!title || !title.trim()) return;
    try {
      await API.patch(`/api/sessions/${session.id}`, { title: title.trim() });
      await refreshSessions();
    } catch (e) {
      window.alert('重命名失败：' + e.message);
    }
  }

  async function deleteSession(session) {
    if (!window.confirm(`删除会话「${session.title}」及其全部消息？`)) return;
    try {
      await API.del(`/api/sessions/${session.id}`);
      if (state.sessionId === session.id) newSession();
      await refreshSessions();
    } catch (e) {
      window.alert('删除失败：' + e.message);
    }
  }

  function newSession() {
    state.sessionId = null;
    state.raw = '';
    msgsBox.innerHTML = '';
    msgsBox.appendChild(buildWelcome());
    toggleDrawer(false);
    input.focus();
  }

  function buildWelcome() {
    const div = document.createElement('div');
    div.className = 'zyx_ai_welcome';
    div.innerHTML =
      '<span class="zyx_ai_welcome_logo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z"/></svg></span>' +
      '<h2>我是你的抖音创作搭档</h2>' +
      '<p>写爆款标题、拆口播脚本、优化文案，都可以直接问。<br>对话会自动保存到会话表，支持多轮上下文与历史压缩。</p>';
    return div;
  }

  /* ---------------- 消息渲染 ---------------- */
  function appendMessage(role, content, scroll = true) {
    const wrap = document.createElement('div');
    wrap.className = 'zyx_ai_msg ' + (role === 'user' ? 'zyx_ai_msg_user' : 'zyx_ai_msg_bot');

    const avatar = document.createElement('span');
    if (role === 'user') {
      avatar.className = 'zyx_ai_avatar zyx_ai_avatar_img';
      avatar.innerHTML = '<img src="images/avatar03.png" alt="我">';
    } else {
      avatar.className = 'zyx_ai_avatar';
      avatar.textContent = 'AI';
    }

    const bubble = document.createElement('div');
    bubble.className = 'zyx_ai_bubble';
    if (role === 'assistant') {
      bubble.classList.add('zyx_ai_md');
      bubble.innerHTML = window.renderMarkdown(content);
    } else {
      bubble.textContent = content;
    }

    wrap.appendChild(avatar);
    wrap.appendChild(bubble);
    msgsBox.appendChild(wrap);
    if (scroll) scrollBottom();
    return bubble;
  }

  function createPendingBubble() {
    const wrap = document.createElement('div');
    wrap.className = 'zyx_ai_msg zyx_ai_msg_bot';
    const avatar = document.createElement('span');
    avatar.className = 'zyx_ai_avatar';
    avatar.textContent = 'AI';
    const bubble = document.createElement('div');
    bubble.className = 'zyx_ai_bubble zyx_ai_md';
    bubble.innerHTML = '<span class="zyx_ai_typing"><i></i><i></i><i></i></span>';
    wrap.appendChild(avatar);
    wrap.appendChild(bubble);
    msgsBox.appendChild(wrap);
    scrollBottom();
    return { wrap, bubble };
  }

  function markError(wrap, bubble, text) {
    wrap.classList.add('zyx_ai_msg_error');
    bubble.textContent = text;
  }

  function scheduleRender(bubble) {
    if (state.renderTimer) return;
    state.renderTimer = window.setTimeout(() => {
      state.renderTimer = null;
      bubble.innerHTML = window.renderMarkdown(state.raw);
      scrollBottom();
    }, 60);
  }

  function scrollBottom() {
    msgsBox.scrollTop = msgsBox.scrollHeight;
  }

  /* ---------------- 发送 / 中断 ---------------- */
  async function send() {
    if (state.sending) {
      stop();
      return;
    }
    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }
    if (welcome && welcome.parentNode) welcome.remove();

    appendMessage('user', text);
    input.value = '';
    autoGrow();

    state.sending = true;
    state.raw = '';
    state.controller = new AbortController();
    sendBtn.textContent = '停止';
    sendBtn.classList.add('zyx_is_stop');

    const pending = createPendingBubble();

    try {
      await API.stream(
        '/api/ai/chat/stream',
        { sessionId: state.sessionId, content: text, platform: state.platform },
        {
          onMeta: (meta) => {
            state.sessionId = meta.sessionId;
          },
          onDelta: (delta) => {
            if (pending.bubble.querySelector('.zyx_ai_typing')) pending.bubble.innerHTML = '';
            state.raw += delta;
            pending.bubble.classList.add('zyx_ai_md');
            scheduleRender(pending.bubble);
          },
          onDone: (done) => {
            state.raw = done.reply || state.raw;
            pending.bubble.innerHTML = window.renderMarkdown(state.raw);
            scrollBottom();
          }
        },
        state.controller.signal
      );
    } catch (e) {
      if (e.name === 'AbortError') {
        pending.bubble.innerHTML = window.renderMarkdown(state.raw + '\n\n_（已中断生成）_');
        console.log('[chat] 用户中断了本次生成');
      } else {
        console.error('[chat] 请求失败：', e);
        markError(pending.wrap, pending.bubble, '请求失败：' + e.message);
      }
    } finally {
      state.sending = false;
      state.controller = null;
      sendBtn.textContent = '发送';
      sendBtn.classList.remove('zyx_is_stop');
      refreshSessions();
      input.focus();
    }
  }

  function stop() {
    if (state.controller) state.controller.abort();
  }

  /* ---------------- 交互绑定 ---------------- */
  function bindEvents() {
    sendBtn.addEventListener('click', send);

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        send();
      }
    });

    input.addEventListener('zyx_input', autoGrow);

    document.querySelectorAll('#zyx_quick button').forEach((btn) => {
      btn.addEventListener('click', () => {
        input.value = btn.dataset.prompt || '';
        input.focus();
        autoGrow();
      });
    });

    $('zyx_btn_drawer').addEventListener('click', () => toggleDrawer(true));
    $('zyx_btn_close').addEventListener('click', () => toggleDrawer(false));
    drawerMask.addEventListener('click', () => toggleDrawer(false));
    $('zyx_btn_new').addEventListener('click', newSession);

    platformSelect.addEventListener('change', (e) => {
      state.platform = e.target.value;
      console.log('[平台切换]', state.platform);
    });
  }

  function toggleDrawer(open) {
    drawer.classList.toggle('zyx_is_open', open);
    drawerMask.classList.toggle('zyx_is_open', open);
    if (open) refreshSessions();
  }

  function autoGrow() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 96) + 'px';
  }

  init();
})();
