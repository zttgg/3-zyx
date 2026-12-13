/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_cart.js —— 购物车：勾选、改数量、删除、全选、结算下单
 * 接口：GET/POST /api/cart、PATCH/DELETE /api/cart/:id、POST /api/orders
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, money, toast } = ExtUI;
  const listBox = document.querySelector('[data-list]');
  const emptyBox = document.querySelector('[data-empty]');
  const summary = document.querySelector('[data-summary]');
  const totalLabel = document.querySelector('[data-total]');
  const selectAllBtn = document.querySelector('[data-select-all]');
  const state = { list: [], summary: {}, allSelected: false };

  function render() {
    if (!state.list.length) {
      listBox.innerHTML = '';
      emptyBox.hidden = false;
      summary.textContent = '购物车是空的';
      totalLabel.textContent = '0.00';
      return;
    }
    emptyBox.hidden = true;
    summary.textContent = `共 ${state.summary.count} 件商品 · 已选 ${state.summary.selectedCount} 件`;
    totalLabel.textContent = money(state.summary.totalAmount);
    state.allSelected = state.list.every((item) => item.selected);
    selectAllBtn.textContent = state.allSelected ? '取消全选' : '全选';

    listBox.innerHTML = state.list.map((item) => `
      <article class="zyx_x_card" data-id="${item.id}">
        <div class="zyx_x_row">
          <button type="button" data-toggle="${item.id}"
                  style="flex:none;width:22px;height:22px;border-radius:50%;border:1px solid ${item.selected ? 'var(--dy-red)' : 'var(--dy-border)'};background:${item.selected ? 'var(--dy-red)' : 'transparent'};color:#fff;font-size:11px;line-height:20px">${item.selected ? '✓' : ''}</button>
          <a href="zyx_goods.html?id=${item.product_id}">
            <img class="zyx_x_thumb" src="${escape(item.cover)}" alt="${escape(item.title)}" loading="lazy">
          </a>
          <div class="zyx_x_grow">
            <p class="zyx_x_ellipsis_2">${escape(item.title)}</p>
            <p class="zyx_x_muted">${escape(item.shop)}</p>
            <div class="zyx_x_row_between" style="margin-top:6px">
              <span class="zyx_x_price">¥ ${money(item.price)}</span>
              <span class="zyx_x_row" style="gap:0;border:1px solid var(--dy-border);border-radius:8px;overflow:hidden">
                <button type="button" data-minus="${item.id}" style="width:26px;height:24px">−</button>
                <input type="text" value="${item.quantity}" readonly aria-label="数量"
                       style="width:30px;height:24px;text-align:center;background:transparent;border:0;font-size:12px">
                <button type="button" data-plus="${item.id}" style="width:26px;height:24px">+</button>
              </span>
            </div>
          </div>
        </div>
        <div class="zyx_x_actions">
          <a class="zyx_x_btn zyx_x_btn_sm zyx_x_btn_line" href="zyx_goods.html?id=${item.product_id}">查看商品</a>
          <button class="zyx_x_btn zyx_x_btn_sm zyx_x_btn_ghost" type="button" data-remove="${item.id}">删除</button>
        </div>
      </article>`).join('');
  }

  async function load() {
    try {
      const data = await ExtApi.cart.list();
      state.list = data.list || [];
      state.summary = data.summary || { count: 0, selectedCount: 0, totalAmount: 0 };
      render();
    } catch (error) {
      summary.textContent = '读取失败：' + error.message;
      toast(error.message);
    }
  }

  listBox.addEventListener('click', async (event) => {
    const toggle = event.target.closest('[data-toggle]');
    const plus = event.target.closest('[data-plus]');
    const minus = event.target.closest('[data-minus]');
    const remove = event.target.closest('[data-remove]');
    try {
      if (toggle) {
        const item = state.list.find((i) => Number(i.id) === Number(toggle.getAttribute('data-toggle')));
        await ExtApi.cart.update(item.id, { selected: !item.selected });
        load();
      } else if (plus || minus) {
        const id = (plus || minus).getAttribute(plus ? 'data-plus' : 'data-minus');
        const item = state.list.find((i) => Number(i.id) === Number(id));
        const quantity = Math.max(1, item.quantity + (plus ? 1 : -1));
        if (quantity === item.quantity) return;
        await ExtApi.cart.update(item.id, { quantity });
        load();
      } else if (remove) {
        await ExtApi.cart.remove(remove.getAttribute('data-remove'));
        toast('已从购物车删除');
        load();
      }
    } catch (error) {
      toast(error.message);
    }
  });

  selectAllBtn.addEventListener('click', async () => {
    try {
      await ExtApi.cart.selectAll(!state.allSelected);
      load();
    } catch (error) {
      toast(error.message);
    }
  });

  document.querySelector('[data-checkout]').addEventListener('click', async () => {
    if (!state.summary.selectedCount) return toast('请先勾选要结算的商品');
    try {
      const order = await ExtApi.orders.create({ fromCart: true, payMethod: 'douyin_pay' });
      toast(`下单成功：${order.order_no}`);
      setTimeout(() => location.assign('zyx_orders.html'), 800);
    } catch (error) {
      toast(error.message);
    }
  });

  load();
})();
