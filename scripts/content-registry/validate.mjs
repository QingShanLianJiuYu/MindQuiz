import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseModule } from '../candidate-build/policy.mjs';
import { registry } from './registrations.mjs';
import { artifactReadiness, contentReadiness, sourceReadiness, verifyFileIntegrity } from './readiness.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const profiles = new Map([
  ['mindquiz-internal-v3-v1', 'v3'], ['mindquiz-internal-v31-v1', 'v31'], ['mindquiz-internal-v32-v1', 'v32'],
]);
const modeRoutes = {
  weighted: 'tests', branching: 'stories', correctness: 'research', memory: 'research',
  observation: 'research', recall: 'research', unscored: 'research',
};
const versionAxes = {
  weighted: ['content', 'scoring', 'report'], correctness: ['content', 'scoring', 'report'],
  memory: ['content', 'scoring', 'report'], observation: ['content', 'scoring', 'report'],
  recall: ['content', 'interaction', 'scoring', 'report'], unscored: ['content', 'interaction', 'report'],
  branching: ['content', 'routing', 'ending'],
};
const validId = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9-]*$/u.test(value);
const present = value => typeof value === 'string' && value.trim() !== '';
const compare = (a, b, label) => assert.deepEqual([...a].sort(), [...b].sort(), label);

function unique(values, label) {
  assert.ok(Array.isArray(values) && values.every(validId), `${label}: invalid ID`);
  assert.equal(new Set(values).size, values.length, `${label}: duplicate ID`);
  return values;
}

function literal(node) {
  if (node?.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node?.type === 'ArrayExpression') return node.elements.map(literal);
  if (node?.type === 'ObjectExpression') {
    const entries = node.properties.map(property => {
      assert.ok(property.type === 'Property' && !property.computed && property.kind === 'init', 'Invalid catalog metadata');
      return [property.key.name ?? literal(property.key), literal(property.value)];
    });
    unique(entries.map(([key]) => key), 'catalog metadata keys');
    return Object.fromEntries(entries);
  }
  throw new Error('Expected literal catalog metadata');
}

function catalogDefinition(files) {
  const code = files.get('js/productCatalogDiscovery.js');
  assert.ok(code, 'Missing catalog discovery module');
  const declarations = parseModule(code.toString('utf8')).body
    .flatMap(node => (node.declaration ?? node).declarations ?? []);
  function declared(name) {
    const matches = declarations.filter(item => item.id?.name === name);
    assert.equal(matches.length, 1, `Missing or duplicate catalog declaration ${name}`);
    return literal(matches[0].init);
  }
  return { topics: declared('topics'), related: declared('related') };
}

function assessManifest(manifest, files, registrations) {
  const profile = profiles.get(manifest?.profile);
  assert.ok(profile, 'Use a recognized V3, V3.1 or V3.2 internal candidate manifest');
  unique(registrations.map(record => record.id), 'registered entries');
  const entries = registrations.filter(record => record.profiles.includes(profile));
  const ids = unique(manifest.testIds, 'manifest catalog');
  const relatedIds = unique(manifest.relatedPracticeIds, 'manifest related practices');
  compare(ids, entries.filter(record => record.placement === 'catalog').map(record => record.id), 'Catalog does not match its admission list');
  compare(relatedIds, entries.filter(record => record.placement === 'related').map(record => record.id), 'Related practices do not match their admission list');
  compare(manifest.files.map(file => file.path), files.keys(), 'Artifact file map differs from its manifest');
  const routes = { '/': 'index.html', '/candidate/': 'candidate/index.html' };
  for (const record of entries) {
    assert.ok(Object.hasOwn(modeRoutes, record.mode), `${record.id}: unknown content mode`);
    assert.equal(record.status, 'candidate-reviewed', `${record.id}: candidate review required`);
    assert.equal(record.publication, 'pending', `${record.id}: registry cannot authorize public release`);
    assert.deepEqual(record.approvals, { rights: 'pending', professional: 'pending', privacy: 'pending', release: 'pending' },
      `${record.id}: technical registry has no formal signoff authority`);
    assert.ok(['session-only', 'opt-in-draft-and-summary'].includes(record.privacy), `${record.id}: missing storage policy`);
    if (record.mode !== 'weighted') assert.equal(record.privacy, 'session-only', `${record.id}: invalid practice storage`);
    const route = `/candidate/${modeRoutes[record.mode]}/${record.id}/`;
    routes[route] = `${route.slice(1)}index.html`;
    if (record.variantRoute) {
      assert.ok(validId(record.variantRoute), `${record.id}: invalid variant route ID`);
      const variant = `/candidate/${modeRoutes[record.mode]}/${record.variantRoute}/`;
      assert.ok(!Object.hasOwn(routes, variant), `${record.id}: duplicate variant route`);
      routes[variant] = `${variant.slice(1)}index.html`;
    }
  }
  assert.deepEqual(manifest.routes, routes, 'Artifact contains a missing, wrong or unadmitted route');
  for (const file of Object.values(routes)) assert.ok(files.has(file), `Missing route file ${file}`);
  return { profile, entries };
}

