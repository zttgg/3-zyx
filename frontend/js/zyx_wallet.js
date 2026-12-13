/**
 * 姓名：赵雨欣 | 学号：24001011029 |
 * 时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
 */
/**
 * zyx_wallet.js —— 钱包：余额展示、充值、提现、账单流水
 * 接口：GET /api/me/wallet、POST /api/me/wallet/recharge、POST /api/me/wallet/withdraw
 * 作者：24001011029 赵雨欣
 */
(function () {
  'use strict';
  const { escape, money, toast, openSheet, closeSheet, timeAgo } = ExtUI;
  const logsBox = document.querySelector('[data-logs]');
  const emptyBox = document.querySelector('[data-empty]');
  const amountBox = document.querySelector('[data-amounts]');
  const amountInput = document.querySelector('[data-amount-input]');
  const state = { wallet: null, mode: 'recharge' };
  const PRESETS = [10, 30, 50, 100, 200, 500];

  function paint() {
    const wallet = state.wallet;
    document.querySelector('[data-balance]').textContent = money(wallet.balance);
    document.querySelector('[data-coin]').textContent = wallet.coin;
    document.querySelector('[data-income]').textContent = money(wallet.totalIncome);
    document.querySelector('[data-expense]').textContent = money(wallet.totalExpense);
    document.querySelector('[data-count]').textContent = wallet.logs.length;
    emptyBox.hidden = wallet.logs.length > 0;
    logsBox.innerHTML = wallet.logs.map((log) => {
      const isIn = log.type === 'income' || log.type === 'recharge';
      const sign = isIn ? '+' : '−';
      const icon = log.type === 'recharge' ? '＋' : log.type === 'income' ? '↑' : log.type === 'withdraw' ? '↓' : '−';
      const color = isIn ? 'var(--dy-green)' : 'var(--dy-text)';
      return `
        <div class="zyx_x_card" style="padding:11px 12px">
          <div class="zyx_x_row_between">
            <div class="zyx_x_row">
              <span style="width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-size:13px;background:rgba(255,255,255,.07)">${icon}</span>
              <div>
                <p class="zyx_x_sub">${escape(log.title)}</p>
                <p class="zyx_x_muted">${timeAgo(log.created_at)} · ${log.status === 'success' ? '交易成功' : log.status}</p>
              </div>
            </div>
            <span style="color:${color};font-weight:700">${sign}${money(log.amount)}</span>
          </div>
        </div>`;
    }).join('');
  }

  async function load() {
    try {
      state.wallet = await ExtApi.me.wallet();
      paint();
    } catch (error) {
      toast(error.message);
    }
  }

  function openMoney(mode) {
    state.mode = mode;
    document.querySelector('[data-sheet-title]').textContent = mode === 'recharge' ? '充值' : '提现';
    amountBox.innerHTML = PRESETS.map((value) => `
      <button class="zyx_x_gift" type="button" data-preset="${value}">
        <span style="font-size:15px">¥${value}</span>
        <span class="zyx_x_muted">${mode === 'recharge' ? value * 10 + ' 抖币' : '提现'}</span>
      </button>`).join('');
    amountInput.value = '';
    openSheet('money');
  }

  document.querySelector('[data-open-recharge]').addEventListener('click', () => openMoney('recharge'));
  document.querySelector('[data-open-withdraw]').addEventListener('click', () => openMoney('withdraw'));
  document.querySelector('[data-money-cancel]').addEventListener('click', closeSheet);
  document.querySelector('[data-mask]').addEventListener('click', closeSheet);

  amountBox.addEventListener('click', (event) => {
    const button = event.target.closest('[data-preset]');
    if (!button) return;
    amountInput.value = button.getAttribute('data-preset');
    amountBox.querySelectorAll('.zyx_x_gift').forEach((el) => el.classList.toggle('is_active', el === button));
  });

  document.querySelector('[data-money-confirm]').addEventListener('click', async () => {
    const amount = Number(amountInput.value);
    if (!amount || amount <= 0) return toast('请输入正确的金额');
    try {
      state.wallet = state.mode === 'recharge'
        ? await ExtApi.me.recharge(amount)
        : await ExtApi.me.withdraw(amount);
      paint();
      closeSheet();
      toast(state.mode === 'recharge' ? `充值成功 ¥${money(amount)}` : `提现申请已提交 ¥${money(amount)}`);
    } catch (error) {
      toast(error.message);
    }
  });

  load();
})();
