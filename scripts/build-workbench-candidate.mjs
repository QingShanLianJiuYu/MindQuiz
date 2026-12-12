import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { dirname, join, posix, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { listCandidateTests, buildCandidateReport } from '../js/productContent.js';
import { TestEngine } from '../js/tests.js';
import { visitLocalModule } from './candidate-build/policy.mjs';
import { startCandidateLoopback } from './candidate-delivery/loopback.mjs';
import { artifactReadiness, contentReadiness, verifyFileIntegrity } from './content-registry/readiness.mjs';
import { validateBank } from './content-registry/validate.mjs';
import { embed, reserved, runtimeFiles } from './content-workbench/site.mjs';
import { MAX_BYTES, parseDraft, reachability, toTest, validateSource, verifyVersions } from './content-workbench/contract.js';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const workbench = join(root, 'scripts/content-workbench');
const register = 'scripts/content-workbench/admissions.json';
const metadata = 'internal-manifest.json';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = (path, buffer) => ({ path, bytes: buffer.length, sha256: sha(buffer) });
const encode = data => Buffer.from(JSON.stringify(data, null, 2) + '\n');

function local() {
  assert.notEqual(process.env.NODE_ENV, 'production', '仅限本机内部复核。');
}

async function regular(path, limit = MAX_BYTES) {
  const stat = await lstat(path);
  assert.ok(stat.isFile() && stat.size <= limit && await realpath(path) === path, '需要限定大小的普通文件。');
  const bytes = await readFile(path);
  assert.ok(bytes.length <= limit, '文件过大。');
  return bytes;
}

// Only repository review data can admit a particular export. Never take a
// review path, script, score oracle or storage permission from an import.
async function admission(digest) {
  const rows = JSON.parse(await regular(join(root, register)));
  for (const key of ['id', 'file', 'sha256']) {
    assert.equal(new Set(rows.map(row => row[key])).size, rows.length, '重复的内部候选登记字段 ' + key);
  }
  const matches = rows.filter(row => row.sha256 === digest);
  assert.equal(matches.length, 1, '找不到对应原始文件摘要的独立准入记录。');
  const row = matches[0];
  assert.ok(row.scope === 'internal-only' && /^[\w-]+\.json$/u.test(row.file) &&
    /^docs\/evidence\/v[0-9]+\/(?:[\w-]+\/)+[\w-]+\.md$/u.test(row.review));
  const review = await regular(join(root, row.review));
  assert.deepEqual(review.toString().split(/\r?\n/u).filter(line => line.startsWith('D-SHA256 ')), ['D-SHA256 ' + row.sha256], '审读记录未绑定此文件。');
  const original = await regular(join(workbench, 'examples', row.file));
  assert.equal(sha(original), digest, '已登记的原始导出文件发生变化。');
  return { row, original, review: proof(row.review, review) };
}

function scoreChecks(test, vectors) {
  const keys = Object.keys(test.results);
  const covered = new Set();
  assert.ok(Array.isArray(vectors) && vectors.length && vectors.length <= 128);
  for (const [choices, expected] of vectors) {
    assert.equal(choices.length, test.questions.length);
    assert.equal(expected.length, keys.length);
    const engine = new TestEngine();
    engine.startTest(test);
    choices.forEach((answer, index) => assert.equal(engine.selectAnswer(index, answer), true));
    const result = engine.calculateResult();
    assert.deepEqual(keys.map(key => result.allScores.find(row => row.key === key).score), expected);
    const report = buildCandidateReport(test, result, engine.answers);
    const top = Math.max(...expected);
    const winners = keys.filter((_, i) => expected[i] === top);
    const near = keys.filter((_, i) => winners.length === 1 && test.nearScoreGap === 1 && expected[i] > 0 && expected[i] === top - 1);
    assert.deepEqual(report.winners.map(item => item.key), winners);
    assert.deepEqual((report.near ?? []).map(item => item.key), near);
    winners.forEach(key => covered.add(key));
  }
  assert.equal(covered.size, keys.length, '独立预期须覆盖所有报告方向。');
}

function importsFor(files) {
  const imports = {};
  for (const [path, buffer] of files) {
    if (!path.endsWith('.js')) continue;
    const dependencies = new Set();
    visitLocalModule(buffer.toString(), path, node => {
      assert.notEqual(node.type, 'ImportExpression', '不允许动态加载。');
      if (!node.source || !['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(node.type)) return;
      const id = node.source.value;
      assert.match(id, /^\.{1,2}\//u);
      const dependency = new URL(id, 'https://internal.invalid/' + path).pathname.slice(1);
      assert.ok(files.has(dependency), '内部候选缺少模块 ' + dependency);
      dependencies.add(dependency);
    });
    imports[path] = [...dependencies].sort();
  }
  const seen = new Set();
  function visit(path) {
    if (seen.has(path)) return;
    seen.add(path);
    imports[path].forEach(visit);
  }
  visit('internal/start.js');
  assert.equal(seen.size, Object.keys(imports).length, '有未使用的候选模块。');
  return imports;
}

async function materialize(bytes) {
  const item = parseDraft(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  validateSource(item, listCandidateTests());
  assert.ok(!reserved.includes(item.id) || item.source?.id === item.id, 'ID 与其他题库冲突。');
  assert.ok(await verifyVersions(item), '内容和版本摘要不符。');
  const test = toTest(item);
  const { versions, items } = validateBank(test, 'weighted', item.id);
  const { row, review } = await admission(sha(bytes));
  assert.equal(row.id, item.id);
  const outcomes = reachability(item);
  assert.ok(Object.values(outcomes).every(value => value.status === 'reachable'), '存在未证实可达的结果。');
  scoreChecks(test, row.vectors);

  const themes = [item.theme, ...Object.values(item.results).map(result => result.asset)];
  const files = new Map();
  for (const [path, content] of await runtimeFiles(themes)) {
    files.set(path.replace(/^content-workbench\//u, 'internal/'), content);
  }
  files.set('internal/start.js', await regular(join(workbench, 'start.js')));
  files.set('index.html', embed(await regular(join(workbench, 'candidate.html')), item));
  const approvals = { rights: 'pending', professional: 'pending', privacy: 'pending', release: 'pending' };
  const source = { status: 'recorded', scope: 'internal-candidate-only', draftSha256: row.sha256, review,
    emittedAssets: [...files].filter(([path]) => path.endsWith('.webp')).map(([path, body]) => proof(path, body)) };
  const record = { mode: 'weighted', id: item.id, approvals, privacy: 'session-only' };
  const manifest = {
    profile: 'mindquiz-local-weighted-v1', testIds: [item.id], routes: { '/': 'index.html' },
    versions, items, revision: item.revision, recommendations: [], publication: 'pending',
    registration: { scope: row.scope, source, evidenceSha256: sha(encode(row)), vectors: row.vectors.length },
    imports: importsFor(files), files: [...files].map(([path, body]) => proof(path, body)),
  };
  verifyFileIntegrity(manifest, files);
  const context = await artifactReadiness('workbench', manifest, root);
  const readiness = await contentReadiness(record, source, ['index.html', ...Object.keys(manifest.imports)], files, context);
  return { files, manifest, receipt: { ...context.artifact, testIds: manifest.testIds, versions, items,
    readiness, engineering: { fixedVectors: row.vectors.length, outcomes }, admission: 'internal-only' } };
}

export async function buildWorkbenchCandidate(filename, destination) {
  local();
  assert.match(filename, /\.json$/iu);
  const target = resolve(destination);
  assert.ok(target !== root && !target.startsWith(root + sep) && await realpath(dirname(target)) === dirname(target),
    '请指定仓库外真实父目录下的新目录。');
  const { files, manifest } = await materialize(await regular(resolve(filename)));
  await mkdir(target, { mode: 0o700 });
  try {
    for (const [name, bytes] of files) {
      const path = join(target, name);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, bytes, { flag: 'wx' });
    }
    await writeFile(join(target, metadata), encode(manifest), { flag: 'wx' });
    return (await verifyWorkbenchCandidate(target)).receipt;
  } catch (error) {
    await rm(target, { recursive: true, force: true });
    throw error;
  }
}

export async function verifyWorkbenchCandidate(directory) {
  local();
  const target = resolve(directory);
  assert.ok(await realpath(target) === target && (await lstat(target)).isDirectory());
  const stored = await regular(join(target, metadata));
  const digest = JSON.parse(stored).registration?.source?.draftSha256;
  const { original } = await admission(digest);
  const verified = await materialize(original);
  assert.ok(encode(verified.manifest).equals(stored), '清单与登记源码重建结果不符。');
  const expected = new Map(verified.files);
  expected.set(metadata, stored);
  const directories = new Set();
  for (const name of expected.keys()) {
    for (let parent = posix.dirname(name); parent !== '.'; parent = posix.dirname(parent)) directories.add(parent);
  }
  async function visit(parent) {
    for (const entry of await readdir(join(target, parent), { withFileTypes: true })) {
      const key = posix.join(parent, entry.name);
      if (entry.isDirectory() && directories.delete(key)) await visit(key);
      else {
        const bytes = expected.get(key);
        assert.ok(entry.isFile() && bytes, '未登记的文件或链接。');
        assert.ok(bytes.equals(await regular(join(target, key), bytes.length)), '候选文件内容不符。');
        expected.delete(key);
      }
    }
  }
  await visit('');
  assert.equal(expected.size + directories.size, 0, '文件缺失。');
  return verified;
}

export async function startWorkbenchCandidate(directory) {
  const { files, manifest } = await verifyWorkbenchCandidate(directory);
  const site = await startCandidateLoopback(manifest, files);
  return { ...site, url: site.origin + '/' };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [command, destination, ...extra] = process.argv.slice(2);
  if (!command || !destination || extra.length) throw new Error('用法 node scripts/build-workbench-candidate.mjs <草稿.json|--verify|--serve> <目录>');
  if (command === '--serve') {
    const site = await startWorkbenchCandidate(destination);
    console.log(site.url);
    const close = () => site.close().catch(() => { process.exitCode = 1; });
    process.once('SIGINT', close);
    process.once('SIGTERM', close);
  } else {
    const receipt = command === '--verify' ? (await verifyWorkbenchCandidate(destination)).receipt
      : await buildWorkbenchCandidate(command, destination);
    console.log(JSON.stringify(receipt, null, 2));
  }
}