function validateTopics(files, manifest, entries) {
  const { topics, related } = catalogDefinition(files);
  unique(topics.map(topic => topic.id), 'themes');
  const topicById = new Map();
  for (const topic of topics) {
    assert.ok(present(topic.title) && topic.tests.length, `Empty topic ${topic.id}`);
    for (const id of unique(topic.tests, `theme ${topic.id}`)) {
      assert.ok(!topicById.has(id), `${id}: duplicate theme assignment`);
      topicById.set(id, { id: topic.id, title: topic.title });
    }
  }
  compare(topicById.keys(), manifest.testIds, 'Every catalog item needs one known theme');
  const byId = new Map(entries.map(record => [record.id, record]));
  function add(source, targets, allowed) {
    assert.ok(byId.has(source), `${source}: unregistered recommendation source`);
    for (const target of unique(targets, `${source} recommendations`)) {
      assert.ok(source !== target && allowed(byId.get(target)), `${source}: invalid recommendation ${target}`);
    }
  }
  for (const [id, targets] of Object.entries(related)) {
    assert.equal(byId.get(id)?.mode, 'weighted', `${id}: invalid editorial recommendation source`);
    add(id, targets, target => target?.mode === 'weighted' && target.placement === 'catalog');
  }
  function checkLink(source, module, target) {
    add(source, [target], Boolean);
    const destination = byId.get(target);
    const href = `/candidate/${modeRoutes[destination.mode]}/${target}/`;
    assert.ok(files.get(module)?.includes(href), `${source}: missing report link ${href}`);
    related[source] = [...(related[source] ?? []), target];
    unique(related[source], `${source} recommendations`);
  }
  const profile = profiles.get(manifest.profile);
  for (const record of entries) {
    for (const [module, target] of [...record.links ?? [], ...record.linksByProfile?.[profile] ?? []]) {
      checkLink(record.id, module, target);
    }
    if (record.origin) checkLink(...record.origin, record.id);
  }
  return { topicById, related };
}

function validateStorage(files, entries) {
  const names = ['readCandidateDraft', 'writeCandidateDraft', 'clearCandidateDraft', 'saveCandidateReport'];
  const sessionOnly = entries.filter(record => record.mode === 'weighted' && record.privacy === 'session-only').map(record => record.id);
  const code = files.get('js/productStorage.js');
  assert.ok(code, 'Missing weighted storage module');
  const functions = parseModule(code.toString('utf8')).body.map(node => node.declaration);
  for (const name of names) {
    const fn = functions.find(node => node?.id?.name === name);
    const first = fn?.body.body[0];
    const call = first?.type === 'IfStatement' ? first.test : null;
    assert.equal(call?.callee?.property?.name, 'includes', `${name}: missing session-only storage guard`);
    compare(literal(call.callee.object), sessionOnly, `${name}: storage policy differs from registered scope`);
  }
}

function validateVersions(bank, mode) {
  const axes = versionAxes[mode];
  const versions = bank.versions ?? {};
  compare(Object.keys(versions), axes, `${bank.id}: wrong version axes`);
  unique(Object.values(versions), `${bank.id} versions`);
  for (const axis of axes) {
    const embeddedAxis = /-(content|scoring|report|routing|ending|interaction)-v\d+$/u.exec(versions[axis])?.[1];
    assert.ok(!embeddedAxis || embeddedAxis === axis, `${bank.id}: ${axis} version looks like ${embeddedAxis}`);
  }
  return Object.fromEntries(axes.map(axis => [axis, versions[axis]]));
}

