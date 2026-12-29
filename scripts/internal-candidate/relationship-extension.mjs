import assert from 'node:assert/strict';
import { candidateDetailPath } from '../../js/productRoutes.js';

const id = 'relationship-plans';

function replace(files, path, previous, next) {
  const source = files.get(path)?.toString('utf8');
  assert.equal(source?.split(previous).length, 2, `Unexpected relationship extension marker in ${path}`);
  files.set(path, Buffer.from(source.replace(previous, () => next)));
}

function adaptFiles(files) {
  const content = 'js/productContent.js';
  const view = 'js/productView.js';
  const storage = 'js/productStorage.js';
  const art = 'js/productArt.js';

  replace(files, content, 'const candidateTests = {',
    `import { createRelationshipPlans } from './productRelationshipContent.js';\n\nconst candidateTests = {`);
  replace(files, content, "  'meeting-role': createTeamContribution(question),",
    `  'meeting-role': createTeamContribution(question),\n  '${id}': createRelationshipPlans(question),`);
  replace(files, content, '  const report = { testId: test.id, version: { ...test.versions }, winners };',
    `  const report = { testId: test.id, version: { ...test.versions }, winners };\n` +
    `  if (test.id === '${id}') report.counts = Object.fromEntries(scoreByKey);`);

  replace(files, art, 'const topics = {', `const topics = {
  '${id}': {
    scene: '两个人想逛同一个市集，感兴趣的摊位却在不同方向。你会怎么约？',
    label: '关系反思', file: '${id}', series: 'internal-candidate', theme: '${id}',
    accent: '#85483c', tone: '#f2e3d9', invitation: '给下一次相处留一项双方都能修改的小约定。',
  },`);

  // Preserve the normal answer flow, but omit storage controls for this private reflection.
  replace(files, view, '      <p class="mq-save-hint">草稿和摘要需主动保存到本机。浏览器后退或刷新时，未保存的选择会丢失。</p>',
    `      <p class="mq-save-hint">\${test.id === '${id}' ? '本次作答和报告只在当前页面使用。分享卡只含测试介绍。' : '草稿和摘要需主动保存到本机。浏览器后退或刷新时，未保存的选择会丢失。'}</p>`);
  replace(files, view, "${showDraftControl ? `<div class=\"mq-draft\">",
    "${showDraftControl && test.id !== 'relationship-plans' ? `<div class=\"mq-draft\">");
  replace(files, view, 'const reportFormats = {', `const reportFormats = {
  '${id}': {
    summary: '这些是这次想先确认的安排。',
    heading: '给下次相处留一个小约定',
    sections: [
      ['action', '下次可以提议'],
      ['evidence', '这次你选过的安排'],
      ['example', '这样的场景可以试'],
      ['strength', '试过以后怎么核对'],
      ['limitation', '什么时候修改或停下'],
    ],
  },`);
  replace(files, view,
    '<button type="button" class="mq-button" data-action="candidate-save"${saved ? \' disabled\' : \'\'}>${saved ? \'已保存摘要\' : \'保存结果摘要\'}</button>',
    `\${test.id === '${id}' ? '' : \`<button type="button" class="mq-button" data-action="candidate-save"\${saved ? ' disabled' : ''}>\${saved ? '已保存摘要' : '保存结果摘要'}</button>\`}`);
  replace(files, view, '          <p class="mq-save-hint">结果摘要只包含测试和最高分结果的名称与标识、保存时间，以及题目、计分和解释版本。续答进度单独保存。</p>',
    `          <p class="mq-save-hint">\${test.id === '${id}' ? '分享只包含测试介绍。本次作答和结果不写入历史。' : '结果摘要只包含测试和最高分结果的名称与标识、保存时间，以及题目、计分和解释版本。续答进度单独保存。'}</p>`);
  replace(files, view, '      <aside class="mq-aside"><h3>结果如何计算</h3><p>${text(test.method)}</p><h3>使用范围</h3>',
    `      <aside class="mq-aside"><h3>结果如何计算</h3><p>\${text(test.method)}</p>
        \${report.counts ? \`<dl class="mq-relationship-counts" aria-label="这次选择次数">\${Object.entries(test.results).map(([key, item]) =>
          \`<div><dt>\${text(item.name)}</dt><dd data-relationship-count="\${text(key)}">\${text(report.counts[key])} 次</dd></div>\`).join('')}</dl>\` : ''}<h3>使用范围</h3>`);

  // Guard APIs as well as the visible buttons, so stale or programmatic events cannot persist choices.
  replace(files, storage, 'export function readCandidateDraft(test, expectedRaw) {',
    `export function readCandidateDraft(test, expectedRaw) {\n  if (test?.id === '${id}') return { draft: null, notice: '' };`);
  replace(files, storage, 'export function writeCandidateDraft(test, engine, cursor) {',
    `export function writeCandidateDraft(test, engine, cursor) {\n  if (test?.id === '${id}') return false;`);
  replace(files, storage, 'export function clearCandidateDraft(test, cursor, accept = () => true) {',
    `export function clearCandidateDraft(test, cursor, accept = () => true) {\n  if (test?.id === '${id}') return true;`);
  replace(files, storage, 'export function saveCandidateReport(test, report, accept = () => true) {',
    `export function saveCandidateReport(test, report, accept = () => true) {\n  if (test?.id === '${id}') return false;`);

  const styles = 'css/product-candidate.css';
  const existing = files.get(styles);
  assert.ok(existing && !existing.includes('mq-relationship-counts'), 'Unexpected relationship extension styles');
  files.set(styles, Buffer.concat([existing, Buffer.from(`
.mq-product [data-topic='${id}'] { --mq-accent: #85483c; --mq-wash: #f2e3d9; }
.mq-product .mq-relationship-counts { display: grid; gap: .45rem; margin: .8rem 0 1.1rem; }
.mq-product .mq-relationship-counts div { display: flex; justify-content: space-between; gap: .65rem; }
.mq-product .mq-relationship-counts dd { margin: 0; flex: none; font-variant-numeric: tabular-nums; }
`)]));
}

export const relationshipExtension = Object.freeze({
  catalogIds: Object.freeze([id]),
  routes: Object.freeze({ [candidateDetailPath(id)]: `candidate/tests/${id}/index.html` }),
  sourceFiles: Object.freeze(['js/productRelationshipContent.js', `assets/internal-candidate/${id}.webp`]),
  adaptFiles,
});
