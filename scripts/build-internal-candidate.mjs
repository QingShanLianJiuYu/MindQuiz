import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, posix, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { logicTest } from '../js/productLogic.js';
import { memoryTest } from '../js/productMemoryContent.js';
import { candidateDetailPath } from '../js/productRoutes.js';
import { buildCandidate, candidateManifestFile, verifyCandidateArtifact } from './build-candidate.mjs';
import { renderCatalogLink } from './internal-candidate/catalog.mjs';
import {
  parseModule, publicFiles as fiveFiles, routes as fiveRoutes, testIds,
} from './candidate-build/policy.mjs';
import { originalPracticesExtension } from './internal-candidate/original-practices-extension.mjs';
import { relationshipExtension } from './internal-candidate/relationship-extension.mjs';
import { catalogDiscoveryExtension, v31CatalogExtension } from './internal-candidate/catalog-discovery-extension.mjs';
import { memoryMaterialsExtension } from './internal-candidate/memory-materials-extension.mjs';
import { logicSetsExtension } from './internal-candidate/logic-sets-extension.mjs';
import { twilightStoryExtension } from './internal-candidate/twilight-story-extension.mjs';
import { observationChallengeExtension } from './internal-candidate/observation-challenge-extension.mjs';
import { branchingStoryExtension } from './internal-candidate/branching-story-extension.mjs';
import { continuedMemoryExtension } from './internal-candidate/continued-memory-extension.mjs';
import { shortIntroExtension } from './internal-candidate/short-intro-extension.mjs';
import { directoryImagesExtension } from './internal-candidate/directory-images-extension.mjs';
import { mixedContentExtension } from './internal-candidate/mixed-content-extension.mjs';
import { stableBootExtension } from './internal-candidate/stable-boot-extension.mjs';
import { storyExperienceExtension } from './internal-candidate/story-experience-extension.mjs';
import { validateArtifactRegistry } from './content-registry/validate.mjs';

const exerciseFiles = [
  'js/productLogic.js',
  'js/productCorrectness.js',
  'js/productLogicView.js',
  'js/productMemory.js',
  'js/productMemoryContent.js',
  'js/productMemoryController.js',
  'js/productMemoryView.js',
  'css/product-logic.css',
  'css/product-memory.css',
];
const exercises = [
  {
    test: logicTest, id: 'logic-challenge', mode: 'correctness', css: 'product-logic', mount: 'logic',
    cover: 'assets/internal-candidate/logic-challenge.webp',
    summary: '找出图形、数列和条件里的规律，完成后逐题看解法。',
    facts: `${logicTest.questions.length} 题 · 约 ${logicTest.duration} 分钟`,
  },
  {
    test: memoryTest, id: 'sequence-memory', mode: 'memory', css: 'product-memory', mount: 'memory',
    cover: 'assets/internal-candidate/sequence-memory.webp',
    summary: '先看一串数字，准备好后收起，再把数字按原顺序填回。',
    facts: `${memoryTest.rounds.length} 轮 · 不限时`,
  },
];
const exerciseCovers = exercises.map(({ cover }) => cover);

const sourceRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));
const localRoot = fileURLToPath(new URL('./internal-candidate/', import.meta.url));
const logicEntry = 'js/internal-logic-entry.js';
const bootEntry = 'js/candidate-boot.js';
const shellStyles = 'css/candidate-shell.css';
const profile = 'mindquiz-internal-seven-v1';
export const internalManifestFile = 'internal-manifest.json';

const exerciseRoute = id => `/candidate/research/${id}/`;
const routes = {
  ...fiveRoutes,
  ...Object.fromEntries(exercises.map(({ id }) => [exerciseRoute(id), `candidate/research/${id}/index.html`])),
};
const filenames = [
  ...fiveFiles, ...exerciseFiles, ...exerciseCovers, logicEntry, ...exercises.map(({ id }) => routes[exerciseRoute(id)]),
].sort();
const laterExtensions = [originalPracticesExtension, relationshipExtension];
const v3Extensions = [
  ...laterExtensions, twilightStoryExtension, catalogDiscoveryExtension, memoryMaterialsExtension, logicSetsExtension,
];
const v31Extensions = [
  ...v3Extensions, observationChallengeExtension, branchingStoryExtension, continuedMemoryExtension,
  v31CatalogExtension, shortIntroExtension, directoryImagesExtension,
];

