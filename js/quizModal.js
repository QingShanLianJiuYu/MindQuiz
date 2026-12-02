/** The shared quiz panel's focus, animation and visibility state. */
export function createQuizModal(panel, content) {
  let closeTimer;
  let revision = 0;
  let returnFocus;

  function focusHeading() {
    const heading = content.querySelector('[data-quiz-heading]') ?? content.querySelector('h1, h2, h3');
    content.scrollTop = 0;
    if (heading) {
      heading.id = 'test-modal-title';
      heading.tabIndex = -1;
      panel.setAttribute('aria-labelledby', heading.id);
      heading.focus({ preventScroll: true });
    } else {
      panel.removeAttribute('aria-labelledby');
      panel.focus({ preventScroll: true });
    }
  }

  function open() {
    clearTimeout(closeTimer);
    if (panel.classList.contains('hidden') || panel.classList.contains('modal-leave')) {
      if (!panel.contains(document.activeElement)) returnFocus = document.activeElement;
    }
    const view = ++revision;
    panel.classList.remove('hidden', 'modal-active', 'modal-leave');
    panel.classList.add('modal-enter');
    document.body.style.overflow = 'hidden';
    focusHeading();

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (view !== revision) return;
        panel.classList.remove('modal-enter');
        panel.classList.add('modal-active');
      });
    });
  }

  function close(prepare, focusFallback) {
    const view = ++revision;
    prepare?.();
    panel.classList.remove('modal-active', 'modal-enter');
    panel.classList.add('modal-leave');

    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      if (view !== revision) return;
      panel.classList.add('hidden');
      panel.classList.remove('modal-leave');
      document.body.style.overflow = '';
      content.replaceChildren();
      const trigger = returnFocus?.isConnected
        ? returnFocus : panel.ownerDocument.getElementById(returnFocus?.id || '');
      trigger?.focus({ preventScroll: true });
      if (panel.ownerDocument.activeElement === panel.ownerDocument.body) focusFallback?.();
      returnFocus = null;
    }, 350);
  }

  function hideImmediately(prepare) {
    clearTimeout(closeTimer);
    prepare?.();
    panel.classList.remove('modal-active', 'modal-enter', 'modal-leave');
    panel.classList.add('hidden');
    content.replaceChildren();
    document.body.style.overflow = '';
    ++revision;
  }

  return { open, close, hideImmediately, focusHeading, get revision() { return revision; } };
}