function validateQuestions(bank, mode) {
  assert.ok(Array.isArray(bank.questions) && bank.questions.length, `${bank.id}: empty questions`);
  const ids = unique(bank.questions.map(question => question.id), `${bank.id} questions`);
  const weighted = mode === 'weighted';
  const results = weighted ? Object.keys(bank.results ?? {}) : [];
  const used = new Set();
  if (weighted) assert.ok(results.length > 0 && present(bank.reportKind), `${bank.id}: missing weighted results`);
  if (Object.hasOwn(bank, 'questionCount')) assert.equal(bank.questionCount, ids.length, `${bank.id}: wrong question count`);
  for (const question of bank.questions) {
    assert.ok(present(question.question ?? question.prompt) && question.options?.length > 1, `${question.id}: incomplete question`);
    const options = unique(question.options.map(option => option.id), `${question.id} options`);
    if (!weighted) assert.ok(options.includes(question.correctOptionId), `${question.id}: invalid correct option`);
    if (mode === 'observation') {
      const { kind, before, after } = question.visual ?? {};
      assert.ok(kind === 'observation-pair' && before?.length === 4 && after?.length === 4 && options.length === 4,
        `${question.id}: malformed observation pair`);
      const different = before.flatMap((mark, i) => JSON.stringify(mark) === JSON.stringify(after[i]) ? [] : [options[i]]);
      assert.deepEqual(different, [question.correctOptionId], `${question.id}: observation answer disagrees with marked changes`);
    }
    if (weighted) assert.ok(!Object.hasOwn(question, 'correctOptionId'), `${question.id}: weighted question uses correctness`);
    for (const option of question.options) {
      assert.ok(present(option.text), `${option.id}: missing option text`);
      if (!weighted) assert.ok(!Object.hasOwn(option, 'scores'), `${option.id}: wrong scoring mode`);
      else {
        const weights = Object.entries(option.scores ?? {});
        assert.ok(weights.some(([, score]) => score > 0), `${option.id}: no positive weight`);
        for (const [key, score] of weights) {
          assert.ok(results.includes(key) && Number.isSafeInteger(score) && score >= 0, `${option.id}: invalid weight for ${key}`);
          if (score > 0) used.add(key);
        }
      }
    }
  }
  if (weighted) compare(used, results, `${bank.id}: unused weighted result`);
  return { unit: 'questions', count: ids.length, ids };
}

export function validateBank(bank, mode, engineId) {
  assert.equal(bank?.id, engineId, `${engineId}: wrong content export`);
  assert.ok(present(bank.name), `${engineId}: missing name`);
  if (['memory', 'correctness', 'observation'].includes(mode)) {
    assert.equal(bank.mode, mode === 'observation' ? 'correctness' : mode, `${engineId}: wrong scoring mode`);
  }
  else assert.equal(bank.mode, undefined, `${engineId}: unexpected scoring mode`);
  const versions = validateVersions(bank, mode);
  let items;
  if (mode === 'memory') {
    const tokens = new Set(unique(bank.tokens.map(token => token.id), `${engineId} tokens`));
    const ids = unique(bank.rounds.map(round => round.id), `${engineId} rounds`);
    assert.ok(ids.length && tokens.size && bank.repeatPolicy === 'allow', `${engineId}: malformed recall rules`);
    for (const round of bank.rounds) {
      assert.ok(round.sequence?.length && round.sequence.every(token => tokens.has(token)), `${round.id}: unknown recall token`);
    }
    items = { unit: 'rounds', count: ids.length, ids };
  } else if (mode === 'branching') {
    const scenes = unique(Object.keys(bank.scenes ?? {}), `${engineId} scenes`);
    const endings = unique(Object.keys(bank.endings ?? {}), `${engineId} endings`);
    unique([...scenes, ...endings], `${engineId} story nodes`);
    assert.ok(scenes.includes(bank.start) && endings.length, `${engineId}: invalid story start or endings`);
    const visited = new Set();
    function explore(id, ancestors) {
      assert.ok(!ancestors.includes(id), `${engineId}: cycle at ${id}`);
      if (visited.has(id)) return;
      visited.add(id);
      const node = bank.scenes[id] ?? bank.endings[id];
      assert.ok(present(node.title) && node.paragraphs?.length && node.paragraphs.every(present), `${id}: missing story copy`);
      if (endings.includes(id)) {
        assert.ok(present(node.consequence) && !Object.hasOwn(node, 'options'), `${id}: malformed ending`);
        return;
      }
      assert.ok(present(node.prompt) && node.options?.length > 1, `${id}: incomplete scene`);
      unique(node.options.map(option => option.id), `${id} choices`);
      for (const option of node.options) {
        assert.ok(present(option.label) && !Object.hasOwn(option, 'scores') &&
          (scenes.includes(option.next) || endings.includes(option.next)), `${option.id}: invalid story choice or destination`);
        explore(option.next, [...ancestors, id]);
      }
    }
    explore(bank.start, []);
    compare(visited, [...scenes, ...endings], `${engineId}: unreachable scene or ending`);
    items = { unit: 'scenes', count: scenes.length, ids: scenes, endings };
  } else if (mode === 'unscored') {
    const ids = unique(bank.choices.map(choice => choice.id), `${engineId} choices`);
    assert.ok(ids.length && bank.choices.every(choice => present(choice.title) && present(choice.stop) &&
      !Object.hasOwn(choice, 'scores')), `${engineId}: invalid unscored choice`);
    items = { unit: 'choices', count: ids.length, ids };
  } else {
    items = validateQuestions(bank, mode);
  }
  return { versions, items };
}

