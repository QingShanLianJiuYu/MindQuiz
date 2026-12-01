const boot = document.getElementById('mq-candidate-boot');
const heading = document.getElementById('mq-boot-heading');
const status = document.getElementById('mq-boot-status');
const guarded = location.hostname === '127.0.0.1' &&
  document.querySelector('meta[name="mindquiz-product-candidate"]')?.content === 'isolated-guest-v1';

function activateStylesheet(preload) {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = preload.href;
    // The static loading surface stays paintable while this stylesheet is pending.
    link.media = 'print';
    link.addEventListener('load', () => {
      link.media = 'all';
      resolve();
    }, { once: true });
    link.addEventListener('error', reject, { once: true });
    document.head.append(link);
  });
}

function removeBoot() {
  boot.remove();
  document.body.removeAttribute('data-mq-boot');
}

let lastFocusWasInBoot = false;
function trackFocus(event) {
  lastFocusWasInBoot = boot.contains(event.target);
}
const mounted = new MutationObserver(() => {
  // All candidate modes already apply this class when their visible UI is ready.
  if (!document.body.classList.contains('mq-product')) return;
  mounted.disconnect();
  document.removeEventListener('focusin', trackFocus);
  const needsFocus = boot.contains(document.activeElement) ||
    (lastFocusWasInBoot && document.activeElement === document.body);
  removeBoot();
  if (!needsFocus) return;
  const target = document.querySelector('.mq-hero h1');
  if (target) {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
});
if (guarded) {
  document.addEventListener('focusin', trackFocus);
  mounted.observe(document.body, { attributes: true, attributeFilter: ['class'] });
} else {
  removeBoot();
}

Promise.all([...document.querySelectorAll('[data-mq-boot-style]')].map(activateStylesheet))
  .then(() => import('./main.js'))
  .catch(error => {
    if (!guarded) throw error;
    mounted.disconnect();
    document.removeEventListener('focusin', trackFocus);
    heading.textContent = '候选体验未能加载';
    status.textContent = '可以刷新重试，或确认本地候选服务正在运行。';
    if (!boot.contains(document.activeElement)) heading.focus();
  });
