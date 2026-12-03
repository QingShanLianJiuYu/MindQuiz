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
.mq-product .mq-catalog-topic .mq-test { -webkit-tap-highlight-color: transparent; }
.mq-product .mq-catalog-topic .mq-test:active { border-color: var(--mq-accent); background: var(--mq-wash); }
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

    const memoryFooter = '    </section>\n    <footer class="mq-memory-footer">';
    replace(files, 'js/productMemoryView.js', memoryFooter, `      <p>刚才记的是数字顺序。还可以练习说出一段说明的结论和适用条件。</p>
      <div class="mq-actions"><a class="mq-button" href="/candidate/research/study-recall-practice/">试试用自己的话复述</a></div>
${memoryFooter}`);

    const focusRestore = '      trigger?.focus({ preventScroll: true });';
    replace(files, 'js/quizModal.js', focusRestore, `${focusRestore}
      // Native history can restore the topic anchor instead of the originating card.
      if (panel.ownerDocument.defaultView.location.hash.startsWith('#mq-topic-') &&
          trigger?.matches('.mq-catalog-topic .mq-test[data-test-id]')) {
        const { top, bottom } = trigger.getBoundingClientRect();
        if (bottom <= 0 || top >= panel.ownerDocument.documentElement.clientHeight) {
          trigger.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        }
      }`);

    const styles = 'css/candidate-shell.css';
    files.set(styles, Buffer.concat([files.get(styles), Buffer.from(css)]));
  },
};

export const v31CatalogExtension = {
  catalogIds: [],
  routes: {},
  sourceFiles: [],
  adaptFiles(files) {
    const catalog = 'js/productCatalogDiscovery.js';
    const people = "tests: ['communication-style', 'meeting-role', 'relationship-plans', 'twilight-station-story']";
    const learning = "tests: ['logic-challenge', 'sequence-memory', 'study-recall-practice']";
    replace(files, catalog, people, people.replace(']', ", 'tide-letter-story']"));
    replace(files, catalog, learning, learning.replace(']', ", 'observation-challenge']"));
  },
};
