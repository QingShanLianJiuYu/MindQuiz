import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { parse, tokenizer } = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn');
const work = dirname(fileURLToPath(import.meta.url));
const source = join(work, 'source');
const evidence = resolve(process.argv[2]);
const packageRoot = join(evidence, 'artifact');
const manifest = JSON.parse(await readFile(join(evidence, 'artifact-manifest.json')));
const commit = (await readFile(join(work, 'source-ref.txt'), 'utf8')).trim();
const parseOptions = { ecmaVersion: 'latest', sourceType: 'module', locations: true };
const parseJs = text => parse(text, parseOptions);
const hash = data => createHash('sha256').update(data).digest('hex');
const decompile = (text, node) => text.slice(node.start, node.end);
const runtime = await readFile(join(source, 'js/main.js'), 'utf8');
const entry = await readFile(join(packageRoot, 'js/candidate-entry.js'), 'utf8');
const runtimeAst = parseJs(runtime);
const entryAst = parseJs(entry);
assert.equal(hash(runtime), manifest.mainSha256, 'the precise source main matches the measured projected entry');
assert.equal(hash(entry), manifest.files['js/candidate-entry.js'].sha256);

function walk(node, visitor) {
  visitor(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) for (const child of value) { if (child?.type) walk(child, visitor); }
    else if (value?.type) walk(value, visitor);
  }
}
function nodeTextRange(node) {
  return [node.loc.start.line, node.loc.end.line];
}
function canonicalTokens(text) {
  return [...tokenizer(text, parseOptions)].map(token => [token.type.label, token.value]);
}
function fnMap(ast) {
  return new Map(ast.body.filter(node => node.type === 'FunctionDeclaration').map(node => [node.id.name, node]));
}
const sourceFunctions = fnMap(runtimeAst);
const entryFunctions = fnMap(entryAst);
const functionRows = [...entryFunctions.entries()].map(([name, generated]) => {
  const original = sourceFunctions.get(name);
  assert.ok(original, name);
  const before = decompile(runtime, original);
  const after = decompile(entry, generated);
  let closures = 0;
  walk(generated, node => { if (['FunctionExpression', 'ArrowFunctionExpression'].includes(node.type)) closures++; });
  return {
    name, source: nodeTextRange(original), projected: nodeTextRange(generated),
    sameTokens: JSON.stringify(canonicalTokens(before)) === JSON.stringify(canonicalTokens(after)),
    sourceBytes: Buffer.byteLength(before), projectedBytes: Buffer.byteLength(after), generatedNestedCallbacks: closures,
  };
});
const events = entryAst.body.filter(node => node.type === 'IfStatement').map(node => {
  assert.equal(node.test.type, 'Identifier');
  const original = runtimeAst.body.find(other => other.type === 'IfStatement' && other.test.name === node.test.name);
  assert.ok(original);
  let callbacks = 0;
  walk(node, current => { if (['ArrowFunctionExpression', 'FunctionExpression'].includes(current.type)) callbacks++; });
  return { binding: node.test.name, source: nodeTextRange(original), projected: nodeTextRange(node), callbacks,
    identicalTokens: JSON.stringify(canonicalTokens(decompile(runtime, original))) === JSON.stringify(canonicalTokens(decompile(entry, node))) };
});
const importsByRoot = {};
async function trace(root, start, includeDynamic) {
  const seen = new Map();
  async function visit(file) {
    if (seen.has(file)) return;
    const tree = parseJs(await readFile(join(root, file), 'utf8'));
    const edges = new Set();
    walk(tree, node => {
      const direct = ['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(node.type) && node.source;
      const target = direct ? node.source : includeDynamic && node.type === 'ImportExpression' ? node.source : null;
      if (!target) return;
      assert.match(target.value, /^\.\/[\w.-]+\.js$/, `${file} import expression must be a literal local path`);
      edges.add(posix.join(posix.dirname(file), target.value));
    });
    seen.set(file, [...edges].sort());
    for (const relative of [...edges]) await visit(relative);
  }
  await visit(start);
  return Object.fromEntries([...seen].sort());
}
importsByRoot.legacyStatic = await trace(source, 'js/main.js', false);
importsByRoot.guardedAllBranches = await trace(source, 'js/productCandidateBoot.js', true);
const ordinaryCandidates = [];
walk(runtimeAst, node => {
  if (node.type === 'IfStatement' && node.test.name === 'candidateRequested') ordinaryCandidates.push(node);
});
assert.equal(ordinaryCandidates.length, 1);
const ordinarySeeds = [];
walk(ordinaryCandidates[0].consequent, node => {
  if (node.type === 'ImportExpression') ordinarySeeds.push(posix.join('js', node.source.value));
});
assert.equal(ordinarySeeds.length, 6);
importsByRoot.guardedOrdinary = { 'js/productCandidateBoot.js': ['js/main.js'], ...importsByRoot.legacyStatic };
for (const seed of ordinarySeeds) Object.assign(importsByRoot.guardedOrdinary, await trace(source, seed, false));

importsByRoot.isolatedStatic = await trace(packageRoot, 'js/candidate-entry.js', false);
assert.deepEqual(Object.keys(importsByRoot.isolatedStatic).sort(), Object.keys(manifest.closure).sort());
const defaultStage = (await readFile(join(source, 'scripts/stage-public-site.mjs'), 'utf8')).match(/const homeFiles = \[([\s\S]+?)\];/)[1];
const defaultFiles = [...defaultStage.matchAll(/'([^']+)'/g)].map(match => match[1]);
assert.deepEqual(defaultFiles.filter(file => file.startsWith('js/')).sort(), Object.keys(importsByRoot.legacyStatic));
const exactMatches = [];
for (const [file, spec] of Object.entries(manifest.files)) {
  const artifactHash = hash(await readFile(join(packageRoot, file)));
  assert.equal(artifactHash, spec.sha256, file);
  if (spec.exactSourceBytes) {
    assert.equal(hash(await readFile(join(source, file))), artifactHash, file);
    exactMatches.push(file);
  }
}

const reportCode = sourceFunctions.get('renderCurrentCandidateReport');
const reportAction = sourceFunctions.get('handleCandidateCompleteAction').body.body.find(node => node.type === 'SwitchStatement');
const cases = reportAction.cases.map(item => ({ action: item.test?.value ?? 'default',
  source: nodeTextRange(item), bytes: Buffer.byteLength(decompile(runtime, item)) }));
const writes = [];
walk(reportCode, node => {
  if (node.type === 'AssignmentExpression' && node.left.object?.name === 'attempt') writes.push(node.left.property.name);
});
function countCalls(ast, name) {
  const positions = [];
  walk(ast, node => {
    if (node.type === 'CallExpression' && node.callee.name === name) positions.push(node.loc.start.line);
  });
  return positions;
}
const references = [];
walk(runtimeAst, node => {
  if (node.type === 'Property' && node.key?.name === 'renderReport' && node.value?.name === 'renderCurrentCandidateReport') {
    references.push(node.loc.start.line);
  }
});
assert.equal(countCalls(runtimeAst, 'renderCurrentCandidateReport').length, 2);
assert.equal(references.length, 1);
const focusCallbacks = {
  createCandidateShareActions: ['isCurrentAttempt', 'focusHeading', 'renderReport'],
  mountCandidateHistory: ['openCandidateHistoryRecord'],
  mountOrdinaryRoutes: ['openIntro', 'showMissing', 'showCatalog'],
  quizModalClose: ['prepare'],
};
for (const [short, data] of Object.entries(importsByRoot)) assert.ok(Object.keys(data).length > 0, short);
console.log(JSON.stringify({
  commit, sourceMainSha256: hash(runtime), currentProjectionSha256: hash(entry), projectionBytes: Buffer.byteLength(entry),
  packageFiles: Object.keys(manifest.files).length, sourceExactMatchCount: exactMatches.length,
  generatedFiles: Object.keys(manifest.files).filter(file => !manifest.files[file].exactSourceBytes),
  functionTotals: { named: functionRows.length, sameTokens: functionRows.filter(row=>row.sameTokens).length,
    adapted: functionRows.filter(row=>!row.sameTokens).length,
    projectedBytes: functionRows.reduce((total,row)=>total+row.projectedBytes,0),
    nestedCallbacks: functionRows.reduce((total,row)=>total+row.generatedNestedCallbacks,0) },
  functionRows, events, importsByRoot, defaultFiles, exactMatches, focusCallbacks,
  reportPresentation: { candidateRenderSource: nodeTextRange(reportCode), writes, cases,
    directRenderCallLines: countCalls(runtimeAst, 'renderCurrentCandidateReport'), shareReturnCallbackRefs: references,
    draftNoticeSource: nodeTextRange(sourceFunctions.get('showDraftNotice')), draftNoticeBytes: Buffer.byteLength(decompile(runtime,sourceFunctions.get('showDraftNotice'))),
    preservedPrivacyOperations: ['explicit history save', 'draft storage validated and disabled for research', 'legacy auth/points/quota guarded separately'] },
}, null, 2));