function createProfile(id, extensions, { coreExercises = true } = {}) {
  const routes = Object.assign({}, ...extensions.map(extension => extension.routes));
  const sourceFiles = extensions.flatMap(extension => extension.sourceFiles);
  const baseFiles = coreExercises ? filenames : fiveFiles;
  return { id, extensions, routes, sourceFiles, coreExercises, files: [...baseFiles, ...sourceFiles, ...Object.values(routes)].sort() };
}

const outputProfiles = {
  six: createProfile('mindquiz-internal-six-v1', [branchingStoryExtension, shortIntroExtension], { coreExercises: false }),
  seven: createProfile(profile, []),
  extension: createProfile('mindquiz-internal-extension-v1', laterExtensions),
  v3: createProfile('mindquiz-internal-v3-v1', v3Extensions),
  v31: createProfile('mindquiz-internal-v31-v1', v31Extensions),
  v32: createProfile('mindquiz-internal-v32-v1', [
    ...v31Extensions, stableBootExtension, mixedContentExtension, storyExperienceExtension,
  ]),
};

function outputProfile(name) {
  assert.ok(Object.hasOwn(outputProfiles, name), 'Choose the six, seven, extension, v3, v31 or v32 internal profile.');
  return outputProfiles[name];
}
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function replaceOnce(text, previous, next) {
  assert.equal(text.split(previous).length, 2, 'Unexpected candidate shell source marker.');
  return text.replace(previous, () => next);
}

function renderExerciseLinks(coreExercises = true) {
  const links = (coreExercises ? exercises : []).map(({ test, id, summary, facts, cover }) => renderCatalogLink({
    id, route: exerciseRoute(id), name: test.name, summary, facts, cover: '/' + cover, kind: '认知练习',
  }));
  return `<template id="mq-internal-exercises">\n${links.join('\n')}\n</template>`;
}

function renderBoot(base, coreExercises = true) {
  const bootMarker = "const boot = document.getElementById('mq-candidate-boot');";
  const mountMarker = "  const { mountCandidate } = await import('./candidate-entry.js');\n  mountCandidate();";
  const scrollMarker = '  if (!scrollY) initialSection?.scrollIntoView();';
  const returnFromPractice = coreExercises ? `
function returnFromPractice(id, replace) {
  const destination = '/candidate/#mq-practice-' + id;
  if (replace) location.replace(destination);
  else location.assign(destination);
}` : '';
  const coreRoutes = coreExercises ? `
  if (internalPractice === 'logic' && path === '/candidate/research/logic-challenge') return 'logic';
  if (internalPractice === 'memory' && path === '/candidate/research/sequence-memory') return 'memory';` : '';
  let code = replaceOnce(base, bootMarker, bootMarker + `
const internalPractice = document.documentElement.dataset.internalPractice;${returnFromPractice}
function selectedPractice() {
  const path = location.pathname.replace(/\\/index\\.html$/, '/').replace(/\\/$/, '');${coreRoutes}
  if (!internalPractice) return '';
  throw new Error('Unexpected exercise route.');
}`);

  const start = code.indexOf(mountMarker);
  const end = code.indexOf(scrollMarker) + scrollMarker.length;
  assert.ok(start >= 0 && end > start, 'Unexpected candidate mount region.');
  const normalBoot = code.slice(start, end).replace(mountMarker, mountMarker + `
  const links = document.getElementById('mq-internal-exercises');
  const directory = document.getElementById('tests-section');
  directory.querySelector('h2').id = 'mq-directory-title';
  directory.setAttribute('aria-labelledby', 'mq-directory-title');
  for (const image of links.content.querySelectorAll('.mq-card-art img')) {
    image.addEventListener('error', () => {
      image.parentElement.dataset.artUnavailable = '';
      image.remove();
    }, { once: true });
  }
  document.getElementById('test-cards-grid').append(links.content);
  links.remove();`).replace(scrollMarker, scrollMarker + `
  if (location.pathname === '/candidate/' || location.pathname === '/') {
    const returnLink = document.getElementById(location.hash.slice(1));
    if (returnLink?.matches('a[data-internal-practice]')) {
      returnLink.focus({ preventScroll: true });
      returnLink.scrollIntoView({ block: 'nearest' });
    }
  }`);
  const dispatch = coreExercises ? `  const practice = selectedPractice();
  if (practice === 'logic') {
    const { mountInternalLogic } = await import('./internal-logic-entry.js');
    mountInternalLogic({ returnToCatalog: () => returnFromPractice('logic-challenge', true) });
  } else if (practice === 'memory') {
    const [{ mountMemoryPractice }, { stageBar }] = await Promise.all([
      import('./productMemoryController.js'),
      import('./productView.js'),
    ]);
    mountMemoryPractice({ stageBar, returnToCatalog: () => returnFromPractice('sequence-memory', false) });
  } else {` : `  const practice = selectedPractice();
  if (!practice) {`;
  code = code.slice(0, start) + `${dispatch}
${normalBoot.split('\n').map(line => '  ' + line).join('\n')}
  }` + code.slice(end);
  return replaceOnce(code, 'try {\n', `try {
  if (location.hostname !== '127.0.0.1') throw new Error('Internal loopback preview required.');
`);
}

