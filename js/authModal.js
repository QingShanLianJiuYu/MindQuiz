/**
 * 登录 / 注册弹窗
 * - Tab 切换：登录 | 注册
 * - 注册时采集设备指纹（基于简单浏览器特征，未引入 FingerprintJS 库以减少依赖体积；
 *   真实上线如需更强风控可替换为 @fingerprintjs/fingerprintjs CDN 版本）
 * - URL 带 ?invite=xxx 时默认切到注册 tab 并展示邀请提示
 */
import { register, login } from './auth.js';

let currentMode = 'login'; // 'login' | 'register'
let inviteCode = null;

// ===== 简单设备指纹（UA + 屏幕 + 时区 + Canvas hash） =====
function generateFingerprint() {
  try {
    const parts = [
      navigator.userAgent,
      navigator.language,
      `${screen.width}x${screen.height}x${screen.colorDepth}`,
      new Date().getTimezoneOffset(),
      navigator.hardwareConcurrency || '',
      navigator.platform || '',
    ];
    // Canvas hash（简单版）
    try {
      const c = document.createElement('canvas');
      c.width = 200;
      c.height = 50;
      const ctx = c.getContext('2d');
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillStyle = '#f60';
      ctx.fillRect(0, 0, 100, 50);
      ctx.fillStyle = '#069';
      ctx.fillText('quiz-站', 2, 15);
      parts.push(c.toDataURL().slice(-60));
    } catch {}
    return simpleHash(parts.join('|'));
  } catch {
    return 'fp-' + Math.random().toString(36).slice(2);
  }
}

function simpleHash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return 'fp-' + (h >>> 0).toString(36);
}

// ===== 从 URL 读取邀请码 =====
function extractInvite() {
  const qs = new URLSearchParams(location.search);
  const code = qs.get('invite');
  if (code) {
    inviteCode = code;
    // 存入 sessionStorage，确保刷新后仍生效
    sessionStorage.setItem('quiz_invite_code', code);
  } else {
    inviteCode = sessionStorage.getItem('quiz_invite_code');
  }
  return inviteCode;
}

// ===== 渲染 =====
function render() {
  const slot = document.getElementById('auth-modal-slot');
  if (!slot) return;

  const isReg = currentMode === 'register';
  const inviteBanner = isReg && inviteCode ? `
    <div class="auth-invite-banner">
      <i class="fas fa-gift"></i> 好友邀请你加入！注册即得 <strong>150 积分</strong>（注册 100 + 邀请 50）
    </div>
  ` : '';

  // 福利横条（延迟披露新用户 100 积分福利）
  // 有邀请码时让位给 inviteBanner（已包含更丰厚的福利说明），避免信息重复
  let promoBanner = '';
  if (!(isReg && inviteCode)) {
    if (isReg) {
      promoBanner = `
        <div class="auth-modal__promo-banner" data-promo>
          <span class="promo-emoji">🎁</span>
          <span class="promo-text">新用户注册即送 <strong>100 积分</strong>，可免费测 5 次</span>
        </div>
      `;
    } else {
      promoBanner = `
        <div class="auth-modal__promo-banner auth-modal__promo-banner--quiet" data-promo>
          <span class="promo-emoji">🎁</span>
          <span class="promo-text">还没有账号？<button type="button" class="promo-switch" data-mode="register">注册即送 100 积分</button></span>
        </div>
      `;
    }
  }

  slot.innerHTML = `
    <div class="auth-modal" id="auth-modal">
      <div class="auth-modal-overlay" data-act="close"></div>
      <div class="auth-modal-card">
        <button class="auth-modal-close" data-act="close"><i class="fas fa-times"></i></button>

        <div class="auth-modal-brand">
          <div class="brand-icon"><i class="fas fa-brain"></i></div>
          <div class="brand-title">趣味心理测试站</div>
          <div class="brand-sub">${isReg ? '注册送 100 积分 · 可测 5 次' : '登录解锁完整功能'}</div>
        </div>

        <div class="auth-tabs">
          <button class="auth-tab ${!isReg ? 'active' : ''}" data-mode="login">登录</button>
          <button class="auth-tab ${isReg ? 'active' : ''}" data-mode="register">注册</button>
        </div>

        ${promoBanner}
        ${inviteBanner}

        <form class="auth-form" id="auth-form" autocomplete="off">
          <label class="auth-field">
            <span>邮箱</span>
            <input type="email" name="email" required placeholder="you@example.com" />
          </label>
          <label class="auth-field">
            <span>密码（至少 6 位）</span>
            <input type="password" name="password" required minlength="6" placeholder="••••••" />
          </label>
          <div class="auth-err" id="auth-err" style="display: none;"></div>
          <button type="submit" class="auth-submit">
            <i class="fas fa-arrow-right"></i>
            <span class="auth-submit-text">${isReg ? '立即注册领 100 积分' : '登录'}</span>
          </button>
        </form>

        <div class="auth-footer-text">
          ${isReg
            ? '注册即代表同意我们的 <a href="#" style="color:#7c3aed;">使用条款</a>'
            : '还没有账号？<a href="#" data-mode="register" style="color:#7c3aed;">免费注册</a>'}
        </div>
      </div>
    </div>
  `;
  bindEvents();
  // 入场动画
  requestAnimationFrame(() => {
    const modal = document.getElementById('auth-modal');
    if (modal) modal.classList.add('active');
  });
}

