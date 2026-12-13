/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-13 | 大模型：GPT-6 (Codex)
 */
/**
 * zyx_shop.js —— 抖音商城：搜索、排序、加购、进商品详情
 * 接口：GET /api/products、POST /api/cart
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, money, count, toast } = ExtUI;
  const listBox = document.querySelector('[data-list]');
  const summary = document.querySelector('[data-summary]');
  const search = document.querySelector('[data-search]');
  const sortBox = document.querySelector('[data-sorts]');
  const state = { q: '', sort: 'hot', timer: null, all: [] };

  function sorted(list) {
    const copy = list.slice();
    if (state.sort === 'price') copy.sort((a, b) => Number(a.price) - Number(b.price));
    else if (state.sort === 'new') copy.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    else copy.sort((a, b) => Number(b.sales || 0) - Number(a.sales || 0));
    return copy;
  }

  function render(result) {
    const list = result.list || [];
    state.all = list;
    summary.textContent = `共 ${result.total || list.length} 件商品 · ${state.sort === 'price' ? '价格由低到高' : state.sort === 'new' ? '最新上架' : '为你精选'}`;
    if (!list.length) {
      listBox.innerHTML = '<div class="zyx_mall_empty"><strong>没有找到相关商品</strong>换个关键词试试</div>';
      return;
    }
    listBox.innerHTML = sorted(list).map((item) => `
      <article class="zyx_mall_card">
        <a class="zyx_mall_card_link" href="zyx_goods.html?id=${encodeURIComponent(item.id)}">
          <div class="zyx_mall_photo">
            <img src="${escape(item.cover)}" alt="${escape(item.title)}" loading="lazy">
            <span class="zyx_mall_photo_tag">抖音精选</span>
            <span class="zyx_mall_photo_live">${escape(item.shop || '好物推荐')}</span>
          </div>
          <div class="zyx_mall_card_info">
            <p class="zyx_mall_product_title zyx_ellipsis_2">${escape(item.title)}</p>
            <p class="zyx_mall_product_shop zyx_ellipsis">${escape(item.shop || '精选好物')}</p>
            <div class="zyx_mall_price_row">
              <span class="zyx_mall_price"><small>¥</small>${money(item.price)}</span>
              <span class="zyx_mall_sales">已售 ${count(item.sales)}</span>
            </div>
          </div>
        </a>
        <div class="zyx_mall_card_info zyx_mall_card_actions">
          <button class="zyx_mall_add" type="button" data-add="${encodeURIComponent(item.id)}">加入购物车</button>
        </div>
      </article>`).join('');
  }

  async function load() {
    try {
      render(await ExtApi.content.products({ q: state.q, pageSize: 20 }));
    } catch (error) {
      summary.textContent = '暂时无法读取商品，请稍后再试';
      console.error('[商城] 商品读取失败：', error);
    }
  }

  listBox.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-add]');
    if (!button) return;
    button.disabled = true;
    try {
      await ExtApi.cart.add(decodeURIComponent(button.getAttribute('data-add')), 1);
      button.disabled = false;
      button.textContent = '已加入';
      toast('已加入购物车');
    } catch (error) {
      button.disabled = false;
      toast(error.message);
    }
  });

  sortBox.addEventListener('click', (event) => {
    const button = event.target.closest('[data-sort]');
    if (!button) return;
    state.sort = button.getAttribute('data-sort');
    sortBox.querySelectorAll('[data-sort]').forEach((el) => el.classList.toggle('is-active', el === button));
    render({ list: state.all, total: state.all.length });
  });

  search.addEventListener('input', () => {
    clearTimeout(state.timer);
    state.timer = setTimeout(() => {
      state.q = search.value.trim();
      load();
    }, 300);
  });

  search.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    clearTimeout(state.timer);
    state.q = search.value.trim();
    load();
  });

  const searchButton = document.querySelector('[data-search-submit]');
  if (searchButton) searchButton.addEventListener('click', () => {
    clearTimeout(state.timer);
    state.q = search.value.trim();
    load();
  });

  const cameraButton = document.querySelector('.zyx_mall_camera');
  if (cameraButton) cameraButton.addEventListener('click', () => toast('演示环境：识图搜索'));

  load();
})();
