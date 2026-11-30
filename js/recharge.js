/**
 * 充值页面
 * - 选档位 → 生成订单 → 展示收款码（可切换微信/支付宝） → 上报凭证 → 等待人工审核
 */
import { initAuth, isLoggedIn, getAuthRevision, onAuthChange } from './auth.js';
import { ordersApi, createOperationKey, retryNetwork } from './api.js';
import { renderPayChannelTabs, getCurrentPayChannel } from './payChannel.js';

const TIERS = [
  { amount: 1, points: 100, tag: '体验' },
  { amount: 5, points: 500, tag: '推荐' },
  { amount: 10, points: 1000, tag: '超值' },
  { amount: 30, points: 3000, tag: '心意' },
];

let selectedTier = null;
let currentOrder = null;
let pendingCreation = null;
let creatingOrder = false;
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
      if (creatingOrder) return;
      selectedTier = TIERS[Number(el.dataset.idx)];
      renderTiers();
      updateCreateBtn();
    });
  });
}

function updateCreateBtn() {
  const btn = document.getElementById('btn-create');
  if (!btn) return;
  btn.disabled = creatingOrder || !selectedTier;
}

async function handleCreate() {
  if (creatingOrder || !selectedTier) return;
  if (!isLoggedIn()) {
    alert('请先登录再充值');
    location.href = 'index.html';
    return;
  }
  creatingOrder = true;
  updateCreateBtn();
  const payMethod = getCurrentPayChannel();
  const tierId = `t${TIERS.indexOf(selectedTier) + 1}`;
  const revision = getAuthRevision();
  if (pendingCreation?.tierId !== tierId || pendingCreation.payMethod !== payMethod || pendingCreation.revision !== revision) {
    pendingCreation = { tierId, payMethod, revision, key: createOperationKey() };
  }
  const request = pendingCreation;
  const stillCurrent = () => getAuthRevision() === revision && pendingCreation === request;
  try {
    const data = await retryNetwork(() => ordersApi.create({ tierId, payMethod }, request.key), stillCurrent);
    if (!stillCurrent()) return;
    pendingCreation = null;
    currentOrder = data.order;
    if (currentOrder.status === 'pending') showPayStep();
    else showOrderStatus(currentOrder.status);
  } catch (e) {
    if (stillCurrent()) alert('创建订单失败：' + e.message);
  } finally {
    creatingOrder = false;
    updateCreateBtn();
  }
}

function showPayStep() {
  const sel = document.getElementById('step-select');
  const pay = document.getElementById('step-pay');
  sel.style.display = 'none';
  pay.style.display = 'block';

  const amountYuan = currentOrder.amount / 100;
  pay.innerHTML = `
    <a href="#" class="btn-back" id="btn-change-tier">
      <i class="fas fa-arrow-left"></i> 重新选择档位
    </a>
    <div class="tip-box">
      <i class="fas fa-qrcode"></i> 请选择付款方式并扫码支付 <strong>¥${amountYuan}</strong>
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
    amount: amountYuan,
    initial: currentOrder.payMethod || getCurrentPayChannel(),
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

function showOrderStatus(status) {
  payChannelWidget?.destroy();
  payChannelWidget = null;
  const messages = {
    claimed: ['已提交审核', '管理员将在 24 小时内核验。审核通过后，积分将发放到您的账户。'],
    approved: ['审核已通过', '积分已发放到您的账户。'],
    rejected: ['审核未通过', '此订单没有发放积分。'],
    cancelled: ['订单已取消', '请返回首页重新选择充值档位。'],
  };
  const [title, detail] = messages[status] ?? ['订单状态已更新', '请在个人中心查看订单详情。'];
  const unsuccessful = status === 'rejected' || status === 'cancelled';
  const pay = document.getElementById('step-pay');
  document.getElementById('step-select').style.display = 'none';
  pay.style.display = 'block';
  pay.innerHTML = `
    <div class="success-box">
      <i class="fas ${unsuccessful ? 'fa-exclamation-circle' : 'fa-check-circle'}" style="font-size:2.2rem;color:${unsuccessful ? '#b45309' : '#10b981'};"></i>
      <h3 style="font-weight:700;margin:0.5rem 0;">${title}</h3>
      <p style="font-size:0.85rem;">${detail}</p>
      <a href="index.html" class="btn-confirm" style="display:inline-block;text-decoration:none;margin-top:1rem;width:auto;padding:0.6rem 1.5rem;">
        返回首页
      </a>
    </div>
  `;
}

async function handleConfirm() {
  const btn = document.getElementById('btn-confirm');
  const evidence = document.getElementById('evidence').value.trim();
  if (!evidence) {
    alert('请至少填写付款订单号末 4 位或备注，方便管理员核验');
    return;
  }
  btn.disabled = true;
  const revision = getAuthRevision();
  const order = currentOrder;
  const stillCurrent = () => getAuthRevision() === revision && currentOrder === order;
  const payload = { orderId: order.id, payMethod: payChannelWidget.getChannel(), payEvidence: evidence };
  try {
    const data = await retryNetwork(() => ordersApi.confirm(payload), stillCurrent);
    if (!stillCurrent()) return;
    showOrderStatus(data.order.status);
  } catch (e) {
    if (stillCurrent()) {
      alert('提交失败：' + e.message);
      btn.disabled = false;
    }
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
  const authRevision = getAuthRevision();
  onAuthChange(() => {
    if (authRevision === getAuthRevision()) return;
    payChannelWidget?.destroy();
    currentOrder = null;
    document.getElementById('recharge-body')?.remove();
    window.location.reload();
  });
  renderTiers();
  document.getElementById('btn-create').addEventListener('click', handleCreate);
})();
