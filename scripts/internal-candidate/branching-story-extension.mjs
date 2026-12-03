import assert from 'node:assert/strict';
import { tideLetterStory } from '../../js/productTideStoryContent.js';
import { renderCatalogLink } from './catalog.mjs';

const { id, name, summary, cover } = tideLetterStory;
const mode = 'tide-story';
const route = `/candidate/stories/${id}/`;
const output = route.slice(1) + 'index.html';
const style = 'css/product-tide-story.css';
const mount = 'js/productTideStory.js';

function replaceOnce(source, marker, replacement) {
  assert.equal(source.split(marker).length, 2, 'Unexpected branching story composition marker.');
  return source.replace(marker, () => replacement);
}

export const branchingStoryExtension = Object.freeze({
  catalogIds: Object.freeze([id]),
  routes: Object.freeze({ [route]: output }),
  sourceFiles: Object.freeze([cover.slice(1), mount, 'js/productTideStoryContent.js', 'js/productTideStoryState.js', style]),
  adaptFiles(files, ordinaryDocuments) {
    const get = file => files.get(file).toString('utf8');
    const set = (file, html) => files.set(file, Buffer.from(html));
    const link = renderCatalogLink({ id, name, summary, route, kind: '互动故事', facts: '两次选择 · 四种结局', cover });

    for (const file of ordinaryDocuments.filter(path => path !== output)) {
      const html = get(file);
      const start = html.indexOf('<template id="mq-internal-exercises">');
      const end = html.indexOf('</template>', start);
      assert.ok(start >= 0 && end > start, 'Missing internal catalog links template.');
      set(file, html.slice(0, end) + link + '\n' + html.slice(end));
    }

    const previous = '<link rel="stylesheet" href="/css/product-logic.css">';
    const base = get('candidate/research/logic-challenge/index.html');
    const storyHtml = replaceOnce(base, 'data-internal-practice="logic"', `data-internal-practice="${mode}"`);
    set(output, replaceOnce(storyHtml, previous, `<link rel="stylesheet" href="/${style}">`));

    const boot = 'js/candidate-boot.js';
    const gate = "  if (!internalPractice) return '';";
    const dispatch = "  } else {\n    const { mountCandidate } = await import('./candidate-entry.js');";
    const phase = replaceOnce(get(boot), gate,
      `  if (internalPractice === '${mode}' && path === '${route.slice(0, -1)}') return '${mode}';\n${gate}`);
    set(boot, replaceOnce(phase, dispatch, `  } else if (practice === '${mode}') {
    const { mountTideStory } = await import('./productTideStory.js');
    mountTideStory();
${dispatch}`));
  },
});
