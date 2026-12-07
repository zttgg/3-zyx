/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_mall-service.js —— 抖音商城官方客服：流式多轮对话、订单上下文、会话复用
 * 依赖 js/zyx_api.js（请求与 SSE）与 js/zyx_markdown.js（安全渲染）
 * 作者：24001011029 赵雨欣
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const msgsBox = $('zyx_mc_msgs');
  const input = $('zyx_mc_input');
  const sendBtn = $('zyx_mc_send');
  const banner = $('zyx_mc_banner');
  const appBody = document.querySelector('.zyx_app_body');

  // 从「选择订单」页带 ?order=1 返回时使用的演示订单（真实项目应由订单接口提供）
  const DEMO_ORDER = {
    shop: '花校长官方旗舰店',
    title: '【花校长】水汪汪猫眼百搭美甲贴',
    status: '待收货',
    price: '21.60',
    count: '1',
    tracking: '79213328819221',
    logistics: '快件已发往大连转运中心'
  };

  const state = {
    sessionId: null,
    sending: false,
    order: null
  };

  function showBanner(text) {
    banner.hidden = false;
    banner.textContent = text;
  }

  function scrollBottom() {
    if (appBody) appBody.scrollTop = appBody.scrollHeight;
  }

  function avatar(src, alt) {
    const box = document.createElement('span');
    box.className = 'zyx_mc_avatar';
    const img = document.createElement('img');
    img.src = src;
    img.alt = alt;
    box.appendChild(img);
    return box;
  }

  /* ---------------- 消息渲染 ---------------- */
  function appendUser(text) {
    const row = document.createElement('div');
    row.className = 'zyx_mc_row zyx_mc_row_right';

    const read = document.createElement('span');
    read.className = 'zyx_mc_read';
    read.textContent = '已读';
    read.hidden = true;

    const bubble = document.createElement('span');
    bubble.className = 'zyx_mc_bubble zyx_mc_bubble_user';
    bubble.textContent = text;

    row.appendChild(read);
    row.appendChild(bubble);
    row.appendChild(avatar('images/cs-user.png', '我的头像'));
    msgsBox.appendChild(row);
    scrollBottom();
    return { row: row, bubble: bubble, read: read };
  }

  function appendAgent() {
    const row = document.createElement('div');
    row.className = 'zyx_mc_row';

    const bubble = document.createElement('span');
    bubble.className = 'zyx_mc_bubble zyx_mc_typing';
    bubble.textContent = '输入中···';

    row.appendChild(avatar('images/cs-agent.png', '客服头像'));
    row.appendChild(bubble);
    msgsBox.appendChild(row);
    scrollBottom();
    return { row: row, bubble: bubble };
  }

  function appendOrderCard() {
    const row = document.createElement('div');
    row.className = 'zyx_mc_row zyx_mc_row_right';

    const card = document.createElement('a');
    card.className = 'zyx_mc_cardmsg';
    card.href = 'zyx_order-select.html';
    card.innerHTML =
      '<h3>咨询的订单</h3>' +
      '<span class="zyx_mc_cardmsg_product">' +
      '<img src="images/product-nail.png" alt="订单商品图片">' +
      '<span class="zyx_mc_cardmsg_info"><span class="zyx_mc_tag">待收货</span>【花校长】水...</span>' +
      '</span>' +
      '<span class="zyx_mc_cardmsg_total">总价：¥21.60（共1件）</span>';

    row.appendChild(card);
    row.appendChild(avatar('images/cs-user.png', '我的头像'));
    msgsBox.appendChild(row);
    scrollBottom();
  }

  /* ---------------- 发送与流式接收 ---------------- */
  async function send(text) {
    const content = String(text || '').trim();
    if (state.sending) return;
    if (!content) {
      input.focus();
      return;
    }

    input.value = '';
    const user = appendUser(content);
    const pending = appendAgent();

    state.sending = true;
    sendBtn.disabled = true;
    let hasDelta = false;

    try {
      await API.stream(
        '/api/ai/mall-service/stream',
        {
          sessionId: state.sessionId || undefined,
          content: content,
          platform: 'ark',
          order: state.order || undefined
        },
        {
          onMeta: function (meta) {
            state.sessionId = meta.sessionId;
            user.read.hidden = false;
            console.log('[商城客服] 会话：', meta.sessionId, '模型：', meta.model, '模拟：', meta.mock);
          },
          onDelta: function (delta) {
            if (!hasDelta) {
              hasDelta = true;
              pending.bubble.textContent = '';
              pending.bubble.classList.remove('zyx_mc_typing');
              pending.bubble.classList.add('zyx_is_streaming');
            }
            pending.bubble.textContent += delta;
            scrollBottom();
          },
          onDone: function (done) {
            pending.bubble.classList.remove('zyx_is_streaming');
            pending.bubble.classList.add('zyx_mc_md');
            pending.bubble.innerHTML = window.renderMarkdown(done.reply || pending.bubble.textContent);
            scrollBottom();
          }
        }
      );
    } catch (e) {
      console.error('[商城客服] 请求失败：', e);
      pending.bubble.classList.remove('zyx_is_streaming', 'zyx_mc_typing');
      pending.bubble.textContent =
        '抱歉，客服服务暂时不可用（' + e.message + '），请稍后重试或拨打抖音官方服务热线 95152。';
      user.read.hidden = false;
      scrollBottom();
    } finally {
      state.sending = false;
      sendBtn.disabled = false;
      input.focus();
    }
  }

  /* ---------------- 初始化 ---------------- */
  function bindEvents() {
    sendBtn.addEventListener('click', function () {
      send(input.value);
    });

    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        send(input.value);
      }
    });

    document.querySelectorAll('.zyx_mc_q').forEach(function (btn) {
      btn.addEventListener('click', function () {
        send(btn.dataset.question);
      });
    });
  }

  async function init() {
    bindEvents();

    // 从选择订单页返回：先展示用户已发送的订单卡片，后续提问自动携带订单上下文
    if (new URLSearchParams(location.search).get('order') === '1') {
      state.order = DEMO_ORDER;
      appendOrderCard();
    }

    try {
      const health = await API.get('/api/health');
      if (health.mock) {
        showBanner(
          '本地模拟模式：当前未调用真实大模型（模型 ' + health.model +
          '）。在 backend/.env 填入 LLM_API_KEY 并把 LLM_MOCK 改为 0 即可切换。'
        );
      }
    } catch (e) {
      console.error('[商城客服] 健康检查失败：', e);
      showBanner('后端服务未连接：请先在 backend 目录执行 npm start，并通过 http://localhost:8029/zyx_mall-service.html 访问。');
    }
  }

  init();
})();
