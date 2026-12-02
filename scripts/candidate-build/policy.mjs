import assert from 'node:assert/strict';
import { parse } from 'acorn';

export const testIds = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
export const routes = {
  '/': 'index.html',
  '/candidate/': 'candidate/index.html',
  ...Object.fromEntries(testIds.map(id => [`/candidate/tests/${id}/`, `candidate/tests/${id}/index.html`])),
};

export const entry = 'js/candidate-boot.js';
export const projectedEntry = 'js/candidate-entry.js';
const modules = [entry, projectedEntry, ...[
  'productArt', 'productBrand', 'productContent', 'productHistory', 'productReportPresentation',
  'productRoutes', 'productShare', 'productShareActions', 'productSocialContent', 'productStorage',
  'productTeamContent', 'productView', 'quizAttemptLifecycle', 'quizModal', 'tests',
].map(name => `js/${name}.js`)].sort();
const styles = ['css/candidate-shell.css', 'css/product-brand.css', 'css/product-candidate.css'];
const art = [
  ...['woodland', 'conversation', 'everyday', 'lion', 'fox', 'owl'].map(name => `assets/p02-r02/${name}.webp`),
  ...['wolf', 'eagle', 'bear', 'dolphin', 'deer', 'leopard', 'butterfly', 'turtle', 'snake']
    .map(name => `assets/p02-r03/${name}.webp`),
  'assets/p02-r03/brand-favicon.svg', 'assets/p03-r01/social-recovery.webp', 'assets/p03-r01/team-contribution.webp',
];

export const templates = {
  [entry]: 'boot.js',
  'css/candidate-shell.css': 'shell.css',
  ...Object.fromEntries(Object.values(routes).map(path => [path, 'shell.html'])),
};
export const sourceFiles = [...modules, ...styles, ...art]
  .filter(path => path !== projectedEntry && !Object.hasOwn(templates, path)).sort();
export const publicFiles = [...sourceFiles, projectedEntry, ...Object.keys(templates)].sort();

const forbiddenContent = /\b(?:paywall|paychannel|recharge|pointsApi|authModal|user-center|big-five|logic-challenge|sequence-memory|career-interests|pair-planning|decision-checklist)\b|\/api(?:\/|\b)|吉卜力|宫崎骏|《龙猫》|ghibli/iu;
const remoteOperations = new Set([
  'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon', 'importScripts', 'serviceWorker',
]);
const shellResources = ['', '/assets/p02-r03/brand-favicon.svg', '/css/candidate-shell.css',
  '/css/product-brand.css', '/css/product-candidate.css', `/${entry}`].sort();
const resourceExpressions = {
  'js/productArt.js': ['`../assets/${series}/${file}.webp`'],
  'js/productBrand.js': ['../assets/p02-r03/brand-favicon.svg', '../css/product-brand.css'],
  'js/productShare.js': ['`/candidate/tests/${encodeURIComponent(testId)}`'],
};

export function parseModule(source) {
  return parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
}

function visit(node, accept) {
  accept(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const child of value) if (child?.type) visit(child, accept);
    } else if (value?.type) {
      visit(value, accept);
    }
  }
}

function initializer(tree, name) {
  return tree.body.flatMap(node => node.declarations ?? [])
    .find(declaration => declaration.id?.name === name)?.init;
}

function keyOf(property) {
  assert.ok(property.type === 'Property' && property.kind === 'init' && !property.computed && !property.method,
    'Candidate records require explicit keys.');
  return property.key.value ?? property.key.name;
}

function inspectArt(tree) {
  const topics = initializer(tree, 'topics');
  assert.equal(topics?.type, 'ObjectExpression', 'Expected a literal candidate artwork registry.');
  assert.deepEqual(topics.properties.map(keyOf), testIds, 'Unexpected candidate artwork topics.');
  const coverFiles = topics.properties.map(topic => {
    assert.equal(topic.value.type, 'ObjectExpression', 'Expected explicit candidate cover metadata.');
    const properties = Object.fromEntries(topic.value.properties.map(property => [keyOf(property), property.value.value]));
    return `assets/${properties.series ?? 'p02-r02'}/${properties.file}.webp`;
  });
  function portraits(name, series) {
    const set = initializer(tree, name);
    const names = set?.arguments?.[0];
    assert.ok(set?.type === 'NewExpression' && set.callee.name === 'Set' && names?.type === 'ArrayExpression',
      `Expected explicit candidate character artwork: ${name}`);
    return names.elements.map(element => `assets/${series}/${element?.value}.webp`);
  }
  const characterFiles = [...portraits('existingPortraits', 'p02-r02'), ...portraits('addedPortraits', 'p02-r03')];
  assert.deepEqual([...coverFiles, ...characterFiles].sort(), art.filter(path => path.endsWith('.webp')).sort(),
    'Candidate artwork references do not match the released assets.');
}

