/**
 * 个人中心 UI
 * - 顶部积分徽章（桌面端 + 移动端）
 * - 个人中心抽屉（积分、签到、邀请、流水、充值入口）
 * - 全局积分飘字（-20 / +10）
 */
import { isLoggedIn, getAuthRevision, getCurrentUser, onAuthChange, refreshUser, logout, setLocalPoints } from './auth.js';
import { pointsApi } from './api.js';

// ===== 积分徽章 =====

function renderBadge(slotId) {
  const slot = document.getElementById(slotId);
  if (!slot) return;
  const user = getCurrentUser();

  if (!user) {
    slot.innerHTML = `
      <button class="login-btn-ghost" data-action="open-login" aria-label="打开登录窗口">
        登录
      </button>
    `;
  } else {
    const low = user.points < 50;
    slot.innerHTML = `
      <button class="points-badge ${low ? 'points-badge--warning' : ''}" data-action="open-user-center">
        <i class="fas fa-coins"></i>
        <span class="points-badge-value">${user.points}</span>
        <span class="points-badge-label">积分</span>
      </button>
    `;
  }
}

function renderAllBadges() {
  renderBadge('points-badge-slot');
  renderBadge('points-badge-slot-mobile');
}

// ===== 个人中心抽屉 =====

let currentTab = 'overview';
let drawerRevision = 0;

async function openDrawer(tab = 'overview') {
  const drawer = document.getElementById('user-center-drawer');
  if (!drawer) return;

  if (!isLoggedIn()) {
    // 未登录时：触发登录弹窗（authModal 在任务 8 注入）
    window.dispatchEvent(new CustomEvent('open-auth-modal', { detail: { mode: 'login' } }));
    return;
  }

  currentTab = tab;
  drawer.classList.add('active');
  drawer.setAttribute('aria-hidden', 'false');
  await renderDrawer();
}

function closeDrawer() {
  const drawer = document.getElementById('user-center-drawer');
  if (!drawer) return;
  drawerRevision++;
  drawer.classList.remove('active');
  drawer.setAttribute('aria-hidden', 'true');
  drawer.replaceChildren();
}

