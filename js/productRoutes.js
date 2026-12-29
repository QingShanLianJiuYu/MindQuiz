const catalogPath = '/candidate/';

// The initial route opens its modal synchronously after the cards are built.
// A brief exit transition can still be cancelled by Forward or another intro.
export function whenCatalogVisible(load) {
  queueMicrotask(() => {
    const modal = document.getElementById('test-modal');
    if (!modal || modal.classList.contains('hidden')) return load();
    const observer = new MutationObserver(() => {
      if (!modal.classList.contains('hidden')) return;
      observer.disconnect();
      load();
    });
    observer.observe(modal, { attributes: true, attributeFilter: ['class'] });
  });
}

export function candidateDetailPath(testId) {
  return `${catalogPath}tests/${encodeURIComponent(testId)}/`;
}

export function normalizeCandidatePublicOrigin(value) {
  if (value == null || value === '') return null;
  const hostnamePattern = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/i;
  const match = typeof value === 'string' && /^https:\/\/([a-z0-9.-]+)\/?$/i.exec(value);
  if (!match || match[0] !== value || match[1].length > 253 || !hostnamePattern.test(match[1]) ||
      /\.(?:localhost|local|localdomain|internal|lan|home|corp|arpa)$/i.test(match[1])) {
    throw new TypeError('The public candidate origin must be a bare HTTPS domain without a port.');
  }
  return `https://${match[1].toLowerCase()}`;
}

export function createCandidateRoutes(introPath) {
  let returningToCatalog = false;
  // One visit to a related introduction, in this document only. Never put a
  // report, an attempt, or a result identifier in history.state or the URL.
  let preview = null;
  let share = null;
  let parentRoute = null;

  // Only this document can restore the report. When we know the
  // immediate parent, reuse the existing route: traversing a second
  // same-document entry can crash Linux WebKit 26 on the next reload.
  function previewShare(testId, restore) {
    if (share || returningToCatalog || location.pathname !== introPath + testId) return;
    const distance = catalogDistance();
    if (parentRoute?.child === location.href || distance === 1) {
      share = { href: location.href, restore, testId, parent: parentRoute?.child === location.href ? parentRoute.href : null };
      return;
    }
    const state = distance === null ? null : {
      mindquizCandidateRoute: { path: location.pathname, distance: distance + 1 },
    };
    try {
      history.pushState(state, '', location.href);
      share = { href: location.href, restore, returning: false };
    } catch {
      // The on-page return button still works if the browser denies pushState.
    }
  }

  function returnFromShare() {
    if (!share || location.href !== share.href) return false;
    if (share.testId) {
      // The on-page Back button and Escape need no history traversal.
      share = null;
      return false;
    }
    if (!share.returning) {
      share.returning = true;
      history.back();
    }
    return true;
  }

  function endPreview() {
    share = null;
    preview?.control?.remove();
    preview = null;
  }

  function previewIntro(attempt, target) {
    endPreview();
    if (returningToCatalog || attempt?.screen !== 'report' || attempt.phase !== 'complete' ||
        !attempt.report || target === attempt.test.id || location.pathname !== introPath + attempt.test.id) return;
    preview = { target, report: attempt.report, saved: Boolean(attempt.saved) };
  }

  function attachReturn(testId, render) {
    if (!preview) return;
    if (preview.target !== testId) return endPreview();
    preview.control = render(() => {
      if (preview?.target === testId && location.pathname === introPath + testId) history.back();
    });
  }

  function catalogDistance() {
    const path = location.pathname;
    if (path === catalogPath || path === '/') return 0;
    const marker = history.state?.mindquizCandidateRoute;
    if (marker?.path === path && !location.search && !location.hash &&
        Number.isSafeInteger(marker.distance) && marker.distance > 0 && marker.distance < history.length) {
      return marker.distance;
    }
    return null;
  }

  function mount({ openIntro, showMissing, showCatalog, beforeNavigation, research }) {
    function followRoute() {
      returningToCatalog = false;
      const card = share;
      const previous = preview;
      endPreview();
      beforeNavigation?.();
      // A native Back dismissed the card. Consume that action once, only
      // when returning to the app route that opened this introduction.
      parentRoute = null;
      if (card?.testId && (card.parent ? location.href === card.parent : catalogDistance() === 0)) {
        try {
          pushIntro(card.testId);
        } catch {
          // Fall through to the actual route if pushState is denied.
        }
      }
      if (card?.href === location.href && card.restore()) return;
      const path = location.pathname;
      if (path === research?.path) {
        openIntro(research.testId, false);
        return;
      }
      const id = path.startsWith(introPath) ? path.slice(introPath.length) : '';
      if (id) {
        const resume = previous?.report.testId === id ? previous : null;
        if (!openIntro(id, false, '', resume)) showMissing();
      } else {
        showCatalog();
      }
    }

    window.addEventListener('popstate', followRoute);
    window.addEventListener('pagehide', endPreview);
    if (research) {
      window.addEventListener('pagehide', research.onHide);
      window.addEventListener('pageshow', event => {
        if (event.persisted && location.pathname === research.path) followRoute();
      });
    }
    followRoute();
  }

  function pushIntro(testId) {
    const path = introPath + testId;
    if (returningToCatalog || location.pathname === path) return;
    const distance = catalogDistance();
    // App-created details can return to the actual catalog entry that preceded them.
    const state = distance === null ? null : { mindquizCandidateRoute: { path, distance: distance + 1 } };
    const href = location.href;
    history.pushState(state, '', path);
    parentRoute = { href, child: location.href };
  }

  function returnToCatalog() {
    if (returningToCatalog || location.pathname === catalogPath) return false;
    const distance = catalogDistance();
    if (distance > 0) {
      returningToCatalog = true;
      history.go(-distance);
    } else {
      history.replaceState(null, '', catalogPath);
    }
    return true;
  }

  return { mount, previewShare, returnFromShare, pushIntro, returnToCatalog, previewIntro, attachReturn, endPreview };
}
