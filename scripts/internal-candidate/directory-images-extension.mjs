import assert from 'node:assert/strict';

function replace(files, path, marker, replacement) {
  const source = files.get(path)?.toString('utf8');
  assert.equal(source?.split(marker).length, 2, `Unexpected directory image marker in ${path}`);
  files.set(path, Buffer.from(source.replace(marker, () => replacement)));
}

const directoryImages = `
import { whenCatalogVisible } from './productRoutes.js';

export function mountDirectoryImages() {
  whenCatalogVisible(loadDirectoryImages);
}

function loadDirectoryImages() {
  const images = document.querySelectorAll('#test-cards-grid img[data-catalog-src]');
  const load = (image, visible = false) => {
    if (visible) image.setAttribute('fetchpriority', 'high');
    image.src = image.dataset.catalogSrc;
    delete image.dataset.catalogSrc;
  };
  const observer = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        load(target);
      }
    }, { rootMargin: '160px 0px' })
    : null;
  const viewportHeight = document.documentElement.clientHeight;
  for (const image of images) {
    const { top, bottom } = image.getBoundingClientRect();
    if (bottom > 0 && top < viewportHeight) load(image, true);
    else if (observer) observer.observe(image);
    else load(image);
  }
}
`;

function adaptFiles(files, catalogPages) {
  const view = 'js/productView.js';
  // Discovery groups the cards after mount, then selects visible covers by priority.
  replace(files, view, "import { whenCatalogVisible } from './productRoutes.js';\n", '');
  replace(files, view, `  whenCatalogVisible(() => {
    for (const image of container.querySelectorAll('img[data-catalog-src]')) {
      image.src = image.dataset.catalogSrc;
      delete image.dataset.catalogSrc;
      artworkFallback(image.closest('.mq-test'));
    }
  });`, '  artworkFallback(container);');
  replace(files, view, 'if (image.complete && !image.naturalWidth) removeFailedImage();',
    "if (image.hasAttribute('src') && image.complete && !image.naturalWidth) removeFailedImage();");

  const art = '<span class="mq-card-art" aria-hidden="true"><img class="mq-cover" src=';
  for (const path of catalogPages) {
    const page = files.get(path)?.toString('utf8');
    assert.ok(page?.includes(art), `Missing practice cover marker in ${path}`);
    files.set(path, Buffer.from(page.replaceAll(art, art.replace(' src=', ' data-catalog-src='))));
  }

  const boot = 'js/candidate-boot.js';
  replace(files, boot, 'const { mountCatalogDiscovery }', 'const { mountCatalogDiscovery, mountDirectoryImages }');
  replace(files, boot, 'mountCatalogDiscovery();', 'mountCatalogDiscovery();\n    mountDirectoryImages();');
  const catalog = 'js/productCatalogDiscovery.js';
  files.set(catalog, Buffer.concat([files.get(catalog), Buffer.from(directoryImages)]));
}

export const directoryImagesExtension = {
  catalogIds: [],
  routes: {},
  sourceFiles: [],
  adaptFiles,
};