async function renderDrawer() {
  const drawer = document.getElementById('user-center-drawer');
  if (!drawer?.classList.contains('active')) return;
  const revision = ++drawerRevision;
  const authRevision = getAuthRevision();
  const isCurrent = () => revision === drawerRevision && authRevision === getAuthRevision();

  // 骨架
  drawer.innerHTML = `
    <div class="uc-overlay" data-action="close-drawer"></div>
    <div class="uc-panel">
      <button class="uc-close" data-action="close-drawer"><i class="fas fa-times"></i></button>
      <div class="uc-loading"><i class="fas fa-spinner fa-spin"></i> 加载中...</div>
    </div>
  `;

  try {
    const [user, status, logsData] = await Promise.all([
      refreshUser(),
      pointsApi.status(),
      pointsApi.log(1, 15),
    ]);
    if (!isCurrent()) return;
    if (!user) throw new Error('无法读取账户信息');

    const inviteLink = `${location.origin}${location.pathname}?invite=${user.id}`;

    const tabsHtml = `
      <div class="uc-tabs">
        <button class="uc-tab ${currentTab === 'overview' ? 'active' : ''}" data-tab="overview">总览</button>
        <button class="uc-tab ${currentTab === 'earn' ? 'active' : ''}" data-tab="earn">赚积分</button>
        <button class="uc-tab ${currentTab === 'log' ? 'active' : ''}" data-tab="log">流水</button>
        <button class="uc-tab ${currentTab === 'recharge' ? 'active' : ''}" data-tab="recharge">充值</button>
      </div>
    `;

    let tabContent = '';
    if (currentTab === 'overview') {
      tabContent = `
        <div class="uc-balance">
          <div class="uc-balance-label">当前积分</div>
          <div class="uc-balance-value">
            <i class="fas fa-coins"></i> ${user.points}
          </div>
          <div class="uc-balance-hint">1 积分 ≈ 0.01 元 · 每次测试消耗 ${status.rules.perTest} 积分</div>
        </div>
        <div class="uc-quick-actions">
          <button class="uc-qa-btn ${status.signedToday ? 'disabled' : ''}" data-action="signin" ${status.signedToday ? 'disabled' : ''}>
            <i class="fas fa-calendar-check"></i>
            ${status.signedToday ? '今日已签到' : `签到 +${status.rules.signin}`}
          </button>
          <button class="uc-qa-btn" data-tab-switch="earn">
            <i class="fas fa-bolt"></i> 赚更多积分
          </button>
          <button class="uc-qa-btn" data-tab-switch="recharge">
            <i class="fas fa-gem"></i> 充值积分
          </button>
        </div>
        <div class="uc-meta">
          <div><i class="fas fa-envelope"></i> <span class="uc-account-email"></span></div>
          <div><i class="fas fa-user-friends"></i> 已邀请 ${user.stats.inviteCount} 人</div>
        </div>
        <button class="uc-logout" data-action="logout">
          <i class="fas fa-sign-out-alt"></i> 退出登录
        </button>
      `;
    } else if (currentTab === 'earn') {
      tabContent = `
        <div class="uc-earn-grid">
          <div class="earn-card">
            <div class="earn-card-icon" style="background: linear-gradient(135deg,#7c3aed,#ec4899);"><i class="fas fa-calendar-check"></i></div>
            <div class="earn-card-title">每日签到</div>
            <div class="earn-card-desc">每日首次登录 +${status.rules.signin} 积分</div>
            <button class="earn-card-btn ${status.signedToday ? 'disabled' : ''}" data-action="signin" ${status.signedToday ? 'disabled' : ''}>
              ${status.signedToday ? '今日已签到' : `立即签到 +${status.rules.signin}`}
            </button>
          </div>
          <div class="earn-card">
            <div class="earn-card-icon" style="background: linear-gradient(135deg,#10b981,#34d399);"><i class="fas fa-share-alt"></i></div>
            <div class="earn-card-title">分享测试</div>
            <div class="earn-card-desc">分享测试结果 +${status.rules.share} / 次（每日 ${status.shareDailyLimit} 次上限）</div>
            <div class="earn-card-progress">今日已领：${status.shareTodayCount} / ${status.shareDailyLimit}</div>
          </div>
          <div class="earn-card">
            <div class="earn-card-icon" style="background: linear-gradient(135deg,#f59e0b,#fbbf24);"><i class="fas fa-user-plus"></i></div>
            <div class="earn-card-title">邀请好友</div>
            <div class="earn-card-desc">好友通过你的链接注册 → 双方各得 ${status.rules.invite} 积分</div>
            <div class="invite-link-box">
              <input type="text" value="${escapeHtml(inviteLink)}" readonly class="invite-link-input" />
              <button class="invite-link-copy" data-action="copy-invite" data-link="${escapeHtml(inviteLink)}">
                <i class="fas fa-copy"></i> 复制
              </button>
            </div>
            <div class="earn-card-progress">今日已邀请：${status.inviteTodayCount} / ${status.inviteDailyLimit}</div>
          </div>
          <div class="earn-card">
            <div class="earn-card-icon" style="background: linear-gradient(135deg,#3b82f6,#8b5cf6);"><i class="fas fa-gem"></i></div>
            <div class="earn-card-title">直接充值</div>
            <div class="earn-card-desc">¥1 = 100 积分，即时到账（人工核验）</div>
            <button class="earn-card-btn" data-tab-switch="recharge">前往充值</button>
          </div>
        </div>
      `;
    } else if (currentTab === 'log') {
      tabContent = `
        <div class="uc-log-list">
          ${logsData.items.length === 0 ? '<div class="uc-empty">暂无积分流水</div>' : logsData.items.map((it) => `
            <div class="uc-log-item ${it.delta > 0 ? 'gain' : 'spend'}">
              <div class="log-icon"><i class="fas ${logIcon(it.type)}"></i></div>
              <div class="log-main">
                <div class="log-title">${escapeHtml(logLabel(it.type))}</div>
                <div class="log-time">${escapeHtml(formatTime(it.createdAt))}</div>
              </div>
              <div class="log-delta">${it.delta > 0 ? '+' : ''}${it.delta}</div>
              <div class="log-balance">余额 ${it.balance}</div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (currentTab === 'recharge') {
      tabContent = `
        <div class="uc-recharge-hint">
          <i class="fas fa-info-circle"></i> 点击下方按钮前往充值页面（支持微信/支付宝扫码）
        </div>
        <a href="recharge.html" class="uc-recharge-btn">
          <i class="fas fa-gem"></i> 前往充值页面
        </a>
        <div class="uc-tier-preview">
          <div class="tier-row"><span>¥1</span><span>100 积分</span></div>
          <div class="tier-row"><span>¥5</span><span>500 积分</span></div>
          <div class="tier-row"><span>¥10</span><span>1000 积分</span></div>
          <div class="tier-row"><span>¥30</span><span>3000 积分</span></div>
        </div>
      `;
    }

    drawer.innerHTML = `
      <div class="uc-overlay" data-action="close-drawer"></div>
      <div class="uc-panel">
        <button class="uc-close" data-action="close-drawer"><i class="fas fa-times"></i></button>
        <h2 class="uc-title">个人中心</h2>
        ${tabsHtml}
        <div class="uc-body">${tabContent}</div>
      </div>
    `;
    const email = drawer.querySelector('.uc-account-email');
    if (email) email.textContent = user.email;
  } catch (error) {
    if (!isCurrent()) return;
    drawer.innerHTML = `
      <div class="uc-overlay" data-action="close-drawer"></div>
      <div class="uc-panel">
        <button class="uc-close" data-action="close-drawer"><i class="fas fa-times"></i></button>
        <div class="uc-error"></div>
      </div>
    `;
    drawer.querySelector('.uc-error').textContent = `加载失败：${error.message || '请关闭后重试。'}`;
  }
}

// ===== 工具 =====

function escapeHtml(value) {
  const replacements = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, (character) => replacements[character]);
}

