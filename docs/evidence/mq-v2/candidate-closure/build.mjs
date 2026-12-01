import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { parse } = require('internal/deps/acorn/acorn/dist/acorn');
const home = dirname(fileURLToPath(import.meta.url));
const source = join(home, 'source');
const artifact = join(home, 'artifact');
const sha = value => createHash('sha256').update(value).digest('hex');
const pinned = 'ce877f6a00beb8b58a00f0ea77cec4167589f6b3';
const js = await readFile(join(source, 'js/main.js'), 'utf8');
assert.equal(sha(js), '6001f1efe70b236317df51090383f08b6b9d6bcd8fa958084f2f3d8aef313476');
const moduleTree = text => parse(text, { ecmaVersion: 'latest', sourceType: 'module' });
const program = moduleTree(js);
const nodeText = node => js.slice(node.start, node.end);
function take(items, verify, label) {
  const found = items.filter(verify);
  assert.equal(found.length, 1, label);
  return found[0];
}
function fn(name) {
  return take(program.body, node => node.type === 'FunctionDeclaration' && node.id.name === name, name);
}
function replace(text, pattern, replacement = '') {
  const flags = typeof pattern === 'string' ? '' : pattern.flags;
  const re = typeof pattern === 'string'
    ? new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')
    : new RegExp(pattern.source, flags + 'g');
  assert.equal([...text.matchAll(re)].length, 1, String(pattern));
  return text.replace(pattern, replacement);
}
const transformed = (name, edits = []) => edits.reduce((state, edit) => replace(state, ...edit), nodeText(fn(name)));
function onlyBranch(name) {
  const hit = take(fn(name).body.body, node => node.type === 'IfStatement' && nodeText(node.test) === 'product', name);
  return nodeText(fn(name)).slice(0, fn(name).body.start - fn(name).start) + nodeText(hit.consequent);
}
const generated = [
  "import { TestEngine } from './tests.js';",
  "import * as content from './productContent.js';",
  "import * as view from './productView.js';",
  "import * as share from './productShare.js';",
  "import * as storage from './productStorage.js';",
  'const product = { content, view, share, storage };',
  ...program.body.filter(node => node.type === 'VariableDeclaration')
    .filter(node => ['engine', 'candidateIntroPath', 'historyNotice', 'currentTestData', 'currentAttempt',
      'closeModalTimer', 'modalView', 'modalReturnFocus', 'testCardsGrid', 'testModal', 'modalOverlay', 'modalContent',
      'historyContainer'].includes(node.declarations[0].id.name)).map(nodeText),
  'function refreshCards() { product.view.renderCandidateCatalog(product.content.listCandidateTests(), testCardsGrid); }',
  'function findTestById(testId) { return product.content.getCandidateTest(testId); }',
  ...['openModal', 'focusModalHeading', 'cancelAttempt', 'forceCloseModal'].map(name => transformed(name)),
  transformed('closeModal', [
    ["  const clearingResearch = isResearchTest(currentTestData);\n"],
    [/  if \(clearingResearch\) \{[\s\S]*?  \}\n/],
    ['  resetCombo();\n'],
    ['product && returnToCatalog', 'returnToCatalog'],
    ['    if (clearingResearch) refreshHistory();\n'],
  ]),
  transformed('showConfirmDialog', [[
    "isResearchTest(currentTestData) ? '退出会清除这次作答，下次需要重新开始。' : currentAttempt?.draftEnabled",
    'currentAttempt?.draftEnabled',
  ]]),
  transformed('openTestIntro', [
    ['  if (candidateRequested && !product) return;\n'],
    [/  if \(product\) \{[\s\S]*?(?=      const \{ draft, notice \})/],
    [/\n    \}\n  \} else \{\n    renderTestIntro\(test, modalContent\);\n  \}/],
  ]),
  transformed('startAnswering', [
    ['  const research = isResearchTest(currentTestData);\n'],
    ['    id: createOperationKey(),\n'],
    ['    authRevision: getAuthRevision(),\n'],
    ['!research && Boolean(draft)', 'Boolean(draft)'],
    ["  if (!product) playSound('success');\n"],
    ['  if (product && !research) {','  {'],
  ]),
  transformed('isCurrentAttempt', [['    getAuthRevision() === attempt.authRevision && !testModal', '    !testModal']]),
  transformed('showCurrentQuestion', [
    ['  if (product) {\n    const research = isResearchTest(attempt.test) ? product.research : null;\n', '  {\n'],
    ['showDraftControl: !research', 'showDraftControl: true'],
    ['      renderVisual: research?.renderVisual,\n'],
    [/\} else \{\n    renderQuestion[\s\S]*?(?=  focusModalHeading\(\);)/, '}\n'],
  ]),
  transformed('handleOptionSelect', [
    ['product && engine.getSelectedOption', 'engine.getSelectedOption'],
    ['  if (product) {', '  {'],
    [/    return;\n  \}\n  playSound\('click'\);[\s\S]*?(?=\n\}$)/, '  }'],
  ]),
  transformed('advanceQuestion', [
    ['    if (product) {', '    {'],
    ["    if (product) persistCandidateDraft(attempt);\n    else playSound('whoosh');", '    persistCandidateDraft(attempt);'],
  ]),
  transformed('goBack', [
    ['keepAnswer: Boolean(product)', 'keepAnswer: true'],
    ['if (product) persistCandidateDraft(currentAttempt);', 'persistCandidateDraft(currentAttempt);'],
  ]),
  transformed('showResult', [
    [/  const research = isResearchTest\(attempt.test\);\n  const result = [^\n]+/, '  const result = engine.calculateResult();'],
    [/  if \(research\) \{[\s\S]*?  \}\n\n/],
    ['  resetCombo();\n'],
    ['await finishResult(attempt, result);', 'publishCandidateReport(attempt, result);'],
  ]),
  ...['persistCandidateDraft', 'showDraftNotice', 'setCandidateDraft', 'publishCandidateReport',
    'renderCurrentCandidateReport', 'renderCurrentCandidateShare', 'handleCandidateCompleteAction'].map(name =>
      transformed(name, name === 'setCandidateDraft' ? [[' || isResearchTest(attempt.test)']] : [])),
  onlyBranch('refreshHistory'),
];
function forEvent(id) {
  return take(program.body, node => node.type === 'IfStatement' && nodeText(node.test) === id, id);
}
generated.push(nodeText(forEvent('modalOverlay')));
generated.push(replace(nodeText(forEvent('testCardsGrid')),
  /    \/\/ 处理空状态[\s\S]*?(?=    \/\/ 查找最近的卡片)/));