function inspectModules(files) {
  const moduleSet = new Set(modules);
  const imports = new Map();
  for (const path of modules) {
    const dependencies = new Set();
    const urls = [];
    const source = files.get(path).toString('utf8');
    const tree = parseModule(source);
    if (path === 'js/productContent.js') {
      const registry = initializer(tree, 'candidateTests');
      assert.equal(registry?.type, 'ObjectExpression', 'Expected a literal candidate test registry.');
      assert.deepEqual(registry.properties.map(keyOf), testIds, 'Unexpected candidate test IDs.');
    }
    if (path === 'js/productArt.js') inspectArt(tree);
    let dynamicCount = 0;
    visit(tree, node => {
      if (node.type === 'Identifier' || node.type === 'Literal') {
        assert.ok(!remoteOperations.has(node.name ?? node.value), `Unexpected remote operation in ${path}.`);
      }
      if (node.type === 'NewExpression' && node.callee.name === 'URL') {
        const [reference] = node.arguments;
        assert.ok(reference?.type === 'Literal' || reference?.type === 'TemplateLiteral', `Unexpected URL expression in ${path}.`);
        urls.push(reference.value ?? source.slice(reference.start, reference.end));
      }
      if (node.type === 'ImportExpression') {
        dynamicCount += 1;
        assert.ok(path === entry && node.source.value === './candidate-entry.js', `Unexpected dynamic dependency in ${path}.`);
      } else if (!['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(node.type) || !node.source) {
        return;
      }
      const imported = node.source.value;
      const dependency = typeof imported === 'string' && imported.startsWith('./') ? `js/${imported.slice(2)}` : null;
      assert.ok(moduleSet.has(dependency), `Forbidden candidate dependency in ${path}: ${String(imported)}`);
      dependencies.add(dependency);
    });
    assert.equal(dynamicCount, Number(path === entry), `Unexpected dynamic import count in ${path}.`);
    assert.deepEqual(urls.sort(), resourceExpressions[path] ?? [], `Undeclared URL expressions in ${path}.`);
    imports.set(path, [...dependencies].sort());
  }

  const seen = new Set();
  function follow(path) {
    if (seen.has(path)) return;
    seen.add(path);
    imports.get(path).forEach(follow);
  }
  follow(entry);
  assert.deepEqual([...seen].sort(), modules, 'Candidate JavaScript closure does not match its declared scope.');
  return Object.fromEntries(imports);
}

export function inspectPublicFiles(files) {
  assert.deepEqual([...files.keys()].sort(), publicFiles, 'Candidate package does not match the public allowlist.');
  const imports = inspectModules(files);
  for (const [path, bytes] of files) {
    if (path.endsWith('.webp')) {
      assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF', `Invalid WebP header in ${path}.`);
      assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP', `Invalid WebP header in ${path}.`);
      continue;
    }
    const source = bytes.toString('utf8');
    assert.ok(!forbiddenContent.test(source), `Forbidden candidate content in ${path}.`);
    if (path.endsWith('.html')) {
      const refs = [...source.matchAll(/\b(?:href|src)\s*=\s*(["'])([^"']*)\1/gi)].map(match => match[2]).sort();
      assert.deepEqual(refs, shellResources, `Undeclared candidate shell resource in ${path}.`);
      assert.equal((source.match(/<script\b/gi) ?? []).length, 1, `Unexpected script in ${path}.`);
      assert.ok(!/\s(?:on[a-z]+|srcset)\s*=|<\s*(?:iframe|object|embed|form|base)\b/i.test(source), `Unexpected candidate shell markup in ${path}.`);
    }
    if (path.endsWith('.css')) {
      assert.ok(!/@import\b|\burl\s*\(/i.test(source), `Undeclared stylesheet resource in ${path}.`);
    }
    if (path.endsWith('.svg')) {
      assert.ok(/^<svg\s/.test(source), `Invalid SVG in ${path}.`);
      const remoteMarkup = /<!DOCTYPE|<\s*(?:script|foreignObject|image|use)\b|\s(?:[a-z]+:)?href\s*=|\son[a-z]+\s*=|@import\b|\burl\s*\(/i;
      assert.ok(!remoteMarkup.test(source), `Undeclared SVG content in ${path}.`);
    }
  }
  return imports;
}
