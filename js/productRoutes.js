const catalogPath = '/candidate/';

export function createCandidateRoutes(introPath) {
  function mount({ openIntro, showMissing, showCatalog, research }) {
    function followRoute() {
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
    if (location.pathname !== path) history.pushState(null, '', path);
  }

  function replaceWithCatalog() {
    if (location.pathname === catalogPath) return false;
    history.replaceState(null, '', catalogPath);
    return true;
  }

  return { mount, pushIntro, replaceWithCatalog };
}
