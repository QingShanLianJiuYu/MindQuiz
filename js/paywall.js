/**
 * 付费墙模块 - 升级版（对接积分系统）
 *
 * 架构：
 * - 已登录用户 → 走积分系统（后端扣费，首次免费由服务端判断）
 * - 未登录用户 → 走原 localStorage 方案（前 2 次免费 → 付费墙）
 *
 * 兼容性：保留原有所有导出接口，额外增加登录态感知的版本。
 */
import { isLoggedIn, getCurrentUser, getAuthRevision, setLocalPoints, refreshUser } from './auth.js';
import { pointsApi, retryNetwork } from './api.js';
import { renderPayChannelTabs } from './payChannel.js';

// ===== 常量 =====
const FREE_QUOTA = 2; // 未登录用户的免费测试次数
const STORAGE_KEY_COUNT = 'quiz_free_count';
const STORAGE_KEY_UNLOCKED = 'quiz_unlocked_tests';
const PRICE = '0.5';            // 老付费墙展示价格（未登录时使用）
const POINTS_PER_TEST = 20;     // 已登录用户单次测试消耗积分

// ===== localStorage 工具（未登录降级方案）=====

function getFreeUsedCount() {
  const val = localStorage.getItem(STORAGE_KEY_COUNT);
  return val ? parseInt(val, 10) : 0;
}

function setFreeUsedCount(n) {
  localStorage.setItem(STORAGE_KEY_COUNT, String(n));
}

function getUnlockedTests() {
  try {
    const val = localStorage.getItem(STORAGE_KEY_UNLOCKED);
    return val ? JSON.parse(val) : [];
  } catch {
    return [];
  }
}

function setUnlockedTests(arr) {
  localStorage.setItem(STORAGE_KEY_UNLOCKED, JSON.stringify(arr));
}

// ===== 核心判断接口（保持原签名）=====

/**
 * 判断某个测试是否需要显示付费墙
 * - 已登录用户：由 `consumePointsForTest` 在结果页异步判断；此处始终返回 false（走积分流程）
 * - 未登录用户：走原 localStorage 逻辑
 */
export function shouldShowPaywall(testId) {
  if (isLoggedIn()) return false;
  if (isTestUnlocked(testId)) return false;
  if (getFreeUsedCount() < FREE_QUOTA) return false;
  return true;
}

/**
 * 消费一次免费额度（未登录路径，做完免费测试时调用）
 */
export function consumeFreeQuota(testId) {
  if (isLoggedIn()) return; // 已登录交给服务端
  if (isTestUnlocked(testId)) return;
  const used = getFreeUsedCount();
  if (used < FREE_QUOTA) {
    setFreeUsedCount(used + 1);
  }
}

/**
 * 解锁某个测试（未登录：写 localStorage；已登录：永久解锁交由后端）
 */
export function unlockTest(testId) {
  const unlocked = getUnlockedTests();
  if (!unlocked.includes(testId)) {
    unlocked.push(testId);
    setUnlockedTests(unlocked);
  }
}

export function isTestUnlocked(testId) {
  return getUnlockedTests().includes(testId);
}

export function isTestFree(testId) {
  if (isLoggedIn()) {
    const u = getCurrentUser();
    return u ? u.points >= POINTS_PER_TEST : false;
  }
  if (isTestUnlocked(testId)) return true;
  if (getFreeUsedCount() < FREE_QUOTA) return true;
  return false;
}

export function getFreeTestsRemaining() {
  if (isLoggedIn()) {
    const u = getCurrentUser();
    return u ? Math.floor(u.points / POINTS_PER_TEST) : 0;
  }
  return Math.max(0, FREE_QUOTA - getFreeUsedCount());
}

// ===== 新增：已登录用户的积分消耗 =====

/**
 * 调用后端消耗积分做测试
 * @returns {Promise<{
 *   ok: boolean,
 *   confirmationRequired?: boolean,
 *   firstFree?: boolean,
 *   unlockedPermanent?: boolean,
 *   charged?: number,
 *   points?: number,
 *   insufficient?: boolean,
 *   required?: number,
 *   current?: number,
 *   error?: string
 * }>}
 */
