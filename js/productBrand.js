/** Candidate identity shared by the navigation and the PNG renderer. */
export const candidateBrand = Object.freeze({
  name: 'MindQuiz',
  zhName: '心测',
  size: 32,
  path: 'M4 6C8.8 6 12.7 7.6 15 10.4V25.5C12.1 22.6 8.8 21.2 4 21.1Z M18 11.5C20.4 7.7 24 5.5 28 5V15.5C23.6 16.3 20.4 18.8 18 22.5Z M25 22.3L28.9 26.2 25 30.1 21.1 26.2Z',
  ink: '#1b2934',
  paper: '#f7f2e8',
});

const brandStyles = new URL('../css/product-brand.css', import.meta.url).href;
const brandIcon = new URL('../assets/p02-r03/brand-favicon.svg', import.meta.url).href;

export function candidateWordmark() {
  const { name, zhName, size, path } = candidateBrand;
  return `<svg class="mq-brand-sign" viewBox="0 0 ${size} ${size}" width="28" height="28" aria-hidden="true" focusable="false"><path fill="currentColor" d="${path}"/></svg><strong class="mq-brand-en" lang="en">${name}</strong> <small class="mq-brand-zh" lang="zh-CN">${zhName}</small>`;
}

/** Called only once the existing application has authorized candidate mode. */
export function installCandidateBrand(doc) {
  if (!doc.head.querySelector('link[data-mq-product-brand]')) {
    const styles = doc.createElement('link');
    styles.rel = 'stylesheet';
    styles.href = brandStyles;
    styles.dataset.mqProductBrand = '';
    doc.head.append(styles);
  }

  let icon = doc.head.querySelector('link[rel="icon"]');
  if (!icon) {
    icon = doc.createElement('link');
    icon.rel = 'icon';
    doc.head.append(icon);
  }
  icon.type = 'image/svg+xml';
  icon.href = brandIcon;
}
