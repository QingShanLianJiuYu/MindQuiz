const catalogPath = '/candidate/';

export function createCandidateRoutes(introPath) {
  let returningToCatalog = false;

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

  function mount({ openIntro, showMissing, showCatalog, research }) {
    function followRoute() {
      returningToCatalog = false;
      const path = location.pathname;
      if (path === research?.path) {
        openIntro(research.testId, false);
        return;
      }
      const id = path.startsWith(introPath) ? path.slice(introPath.length) : '';
      if (id) {
        if (!openIntro(id, false)) showMissing();
      } else {
        showCatalog();
      }
    }

    window.addEventListener('popstate', followRoute);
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
    history.pushState(state, '', path);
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

  return { mount, pushIntro, returnToCatalog };
}