export async function consumePointsForTest(testId, options, key) {
  const authRevision = getAuthRevision();
  const stillCurrent = () => getAuthRevision() === authRevision;
  try {
    const consume = () => pointsApi.consume(testId, options, key);
    const data = await (key || options?.attemptId ? retryNetwork(consume, stillCurrent) : consume());
    if (stillCurrent() && typeof data.points === 'number') setLocalPoints(data.points);
    if (data.confirmationRequired) {
      return { ok: false, confirmationRequired: true, required: data.required, points: data.points };
    }
    return {
      ok: true,
      firstFree: !!data.firstFree,
      unlockedPermanent: !!data.unlockedPermanent,
      charged: data.charged || 0,
      points: data.points,
    };
  } catch (e) {
    if (e.code === 'INSUFFICIENT_POINTS') {
      return {
        ok: false,
        insufficient: true,
        required: e.data?.required || POINTS_PER_TEST,
        current: e.data?.current ?? 0,
      };
    }
    return { ok: false, error: e.message };
  }
}

/**
 * 渲染"积分消耗确认层"
 * 已登录用户看到结果页前先确认是否消耗 20 积分
 *
 * @param {{testName: string, points: number, required: number, onConfirm: Function, onCancel: Function}} opts
 */
export function renderPointsConfirm({ testName, points, required, onConfirm, onCancel }) {
  const existing = document.querySelector('.points-confirm-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.className = 'points-confirm-modal';
  modal.innerHTML = `
    <div class="points-confirm-overlay"></div>
    <div class="points-confirm-card">
      <div class="points-confirm-icon"><i class="fas fa-coins"></i></div>
      <h3 class="points-confirm-title">查看完整结果</h3>
      <p class="points-confirm-text">
        本次查看 <strong>《${testName}》</strong> 完整报告将消耗
        <span class="points-confirm-cost">${required} 积分</span>
      </p>
      <p class="points-confirm-balance">当前积分：<strong>${points}</strong> · 扣除后剩余：<strong>${Math.max(0, points - required)}</strong></p>
      <div class="points-confirm-actions">
        <button class="points-confirm-cancel" data-act="cancel">
          <i class="fas fa-times"></i> 暂不查看
        </button>
        <button class="points-confirm-ok" data-act="ok">
          <i class="fas fa-check"></i> 确认消耗 ${required} 积分
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add('active'));

  let finished = false;
  function finish(action) {
    if (finished) return;
    finished = true;
    modal.classList.remove('active');
    setTimeout(() => modal.remove(), 300);
    action?.();
  }

  modal.querySelector('.points-confirm-overlay').addEventListener('click', () => finish(onCancel));
  modal.querySelector('[data-act="cancel"]').addEventListener('click', () => finish(onCancel));
  modal.querySelector('[data-act="ok"]').addEventListener('click', () => finish(onConfirm));
}

/**
 * 渲染"积分不足"提示
 */
export function renderInsufficientPoints({ required, current, onGoEarn }) {
  const existing = document.querySelector('.points-insufficient-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.className = 'points-insufficient-modal';
  modal.innerHTML = `
    <div class="points-insufficient-overlay"></div>
    <div class="points-insufficient-card">
      <div class="points-insufficient-icon"><i class="fas fa-exclamation-circle"></i></div>
      <h3>积分不足</h3>
      <p>需要 <strong>${required}</strong> 积分查看完整报告，当前只有 <strong>${current}</strong> 积分</p>
      <div class="points-insufficient-ways">
        <div class="way-item"><i class="fas fa-calendar-check"></i> 每日签到 +10</div>
        <div class="way-item"><i class="fas fa-share-alt"></i> 分享测试 +5（每日3次）</div>
        <div class="way-item"><i class="fas fa-user-plus"></i> 邀请好友注册 +50</div>
        <div class="way-item"><i class="fas fa-gem"></i> 充值：¥1 = 100 积分</div>
      </div>
      <div class="points-insufficient-actions">
        <button class="points-insufficient-close" data-act="close">关闭</button>
        <button class="points-insufficient-go" data-act="go">
          <i class="fas fa-bolt"></i> 立即获取积分
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add('active'));

  const close = () => {
    modal.classList.remove('active');
    setTimeout(() => modal.remove(), 300);
  };
  modal.querySelector('.points-insufficient-overlay').addEventListener('click', close);
  modal.querySelector('[data-act="close"]').addEventListener('click', close);
  modal.querySelector('[data-act="go"]').addEventListener('click', () => {
    close();
    if (onGoEarn) onGoEarn();
  });
}

// ===== 付费墙结果页渲染（未登录路径，保持原样） =====

/**
 * 渲染付费墙结果页（基础信息 + 毛玻璃遮罩 + CTA）
 * @param {HTMLElement} container - 模态框内容容器
 * @param {Object} testData - 测试数据
 * @param {Object} result - 计算出的结果
 * @param {Array} recommendedTests - 推荐测试
 */