function logIcon(type) {
  return {
    register: 'fa-gift',
    signin: 'fa-calendar-check',
    share: 'fa-share-alt',
    invite: 'fa-user-plus',
    consume: 'fa-clipboard-check',
    recharge: 'fa-gem',
    admin_adjust: 'fa-user-shield',
  }[type] || 'fa-circle';
}

function logLabel(type) {
  return {
    register: '注册奖励',
    signin: '每日签到',
    share: '分享获赠',
    invite: '邀请获赠',
    consume: '测试消耗',
    recharge: '充值到账',
    admin_adjust: '管理员调整',
  }[type] || type;
}

function formatTime(s) {
  try {
    const d = new Date(s);
    const m = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${m(d.getMonth() + 1)}-${m(d.getDate())} ${m(d.getHours())}:${m(d.getMinutes())}`;
  } catch {
    return s;
  }
}

// ===== 签到 =====
async function doSignin() {
  const authRevision = getAuthRevision();
  try {
    const data = await pointsApi.signin();
    if (authRevision !== getAuthRevision()) return;
    setLocalPoints(data.points);
    showFloat(`+${data.delta}`, 'gain');
    await renderDrawer();
  } catch (e) {
    if (authRevision !== getAuthRevision()) return;
    if (e.code === 'ALREADY_SIGNED') {
      showFloat('今日已签到', 'info');
    } else {
      showFloat(e.message || '签到失败', 'error');
    }
  }
}

// ===== 飘字 =====
export function showFloat(text, kind = 'gain') {
  const container = document.getElementById('points-floaters');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `points-float points-float--${kind}`;
  const icon = document.createElement('i');
  icon.className = 'fas fa-coins';
  el.append(icon, ` ${text}`);
  container.appendChild(el);
  setTimeout(() => el.remove(), 1800);
}

// ===== 复制邀请链接 =====
function copyInviteLink(link) {
  const fn = async () => {
    try {
      await navigator.clipboard.writeText(link);
      showFloat('链接已复制', 'info');
    } catch {
      const input = document.createElement('input');
      input.value = link;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
      showFloat('链接已复制', 'info');
    }
  };
  fn();
}

// ===== 事件委托 =====
function bindEvents() {
  // 徽章点击委托
  document.addEventListener('click', (e) => {
    const loginBtn = e.target.closest('[data-action="open-login"]');
    if (loginBtn) {
      window.dispatchEvent(new CustomEvent('open-auth-modal', { detail: { mode: 'login' } }));
      return;
    }
    const ucBtn = e.target.closest('[data-action="open-user-center"]');
    if (ucBtn) {
      openDrawer('overview');
      return;
    }
  });

  // 抽屉内事件委托
  const drawer = document.getElementById('user-center-drawer');
  if (drawer) {
    drawer.addEventListener('click', async (e) => {
      const closeBtn = e.target.closest('[data-action="close-drawer"]');
      if (closeBtn) {
        closeDrawer();
        return;
      }
      const signinBtn = e.target.closest('[data-action="signin"]');
      if (signinBtn && !signinBtn.disabled) {
        await doSignin();
        return;
      }
      const tabBtn = e.target.closest('.uc-tab');
      if (tabBtn) {
        currentTab = tabBtn.dataset.tab;
        await renderDrawer();
        return;
      }
      const tabSwitch = e.target.closest('[data-tab-switch]');
      if (tabSwitch) {
        currentTab = tabSwitch.dataset.tabSwitch;
        await renderDrawer();
        return;
      }
      const copyBtn = e.target.closest('[data-action="copy-invite"]');
      if (copyBtn) {
        copyInviteLink(copyBtn.dataset.link);
        return;
      }
      const logoutBtn = e.target.closest('[data-action="logout"]');
      if (logoutBtn) {
        if (logoutBtn.disabled) return;
        logoutBtn.disabled = true;
        try {
          await logout();
        } catch {
          logoutBtn.disabled = false;
          showFloat('退出失败，请检查网络后重试', 'error');
        }
        return;
      }
    });
  }

  // 其他模块派发的打开个人中心事件
  window.addEventListener('open-user-center', (e) => {
    const tab = e.detail?.tab || 'overview';
    openDrawer(tab);
  });

  // 外部派发的积分变动（用于播放飘字）
  window.addEventListener('points-delta', (e) => {
    const d = e.detail || {};
    if (typeof d.delta === 'number') {
      showFloat(`${d.delta > 0 ? '+' : ''}${d.delta}`, d.delta > 0 ? 'gain' : 'spend');
    }
  });
}

// ===== 入口 =====

export function initUserCenter() {
  renderAllBadges();
  bindEvents();
  let authRevision = getAuthRevision();
  onAuthChange(() => {
    const currentRevision = getAuthRevision();
    if (authRevision !== currentRevision) {
      authRevision = currentRevision;
      closeDrawer();
      document.getElementById('points-floaters')?.replaceChildren();
      checkSigninToast();
    }
    renderAllBadges();
  });
}

async function checkSigninToast() {
  const user = getCurrentUser();
  if (!user) return;
  const authRevision = getAuthRevision();
  const today = new Date().toISOString().slice(0, 10);
  const key = `quiz_signin_toast_${user.id}_${today}`;
  if (sessionStorage.getItem(key)) return;
  try {
    const status = await pointsApi.status();
    if (!status.signedToday) {
      setTimeout(() => {
        if (authRevision !== getAuthRevision()) return;
        showFloat(`每日签到 +${status.rules.signin}，点击右上角头像领取 →`, 'info');
        sessionStorage.setItem(key, '1');
      }, 1500);
    }
  } catch {}
}

export { openDrawer, closeDrawer };