const assetPath = path => typeof path === 'string' && /^assets\/(?:[\w-]+\/)*[\w-]+\.(?:webp|png|svg)$/u.test(path);
function staticCard(files, id) {
  const html = files.get('candidate/index.html').toString('utf8');
  const card = html.match(new RegExp(`<a\\s[^>]*data-internal-practice="${id}"[^>]*>[\\s\\S]*?<\\/a>`, 'u'))?.[0];
  assert.ok(card, `${id}: missing emitted catalog card`);
  return card;
}

async function describeGeneration(load, module, bank) {
  const policy = await load(module, 'memoryContinuationPolicy');
  const create = await load(module, 'createMemoryContinuation');
  const versions = validateVersions({ id: bank.id, versions: policy.versions }, 'memory');
  compare(unique(policy.digits, `${bank.id} generated tokens`), bank.tokens.map(token => token.id), `${bank.id}: generator uses unknown tokens`);
  assert.ok(Number.isSafeInteger(policy.seedMax) && policy.seedMax > 0 &&
    Number.isSafeInteger(policy.groupLimit) && policy.groupLimit > 0, `${bank.id}: unbounded or invalid generation policy`);
  assert.equal(versions.scoring, bank.versions.scoring, `${bank.id}: generated practice changes the scorer`);
  assert.notEqual(versions.content, bank.versions.content, `${bank.id}: generated content requires a separate version`);
  const sample = create(0).next();
  assert.deepEqual(sample, create(0).next(), `${bank.id}: generator must reproduce the same synthetic seed`);
  const checked = validateBank(sample.test, 'memory', bank.id);
  assert.deepEqual(checked.versions, versions, `${bank.id}: generated bank differs from policy version`);
  assert.deepEqual(sample.test.rounds.map(round => round.sequence.length), policy.roundLengths, `${bank.id}: generated length differs from policy`);
  assert.ok(Number.isInteger(policy.repeatedRound) && policy.repeatedRound > 0 && policy.repeatedRound <= policy.roundLengths.length,
    `${bank.id}: invalid repeated round policy`);
  return { versions, groupLimit: policy.groupLimit, roundLengths: policy.roundLengths, repeatedRound: policy.repeatedRound,
    sample: { id: sample.id, items: checked.items } };
}