const modalEvent = forEvent('modalContent');
const modalHandler = modalEvent.consequent.body[0].expression.arguments[1].body;
const modalSwitch = take(modalHandler.body, node => node.type === 'SwitchStatement', 'modal action switch');
const allowedActions = new Set(['close-modal', 'start-test', 'select-option', 'go-back', 'next-question',
  'candidate-draft', 'resume-test', 'restart-test', 'retry-test', 'go-home', 'open-recommend']);
let modalEvents = replace(nodeText(modalEvent), nodeText(modalSwitch),
  'switch (action) {\n' + modalSwitch.cases.filter(item => allowedActions.has(item.test.value)).map(nodeText).join('\n') + '\n    }');
for (const [pattern, replacement] of [
  [/    \/\/ The second tap[^\n]*\n[^\n]*\n/],
  ["if (product && action.startsWith('candidate-')", "if (action.startsWith('candidate-')"],
  [/        \/\/ A repeated touch[^\n]*\n[^\n]*\n/],
  [' && (allowsRepeatedClick || e.detail <= 1)'],
  ['if (product && e.detail <= 1)', 'if (e.detail <= 1)'],
  ['if (product) setCandidateDraft', 'setCandidateDraft'],
  ['if (!product || !currentTestData || isResearchTest(currentTestData)) break;', 'if (!currentTestData) break;'],
  ['if (product) startAnswering();', 'startAnswering();'],
]) modalEvents = replace(modalEvents, pattern, replacement);
generated.push(modalEvents);
const historyEvent = forEvent('historyContainer');
const historyHandler = historyEvent.consequent.body[0].expression.arguments[1].body;
generated.push(replace(nodeText(historyEvent), nodeText(historyHandler), nodeText(historyHandler.body[0].consequent)));
generated.push(transformed('initKeyboardShortcuts', [
  ["  const researchKeys = [...keys, '5'];\n"],
  ['.points-confirm-modal, .points-insufficient-modal, .paywall-modal, .confirm-dialog', '.confirm-dialog'],
  ["event.key === 'Tab' && (!dialog || dialog.classList.contains('confirm-dialog'))", "event.key === 'Tab'"],
  [/      const hasResearchDetails = [\s\S]*?(?=      const focusable)/],
  ["hasResearchDetails ? controls + ',details > summary' : controls", 'controls'],
  ['[data-act="cancel"], [data-confirm="cancel"]', '[data-confirm="cancel"]'],
  [/const optionKeys = isResearchTest[\s\S]*?\n      : keys;/, 'const optionKeys = keys;'],
]));
generated.push(replace(replace(replace(onlyBranch('init'),
  'if (!researchPath) refreshHistory();', 'refreshHistory();'),
  /      if \(product.research && [\s\S]*?\n      \}\n/),
  /    if \(product.research\) \{[\s\S]*?\n    \}\n/));
