import assert from 'node:assert/strict';

function replace(files, name, marker, value) {
  const source = files.get(name).toString('utf8');
  assert.equal(source.split(marker).length, 2, `Unexpected catalog marker in ${name}`);
  files.set(name, Buffer.from(source.replace(marker, () => value)));
}

const css = `
.mq-product .mq-catalog-topics { display: flex; flex-wrap: wrap; gap: 6px 14px; margin: 0 0 20px; border-block: 1px solid var(--mq-line); }
.mq-product .mq-catalog-topics a { display: inline-flex; align-items: center; min-height: 44px; padding-inline: 4px; color: var(--mq-accent); text-underline-offset: 4px; }
.mq-product .mq-catalog-topic + .mq-catalog-topic { margin-top: clamp(24px, 4vw, 42px); }
.mq-product .mq-catalog-topic h3 { margin: 0 0 10px; font-size: 1.18rem; scroll-margin-block-start: 12px; }
.mq-product .mq-catalog-topic h3:focus { outline: 2px solid var(--mq-accent); outline-offset: 3px; }
`;

export const catalogDiscoveryExtension = {
  catalogIds: [],
  routes: {},
  sourceFiles: ['js/productCatalogDiscovery.js'],
  adaptFiles(files) {
    const insertion = "document.getElementById('test-cards-grid').append(links.content);";
    replace(files, 'js/candidate-boot.js', insertion, `${insertion}
    const { mountCatalogDiscovery } = await import('./productCatalogDiscovery.js');
    mountCatalogDiscovery();`);

    const related = 'const related = relatedTests.filter(item => item.id !== test.id);';
    const view = 'js/productView.js';
    replace(files, view, related, 'const related = selectCatalogRelated(test.id, relatedTests);');
    files.set(view, Buffer.concat([Buffer.from("import { selectCatalogRelated } from './productCatalogDiscovery.js';\n"), files.get(view)]));

    const styles = 'css/candidate-shell.css';
    files.set(styles, Buffer.concat([files.get(styles), Buffer.from(css)]));
  },
};