export function renderPaywall(container, testData, result, recommendedTests) {
  if (!container || !result) return;

  const matchPercent = result.matchPercent || 0;
  const percentile = Math.min(99, Math.max(60, Math.round(matchPercent * 0.85 + Math.random() * 15)));

  const fakeDimensions = [
    { name: '维度一', percent: 78, emoji: '📊' },
    { name: '维度二', percent: 65, emoji: '📈' },
    { name: '维度三', percent: 52, emoji: '📉' },
    { name: '维度四', percent: 41, emoji: '📋' }
  ];
  const fakeTraits = ['特质标签一', '特质标签二', '特质标签三', '特质标签四', '特质标签五'];
  const fakeProfile = '你的性格特征分析显示，你在多个维度上展现出独特的倾向性。这份详细的解读报告将帮助你更深入地了解自己的性格密码，发现那些隐藏在日常行为背后的深层心理动机。通过解锁完整报告，你将获得针对性的建议和洞察...';

  const recommendHTML = recommendedTests && recommendedTests.length > 0 ? `
    <div class="recommend-section visible" style="opacity: 1; transform: none;">
      <div class="recommend-title">✨ 你可能还想试试</div>
      <div class="recommend-cards">
        ${recommendedTests.map(t => `
          <div class="recommend-mini-card" data-action="open-recommend" data-test-id="${t.id}">
            <span class="rec-emoji">${t.emoji}</span>
            <span class="rec-name">${t.name}</span>
            <span class="rec-meta">${t.questionCount}题 · ${t.duration}分钟</span>
            <span class="rec-go">去测试 →</span>
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

  // 主 CTA：未登录用户优先展示"注册立得 100 积分"
  const ctaButton = isLoggedIn()
    ? `<button class="paywall-unlock-btn" data-action="unlock-test" data-test-id="${testData.id}">
         <i class="fas fa-unlock-alt"></i>
         立即解锁 · ¥${PRICE}
       </button>`
    : `<button class="paywall-unlock-btn paywall-register-cta" data-action="open-auth-register">
         <i class="fas fa-gift"></i>
         注册立得 100 积分，可测 5 次
       </button>
       <button class="paywall-secondary-btn" data-action="unlock-test" data-test-id="${testData.id}">
         <i class="fas fa-unlock-alt"></i> 直接付费解锁 ¥${PRICE}
       </button>`;

  container.innerHTML = `
    <div class="modal-header">
      <button class="close-btn" data-action="close-modal">
        <i class="fas fa-times"></i>
      </button>
    </div>
    <div class="result-container" style="position: relative;">
      <canvas id="confetti-canvas" class="confetti-canvas"></canvas>

      <div class="result-emoji pulse-glow">${result.emoji}</div>
      <div class="result-title">测试结果揭晓</div>
      <div class="result-type">${result.emoji} ${result.name}</div>

      <div class="match-ring" style="--percent: ${matchPercent}">
        <span class="ring-value">${matchPercent}%</span>
        <span class="ring-label">匹配度</span>
      </div>

      <div class="paywall-percentile">
        <i class="fas fa-chart-line"></i>
        你的匹配度超过了 <strong>${percentile}%</strong> 的测试者
      </div>

      <div class="paywall-divider"></div>

      <div class="paywall-blur-section">
        <div class="paywall-blur-content">
          <div style="margin-bottom: 1.5rem; padding: 1.15rem 1.3rem; background: linear-gradient(135deg, #f5f3ff 0%, #fce7f3 100%); border-radius: 1rem; border-left: 4px solid #7c3aed; text-align: left;">
            <div style="font-size: 0.82rem; color: #7c3aed; font-weight: 700; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.4rem;">
              <i class="fas fa-fingerprint"></i> 你的专属解读
            </div>
            <div style="font-size: 0.9rem; color: #4b5563; line-height: 1.75;">${fakeProfile}</div>
          </div>

          <div class="dimension-analysis">
            <div class="dim-title"><i class="fas fa-chart-bar" style="color: #7c3aed;"></i> 维度分析</div>
            ${fakeDimensions.map((item, idx) => `
              <div class="dim-bar-item ${idx === 0 ? 'top-score' : ''}">
                <span class="dim-label">${item.emoji} ${item.name}</span>
                <div class="dim-bar-track">
                  <div class="dim-bar-fill" style="width: ${item.percent}%; animation: none;"></div>
                </div>
                <span class="dim-percent">${item.percent}%</span>
              </div>
            `).join('')}
          </div>

          <div class="result-traits" style="margin-top: 1rem;">
            ${fakeTraits.map((trait, idx) => {
              const colors = [
                'background: #ede9fe; color: #7c3aed;',
                'background: #fce7f3; color: #ec4899;',
                'background: #dbeafe; color: #3b82f6;',
                'background: #fef3c7; color: #d97706;',
                'background: #d1fae5; color: #059669;'
              ];
              return `<span class="result-trait" style="${colors[idx % colors.length]}"><i class="fas fa-check-circle" style="font-size: 0.65rem;"></i> ${trait}</span>`;
            }).join('')}
          </div>
        </div>

        <div class="paywall-overlay"></div>

        <div class="paywall-cta-card">
          <div class="paywall-cta-icon">
            <i class="fas fa-lock"></i>
          </div>
          <h3 class="paywall-cta-title">解锁完整测试报告</h3>
          <div class="paywall-cta-features">
            <div class="paywall-cta-feature"><i class="fas fa-check-circle"></i><span>维度深度分析</span></div>
            <div class="paywall-cta-feature"><i class="fas fa-check-circle"></i><span>你的专属人格解读</span></div>
            <div class="paywall-cta-feature"><i class="fas fa-check-circle"></i><span>性格标签与特质</span></div>
            <div class="paywall-cta-feature"><i class="fas fa-check-circle"></i><span>精美分享卡片</span></div>
          </div>
          ${ctaButton}
          <div class="paywall-cta-hint">解锁后可永久查看本测试完整报告</div>
        </div>
      </div>

      <div class="result-actions" style="margin-top: 1.5rem;">
        <button class="btn-secondary" data-action="retry-test"><i class="fas fa-redo"></i> 再测一次</button>
        <button class="btn-secondary" data-action="go-home"><i class="fas fa-home"></i> 返回首页</button>
      </div>

      ${recommendHTML}
    </div>
  `;
}

