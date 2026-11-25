/**
 * ✨ 愉悦体验系统 - 为品牌注入灵魂的趣味引擎
 * 
 * 功能清单：
 * 1. 星尘爆发粒子 - 选项选中时绽放
 * 2. 轻量级音效系统 - Web Audio API 合成
 * 3. 彩蛋系统 - Konami Code / Logo连击 / 长按秘密
 * 4. 鼓励话语 - 答题过程中的温暖标语
 * 5. Toast 提示 - 趣味化的全局提示
 * 6. 卡片追光效果 - 鼠标追踪光晕
 * 7. 背景环境粒子 - 页面浮动小光点
 * 8. 匹配度数字滚动 - 结果页数字递增动画
 */

// ===== 1. 星尘爆发粒子 =====

let stardustContainer = null;

function ensureStardustContainer() {
  if (!stardustContainer || !document.body.contains(stardustContainer)) {
    stardustContainer = document.createElement('div');
    stardustContainer.className = 'stardust-container';
    document.body.appendChild(stardustContainer);
  }
  return stardustContainer;
}

/**
 * 在指定位置绽放星尘粒子
 * @param {number} x - 中心X坐标
 * @param {number} y - 中心Y坐标
 * @param {object} opts - 配置项
 */
export function burstStardust(x, y, opts = {}) {
  const container = ensureStardustContainer();
  const count = opts.count || 12;
  const colors = opts.colors || ['#7c3aed', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#fbbf24', '#a78bfa'];
  const spread = opts.spread || 60;

  for (let i = 0; i < count; i++) {
    const particle = document.createElement('div');
    particle.className = 'stardust';
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const distance = spread * (0.5 + Math.random() * 0.5);
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;

    particle.style.cssText = `
      left: ${x}px;
      top: ${y}px;
      background: ${colors[i % colors.length]};
      --dx: ${dx}px;
      --dy: ${dy}px;
      width: ${4 + Math.random() * 4}px;
      height: ${4 + Math.random() * 4}px;
      animation-duration: ${0.5 + Math.random() * 0.4}s;
      animation-delay: ${Math.random() * 0.1}s;
    `;
    container.appendChild(particle);
    setTimeout(() => particle.remove(), 1000);
  }
}

// ===== 2. 轻量级音效系统（Web Audio API） =====

let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      // 浏览器不支持 Web Audio API
      return null;
    }
  }
  return audioCtx;
}

/**
 * 播放一个简短的合成音效
 * @param {string} type - 音效类型: 'click' | 'success' | 'pop' | 'celebrate' | 'whoosh'
 */
export function playSound(type) {
  const ctx = getAudioCtx();
  if (!ctx) return;

  // 确保 AudioContext 已恢复（用户交互后才能播放）
  if (ctx.state === 'suspended') {
    ctx.resume();
  }

  const now = ctx.currentTime;

  switch (type) {
    case 'click': {
      // 轻快的点击音
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.05);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
      break;
    }
    case 'success': {
      // 成功上扬音
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc1.frequency.setValueAtTime(523, now);
      osc1.frequency.setValueAtTime(659, now + 0.1);
      osc1.frequency.setValueAtTime(784, now + 0.2);
      osc2.frequency.setValueAtTime(523, now);
      osc2.frequency.setValueAtTime(659, now + 0.1);
      osc2.type = 'triangle';
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc1.start(now);
      osc1.stop(now + 0.4);
      osc2.start(now);
      osc2.stop(now + 0.3);
      break;
    }
    case 'pop': {
      // 气泡弹出音
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
      break;
    }
    case 'celebrate': {
      // 庆祝音效 - 上行琶音
      [523, 659, 784, 1047].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        gain.gain.setValueAtTime(0.07, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.3);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.3);
      });
      break;
    }
    case 'whoosh': {
      // 划过音效
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.15);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2000, now);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
      break;
    }
  }
}

// ===== 3. 彩蛋系统 =====

