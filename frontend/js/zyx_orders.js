/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_orders.js —— 订单列表：状态筛选、付款/取消/确认收货/申请退款
 * 接口：GET /api/orders、POST /api/orders/:id/:action
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, money, toast, timeAgo } = ExtUI;
  const tabBox = document.querySelector('[data-tabs]');
  const listBox = document.querySelector('[data-list]');
  const emptyBox = document.querySelector('[data-empty]');
  const summary = document.querySelector('[data-summary]');
  const state = { status: 'all', list: [], counts: {} };

  const TABS = [
    { key: 'all', label: '全部' },
    { key: 'pending', label: '待付款' },
    { key: 'paid', label: '待发货' },
    { key: 'shipped', label: '待收货' },
    { key: 'received', label: '已完成' },
    { key: 'refunding', label: '退款中' }
  ];
  const STATUS_TEXT = {
    pending: '待付款', paid: '待发货', shipped: '待收货', received: '已完成',
    closed: '交易关闭', refunding: '退款中', refunded: '已退款'
  };
  const ACTIONS = {
    pending: [{ action: 'pay', label: '立即付款', primary: true }, { action: 'cancel', label: '取消订单' }],
    paid: [{ action: 'refund', label: '申请退款' }],
    shipped: [{ action: 'receive', label: '确认收货', primary: true }, { action: 'refund', label: '申请退款' }],
    refunding: [{ action: 'agreeRefund', label: '撤销并完成退款' }],
    received: [],
    closed: [],
    refunded: []
  };

  function renderTabs() {
    tabBox.innerHTML = TABS.map((tab) => {
      const n = tab.key === 'all'
        ? state.list.length
        : Number((state.counts && state.counts[tab.key]) || 0);
      return `<button class="zyx_x_tab ${state.status === tab.key ? 'is_active' : ''}" type="button" data-status="${tab.key}">
        ${tab.label}${n ? `<span class="zyx_x_dot">${n}</span>` : ''}
      </button>`;
    }).join('');
  }

  function renderList() {
    if (!state.list.length) {
      listBox.innerHTML = '';
      emptyBox.hidden = false;
      summary.textContent = '当前筛选条件下没有订单';
      return;
    }
    emptyBox.hidden = true;
    summary.textContent = `共 ${state.list.length} 笔订单，金额合计 ¥ ${money(state.list.reduce((n, o) => n + o.total_amount, 0))}`;
    listBox.innerHTML = state.list.map((order) => {
      const actions = (ACTIONS[order.status] || []).map((item) => `
        <button class="zyx_x_btn zyx_x_btn_sm ${item.primary ? '' : 'zyx_x_btn_line'}" type="button"
                data-order="${order.id}" data-action="${item.action}">${item.label}</button>`).join('');
      const items = order.items.map((item) => `
        <a class="zyx_x_row" href="zyx_goods.html?id=${item.product_id}" style="margin-top:10px">
          <img class="zyx_x_thumb" src="${escape(item.cover)}" alt="${escape(item.title)}" style="width:60px;height:60px" loading="lazy">
          <div class="zyx_x_grow">
            <p class="zyx_x_ellipsis_2">${escape(item.title)}</p>
            <p class="zyx_x_muted">¥ ${money(item.price)} × ${item.quantity}</p>
          </div>
        </a>`).join('');
      return `
        <article class="zyx_x_card">
          <div class="zyx_x_row_between">
            <span class="zyx_x_muted">订单号 ${escape(order.order_no)}</span>
            <span class="zyx_x_strong" style="font-size:12.5px;color:${order.status === 'closed' ? 'var(--dy-text-dim)' : 'var(--dy-red)'}">${STATUS_TEXT[order.status] || order.status}</span>
          </div>
          ${items}
          <div class="zyx_x_row_between" style="margin-top:10px">
            <span class="zyx_x_muted">${timeAgo(order.created_at)} 下单 · ${order.items.length} 件</span>
            <span>合计 <b class="zyx_x_price">¥ ${money(order.total_amount)}</b></span>
          </div>
          ${actions ? `<div class="zyx_x_actions">${actions}</div>` : ''}
        </article>`;
    }).join('');
  }

  async function load() {
    try {
      const data = await ExtApi.orders.list(state.status);
      state.list = data.list || [];
      state.counts = data.counts || {};
      renderTabs();
      renderList();
    } catch (error) {
      summary.textContent = '读取失败：' + error.message;
      toast(error.message);
    }
  }

  tabBox.addEventListener('click', (event) => {
    const button = event.target.closest('[data-status]');
    if (!button) return;
    state.status = button.getAttribute('data-status');
    renderTabs();
    load();
  });

  listBox.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    button.disabled = true;
    const id = button.getAttribute('data-order');
    const action = button.getAttribute('data-action');
    try {
      await ExtApi.orders.action(id, action);
      toast('订单状态已更新');
      load();
    } catch (error) {
      button.disabled = false;
      toast(error.message);
    }
  });

  load();
})();
