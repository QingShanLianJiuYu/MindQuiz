import assert from 'node:assert/strict';

export const stableBootExtension = {
  catalogIds: [],
  routes: {},
  sourceFiles: [],
  adaptFiles(files) {
    const path = 'js/candidate-boot.js';
    let source = files.get(path)?.toString('utf8');

    function replace(marker, next) {
      assert.equal(source?.split(marker).length, 2, `Unexpected stable startup marker in ${path}`);
      source = source.replace(marker, () => next);
    }

    // Keep the loading panel painted until every catalog dependency is ready.
    // Group the cards and remove the panel in the same task as the initial mount.
    replace("    const { mountCandidate } = await import('./candidate-entry.js');", `    const [{ mountCandidate }, { mountCatalogDiscovery, mountDirectoryImages }] = await Promise.all([
      import('./candidate-entry.js'),
      import('./productCatalogDiscovery.js'),
    ]);`);
    replace("    const { mountCatalogDiscovery, mountDirectoryImages } = await import('./productCatalogDiscovery.js');\n", '');

    // Choose high-priority covers using the final viewport, after anchor restoration.
    replace('    mountDirectoryImages();\n', '');
    const restored = "        returnLink.scrollIntoView({ block: 'nearest' });\n      }\n    }";
    replace(restored, restored + '\n    mountDirectoryImages();');

    files.set(path, Buffer.from(source));

    // Contain the loading panel's top margin so the body stays at y=0.
    const styles = 'css/candidate-shell.css';
    files.set(styles, Buffer.concat([files.get(styles), Buffer.from(
      '\nbody:not(.mq-product) { display: flow-root; }\n',
    )]));
  },
};