const KONAMI = [38, 38, 40, 40, 37, 39, 37, 39, 66, 65]; // 上上下下左右左右BA
let konamiSequence = [];
let logoClickCount = 0;
let logoClickTimer = null;

/**
 * 初始化彩蛋系统
 */
export function initEasterEggs() {
  // Konami Code 彩蛋
  document.addEventListener('keydown', (e) => {
    konamiSequence.push(e.keyCode);
    konamiSequence = konamiSequence.slice(-10);
    if (konamiSequence.join(',') === KONAMI.join(',')) {
      triggerRainbowMode();
      konamiSequence = [];
    }
  });

  // Logo 连击彩蛋
  const navLogo = document.getElementById('nav-logo');
  if (navLogo) {
    navLogo.addEventListener('click', () => {
      logoClickCount++;
      clearTimeout(logoClickTimer);

      // 每次点击让logo图标弹跳
      const logoIcon = navLogo.querySelector('.w-10');
      if (logoIcon) {
        logoIcon.classList.remove('logo-bounce');
        void logoIcon.offsetWidth; // 触发重排
        logoIcon.classList.add('logo-bounce');
      }

      if (logoClickCount >= 7) {
        triggerLogoEasterEgg();
        logoClickCount = 0;
      }

      logoClickTimer = setTimeout(() => {
        logoClickCount = 0;
      }, 2000);
    });
  }
}

function triggerRainbowMode() {
  document.body.classList.add('rainbow-mode');
  showWhimsyToast('🌈 彩虹模式已激活！你找到了隐藏彩蛋！', 4000);
  playSound('celebrate');

  // 全屏星尘爆发
  for (let i = 0; i < 5; i++) {
    setTimeout(() => {
      burstStardust(
        Math.random() * window.innerWidth,
        Math.random() * window.innerHeight,
        { count: 20, spread: 100 }
      );
    }, i * 200);
  }

  setTimeout(() => {
    document.body.classList.remove('rainbow-mode');
  }, 8000);
}

function triggerLogoEasterEgg() {
  playSound('celebrate');
  showWhimsyToast('🎉 连击达人！你发现了 Logo 的秘密！', 3000);

  // 从Logo位置爆发大量粒子
  const logo = document.getElementById('nav-logo');
  if (logo) {
    const rect = logo.getBoundingClientRect();
    burstStardust(rect.left + rect.width / 2, rect.top + rect.height / 2, {
      count: 30,
      spread: 120,
      colors: ['#7c3aed', '#ec4899', '#fbbf24', '#10b981', '#3b82f6', '#ef4444']
    });
  }
}

// ===== 4. 鼓励话语系统 =====

const encouragements = [
  { threshold: 0.25, messages: ['👏 不错的开始！', '🌟 继续保持！', '💪 你很有想法！'] },
  { threshold: 0.5, messages: ['🔥 已经过半啦！', '✨ 进展很顺利！', '🎯 直觉很准！'] },
  { threshold: 0.75, messages: ['🚀 快到终点了！', '💎 答案即将揭晓！', '🌈 胜利在望！'] },
  { threshold: 1.0, messages: ['🎉 最后一题！', '⭐ 即将揭晓结果！', '🏆 马上就好！'] }
];

/**
 * 获取鼓励话语（基于答题进度）
 * @param {number} progress - 进度 0-1
 * @returns {string|null}
 */
export function getEncouragement(progress) {
  for (const tier of encouragements) {
    if (progress <= tier.threshold) {
      return tier.messages[Math.floor(Math.random() * tier.messages.length)];
    }
  }
  return null;
}

// ===== 5. Toast 趣味提示 =====

let activeToast = null;

/**
 * 显示一条趣味化的 Toast 提示
 * @param {string} message - 消息内容
 * @param {number} duration - 显示时长(ms)
 */
export function showWhimsyToast(message, duration = 2500) {
  // 清除已有 toast
  if (activeToast) {
    activeToast.remove();
    activeToast = null;
  }

  const toast = document.createElement('div');
  toast.className = 'whimsy-toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  activeToast = toast;

  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => {
      if (toast.parentNode) toast.remove();
      if (activeToast === toast) activeToast = null;
    }, 300);
  }, duration);
}

