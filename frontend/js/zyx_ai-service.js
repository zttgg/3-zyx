/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_ai-service.js —— 中华美食街在线客服：平台切换、多轮对话、拒答演示
 * 作者：24001011029 赵雨欣
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const msgsBox = $('zyx_msgs');
  const welcome = $('zyx_welcome');
  const input = $('zyx_input');
  const sendBtn = $('zyx_btn_send');
  const platformSelect = $('zyx_platform');
  const banner = $('zyx_mock_banner');

  const state = {
    sessionId: null,
    sending: false,
    platform: 'qiniu',
    platforms: []
  };

  /* ---------------- 初始化 ---------------- */
  async function init() {
    bindEvents();
    await loadHealth();
    await loadPlatforms();
  }

  async function loadHealth() {
    try {
      const h = await API.get('/api/health');
      if (h.mock) {
        banner.hidden = false;
        banner.textContent = `本地模拟模式：当前未调用真实大模型（模型名 ${h.model}）。在 backend/.env 填入对应平台的 Key 并把 LLM_MOCK 改为 0 即可切换。`;
      }
    } catch (e) {
      banner.hidden = false;
      banner.textContent = '后端服务未连接：请先在 backend 目录执行 npm start。';
      console.error('健康检查失败：', e);
    }
  }

  async function loadPlatforms() {
    try {
      state.platforms = await API.get('/api/ai/platforms');
      platformSelect.innerHTML = '';
      const zyxHasQiniu = state.platforms.some((p) => p.id === 'qiniu');
      const zyxSelected = zyxHasQiniu ? 'qiniu' : (state.platforms[0] || {}).id || '';
      state.platforms.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = `${p.name} (${p.model})`;
        if (p.id === zyxSelected) opt.selected = true;
        platformSelect.appendChild(opt);
      });
      platformSelect.value = zyxSelected;
      state.platform = zyxSelected;
      if (state.platforms.length === 0) {
        platformSelect.innerHTML = '<option value="">未配置任何平台</option>';
      }
    } catch (e) {
      console.error('加载平台列表失败：', e);
      platformSelect.innerHTML = '<option value="ark">火山引擎方舟</option>';
      state.platform = 'ark';
    }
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
      avatar.textContent = '客';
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
    avatar.textContent = '客';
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

  function scrollBottom() {
    msgsBox.scrollTop = msgsBox.scrollHeight;
  }

  /* ---------------- 发送 ---------------- */
  async function send() {
    if (state.sending) return;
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
    sendBtn.disabled = true;

    const pending = createPendingBubble();

    try {
      const data = await API.post('/api/ai/service', {
        sessionId: state.sessionId,
        content: text,
        platform: state.platform
      });
      state.sessionId = data.sessionId;
      pending.bubble.innerHTML = window.renderMarkdown(data.reply);
    } catch (e) {
      console.error('[service] 请求失败：', e);
      markError(pending.wrap, pending.bubble, '请求失败：' + e.message);
    } finally {
      state.sending = false;
      sendBtn.disabled = false;
      input.focus();
    }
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

    platformSelect.addEventListener('change', (e) => {
      state.platform = e.target.value;
      console.log('[平台切换]', state.platform);
    });

    document.querySelectorAll('#zyx_quick button').forEach((btn) => {
      btn.addEventListener('click', () => {
        input.value = btn.dataset.prompt || '';
        input.focus();
        autoGrow();
      });
    });
  }

  function autoGrow() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 96) + 'px';
  }

  init();
})();
