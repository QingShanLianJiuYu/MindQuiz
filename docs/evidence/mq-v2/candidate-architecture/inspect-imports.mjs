import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { posix, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { parse } = require('internal/deps/acorn/acorn/dist/acorn');
const [sourceDirectory, prototypeDirectory] = process.argv.slice(2);
assert.ok(sourceDirectory && prototypeDirectory, 'pass the archived c5fdc5a and P05 reproduction directories');
const source = pathToFileURL(resolve(sourceDirectory) + sep);
const prototype = pathToFileURL(resolve(prototypeDirectory) + sep);
const sha = text => createHash('sha256').update(text).digest('hex');
const read = path => readFileSync(new URL(path, source), 'utf8');
const ast = text => parse(text, { ecmaVersion: 'latest', sourceType: 'module', locations: true });

function walk(node, visit) {
  visit(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.filter(part => part?.type).forEach(child => walk(child, visit));
    else if (value?.type) walk(value, visit);
  }
}

function importEdges(path) {
  const edges = [];
  walk(ast(read(path)), node => {
    if (!['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration', 'ImportExpression'].includes(node.type) || !node.source) return;
    assert.ok(node.source.type === 'Literal' && /^\.\/[\w-]+\.js$/.test(node.source.value), path + '\n' + JSON.stringify(node.source));
    edges.push({ from: path, to: posix.normalize(posix.join(posix.dirname(path), node.source.value)),
      type: node.type === 'ImportExpression' ? 'dynamic' : 'static', line: node.loc.start.line });
  });
  return edges;
}

const files = readdirSync(new URL('js/', source)).filter(file => file.endsWith('.js')).map(file => 'js/' + file);
const graph = new Map(files.map(file => [file, importEdges(file)]));
for (const edges of graph.values()) for (const edge of edges) assert.ok(graph.has(edge.to), edge.to);

function closure(roots, dynamic = false) {
  const seen = new Set(roots);
  for (const current of seen) {
    for (const edge of graph.get(current)) if (dynamic || edge.type === 'static') seen.add(edge.to);
  }
  return [...seen].sort();
}

const main = 'js/main.js';
const mainHash = sha(read(main));
const emittedMainHash = sha(readFileSync(new URL('source/js/main.js', prototype)));
assert.equal(mainHash, emittedMainHash);
const legacy = closure([main]);
const allowed = ast(read('scripts/stage-public-site.mjs')).body
  .flatMap(node => node.declarations ?? []).find(node => node.id.name === 'homeFiles')
  .init.elements.map(node => node.value).filter(path => path.startsWith('js/')).sort();
assert.deepEqual(legacy, allowed);

const candidateInputs = ['productContent', 'productView', 'productShare', 'productStorage', 'tests'].map(name => 'js/' + name + '.js');
const candidateDomain = closure(candidateInputs);
assert.deepEqual(closure(candidateInputs, true), candidateDomain);
const artifactEntry = ast(readFileSync(new URL('artifact/js/candidate-entry.js', prototype), 'utf8'));
const artifactDirectImports = [];
walk(artifactEntry, node => {
  assert.notEqual(node.type, 'ImportExpression');
  if (node.type === 'ImportDeclaration') {
    assert.match(node.source.value, /^\.\/[\w-]+\.js$/);
    artifactDirectImports.push(posix.join('js', node.source.value));
  }
});
assert.deepEqual(artifactDirectImports.sort(), [...candidateInputs].sort());
const pinnedManifest = JSON.parse(readFileSync(new URL('artifact-manifest.json', prototype), 'utf8'));
assert.deepEqual(candidateDomain, Object.keys(pinnedManifest.closure).filter(path => path !== 'js/candidate-entry.js').sort());
const hashes = candidateDomain.map(path => {
  const sourceDigest = sha(read(path));
  const artifactDigest = sha(readFileSync(new URL('artifact/' + path, prototype)));
  assert.equal(sourceDigest, artifactDigest, path);
  assert.equal(artifactDigest, pinnedManifest.files[path].sha256, path);
  return [path, sourceDigest];
});
const inheritedArtifactFiles = Object.entries(pinnedManifest.files).filter(([, file]) => file.exactSourceBytes);
for (const [path, file] of inheritedArtifactFiles) {
  const inherited = readFileSync(new URL(path, source));
  const artifact = readFileSync(new URL('artifact/' + path, prototype));
  assert.equal(sha(inherited), file.sha256, path);
  assert.deepEqual(inherited, artifact, path);
}
assert.deepEqual(candidateDomain.filter(path => legacy.includes(path)), ['js/tests.js']);

const research = [
  ['big-five', 'productBigFive', 'productScale', 'productScaleView'],
  ['career', 'productCareerInterests', 'productScale', 'productScaleView'],
  ['logic', 'productLogic', 'productCorrectness', 'productLogicView'],
  ['memory', 'productMemoryController', 'productView'],
  ['pair', 'productPairPlanController', 'productView'],
  ['decision', 'productDecisionChecklist', 'productView'],
];
const researchImports = Object.fromEntries(research.map(([id, ...names]) => [id, closure(names.map(name => 'js/' + name + '.js'))]));

const mainProgram = ast(read(main));
const topFunctions = new Set(mainProgram.body.filter(node => node.type === 'FunctionDeclaration').map(node => node.id.name));
const imports = Object.fromEntries(mainProgram.body.filter(node => node.type === 'ImportDeclaration')
  .flatMap(node => node.specifiers.map(item => [item.local.name, node.source.value])));
function dotted(node) {
  if (node?.type === 'Identifier') return node.name;
  if (node?.type !== 'MemberExpression' || node.computed) return null;
  const object = dotted(node.object);
  return object ? object + '.' + node.property.name : null;
}
function functionEdges(node) {
  const calledLocal = new Set();
  const calledImports = new Map();
  const usedDomain = new Set();
  walk(node, part => {
    if (part.type !== 'CallExpression' && part.type !== 'NewExpression') return;
    const symbol = dotted(part.callee);
    if (topFunctions.has(symbol)) calledLocal.add(symbol);
    if (Object.hasOwn(imports, symbol)) calledImports.set(symbol, imports[symbol]);
    if (symbol?.startsWith('product.') || symbol?.startsWith('engine.')) usedDomain.add(symbol);
  });
  return {
    lines: [node.loc.start.line, node.loc.end.line],
    localCalls: [...calledLocal].sort(), importedCalls: Object.fromEntries([...calledImports].sort()),
    domainCalls: [...usedDomain].sort(),
  };
}
const points = [
  'getFilteredTests', 'refreshCards', 'openModal', 'closeModal', 'showConfirmDialog', 'cancelAttempt',
  'findTestById', 'openTestIntro', 'startAnswering', 'isCurrentAttempt', 'showCurrentQuestion',
  'handleOptionSelect', 'advanceQuestion', 'goBack', 'publishResult', 'showResult', 'scoreResearchAttempt',
  'finishResult', 'persistCandidateDraft', 'setCandidateDraft', 'publishCandidateReport',
  'renderCurrentCandidateReport', 'renderCurrentCandidateShare', 'handleCandidateCompleteAction',
  'refreshHistory', 'initKeyboardShortcuts', 'init', 'loadCandidateResearch', 'showCandidateLoadFailure',
  'mountStandaloneCandidate',
];
const functions = Object.fromEntries(points.map(name => [name, functionEdges(mainProgram.body.find(node => node.id?.name === name))]));
const eventOwners = Object.fromEntries(['testCardsGrid', 'modalOverlay', 'modalContent', 'historyContainer'].map(name => [
  name, functionEdges(mainProgram.body.find(node => node.type === 'IfStatement' && node.test.name === name)),
]));

console.log(JSON.stringify({
  revision: 'c5fdc5a3a1dad511e5e3fdef5180641b196d1435', mainHash,
  legacyStaticSourceClosureMatchesStageJavaScript: legacy,
  fullDevelopmentMainClosureWithEveryDynamicBranch: closure([main], true),
  prototypeCandidateEntryDirectImports: artifactDirectImports,
  candidateDomainStaticClosure: candidateDomain,
  candidateNonEngineLegacyModuleIntersection: candidateDomain.filter(path => legacy.includes(path) && path !== 'js/tests.js'),
  candidateExactSourceBytes: Object.fromEntries(hashes),
  prototypeInheritedFilesVerifiedByteForByte: inheritedArtifactFiles.map(([path]) => path),
  prototypeGeneratedFiles: Object.entries(pinnedManifest.files).filter(([, file]) => !file.exactSourceBytes).map(([path]) => path),
  prototypeRenderedEntryExcludedFromByteComparison: 'js/candidate-entry.js',
  researchImports, mainModuleEdges: graph.get(main), functions, eventOwners,
}, null, 2));