// ===== 6. 卡片追光效果 =====

/**
 * 初始化卡片鼠标追光效果
 */
export function initCardGlow() {
  const grid = document.getElementById('test-cards-grid');
  if (!grid) return;

  grid.addEventListener('mousemove', (e) => {
    const card = e.target.closest('.test-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    card.style.setProperty('--mouse-x', x + '%');
    card.style.setProperty('--mouse-y', y + '%');
  });
}

// ===== 7. 背景环境粒子 =====

/**
 * 初始化背景浮动粒子（轻量级装饰）
 */
export function initAmbientParticles() {
  const count = 8;
  const colors = ['rgba(139,92,246,0.12)', 'rgba(236,72,153,0.10)', 'rgba(245,158,11,0.08)'];

  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'ambient-particle';
    const size = 3 + Math.random() * 5;
    p.style.cssText = `
      left: ${Math.random() * 100}%;
      top: ${70 + Math.random() * 30}%;
      width: ${size}px;
      height: ${size}px;
      background: ${colors[i % colors.length]};
      --dx: ${(Math.random() - 0.5) * 200}px;
      --dy: ${-300 - Math.random() * 300}px;
      --duration: ${12 + Math.random() * 15}s;
      animation-delay: ${Math.random() * 10}s;
    `;
    document.body.appendChild(p);
  }
}

// ===== 8. 匹配度数字滚动动画 =====

/**
 * 带弹性效果的匹配度数字滚动
 * @param {HTMLElement} element - 数字元素
 * @param {number} target - 目标值
 * @param {number} duration - 持续时间(ms)
 */
export function animateMatchPercent(element, target, duration = 1500) {
  const ring = element.closest('.match-ring');
  if (ring) {
    ring.classList.add('counting');
    ring.style.setProperty('--percent', '0');
  }

  const startTime = performance.now();

  function easeOutElastic(t) {
    if (t === 0 || t === 1) return t;
    return Math.pow(2, -10 * t) * Math.sin((t - 0.1) * 5 * Math.PI) + 1;
  }

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeOutElastic(progress);
    const currentValue = Math.round(eased * target);

    element.textContent = currentValue + '%';

    if (ring) {
      ring.style.setProperty('--percent', currentValue);
    }

    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      if (ring) ring.classList.remove('counting');
    }
  }

  requestAnimationFrame(update);
}

// ===== 9. 答题连击系统 =====

let comboCount = 0;
let comboTimer = null;

/**
 * 触发答题连击（快速连续答题时触发）
 */
export function triggerCombo() {
  comboCount++;
  clearTimeout(comboTimer);

  if (comboCount >= 3) {
    showComboCounter(comboCount);
    if (comboCount === 3) {
      playSound('pop');
    } else if (comboCount === 5) {
      playSound('success');
      showWhimsyToast('🔥 连击 x5！你的直觉太强了！');
    } else if (comboCount >= 8) {
      playSound('celebrate');
    }
  }

  comboTimer = setTimeout(() => {
    comboCount = 0;
  }, 3000);
}

function showComboCounter(count) {
  const el = document.createElement('div');
  el.className = 'combo-counter';
  el.textContent = `x${count}`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 700);
}

/**
 * 重置连击计数
 */
export function resetCombo() {
  comboCount = 0;
  clearTimeout(comboTimer);
}

// ===== 10. 初始化所有愉悦体验 =====

/**
 * 一键初始化所有趣味系统
 */
export function initWhimsy() {
  initEasterEggs();
  initCardGlow();
  initAmbientParticles();

  // 为音效系统预热（需要用户交互后才能工作）
  const warmUp = () => {
    getAudioCtx();
    document.removeEventListener('click', warmUp);
    document.removeEventListener('keydown', warmUp);
  };
  document.addEventListener('click', warmUp, { once: true });
  document.addEventListener('keydown', warmUp, { once: true });
}
