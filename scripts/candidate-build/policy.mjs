import assert from 'node:assert/strict';
import { parse } from 'acorn';
import { candidateDetailPath } from '../../js/productRoutes.js';

export const testIds = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
export const routes = {
  '/': 'index.html',
  '/candidate/': 'candidate/index.html',
  ...Object.fromEntries(testIds.map(id => [candidateDetailPath(id), `candidate/tests/${id}/index.html`])),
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

function exportedFunction(tree, name) {
  return tree?.body.find(node => node.type === 'ExportNamedDeclaration' &&
    node.declaration?.type === 'FunctionDeclaration' && node.declaration.id.name === name)?.declaration;
}

function inspectCatalog(trees) {
  const tree = trees.get('js/productContent.js');
  const registry = initializer(tree, 'candidateTests');
  assert.equal(registry?.type, 'ObjectExpression', 'Expected a literal candidate test registry.');
  assert.deepEqual(registry.properties.map(keyOf), testIds, 'Unexpected candidate test IDs.');

  for (const property of registry.properties) {
    const id = keyOf(property);
    const binding = property.value;
    let metadata;
    if (binding.type === 'Identifier') {
      const definition = initializer(tree, binding.name);
      assert.ok(definition?.type === 'CallExpression' && definition.callee.name === 'defineCandidate',
        `Expected candidate definition for ${id}.`);
      metadata = definition.arguments[0];
    } else {
      const callee = binding.type === 'CallExpression' && binding.callee.name;
      const statement = tree.body.find(node => node.type === 'ImportDeclaration' &&
        node.specifiers.some(specifier => specifier.type === 'ImportSpecifier' && specifier.local.name === callee));
      const specifier = statement?.specifiers.find(item => item.local.name === callee);
      const provider = statement && trees.get('js/' + statement.source.value.slice(2));
      const factory = specifier && exportedFunction(provider, specifier.imported.name);
      const returns = factory?.body.body.filter(node => node.type === 'ReturnStatement');
      assert.equal(returns?.length, 1, `Expected a candidate factory with one returned definition for ${id}.`);
      metadata = returns[0].argument;
    }
    assert.equal(metadata?.type, 'ObjectExpression', `Expected literal candidate metadata for ${id}.`);
    const ids = metadata.properties.filter(item => keyOf(item) === 'id');
    assert.ok(ids.length === 1 && ids[0].value.type === 'Literal' && ids[0].value.value === id,
      `Candidate definition ID disagrees with registry entry ${id}.`);
  }
}

function inspectArt(tree) {
  const resolver = tree.body.find(node => node.type === 'FunctionDeclaration' && node.id.name === 'artUrl');
  const defaultParam = resolver?.params[1];
  assert.ok(defaultParam?.type === 'AssignmentPattern' && defaultParam.left.name === 'series' &&
    typeof defaultParam.right.value === 'string', 'Expected a literal candidate artwork default series.');
  const defaultSeries = defaultParam.right.value;

  const topics = initializer(tree, 'topics');
  assert.equal(topics?.type, 'ObjectExpression', 'Expected a literal candidate artwork registry.');
  assert.deepEqual(topics.properties.map(keyOf), testIds, 'Unexpected candidate artwork topics.');
  const coverFiles = topics.properties.map(topic => {
    assert.equal(topic.value.type, 'ObjectExpression', 'Expected explicit candidate cover metadata.');
    const properties = Object.fromEntries(topic.value.properties.map(property => [keyOf(property), property.value.value]));
    return `assets/${properties.series ?? defaultSeries}/${properties.file}.webp`;
  });
  function portraits(name, series) {
    const set = initializer(tree, name);
    const names = set?.arguments?.[0];
    assert.ok(set?.type === 'NewExpression' && set.callee.name === 'Set' && names?.type === 'ArrayExpression',
      `Expected explicit candidate character artwork: ${name}`);
    return names.elements.map(element => `assets/${series}/${element?.value}.webp`);
  }
  const choices = exportedFunction(tree, 'candidateCharacterArt')?.body.body;
  const [existing, added] = choices ?? [];
  const later = added?.argument;
  assert.ok(choices?.length === 2 && existing.type === 'IfStatement' && existing.consequent.type === 'ReturnStatement' &&
    added.type === 'ReturnStatement' && later?.type === 'ConditionalExpression', 'Expected two candidate portrait branches.');
  function branchFiles(test, call) {
    const set = test?.callee?.object?.name;
    assert.ok(test?.type === 'CallExpression' && test.callee.property?.name === 'has' &&
      call?.type === 'CallExpression' && call.callee.name === 'artUrl' &&
      call.arguments.length >= 1 && call.arguments.length <= 2 &&
      (call.arguments.length === 1 || typeof call.arguments[1].value === 'string'), 'Expected a candidate portrait set and artwork series.');
    return portraits(set, call.arguments[1]?.value ?? defaultSeries);
  }
  const characterFiles = [...branchFiles(existing.test, existing.consequent.argument), ...branchFiles(later.test, later.consequent)];
  assert.deepEqual([...coverFiles, ...characterFiles].sort(), art.filter(path => path.endsWith('.webp')).sort(),
    'Candidate artwork references do not match the released assets.');
}

// The local authoring candidate uses the same AST walk and network policy.
export function visitLocalModule(source, path, inspect) {
  const tree = parseModule(source);
  visit(tree, node => {
    if (node.type === 'Identifier' || node.type === 'Literal') {
      assert.ok(!remoteOperations.has(node.name ?? node.value), `Unexpected remote operation in ${path}.`);
    }
    inspect(node);
  });
  return tree;
}

function inspectModules(files) {
  const moduleSet = new Set(modules);
  const imports = new Map();
  const trees = new Map();
  for (const path of modules) {
    const dependencies = new Set();
    const urls = [];
    const source = files.get(path).toString('utf8');
    let dynamicCount = 0;
    const tree = visitLocalModule(source, path, node => {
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
    trees.set(path, tree);
    if (path === 'js/productArt.js') inspectArt(tree);
    assert.equal(dynamicCount, Number(path === entry), `Unexpected dynamic import count in ${path}.`);
    assert.deepEqual(urls.sort(), resourceExpressions[path] ?? [], `Undeclared URL expressions in ${path}.`);
    imports.set(path, [...dependencies].sort());
  }
  inspectCatalog(trees);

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
      // A complete container needs at least one chunk header as well as the RIFF header.
      assert.ok(bytes.length >= 20 && bytes.readUInt32LE(4) + 8 === bytes.length, `Incomplete WebP container in ${path}.`);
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