// ===== 付费引导弹窗（未登录路径，保留 v1 逻辑） =====

export function renderPaywallModal(testData, onUnlockCallback) {
  const existing = document.querySelector('.paywall-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.className = 'paywall-modal';
  modal.innerHTML = `
    <div class="paywall-modal-overlay"></div>
    <div class="paywall-modal-content">
      <button class="paywall-modal-close" data-action="close-paywall-modal">
        <i class="fas fa-times"></i>
      </button>

      <div class="paywall-modal-header">
        <span class="paywall-modal-emoji">${testData.emoji}</span>
        <h3 class="paywall-modal-title">${testData.name}</h3>
        <p class="paywall-modal-subtitle">解锁完整报告</p>
      </div>

      <div class="paywall-modal-price">
        <span class="paywall-modal-currency">¥</span>
        <span class="paywall-modal-amount">${PRICE}</span>
        <span class="paywall-modal-unit">/次</span>
      </div>

      <div class="paywall-modal-payment">
        <div class="paywall-pay-label">
          <i class="fas fa-qrcode" style="color: #7c3aed;"></i> 请选择付款方式并扫码支付
        </div>
        <div class="paywall-pay-channel-host" data-paywall-pay-host></div>
      </div>

      <button class="paywall-confirm-btn" data-action="confirm-payment" data-test-id="${testData.id}">
        <i class="fas fa-check-circle"></i> 我已完成支付
      </button>

      <div class="paywall-modal-footer">
        <a href="javascript:void(0)" class="paywall-later-link" data-action="close-paywall-modal">稍后再说</a>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.add('active')));

  // 挂载支付渠道双码切换（微信/支付宝）
  const payHost = modal.querySelector('[data-paywall-pay-host]');
  let payChannelCtrl = null;
  if (payHost) {
    payChannelCtrl = renderPayChannelTabs(payHost, {
      amount: PRICE,
    });
  }

  const closeModal = () => {
    modal.classList.remove('active');
    setTimeout(() => {
      if (payChannelCtrl) payChannelCtrl.destroy();
      modal.remove();
    }, 350);
  };

  modal.querySelector('.paywall-modal-overlay').addEventListener('click', closeModal);
  modal.querySelectorAll('[data-action="close-paywall-modal"]').forEach(btn => {
    btn.addEventListener('click', closeModal);
  });

  modal.querySelector('[data-action="confirm-payment"]').addEventListener('click', () => {
    const testId = testData.id;
    unlockTest(testId);
    closeModal();
    if (onUnlockCallback) onUnlockCallback(testId);
  });
}