function close() {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;
  modal.classList.remove('active');
  setTimeout(() => {
    const slot = document.getElementById('auth-modal-slot');
    if (slot) slot.innerHTML = '';
  }, 300);
}

function bindEvents() {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;

  // 关闭
  modal.querySelectorAll('[data-act="close"]').forEach((el) => {
    el.addEventListener('click', close);
  });

  // Tab 切换
  modal.querySelectorAll('[data-mode]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const mode = el.dataset.mode;
      if (mode === 'register' || mode === 'login') {
        currentMode = mode;
        render();
      }
    });
  });

  // 表单提交
  const form = document.getElementById('auth-form');
  const errEl = document.getElementById('auth-err');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.style.display = 'none';
      const fd = new FormData(form);
      const email = (fd.get('email') || '').trim();
      const password = (fd.get('password') || '').trim();

      const submitBtn = form.querySelector('.auth-submit');
      submitBtn.disabled = true;
      const textEl = submitBtn.querySelector('.auth-submit-text');
      const oldText = textEl.textContent;
      textEl.textContent = '处理中...';

      try {
        if (currentMode === 'register') {
          await register({
            email,
            password,
            inviteCode,
            fingerprint: generateFingerprint(),
          });
          // 清除邀请码缓存
          sessionStorage.removeItem('quiz_invite_code');
          inviteCode = null;
          close();
          window.dispatchEvent(new CustomEvent('auth-success', { detail: { mode: 'register' } }));
        } else {
          await login({ email, password });
          close();
          window.dispatchEvent(new CustomEvent('auth-success', { detail: { mode: 'login' } }));
        }
      } catch (err) {
        errEl.textContent = err.message || '操作失败，请稍后重试';
        errEl.style.display = 'block';
        submitBtn.disabled = false;
        textEl.textContent = oldText;
      }
    });
  }
}

// ===== 入口 =====

export function initAuthModal() {
  extractInvite();

  // 监听"打开注册/登录弹窗"事件
  window.addEventListener('open-auth-modal', (e) => {
    currentMode = e.detail?.mode === 'register' ? 'register' : 'login';
    render();
  });

  // 兼容旧按钮：data-action="open-auth-register"
  document.addEventListener('click', (e) => {
    const reg = e.target.closest('[data-action="open-auth-register"]');
    if (reg) {
      currentMode = 'register';
      render();
    }
  });

  // 如果 URL 带邀请码，自动弹出注册
  if (inviteCode && !sessionStorage.getItem('quiz_invite_popup_shown')) {
    setTimeout(() => {
      currentMode = 'register';
      render();
      sessionStorage.setItem('quiz_invite_popup_shown', '1');
    }, 800);
  }
}