function renderHtml(base, exercise = null, coreExercises = true) {
  if (!exercise) {
    const marker = '  <template id="mq-candidate-styles">';
    return replaceOnce(base, marker, `${renderExerciseLinks(coreExercises)}\n${marker}`);
  }
  let html = replaceOnce(base, '<html lang="zh-CN">',
    `<html lang="zh-CN" data-internal-practice="${exercise.mount}">`);
  const brand = '    <link rel="stylesheet" href="/css/product-brand.css" data-candidate-brand>';
  html = replaceOnce(html, brand, `${brand}
    <link rel="stylesheet" href="/css/${exercise.css}.css">`);
  return replaceOnce(html, '    <a href="">刷新页面</a>',
    '    <a href="">刷新页面</a> · <a href="/candidate/">返回测试目录</a>');
}

const displayCss = `
.mq-product a[data-internal-practice] { text-decoration: none; }
.mq-product [data-topic='logic-challenge'] { --mq-accent: #3e537a; --mq-wash: #e3e8ee; }
.mq-product [data-topic='sequence-memory'] { --mq-accent: #834b50; --mq-wash: #f0e0df; }
dialog[data-internal-logic-exit] {
  width: min(90%, 29rem);
  padding: 1.25rem;
  border: 1px solid var(--mq-line);
  border-radius: var(--mq-radius);
  color: var(--mq-ink);
  background: var(--mq-surface);
}
dialog[data-internal-logic-exit]::backdrop { background: #1b293466; }
`;

async function readRegular(root, name) {
  const path = join(root, name);
  assert.equal(await realpath(path), path, `Expected a regular file: ${name}`);
  assert.ok((await lstat(path)).isFile(), `Expected a regular file: ${name}`);
  return readFile(path);
}

function visit(node, accept) {
  accept(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const item of value) if (item?.type) visit(item, accept);
    } else if (value?.type) {
      visit(value, accept);
    }
  }
}

function checkGraph(files) {
  const graph = new Map();
  const forbiddenContent = /\b(?:authModal|paywall|payChannel|pointsApi|recharge|userCenter|big-five|career-interests|pair-planning|decision-checklist|ghibli)\b|\/api\//iu;
  const networkOperations = new Set([
    'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon', 'serviceWorker', 'importScripts',
  ]);
  const modulePaths = new Set([...files.keys()].filter(path => path.endsWith('.js')).sort());
  const importNodes = new Set(['ImportExpression', 'ImportDeclaration', 'ExportAllDeclaration', 'ExportNamedDeclaration']);
  for (const path of modulePaths) {
    const dependencies = new Set();
    const source = files.get(path).toString('utf8');
    assert.doesNotMatch(source, forbiddenContent, path);
    visit(parseModule(source), node => {
      if (node.type === 'Identifier' || node.type === 'Literal') {
        assert.ok(!networkOperations.has(node.name ?? node.value), `Unexpected network operation in ${path}`);
      }
      if (!importNodes.has(node.type) || !node.source) return;
      const imported = node.source.value;
      const dependency = typeof imported === 'string' && imported.startsWith('./') ? `js/${imported.slice(2)}` : null;
      assert.ok(node.source.type === 'Literal' && modulePaths.has(dependency),
        `Unknown internal dependency in ${path}: ${String(imported)}`);
      dependencies.add(dependency);
    });
    graph.set(path, [...dependencies].sort());
  }
  const reached = new Set();
  function follow(path) {
    if (reached.has(path)) return;
    reached.add(path);
    graph.get(path).forEach(follow);
  }
  follow(bootEntry);
  assert.equal(reached.size, graph.size, 'Unreachable JavaScript in internal artifact.');
  return Object.fromEntries(graph);
}