generated.push(transformed('showCandidateLoadFailure'), 'try { init(); } catch (error) { console.error(error); showCandidateLoadFailure(); }');
const entry = '// Scratch projection from exact ' + pinned + ' js/main.js\n' + generated.join('\n\n') + '\n';
moduleTree(entry);

const assets = [
  'p02-r02/woodland.webp', 'p02-r02/conversation.webp', 'p02-r02/everyday.webp',
  'p02-r02/lion.webp', 'p02-r02/fox.webp', 'p02-r02/owl.webp',
  ...['wolf', 'eagle', 'bear', 'dolphin', 'deer', 'leopard', 'butterfly', 'turtle', 'snake'].map(name => 'p02-r03/' + name + '.webp'),
  'p02-r03/brand-favicon.svg', 'p03-r01/social-recovery.webp', 'p03-r01/team-contribution.webp',
].map(file => 'assets/' + file);
const css = ['css/product-candidate.css', 'css/product-brand.css'];
const closure = new Map();
async function walk(relativeFile, text) {
  if (closure.has(relativeFile)) return;
  const tree = moduleTree(text);
  const deps = new Set();
  function visit(node) {
    if (node.type === 'ImportDeclaration' || ['ExportNamedDeclaration', 'ExportAllDeclaration'].includes(node.type) && node.source) {
      assert.match(node.source.value, /^\.\/[\w-]+\.js$/);
      deps.add('js/' + node.source.value.slice(2));
    }
    assert.notEqual(node.type, 'ImportExpression', 'no unaccounted dynamic imports');
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.filter(child => child?.type).forEach(visit);
      else if (value?.type) visit(value);
    }
  }
  visit(tree);
  closure.set(relativeFile, [...deps].sort());
  for (const dep of deps) await walk(dep, await readFile(join(source, dep), 'utf8'));
}
await walk('js/candidate-entry.js', entry);
const exactClosure = ['candidate-entry', 'productArt', 'productBrand', 'productContent', 'productShare', 'productSocialContent',
  'productStorage', 'productTeamContent', 'productView', 'tests'].map(name => 'js/' + name + '.js').sort();
assert.deepEqual([...closure.keys()].sort(), exactClosure);
await mkdir(artifact);
await mkdir(join(artifact, 'js'));
await writeFile(join(artifact, 'js/candidate-entry.js'), entry);
for (const file of [...exactClosure.filter(path => path !== 'js/candidate-entry.js'), ...assets, ...css]) {
  await mkdir(dirname(join(artifact, file)), { recursive: true });
  await cp(join(source, file), join(artifact, file));
}
await cp(join(home, 'shell.html'), join(artifact, 'index.html'));
await cp(join(home, 'shell.css'), join(artifact, 'css/candidate-shell.css'));

const forbidden = /吉卜力|宫崎骏|《龙猫》|ghibli|paywall|paychannel|recharge|pointsApi|[/]api[/]|authModal|user-center/iu;
const files = {};
for (const file of (await readdir(artifact, { recursive: true, withFileTypes: true })).filter(file => file.isFile())) {
  const path = relative(artifact, join(file.parentPath, file.name));
  const content = await readFile(join(artifact, path));
  assert.doesNotMatch(content.toString('utf8'), forbidden, path);
  files[path] = { bytes: content.length, sha256: sha(content), exactSourceBytes: !['index.html', 'css/candidate-shell.css', 'js/candidate-entry.js'].includes(path) };
}
const summary = { pinned, mainSha256: sha(js), closure: Object.fromEntries(closure), files: Object.fromEntries(Object.entries(files).sort()), totalFiles: Object.keys(files).length };
await writeFile(join(home, 'artifact-manifest.json'), JSON.stringify(summary, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ pinned, artifact, totalFiles: summary.totalFiles, entryBytes: Buffer.byteLength(entry), jsClosure: exactClosure.length }));
