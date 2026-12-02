const boot = document.getElementById('mq-candidate-boot');

function activateStyle(source) {
  return new Promise((resolve, reject) => {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = source.getAttribute('href');
    style.media = 'print';
    if (source.hasAttribute('data-candidate-brand')) style.dataset.mqProductBrand = '';
    style.addEventListener('load', () => {
      style.media = 'all';
      resolve();
    }, { once: true });
    style.addEventListener('error', reject, { once: true });
    document.head.append(style);
  });
}

function normalizeStaticPath() {
  // Directory indexes on ordinary static hosts add a trailing slash. The shared
  // candidate router and copied test links use the original slash-free test URLs.
  const path = location.pathname.replace(/\/index\.html$/, '/');
  const canonical = path.startsWith('/candidate/tests/') && path.endsWith('/') ? path.slice(0, -1) : path;
  if (canonical !== location.pathname) {
    history.replaceState(history.state, '', canonical + location.search + location.hash);
  }
}

function findInitialSection() {
  if (location.pathname !== '/' && location.pathname !== '/candidate/') return null;
  const id = location.hash.slice(1);
  return ['tests-section', 'history-section', 'candidate-privacy'].includes(id) ? document.getElementById(id) : null;
}

try {
  if (!document.querySelector('link[data-candidate-shell]')?.sheet) throw new Error('Candidate shell styles unavailable.');
  // WebKit can retain a failed speculative stylesheet preload across reloads.
  const styles = document.getElementById('mq-candidate-styles').content.querySelectorAll('link');
  await Promise.all(Array.from(styles, activateStyle));
  normalizeStaticPath();
  const { mountCandidate } = await import('./candidate-entry.js');
  mountCandidate();
  const restoreFocus = boot.contains(document.activeElement);
  boot.remove();
  const initialSection = findInitialSection();
  if (restoreFocus && document.getElementById('test-modal').classList.contains('hidden')) {
    const heading = initialSection?.querySelector('h2') ?? document.querySelector('.mq-hero h1');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
  if (!scrollY) initialSection?.scrollIntoView();
} catch {
  const heading = document.getElementById('mq-boot-heading');
  heading.textContent = '候选体验未能加载';
  document.getElementById('mq-boot-status').textContent = '请刷新当前页面重试。';
  document.body.style.overflow = '';
  document.body.replaceChildren(boot);
  heading.focus();
}
