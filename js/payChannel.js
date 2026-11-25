/**
 * 支付渠道切换公共模块（微信 / 支付宝双码）
 *
 * 职责：
 * 1. 提供统一的 Tab + 收款码 UI 组件（在 recharge.html 和 paywall 弹窗复用）
 * 2. 用 localStorage 记住用户上次选择的支付渠道
 * 3. 图片加载失败时自动回落到 alipay 并显示降级提示（不 crash）
 *
 * 公共能力：
 *   renderPayChannelTabs(container, options)   渲染 Tab + QR 到指定容器
 *   getCurrentPayChannel()                     读取当前生效渠道（默认 wechat）
 *   setPayChannel(ch)                          写入偏好到 localStorage
 */

const STORAGE_KEY = 'pay_channel_preference';
const DEFAULT_CHANNEL = 'wechat';
const VALID_CHANNELS = ['wechat', 'alipay'];

// 渠道 → 图片/品牌配置
const CHANNEL_CONFIG = {
  wechat: {
    label: '微信支付',
    icon: 'fab fa-weixin',
    color: '#07c160',
    qr: 'assets/wechat_pay.jpg',
    appName: '微信',
  },
  alipay: {
    label: '支付宝',
    icon: 'fab fa-alipay',
    color: '#1677ff',
    qr: 'assets/pay.jpg',
    appName: '支付宝',
  },
};

/**
 * 读取当前偏好（无偏好或非法时返回默认值 wechat）
 * @returns {'wechat' | 'alipay'}
 */
export function getCurrentPayChannel() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (VALID_CHANNELS.includes(v)) return v;
  } catch {
    /* localStorage 可能在无痕模式等情况下不可用 */
  }
  return DEFAULT_CHANNEL;
}

/**
 * 写入偏好
 * @param {'wechat' | 'alipay'} ch
 */
export function setPayChannel(ch) {
  if (!VALID_CHANNELS.includes(ch)) return;
  try {
    localStorage.setItem(STORAGE_KEY, ch);
  } catch {
    /* 忽略存储失败 */
  }
}

/**
 * 渲染支付渠道 Tab + QR + 金额提示到容器
 *
 * @param {HTMLElement} container 已经存在的 DOM 容器（会清空其 innerHTML）
 * @param {Object} options
 * @param {number|string} [options.amount] 当前订单金额，用于在底部提示栏展示
 * @param {'wechat'|'alipay'} [options.initial] 初始选中渠道，缺省时读取 localStorage
 * @param {(channel: 'wechat'|'alipay') => void} [options.onChange] 切换后的回调
 * @returns {{getChannel: () => string, destroy: () => void}}
 */
export function renderPayChannelTabs(container, options = {}) {
  if (!container) {
    return { getChannel: getCurrentPayChannel, destroy: () => {} };
  }
  const initial = VALID_CHANNELS.includes(options.initial)
    ? options.initial
    : getCurrentPayChannel();
  const amount = options.amount != null ? String(options.amount) : '';

  container.innerHTML = `
    <div class="pay-channel-tabs" role="tablist">
      ${VALID_CHANNELS.map((ch) => {
        const c = CHANNEL_CONFIG[ch];
        return `
          <button
            type="button"
            class="pay-channel-tab ${ch === initial ? 'active' : ''}"
            data-channel="${ch}"
            role="tab"
            aria-selected="${ch === initial ? 'true' : 'false'}"
          >
            <i class="${c.icon}"></i><span>${c.label}</span>
          </button>
        `;
      }).join('')}
    </div>
    <div class="pay-qr-wrapper">
      <img class="pay-qr-img" alt="收款码" data-qr-img src="" />
      <div class="pay-qr-hint" data-qr-hint></div>
    </div>
  `;

  const tabEls = container.querySelectorAll('.pay-channel-tab');
  const imgEl = container.querySelector('[data-qr-img]');
  const hintEl = container.querySelector('[data-qr-hint]');
  const wrapperEl = container.querySelector('.pay-qr-wrapper');

  let currentChannel = initial;
  // 记录是否已经在"微信失败→alipay"这条链路上回落过，防止死循环
  let fallbackTriggered = false;

  function updateHint() {
    const cfg = CHANNEL_CONFIG[currentChannel];
    const amountStr = amount
      ? `<span class="amount-highlight">¥${amount}</span>`
      : '';
    hintEl.innerHTML = amount
      ? `请使用 <strong>${cfg.appName}</strong> 扫码付款，金额：${amountStr}`
      : `请使用 <strong>${cfg.appName}</strong> 扫码付款`;
  }

  function loadQr(ch) {
    const cfg = CHANNEL_CONFIG[ch];
    // 重置图片为"未加载"状态
    imgEl.classList.remove('loaded');
    imgEl.style.display = '';
    // 移除旧的 fallback 占位
    const oldFb = wrapperEl.querySelector('.pay-qr-fallback');
    if (oldFb) oldFb.remove();

    imgEl.onload = () => {
      imgEl.classList.add('loaded');
    };
    imgEl.onerror = () => {
      // 显示降级占位
      imgEl.style.display = 'none';
      const fb = document.createElement('div');
      fb.className = 'pay-qr-fallback';
      fb.innerHTML = `
        <div>
          <i class="fas fa-exclamation-triangle" style="color:#f59e0b;"></i><br>
          收款码加载失败<br>
          请刷新或联系客服
        </div>
      `;
      wrapperEl.insertBefore(fb, hintEl);

      // 如果是微信失败且尚未回落，自动切到支付宝
      if (ch === 'wechat' && !fallbackTriggered) {
        fallbackTriggered = true;
        setTimeout(() => selectChannel('alipay', /* silent */ true), 300);
      }
    };
    imgEl.src = cfg.qr;
  }

  function selectChannel(ch, silent = false) {
    if (!VALID_CHANNELS.includes(ch)) return;
    currentChannel = ch;
    tabEls.forEach((el) => {
      const active = el.dataset.channel === ch;
      el.classList.toggle('active', active);
      el.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (!silent) setPayChannel(ch);
    loadQr(ch);
    updateHint();
    if (!silent && typeof options.onChange === 'function') {
      try { options.onChange(ch); } catch { /* 忽略回调异常 */ }
    }
  }

  // 绑定点击
  const handlers = [];
  tabEls.forEach((el) => {
    const handler = (e) => {
      e.preventDefault();
      // 切换前重置 fallback 标记，让用户手动切回微信时重新尝试
      if (el.dataset.channel === 'wechat') fallbackTriggered = false;
      selectChannel(el.dataset.channel);
    };
    el.addEventListener('click', handler);
    handlers.push([el, handler]);
  });

  // 首次渲染
  updateHint();
  loadQr(currentChannel);

  return {
    getChannel: () => currentChannel,
    destroy: () => {
      handlers.forEach(([el, h]) => el.removeEventListener('click', h));
      container.innerHTML = '';
    },
  };
}
