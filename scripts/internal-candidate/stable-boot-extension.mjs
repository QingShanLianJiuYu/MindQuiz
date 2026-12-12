import assert from 'node:assert/strict';

export const stableBootExtension = {
  catalogIds: [],
  routes: {},
  sourceFiles: [],
  adaptFiles(files) {
    function replace(path, marker, next) {
      const source = files.get(path)?.toString('utf8');
      assert.equal(source?.split(marker).length, 2, `Unexpected stable startup marker in ${path}`);
      files.set(path, Buffer.from(source.replace(marker, () => next)));
    }

    // Keep the loading panel painted until every catalog dependency is ready.
    // Group the cards and remove the panel in the same task as the initial mount.
    const boot = 'js/candidate-boot.js';
    replace(boot, "    const { mountCandidate } = await import('./candidate-entry.js');", `    const [{ mountCandidate }, { mountCatalogDiscovery, mountDirectoryImages }] = await Promise.all([
      import('./candidate-entry.js'),
      import('./productCatalogDiscovery.js'),
    ]);`);
    replace(boot, "    const { mountCatalogDiscovery, mountDirectoryImages } = await import('./productCatalogDiscovery.js');\n", '');

    // Choose high-priority covers using the final viewport, after anchor restoration.
    replace(boot, '    mountDirectoryImages();\n', '');
    const restored = "        returnLink.scrollIntoView({ block: 'nearest' });\n      }\n    }";
    replace(boot, restored, restored + '\n    mountDirectoryImages();');

    const discovery = 'js/productCatalogDiscovery.js';
    // The compact single-column catalog puts the next topic nearer the fold.
    replace(discovery, "rootMargin: '160px 0px'",
      "rootMargin: matchMedia('(max-width: 550px)').matches ? '128px 0px' : '160px 0px'");

    // Native fragment navigation can already have moved Tab focus into this topic.
    const focusTopic = '    if (!heading) return;\n    heading.focus({ preventScroll: true });';
    replace(discovery, focusTopic, `    if (!heading) return;
    const focused = document.activeElement;
    if (focused !== heading && heading.parentElement.contains(focused)) return;
    heading.focus({ preventScroll: true });`);

    const modal = 'js/quizModal.js';
    const originalOpen = `  function open() {
    clearTimeout(closeTimer);
    if (panel.classList.contains('hidden') || panel.classList.contains('modal-leave')) {
      if (!panel.contains(document.activeElement)) returnFocus = document.activeElement;
    }`;
    replace(modal, originalOpen, `  function open(historyTestId = null) {
    clearTimeout(closeTimer);
    const closing = panel.classList.contains('modal-leave');
    if (panel.classList.contains('hidden') || closing) {
      const keepOpener = closing && historyTestId && returnFocus?.isConnected &&
        returnFocus.dataset?.testId === historyTestId;
      if (!keepOpener && !panel.contains(document.activeElement)) returnFocus = document.activeElement;
    }`);
    const openIntro = `      if (updateRoute) product.routes.pushIntro(testId);
  openModal();`;
    replace('js/candidate-entry.js', openIntro, `      if (updateRoute) product.routes.pushIntro(testId);
  openModal(updateRoute ? null : testId);`);
    replace(modal, `        if (bottom <= 0 || top >= panel.ownerDocument.documentElement.clientHeight) {
          trigger.scrollIntoView({ block: 'nearest', behavior: 'instant' });`,
      `        if (top < 0 || bottom > panel.ownerDocument.documentElement.clientHeight) {
          trigger.scrollIntoView({ block: 'center', behavior: 'instant' });`);

    // Contain the loading panel's top margin so the body stays at y=0.
    const styles = 'css/candidate-shell.css';
    files.set(styles, Buffer.concat([files.get(styles), Buffer.from(
      '\nbody:not(.mq-product) { display: flow-root; }\n',
    )]));
  },
};
