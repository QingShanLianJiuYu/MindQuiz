import assert from 'node:assert/strict';
import { parseModule } from '../candidate-build/policy.mjs';

// Only project trusted product source. Draft bytes never participate in module generation.
function select(source, names) {
  const declarations = new Map();
  for (const item of parseModule(source).body) {
    const node = item.declaration ?? item;
    const name = node.id?.name ?? node.declarations?.[0]?.id?.name;
    if (name) declarations.set(name, source.slice(item.start, item.end));
  }
  return names.map(name => {
    assert.ok(declarations.has(name), 'Missing product declaration: ' + name);
    return declarations.get(name);
  }).join('\n\n');
}

export function projectContent(source) {
  // The shared report presenter asks the catalog for recommendations. D has none.
  return select(source, ['buildCandidateReport']) + '\n\nexport function listCandidateTests() { return []; }\n';
}

export function projectView(source) {
  let view = `import { candidateTopic } from './productArt.js';
import { candidateWordmark } from './productBrand.js';
import { guardQuizAdvanceTap } from './quizModal.js';

const reportFormats = {
  workbench: {
    heading: '从这次选择出发',
    sections: [
      ['evidence', '这次的选择'],
      ['example', '常见情境'],
      ['action', '可以尝试的行动'],
      ['strength', '可能的帮助'],
      ['limitation', '使用范围'],
    ],
  },
};

` + select(source, [
    'entities', 'text', 'cover', 'useTopic', 'artworkFallback', 'notice', 'stageBar',
    'renderCandidateIntro', 'renderCandidateQuestion', 'reportEvidence', 'reportArtwork',
    'scoreExplanation', 'reportEntry', 'reportNear', 'renderCandidateResult',
  ]) + '\n';

  // Fail on source drift. Preserve the product renderer, change only D's presentation
  // policy, local illustrations, and absence of storage and sharing controls.
  function change(before, after, count = 1) {
    assert.equal(view.split(before).length - 1, count, 'Unexpected product view: ' + before);
    view = view.replaceAll(before, after);
  }
  change('useTopic(container, test.id)', 'useTopic(container, test.theme)', 3);
  change('candidateTopic(test.id)', 'candidateTopic(test.theme)');
  change("test.reportKind === 'character'", "test.reportKind === 'workbench'", 3);
  change("test.reportKind === 'communication'", "test.reportKind === 'workbench'");
  change('candidateCharacterArt(winner.key)', 'candidateTopic(winner.asset)?.cover');
  // D has no reflection reports and does not project their citation helper.
  change("key === 'example' ? recallSource(test, winner) : ''", "''");
  change('的原创角色插画', '的主题插画');
  change('草稿和摘要需主动保存到本机。浏览器后退或刷新时，未保存的选择会丢失。', '本次作答仅在当前页面有效。退出或刷新后清除。');
  const tools = view.match(/<div class="mq-report-tools">[\s\S]*?\$\{notice\(message\)\}\s*<\/div>/gu);
  assert.equal(tools?.length, 1, 'Unexpected report tools');
  change(tools[0], '');
  // A draft has no neighboring candidates or navigation out of its preview.
  const related = view.match(/    \$\{related\.length \?[\s\S]*?<\/section>` : ''\}/gu);
  assert.equal(related?.length, 1, 'Unexpected related section');
  change(related[0], '');
  change("report.counts ? '跳到分享预览' : '跳到分享与保存'", "'跳到重新测试'");
  assert.doesNotMatch(view, /candidate-(?:share|save)|productShare|candidateCharacterArt/);
  parseModule(view);
  return view;
}
