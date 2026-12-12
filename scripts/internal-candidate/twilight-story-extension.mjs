import assert from 'node:assert/strict';
import { candidateDetailPath } from '../../js/productRoutes.js';

const id = 'twilight-station-story';
const privateStory = `test.id === '${id}'`;

function replace(files, path, previous, next, matches = 1) {
  const source = files.get(path)?.toString('utf8');
  assert.equal(source?.split(previous).length, matches + 1, `Unexpected twilight story marker in ${path}`);
  files.set(path, Buffer.from(source.replaceAll(previous, () => next)));
}

function adaptFiles(files) {
  const content = 'js/productContent.js';
  const view = 'js/productView.js';
  const storage = 'js/productStorage.js';
  const art = 'js/productArt.js';
  const plan = "test.id === 'relationship-plans'";
  const sessionOnly = `(${plan} || ${privateStory})`;

  replace(files, content, "import { createRelationshipPlans } from './productRelationshipContent.js';",
    "import { createRelationshipPlans } from './productRelationshipContent.js';\n" +
    "import { createTwilightStationStory } from './productTwilightStoryContent.js';");
  replace(files, content, "  'relationship-plans': createRelationshipPlans(question),",
    `  'relationship-plans': createRelationshipPlans(question),\n  '${id}': createTwilightStationStory(question),`);
  replace(files, content, `if (${plan}) report.counts`, `if (${sessionOnly}) report.counts`);

  replace(files, art, 'const topics = {', `const topics = {
  '${id}': {
    scene: '傍晚的雨把两个人留在旧车站。推开候车室的门，会发生什么？', unit: '幕',
    label: '趣味故事', file: '${id}', series: 'internal-candidate', theme: '${id}',
    accent: '#415675', tone: '#e5eaf3', invitation: '雨停前，到黄昏车站留一幕小故事。',
  },`);

  // The successor reuses the private reflection projection already installed for relationship-plans.
  replace(files, view, plan, sessionOnly, 3);
  replace(files, view, "showDraftControl && test.id !== 'relationship-plans'",
    `showDraftControl && !${sessionOnly}`);
  replace(files, storage, "test?.id === 'relationship-plans'", `['relationship-plans', '${id}'].includes(test?.id)`, 4);

  replace(files, view, 'const reportFormats = {', `const reportFormats = {
  '${id}': {
    summary: '这里是从你选的故事细节写出的尾声。',
    heading: '在候车室写下结尾',
    tieTitle: '今夜不止一个尾声',
    tieSummary: '这些尾声的选材次数一样多。选一幕，读读两个人分别留下了什么。',
    sections: [
      ['example', '故事的尾声'],
      ['strength', '两个人各留下了什么'],
      ['evidence', '让这幕出现的选择'],
      ['action', '接下去的一句台词'],
    ],
  },`);
  replace(files, view, "const roleCaption = test.reportKind === 'character' && winner.headline !== winner.name ? winner.headline : '';",
    `const usesCaption = test.reportKind === 'character' || ${privateStory};\n` +
    "  const roleCaption = usesCaption && winner.headline !== winner.name ? winner.headline : '';");
  replace(files, view, "tied ? '并列结果' : text(winners[0].name)", "tied ? text(format.tieTitle ?? '并列结果') : text(winners[0].name)");
  replace(files, view, "tied ? '这些结果在本次选择中的分数相同。可选择一个结果查看依据。' :",
    "tied ? (format.tieSummary ?? '这些结果在本次选择中的分数相同。可选择一个结果查看依据。') :");
  replace(files, view, 'data-relationship-count="${text(key)}"',
    `\${${privateStory} ? 'data-story-count' : 'data-relationship-count'}="\${text(key)}"`);

  const styles = 'css/product-candidate.css';
  const existing = files.get(styles);
  assert.ok(existing && !existing.includes('twilight-station-story'), 'Unexpected twilight story styles');
  files.set(styles, Buffer.concat([existing, Buffer.from(`
.mq-product [data-topic='${id}'] { --mq-accent: #415675; --mq-wash: #e5eaf3; }
.mq-product [data-topic='${id}'] [data-report-block='example'] p { max-inline-size: 42em; line-height: 1.85; }
`)]));
}

export const twilightStoryExtension = Object.freeze({
  catalogIds: Object.freeze([id]),
  routes: Object.freeze({ [candidateDetailPath(id)]: `candidate/tests/${id}/index.html` }),
  sourceFiles: Object.freeze(['js/productTwilightStoryContent.js', `assets/internal-candidate/${id}.webp`]),
  adaptFiles,
});
