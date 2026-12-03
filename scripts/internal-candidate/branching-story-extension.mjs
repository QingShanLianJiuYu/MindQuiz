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
  adaptFiles(files, ordinaryDocuments, baseShell) {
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

    const logicDocument = 'candidate/research/logic-challenge/index.html';
    const hasCoreExercises = files.has(logicDocument);
    if (hasCoreExercises) {
      const storyHtml = replaceOnce(get(logicDocument), 'data-internal-practice="logic"', `data-internal-practice="${mode}"`);
      set(output, replaceOnce(storyHtml, '<link rel="stylesheet" href="/css/product-logic.css">', `<link rel="stylesheet" href="/${style}">`));
    } else {
      const page = replaceOnce(baseShell, '<html lang="zh-CN">', `<html lang="zh-CN" data-internal-practice="${mode}">`);
      set(output, replaceOnce(page, '  <script type="module"', `  <link rel="stylesheet" href="/${style}">\n  <script type="module"`));
      set(mount, replaceOnce(get(mount), '    <p class="tide-note">还想读一个虚构故事？<a href="/candidate/tests/twilight-station-story/">去黄昏车站挑一段尾声</a>。</p>\n', ''));
      const view = 'js/productView.js';
      set(view, replaceOnce(get(view), '<p>免登录 · 免费完整报告</p>', '<p>免登录 · 五个小测与一个原创故事</p>'));
    }

    const boot = 'js/candidate-boot.js';
    const gate = "  if (!internalPractice) return '';";
    const dispatch = hasCoreExercises ? "  } else {\n    const { mountCandidate } = await import('./candidate-entry.js');" : '  if (!practice) {';
    const phase = replaceOnce(get(boot), gate,
      `  if (internalPractice === '${mode}' && path === '${route.slice(0, -1)}') return '${mode}';\n${gate}`);
    const branch = hasCoreExercises ? '  } else if' : '  if';
    const fallback = hasCoreExercises ? dispatch : '  } else if (!practice) {';
    set(boot, replaceOnce(phase, dispatch, `${branch} (practice === '${mode}') {
    const { mountTideStory } = await import('./productTideStory.js');
    mountTideStory();
${fallback}`));
  },
});