async function readBase(root, manifest) {
  const files = new Map();
  for (const { path, bytes, sha256: checksum } of manifest.files) {
    const data = await readRegular(root, path);
    assert.ok(data.length === bytes && sha256(data) === checksum, `Base artifact changed during read: ${path}`);
    files.set(path, data);
  }
  return files;
}

async function deriveInternal(files, baseDigest, variant) {
  const shell = files.get('index.html').toString('utf8');
  for (const path of Object.values(fiveRoutes)) {
    files.set(path, Buffer.from(renderHtml(files.get(path).toString('utf8'), null, variant.coreExercises)));
  }
  if (variant.coreExercises) {
    for (const exercise of exercises) {
      const { test, id, mode } = exercise;
      assert.equal(test.id, id);
      assert.equal(test.mode, mode);
      files.set(routes[exerciseRoute(id)], Buffer.from(renderHtml(shell, exercise)));
    }
    files.set(shellStyles, Buffer.concat([files.get(shellStyles), Buffer.from(displayCss)]));
    for (const path of [...exerciseFiles, ...exerciseCovers]) files.set(path, await readRegular(sourceRoot, path));
    files.set(logicEntry, await readRegular(localRoot, 'logic-entry.js'));
  }
  files.set(bootEntry, Buffer.from(renderBoot(files.get(bootEntry).toString('utf8'), variant.coreExercises)));
  const expanded = variant.extensions.length > 0;
  const catalogIds = [...testIds, ...(variant.coreExercises ? exercises.map(({ id }) => id) : [])];
  const routeMap = { ...(variant.coreExercises ? routes : fiveRoutes) };
  const relatedPracticeIds = [];
  if (expanded) {
    const extensionRoutes = variant.routes;
    const extraIds = variant.extensions.flatMap(extension => extension.catalogIds);
    const weightedIds = extraIds.filter(id => Object.hasOwn(extensionRoutes, candidateDetailPath(id)));
    catalogIds.splice(testIds.length, 0, ...weightedIds);
    catalogIds.push(...extraIds.filter(id => !weightedIds.includes(id)));
    for (const path of Object.values(extensionRoutes)) files.set(path, files.get(fiveRoutes['/']));
    for (const path of variant.sourceFiles) files.set(path, await readRegular(sourceRoot, path));
    const catalogPages = [...Object.values(fiveRoutes), ...Object.values(extensionRoutes)
      .filter(path => path.startsWith('candidate/tests/'))];
    for (const extension of variant.extensions) {
      extension.adaptFiles(files, catalogPages, shell);
      relatedPracticeIds.push(...(extension.relatedPracticeIds ?? []));
    }
    Object.assign(routeMap, extensionRoutes);
  }
  assert.deepEqual([...files.keys()].sort(), variant.files);
  const manifest = {
    profile: variant.id,
    testIds: catalogIds,
    ...(expanded ? { relatedPracticeIds } : {}),
    routes: routeMap,
    baseFiveManifestSha256: baseDigest,
    imports: checkGraph(files),
    files: variant.files.map(path => {
      const data = files.get(path);
      return { path, bytes: data.length, sha256: sha256(data) };
    }),
  };
  if ([outputProfiles.v31.id, outputProfiles.v32.id].includes(variant.id)) await validateArtifactRegistry(manifest, files);
  return { manifest, files };
}

