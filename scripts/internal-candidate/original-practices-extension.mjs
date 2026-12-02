import assert from 'node:assert/strict';
import { dailyResetReflection } from '../../js/productDailyResetContent.js';
import { studyRecallPractice } from '../../js/productStudyRecallContent.js';
import { renderCatalogLink } from './catalog.mjs';

const study = {
  id: studyRecallPractice.id,
  mode: 'study',
  name: studyRecallPractice.name,
  module: 'productStudyRecall',
  mount: 'mountStudyRecall',
  style: 'product-study-recall',
  cover: 'assets/internal-candidate/study-recall-practice.webp',
};
const reset = {
  id: dailyResetReflection.id,
  mode: 'reset',
  module: 'productDailyReset',
  mount: 'mountDailyReset',
  style: 'product-daily-reset',
};
const exercises = [study, reset];
const pathFor = ({ id }) => `/candidate/research/${id}/`;
const outputFor = entry => pathFor(entry).slice(1) + 'index.html';
const routes = Object.fromEntries(exercises.map(entry => [pathFor(entry), outputFor(entry)]));
const sourceFiles = [study.cover, ...exercises.flatMap(({ module, style }) =>
  [`js/${module}.js`, `js/${module}Content.js`, `css/${style}.css`])];

function replaceOnce(source, previous, replacement) {
  assert.equal(source.split(previous).length, 2, 'Unexpected original-practice extension source marker.');
  return source.replace(previous, () => replacement);
}

function addCatalogCard(html) {
  const start = html.indexOf('<template id="mq-internal-exercises">');
  const end = html.indexOf('</template>', start);
  assert.ok(start >= 0 && end > start, 'Missing internal catalog links template.');
  const link = renderCatalogLink({
    id: study.id,
    route: pathFor(study),
    name: study.name,
    summary: '读一段短说明，再用自己的话回想结论和条件。可以直接看对照，也可核对两题。',
    kind: '学习练习',
    facts: '不限时 · 可跳过核对',
    cover: '/' + study.cover,
  });
  return html.slice(0, end) + link + '\n' + html.slice(end);
}

function extendBoot(source) {
  const gate = "  if (!internalPractice) return '';";
  const dispatch = "  } else {\n    const { mountCandidate } = await import('./candidate-entry.js');";
  const routeGuards = exercises.map(entry =>
    `  if (internalPractice === '${entry.mode}' && path === '${pathFor(entry).slice(0, -1)}') return '${entry.mode}';`).join('\n');
  const mounts = exercises.map(entry => `  } else if (practice === '${entry.mode}') {
    const { ${entry.mount} } = await import('./${entry.module}.js');
    ${entry.mount}({ internalCatalog: true });`).join('\n');
  return replaceOnce(replaceOnce(source, gate, `${routeGuards}\n${gate}`), dispatch, `${mounts}\n${dispatch}`);
}

function extendReport(source) {
  const marker = '    ${related.length ?';
  assert.equal(source.split(marker).length, 2, 'Missing weighted report recommendations.');
  const link = `<section class="mq-related" aria-labelledby="mq-reset-related-title">
      <h3 id="mq-reset-related-title">把下一步放进一个小情境</h3>
      <p>遇到小事卡住时，可以比较暂停一下和开口请人帮忙。</p>
      <div class="mq-actions"><a class="mq-button" href="${pathFor(reset)}" data-related-practice="${reset.id}">比较两种做法</a></div>
    </section>`;
  return replaceOnce(source, marker, `    \${test.id === 'ei-person' ? \`${link}\` : ''}
${marker}`);
}

export const originalPracticesExtension = {
  catalogIds: [study.id],
  relatedPracticeIds: [reset.id],
  routes,
  sourceFiles,
  adaptFiles(files, ordinaryDocuments) {
    const get = path => files.get(path).toString('utf8');
    const set = (path, content) => files.set(path, Buffer.from(content));

    for (const path of ordinaryDocuments) set(path, addCatalogCard(get(path)));
    set('js/candidate-boot.js', extendBoot(get('js/candidate-boot.js')));
    set('js/productView.js', extendReport(get('js/productView.js')));
    set('css/candidate-shell.css', get('css/candidate-shell.css') +
      "\n.mq-product [data-topic='study-recall-practice'] { --mq-accent: #535b32; --mq-wash: #eae8d4; }\n");

    const exerciseShell = get('candidate/research/logic-challenge/index.html');
    for (const entry of exercises) {
      const tagged = replaceOnce(exerciseShell, 'data-internal-practice="logic"', `data-internal-practice="${entry.mode}"`);
      set(outputFor(entry), replaceOnce(tagged, 'href="/css/product-logic.css"', `href="/css/${entry.style}.css"`));
    }
  },
};
