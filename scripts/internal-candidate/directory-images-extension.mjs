import assert from 'node:assert/strict';

function replace(files, path, marker, replacement) {
  const source = files.get(path)?.toString('utf8');
  assert.equal(source?.split(marker).length, 2, `Unexpected directory image marker in ${path}`);
  files.set(path, Buffer.from(source.replace(marker, () => replacement)));
}

const directoryImages = `
export function mountDirectoryImages() {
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
  replace(files, view, "function cover(url, className, alt = '')",
    "function cover(url, className, alt = '', sourceAttribute = 'src')");
  replace(files, view, 'src="${text(url)}" alt="${text(alt)}"', '${sourceAttribute}="${text(url)}" alt="${text(alt)}"');
  replace(files, view, `<span class="mq-card-art" aria-hidden="true">\${cover(topic.cover, 'mq-cover')}</span>`,
    `<span class="mq-card-art" aria-hidden="true">\${cover(topic.cover, 'mq-cover', '', 'data-catalog-src')}</span>`);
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
