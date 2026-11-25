/**
 * 充值页面
 * - 选档位 → 生成订单 → 展示收款码（可切换微信/支付宝） → 上报凭证 → 等待人工审核
 */
import { initAuth, isLoggedIn, getCurrentUser } from './auth.js';
import { ordersApi } from './api.js';
import { renderPayChannelTabs, getCurrentPayChannel, setPayChannel } from './payChannel.js';

const TIERS = [
  { amount: 1, points: 100, tag: '体验' },
  { amount: 5, points: 500, tag: '推荐' },
  { amount: 10, points: 1000, tag: '超值' },
  { amount: 30, points: 3000, tag: '心意' },
];

let selectedTier = null;
let currentOrder = null;
let payChannelWidget = null; // renderPayChannelTabs 返回的控制器

function renderTiers() {
  const grid = document.getElementById('tier-grid');
  if (!grid) return;
  grid.innerHTML = TIERS.map((t, i) => `
    <div class="tier-card ${selectedTier?.amount === t.amount ? 'selected' : ''}" data-idx="${i}">
      <div class="tier-amount">¥${t.amount}</div>
      <div class="tier-points"><i class="fas fa-coins" style="color:#f59e0b;"></i> ${t.points} 积分</div>
      <div class="tier-rate">${t.tag}</div>
    </div>
  `).join('');
  grid.querySelectorAll('.tier-card').forEach((el) => {
    el.addEventListener('click', () => {
      selectedTier = TIERS[Number(el.dataset.idx)];
      renderTiers();
      updateCreateBtn();
    });
  });
}

function updateCreateBtn() {
  const btn = document.getElementById('btn-create');
  if (!btn) return;
  btn.disabled = !selectedTier;
}

async function handleCreate() {
  if (!isLoggedIn()) {
    alert('请先登录再充值');
    location.href = 'index.html';
    return;
  }
  const btn = document.getElementById('btn-create');
  btn.disabled = true;
  // 后端需要 tierId 来校验档位，此处按金额匹配后端的 config.rechargeTiers
  // 现有后端 create 接口期望 { tierId, payMethod }，但旧前端传的是 { amount, payMethod } —— 为向后兼容都传上
  const channel = getCurrentPayChannel();
  const tierIdx = TIERS.findIndex((t) => t.amount === selectedTier.amount);
  try {
    const data = await ordersApi.create({
      tierId: `t${tierIdx + 1}`, // 对应后端 config.rechargeTiers: t1/t2/t3/t4
      amount: selectedTier.amount,
      payMethod: channel,
    });
    currentOrder = data.order;
    showPayStep();
  } catch (e) {
    alert('创建订单失败：' + e.message);
    btn.disabled = false;
  }
}

function showPayStep() {
  const sel = document.getElementById('step-select');
  const pay = document.getElementById('step-pay');
  sel.style.display = 'none';
  pay.style.display = 'block';

  pay.innerHTML = `
    <a href="#" class="btn-back" id="btn-change-tier">
      <i class="fas fa-arrow-left"></i> 重新选择档位
    </a>
    <div class="tip-box">
      <i class="fas fa-qrcode"></i> 请选择付款方式并扫码支付 <strong>¥${currentOrder.amount}</strong>
    </div>
    <div id="pay-channel-host"></div>
    <div class="order-info" style="margin-top: 0.8rem;">
      订单号：<span class="order-id">${currentOrder.id}</span><br>
      将到账：<strong>${currentOrder.points}</strong> 积分
    </div>
    <div class="tip-box" style="background:#dbeafe;color:#1e40af;">
      <i class="fas fa-info-circle"></i> 付款完成后请填写以下任一信息，管理员核验后积分自动到账（通常 24 小时内）
    </div>
    <input type="text" class="evidence-input" id="evidence" placeholder="付款订单号末 4 位 / 付款备注 / 其他说明" maxlength="100" />
    <button class="btn-confirm" id="btn-confirm">
      <i class="fas fa-check"></i> 我已付款，提交审核
    </button>
  `;

  // 挂载双码切换组件
  const host = document.getElementById('pay-channel-host');
  payChannelWidget = renderPayChannelTabs(host, {
    amount: currentOrder.amount,
    initial: currentOrder.payMethod || getCurrentPayChannel(),
    onChange: (ch) => {
      // 切换时写入偏好；订单最终归属以 currentOrder.payMethod 为准
      setPayChannel(ch);
    },
  });

  document.getElementById('btn-change-tier').addEventListener('click', (e) => {
    e.preventDefault();
    if (payChannelWidget) {
      payChannelWidget.destroy();
      payChannelWidget = null;
    }
    currentOrder = null;
    pay.style.display = 'none';
    document.getElementById('step-select').style.display = 'block';
    document.getElementById('btn-create').disabled = false;
  });

  document.getElementById('btn-confirm').addEventListener('click', handleConfirm);
}

async function handleConfirm() {
  const btn = document.getElementById('btn-confirm');
  const evidence = document.getElementById('evidence').value.trim();
  if (!evidence) {
    alert('请至少填写付款订单号末 4 位或备注，方便管理员核验');
    return;
  }
  btn.disabled = true;
  try {
    await ordersApi.confirm({
      orderId: currentOrder.id,
      payEvidence: evidence,
      evidence, // 兼容老字段名
    });
    if (payChannelWidget) {
      payChannelWidget.destroy();
      payChannelWidget = null;
    }
    document.getElementById('step-pay').innerHTML = `
      <div class="success-box">
        <i class="fas fa-check-circle" style="font-size:2.2rem;color:#10b981;"></i>
        <h3 style="font-weight:700;margin:0.5rem 0;">已提交审核</h3>
        <p style="font-size:0.85rem;">管理员将在 24 小时内核验并发放积分到您的账户</p>
        <a href="index.html" class="btn-confirm" style="display:inline-block;text-decoration:none;margin-top:1rem;width:auto;padding:0.6rem 1.5rem;">
          返回首页
        </a>
      </div>
    `;
  } catch (e) {
    alert('提交失败：' + e.message);
    btn.disabled = false;
  }
}

// ===== 启动 =====
(async () => {
  await initAuth();
  if (!isLoggedIn()) {
    const body = document.getElementById('recharge-body');
    body.innerHTML = `
      <div style="text-align:center;padding:2rem;">
        <i class="fas fa-lock" style="font-size:2.5rem;color:#9ca3af;margin-bottom:1rem;"></i>
        <h3 style="font-weight:700;margin-bottom:0.5rem;">请先登录</h3>
        <p style="color:#6b7280;margin-bottom:1rem;">充值功能需要登录后使用</p>
        <a href="index.html" class="btn-create" style="display:inline-block;text-decoration:none;width:auto;padding:0.6rem 1.8rem;">
          返回首页登录
        </a>
      </div>
    `;
    return;
  }
  renderTiers();
  document.getElementById('btn-create').addEventListener('click', handleCreate);
})();