async function readEntries(manifest, files, entries, discovery, context) {
  const staging = await mkdtemp(join(await realpath(tmpdir()), 'mindquiz-content-registry-'));
  // Import only this verified build's allowlisted source modules, using its Map
  // of bytes so inspection cannot race a replaced file on the artifact path.
  try {
    await mkdir(join(staging, 'js'));
    await writeFile(join(staging, 'package.json'), '{"type":"module"}\n');
    const modules = [...files].filter(([path]) => /^js\/[\w-]+\.js$/u.test(path));
    await Promise.all(modules.map(([path, bytes]) => writeFile(join(staging, path), bytes)));
    async function load(path, name) {
      assert.ok(/^js\/[\w-]+\.js$/u.test(path) && Object.hasOwn(manifest.imports, path) && files.has(path), `Missing registered module ${path}`);
      const module = await import(pathToFileURL(join(staging, path)).href);
      assert.ok(Object.hasOwn(module, name), `${path}: missing export ${name}`);
      return module[name];
    }
    const weightedBank = await load('js/productContent.js', 'listCandidateTests');
    const banks = weightedBank();
    const { topicById, related } = discovery;
    compare(unique(banks.map(bank => bank.id), 'emitted weighted records'),
      entries.filter(record => record.mode === 'weighted').map(record => record.id), 'Weighted runtime registration mismatch');
    const candidateTopic = await load('js/productArt.js', 'candidateTopic');
    const characterArt = await load('js/productArt.js', 'candidateCharacterArt');
    const fromUrl = url => relative(staging, fileURLToPath(url)).split(sep).join('/');
    const entriesById = new Map(entries.map(record => [record.id, record]));
    const resultEntries = [];
    for (const id of [...manifest.testIds, ...manifest.relatedPracticeIds]) {
      const record = entriesById.get(id);
      const bank = record.mode === 'weighted' ? banks.find(bank => bank.id === id) : await load(...record.bank);
      const result = validateBank(bank, record.mode, id);
      const { cover, mode, placement } = record;
      const path = `/candidate/${modeRoutes[mode]}/${id}/`;
      const assets = cover ? [cover] : [];
      let synopsis = bank.summary ?? bank.introduction;
      if (cover) assert.ok(assetPath(cover), `${id}: invalid cover path`);
      if (mode === 'weighted') {
        assert.equal(fromUrl(candidateTopic(id)?.cover), cover, `${id}: cover disagrees with runtime art`);
        if (bank.reportKind === 'character') {
          for (const key of Object.keys(bank.results)) {
            const portrait = characterArt(key);
            if (portrait) assets.push(fromUrl(portrait));
          }
        }
      } else if (placement === 'catalog') {
        const card = staticCard(files, id);
        assert.ok(card.includes(`href="${path}"`), `${id}: invalid catalog link`);
        assert.equal(card.match(/<img\b[^>]*\bsrc="([^"]+)"/u)?.[1], cover ? '/' + cover : undefined, `${id}: wrong catalog cover`);
        synopsis ??= card.match(/<\/strong><span>([^<]+)<\/span>/u)?.[1];
      }
      assert.ok(present(synopsis), `${id}: missing content synopsis`);
      for (const asset of assets) {
        const bytes = files.get(asset);
        assert.ok(assetPath(asset) && bytes?.length, `${id}: missing resource ${asset}`);
        if (asset.endsWith('.webp')) assert.ok(bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
          `${id}: invalid WebP resource ${asset}`);
      }
      const source = await sourceReadiness(record, assets, files, context.sourceRoot);
      let variants;
      if (record.variants) {
        const variantBank = await load(...record.variants);
        variants = Array.isArray(variantBank) ? variantBank.map(variant => ({ id: variant.id, ...validateBank(variant.test, mode, id) }))
          : [{ id: variantBank.id, ...validateBank(variantBank, mode, variantBank.id) }];
        unique(variants.map(variant => variant.id), `${id} variants`);
        if (record.variantRoute) {
          assert.equal(variantBank.id, record.variantRoute, `${id}: variant route mismatch`);
          variants[0].route = `/candidate/${modeRoutes[mode]}/${record.variantRoute}/`;
        }
        unique([result.versions.content, ...variants.map(variant => variant.versions.content)], `${id} material versions`);
      }
      const generation = record.generatedFrom && profiles.get(manifest.profile) !== 'v3'
        ? await describeGeneration(load, record.generatedFrom, bank) : null;
      const presentation = record.presentationByProfile?.[profiles.get(manifest.profile)];
      const modules = [manifest.routes[path], ...record.contentSources, ...record.reportSources,
        ...(record.variants ? [record.variants[0]] : []), ...(generation ? [record.generatedFrom] : [])];
      if (presentation) {
        const version = await load(...presentation);
        assert.ok(validId(version) && /-presentation-v\d+$/u.test(version), `${id}: invalid presentation version`);
        result.versions.presentation = version;
        modules.push(presentation[0]);
      }
      const scoring = mode === 'observation' ? 'correctness' : mode === 'branching' ? 'branch-routing' : mode;
      const readiness = await contentReadiness(record, source, modules, files, context);
      resultEntries.push({ id, name: bank.name, summary: synopsis, mode, scoring, topic: topicById.get(id) ?? null, route: path, placement,
        ...result, ...(variants ? { variants } : {}), ...(generation ? { generation } : {}), assets, rights: record.rights, storage: record.privacy,
        recommendations: related[id] ?? [], admission: record.status, publication: record.publication, readiness });
    }
    return resultEntries;
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

export async function validateArtifactRegistry(manifest, files, { registrations = registry, sourceRoot = root } = {}) {
  const { profile, entries } = assessManifest(manifest, files, registrations);
  const discovery = validateTopics(files, manifest, entries);
  validateStorage(files, entries);
  const context = await artifactReadiness(profile, manifest, sourceRoot);
  const checked = await readEntries(manifest, files, entries, discovery, context);
  verifyFileIntegrity(manifest, files);
  return { profile, artifact: context.artifact, entries: checked };
}