async function expectedInternal(baseArtifact, variant) {
  // Recreate the exact unconfigured five-topic build from this checkout. Both
  // build and verify bind the recorded digest to its actual original manifest.
  const staging = await mkdtemp(join(await realpath(tmpdir()), 'mindquiz-internal-base-'));
  try {
    const root = join(staging, 'five');
    const normal = await buildCandidate(root, { publicOrigin: null });
    const baseBytes = await readRegular(root, candidateManifestFile);
    let files;
    if (baseArtifact) {
      const provided = await verifyCandidateArtifact(baseArtifact, { publicOrigin: null });
      const providedBytes = await readRegular(baseArtifact, candidateManifestFile);
      assert.ok(providedBytes.equals(baseBytes), 'The supplied base does not match this checkout’s default five-topic build.');
      files = await readBase(baseArtifact, provided);
    } else {
      files = await readBase(root, normal);
    }
    return await deriveInternal(files, sha256(baseBytes), variant);
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

export async function buildInternalCandidate(destination, { baseArtifact, profile: name = 'seven' } = {}) {
  const variant = outputProfile(name);
  const root = resolve(destination);
  const baseRoot = baseArtifact ? await realpath(baseArtifact) : null;
  assert.equal(await realpath(dirname(root)), dirname(root), 'Use a real, existing parent directory.');
  for (const reference of [sourceRoot, baseRoot].filter(Boolean)) {
    assert.ok(root !== reference && !root.startsWith(reference + sep),
      'Use a new staging directory outside the source and the base artifact.');
  }
  const { manifest, files } = await expectedInternal(baseRoot, variant);
  await mkdir(root, { mode: 0o700 });
  try {
    for (const [path, bytes] of files) {
      const file = join(root, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, bytes, { flag: 'wx' });
    }
    await writeFile(join(root, internalManifestFile), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
  } catch (error) {
    await rm(root, { recursive: true, force: true });
    throw error;
  }
  return manifest;
}

export async function verifyInternalCandidate(directory, { profile: name = 'seven' } = {}) {
  const variant = outputProfile(name);
  const root = resolve(directory);
  assert.equal(await realpath(root), root, 'Use a real internal artifact directory.');
  const recognized = [...variant.files, internalManifestFile].sort();
  const recognizedDirs = new Set();
  for (const path of recognized) {
    for (let parent = posix.dirname(path); parent !== '.'; parent = posix.dirname(parent)) recognizedDirs.add(parent);
  }
  const actual = [];
  async function inspect(path = '') {
    for (const entry of await readdir(join(root, path), { withFileTypes: true })) {
      const name = posix.join(path, entry.name);
      if (entry.isDirectory() && recognizedDirs.has(name)) await inspect(name);
      else if (entry.isFile()) actual.push(name);
      else throw new Error(`Unexpected internal artifact entry: ${name}`);
    }
  }
  await inspect();
  assert.deepEqual(actual.sort(), recognized, 'Internal artifact contains missing or unexpected files.');
  const claimed = JSON.parse(await readRegular(root, internalManifestFile));
  const { manifest, files: expected } = await expectedInternal(null, variant);
  assert.equal(claimed.baseFiveManifestSha256, manifest.baseFiveManifestSha256,
    'Internal artifact does not match the verified five-topic base manifest.');
  assert.deepEqual(claimed, manifest, 'Internal artifact manifest differs from the expected manifest.');
  const files = new Map();
  for (const [path, expectedBytes] of expected) {
    const contents = await readRegular(root, path);
    assert.ok(contents.equals(expectedBytes), `Unverified internal artifact file: ${path}`);
    files.set(path, contents);
  }
  return { manifest, files };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [flag, destination, ...extra] = process.argv.slice(2);
    const match = /^--(verify-)?internal-(six|seven|extension|v3|v31|v32)$/.exec(flag ?? '');
    if (!destination || extra.length || !match) {
      throw new Error('Usage: node scripts/build-internal-candidate.mjs --[verify-]internal-{six|seven|extension|v3|v31|v32} <output>');
    }
    const options = { profile: match[2] };
    if (!match[1]) await buildInternalCandidate(destination, options);
    const { manifest } = await verifyInternalCandidate(destination, options);
    console.log(JSON.stringify(manifest, null, 2));
  } catch (error) {
    console.error(`Internal candidate artifact: ${error.message}`);
    process.exitCode = 1;
  }
}
