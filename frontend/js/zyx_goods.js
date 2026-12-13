/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_goods.js —— 商品详情：主图、价格、评价列表、加购与立即购买
 * 接口：GET /api/products/:id、POST /api/products/:id/reviews、POST /api/cart、POST /api/orders
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, count, money, toast, timeAgo } = ExtUI;
  const id = Number(new URLSearchParams(location.search).get('id') || 1);
  const state = { product: null };

  function renderReviews(reviews) {
    const box = document.querySelector('[data-reviews]');
    if (!reviews.length) {
      box.innerHTML = '<div class="zyx_x_empty"><strong>还没有评价</strong>来做第一个评价的人吧</div>';
      return;
    }
    box.innerHTML = reviews.map((item) => `
      <article class="zyx_x_card">
        <div class="zyx_x_row">
          <img src="${escape(item.avatar)}" alt="" style="width:30px;height:30px;border-radius:50%;object-fit:cover">
          <div class="zyx_x_grow">
            <p class="zyx_x_sub">${escape(item.user_name)} <span class="zyx_x_muted">${'★'.repeat(Number(item.rating))}</span></p>
            <p class="zyx_x_muted">${timeAgo(item.created_at)}</p>
          </div>
        </div>
        <p style="margin-top:8px;font-size:13px;line-height:1.7">${escape(item.content)}</p>
      </article>`).join('');
  }

  async function load() {
    try {
      const product = await ExtApi.products.get(id);
      state.product = product;
      document.querySelector('[data-cover]').src = product.cover;
      document.querySelector('[data-cover]').alt = product.title;
      document.querySelector('[data-price]').textContent = money(product.price);
      document.querySelector('[data-title]').textContent = product.title;
      document.querySelector('[data-meta]').textContent = `${product.shop} · 已售 ${count(product.sales)}`;
      document.querySelector('[data-rating]').textContent = `★ ${product.rating} · ${product.reviewCount} 条评价`;
      document.querySelector('[data-tags]').innerHTML = (product.tags || []).map((t) => `<span class="zyx_x_tag">#${escape(t)}</span>`).join('');
      document.querySelector('[data-review-count]').textContent = `(${product.reviewCount})`;
      renderReviews(product.reviews || []);
      document.title = product.title + ' - 商品详情 | 24001011029 赵雨欣';
    } catch (error) {
      toast(error.message);
    }
  }

  document.querySelector('[data-add-cart]').addEventListener('click', async () => {
    try {
      await ExtApi.cart.add(id, 1);
      toast('已加入购物车');
    } catch (error) {
      toast(error.message);
    }
  });

  document.querySelector('[data-buy-now]').addEventListener('click', async () => {
    try {
      const order = await ExtApi.orders.create({ fromCart: false, items: [{ productId: id, quantity: 1 }], payMethod: 'douyin_pay' });
      toast(`下单成功，订单号 ${order.order_no}`);
      setTimeout(() => location.assign('zyx_orders.html'), 800);
    } catch (error) {
      toast(error.message);
    }
  });

  document.querySelector('[data-submit-review]').addEventListener('click', async () => {
    const content = document.querySelector('[data-content-input]').value.trim();
    const rating = Number(document.querySelector('[data-rating-input]').value);
    if (content.length < 2) return toast('评价内容至少 2 个字符');
    try {
      await ExtApi.products.review(id, { content, rating, userName: '赵雨欣' });
      toast('评价已提交');
      document.querySelector('[data-content-input]').value = '';
      load();
    } catch (error) {
      toast(error.message);
    }
  });

  load();
})();
