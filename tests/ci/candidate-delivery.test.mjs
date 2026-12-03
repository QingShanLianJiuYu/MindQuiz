import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { appendFile, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const checkout = fileURLToPath(new URL('../../', import.meta.url));
const run = promisify(execFile);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const profile = process.env.MQ_DELIVERY_PROFILE ?? 'extension';

test('downloads and opens a verified self-contained candidate ZIP on loopback', { timeout: 90000 }, async t => {
  const work = await mkdtemp(join(await realpath(tmpdir()), 'mindquiz-delivery-test-'));
  t.after(() => rm(work, { recursive: true, force: true }));
  const commit = (await run('git', ['rev-parse', 'HEAD'], { cwd: checkout })).stdout.trim();
  const output = join(work, 'package');
  const { stdout } = await run(process.execPath, ['scripts/package-candidate.mjs', profile, commit, output], { cwd: checkout });
  const receipt = JSON.parse(stdout);
  assert.equal(receipt.source.commit, commit);
  assert.equal(receipt.source.checkoutDirty, false);
  assert.equal(receipt.profile, profile);
  const offered = await readFile(receipt.archive);
  const checksum = (await readFile(receipt.archive + '.sha256', 'utf8')).split(' ')[0];
  assert.equal(checksum, receipt.zipSha256);
  const archiveName = basename(receipt.archive);
  const transport = createServer((req, res) => {
    if (req.method !== 'GET' || req.url !== '/' + archiveName) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${archiveName}"` });
    res.end(offered);
  });
  transport.listen(0, '127.0.0.1');
  await once(transport, 'listening');
  t.after(() => new Promise(done => transport.close(done)));
  const response = await fetch(`http://127.0.0.1:${transport.address().port}/${archiveName}`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-disposition'), /attachment/);
  const downloaded = Buffer.from(await response.arrayBuffer());
  assert.equal(sha256(downloaded), checksum);
  const local = join(work, archiveName);
  await writeFile(local, downloaded);

  const unpacked = join(work, 'unpacked');
  await mkdir(unpacked);
  await run('unzip', ['-q', local, '-d', unpacked]);
  const embedded = JSON.parse(await readFile(join(unpacked, 'receipt.json')));
  assert.equal(embedded.manifestSha256, receipt.manifestSha256);
  const checked = await run(process.execPath, ['start.mjs', '--check'], { cwd: unpacked });
  assert.deepEqual(JSON.parse(checked.stdout), { profile, tests: receipt.testIds.length, verifiedFiles: receipt.staticFileCount });
  const listing = (await run('unzip', ['-Z1', local])).stdout.trim().split('\n');
  const toolkit = ['README.txt', 'start.mjs', 'loopback.mjs', 'receipt.json'];
  if (profile === 'v31' || profile === 'v32') {
    toolkit.push('Open-MindQuiz.cmd');
    const launcher = await readFile(join(unpacked, 'Open-MindQuiz.cmd'), 'utf8');
    assert.ok(launcher.endsWith('\r\n'));
    assert.doesNotMatch(launcher, /(?<!\r)\n|[^\x00-\x7f]/);
    assert.match(launcher, /where\.exe \$PATH:node\.exe/);
    assert.match(launcher, /"%MQ_NODE%" "%~dp0start\.mjs"/);
    assert.doesNotMatch(launcher, /powershell|ExecutionPolicy|npm |schtasks|curl|setx/i);
  }
  assert.equal(listing.length, receipt.staticFileCount + toolkit.length);
  assert.ok(listing.every(name => name.startsWith('artifact/') || toolkit.includes(name)));

  await assert.rejects(run(process.execPath, ['start.mjs', '--host=0.0.0.0'], { cwd: unpacked }), /\[--check\]/);
  const app = spawn(process.execPath, ['start.mjs'], { cwd: unpacked, stdio: ['ignore', 'pipe', 'pipe'] });
  const appExited = once(app, 'exit');
  const started = new Promise((done, fail) => {
    let output = '';
    app.stdout.on('data', data => {
      output += data;
      const url = output.match(/http:\/\/127\.0\.0\.1:\d+\/candidate\//)?.[0];
      if (url) done(new URL(url));
    });
    app.once('error', fail);
    app.once('exit', status => fail(new Error(`Launcher exited unexpectedly (${status}).`)));
  });
  try {
    const url = await started;
    const page = await fetch(url);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /MindQuiz/);
    assert.match(page.headers.get('content-security-policy'), /connect-src 'none'/);
    assert.equal((await fetch(url, { method: 'HEAD' })).status, 200);
    assert.equal((await fetch(url, { method: 'POST' })).status, 405);
    for (const route of ['/api/health', '/admin.html', '/recharge.html', '/js/data.js', '/receipt.json', '/' + receipt.manifestFile]) {
      assert.equal((await fetch(url.origin + route)).status, 404, route);
    }
    const syntheticHost = await new Promise((done, fail) => request(url, { headers: { Host: 'preview.invalid' } }, res => {
      res.resume();
      done(res.statusCode);
    }).once('error', fail).end());
    assert.equal(syntheticHost, 403);
  } finally {
    app.kill('SIGTERM');
    await appExited;
  }
  const faviconPath = 'assets/p02-r03/brand-favicon.svg';
  const favicon = join(unpacked, 'artifact', faviconPath);
  await appendFile(favicon, '\n<!-- Synthetic local edit -->\n');
  await assert.rejects(run(process.execPath, ['start.mjs', '--check'], { cwd: unpacked }), /制品文件校验失败/);
  const manifestPath = join(unpacked, 'artifact', receipt.manifestFile);
  const manifest = JSON.parse(await readFile(manifestPath));
  const changed = await readFile(favicon);
  Object.assign(manifest.files.find(file => file.path === faviconPath), { bytes: changed.length, sha256: sha256(changed) });
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  await assert.rejects(run(process.execPath, ['start.mjs', '--check'], { cwd: unpacked }), /制品清单摘要/);
});
