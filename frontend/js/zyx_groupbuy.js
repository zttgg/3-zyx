/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_groupbuy.js —— 团购到店：搜索、分类筛选、抢购、我的团购券
 * 接口：GET /api/groupbuy、POST /api/groupbuy/:id/orders、GET /api/groupbuy-orders
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, money, count, toast, timeAgo } = ExtUI;
  const listBox = document.querySelector('[data-list]');
  const ordersBox = document.querySelector('[data-orders]');
  const summary = document.querySelector('[data-summary]');
  const search = document.querySelector('[data-search]');
  const categoryBox = document.querySelector('[data-categories]');
  const state = { q: '', category: '全部', view: 'list', timer: null };
  const CATEGORIES = ['全部', '美食', '咖啡', '娱乐', '运动', '丽人'];

  function renderCategories() {
    categoryBox.innerHTML = CATEGORIES.map((item) => `
      <button class="zyx_x_tab ${state.category === item ? 'is_active' : ''}" type="button" data-category="${item}">${item}</button>`).join('');
  }

  function renderList(result) {
    const list = result.list || [];
    summary.textContent = `附近 ${result.total || list.length} 个团购套餐，售出越多越靠前`;
    if (!list.length) {
      listBox.innerHTML = '<div class="zyx_x_empty"><strong>附近还没有匹配的团购</strong>换个关键词或分类看看</div>';
      return;
    }
    listBox.innerHTML = list.map((item) => `
      <article class="zyx_x_card">
        <a class="zyx_x_row" href="zyx_goods.html?id=${item.id}">
          <img class="zyx_x_thumb" src="${escape(item.cover)}" alt="${escape(item.title)}" style="width:88px;height:88px" loading="lazy">
          <div class="zyx_x_grow">
            <p class="zyx_x_strong zyx_x_ellipsis_2">${escape(item.title)}</p>
            <p class="zyx_x_muted zyx_x_ellipsis">${escape(item.shop_name)} · ★ ${item.rating}</p>
            <p class="zyx_x_price" style="font-size:16px">¥ ${money(item.price)}<span class="zyx_x_origin">¥${money(item.origin_price)}</span></p>
            <p class="zyx_x_muted">已售 ${count(item.sold)} · ${escape(item.distance)} · ${escape(item.category)}</p>
          </div>
        </a>
        <p class="zyx_x_muted zyx_x_ellipsis" style="margin-top:8px">📍 ${escape(item.address)}</p>
        <div class="zyx_x_row_between" style="margin-top:8px">
          <div>${(item.tags || []).map((t) => `<span class="zyx_x_tag">#${escape(t)}</span>`).join('')}</div>
          <button class="zyx_x_btn zyx_x_btn_sm" type="button" data-buy="${item.id}">抢购</button>
        </div>
      </article>`).join('');
  }

  async function loadList() {
    try {
      renderList(await ExtApi.groupbuy.list({ q: state.q, category: state.category }));
    } catch (error) {
      summary.textContent = '读取失败：' + error.message;
      toast(error.message);
    }
  }

  async function loadOrders() {
    try {
      const data = await ExtApi.groupbuy.orders();
      const list = data.list || [];
      if (!list.length) {
        ordersBox.innerHTML = '<div class="zyx_x_empty"><strong>还没有团购券</strong>抢购一个套餐就会出现在这里</div>';
        return;
      }
      const STATUS = { unused: '待使用', used: '已核销', refunded: '已退款' };
      ordersBox.innerHTML = list.map((item) => `
        <article class="zyx_x_card">
          <div class="zyx_x_row_between">
            <span class="zyx_x_strong">${escape(item.title || '团购套餐')}</span>
            <span class="zyx_x_muted">${STATUS[item.status] || item.status}</span>
          </div>
          <p class="zyx_x_muted" style="margin-top:6px">${escape(item.shop_name || '')} · ${escape(item.address || '')}</p>
          <div class="zyx_x_row_between" style="margin-top:8px">
            <span class="zyx_x_muted">券码 <b style="color:var(--dy-yellow)">${escape(item.code)}</b></span>
            <span>¥ ${money(item.amount)} × ${item.quantity}</span>
          </div>
          <p class="zyx_x_muted" style="margin-top:6px">${timeAgo(item.created_at)} 购买 · 订单号 ${escape(item.order_no)}</p>
        </article>`).join('');
    } catch (error) {
      ordersBox.innerHTML = `<div class="zyx_x_empty">${escape(error.message)}</div>`;
    }
  }

  listBox.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-buy]');
    if (!button) return;
    button.disabled = true;
    try {
      const result = await ExtApi.groupbuy.buy(button.getAttribute('data-buy'), 1);
      button.disabled = false;
      toast(`抢购成功，支付 ¥${money(result.amount)}，可在「我的团购券」查看券码`);
      loadOrders();
    } catch (error) {
      button.disabled = false;
      toast(error.message);
    }
  });

  document.querySelectorAll('[data-view]').forEach((button) => {
    button.addEventListener('click', () => {
      state.view = button.getAttribute('data-view');
      document.querySelectorAll('[data-view]').forEach((el) => el.classList.toggle('is_active', el === button));
      const isOrders = state.view === 'orders';
      listBox.hidden = isOrders;
      ordersBox.hidden = !isOrders;
      categoryBox.hidden = isOrders;
      summary.hidden = isOrders;
      if (isOrders) loadOrders();
      else loadList();
    });
  });

  categoryBox.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    state.category = button.getAttribute('data-category');
    renderCategories();
    loadList();
  });

  search.addEventListener('input', () => {
    clearTimeout(state.timer);
    state.timer = setTimeout(() => {
      state.q = search.value.trim();
      loadList();
    }, 300);
  });

  renderCategories();
  loadList();
  loadOrders();
})();
