import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { request } from 'node:http';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { buildCandidate } from '../../scripts/build-candidate.mjs';
import { buildInternalCandidate } from '../../scripts/build-internal-candidate.mjs';
import { startCandidateArtifact } from '../../scripts/serve-candidate-artifact.mjs';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';
import { startContentInspector } from '../../scripts/serve-content-inspector.mjs';
import { stagePublicSite } from '../../scripts/stage-public-site.mjs';
import { reserved } from '../../scripts/content-workbench/site.mjs';
import { allTests } from '../../js/data.js';

const work = await mkdtemp(join(await realpath(tmpdir()), 'mq-authoring-boundary-'));
test.after(() => rm(work, { recursive: true, force: true }));
const leaked = /content-workbench|resume-task|night-shop|rain-radio|雨停之前，你会留下哪段|打烊前，你会为朋友|打断之后，怎样接上手头的事|editor\.js|workbench-|admissions\.json|草稿工作台|internal\/runtime/u;
const hidden = ['/content-workbench/', '/content-workbench/editor.js', '/content-workbench/contract.js',
  '/internal/start.js', '/internal/runtime.js', '/candidate/tests/resume-task/', '/docs/evidence/v33/cases/admissions.json',
  '/scripts/content-workbench/examples/resume-task.json', '/scripts/content-workbench/admissions.json',
  '/scripts/content-workbench/examples/night-shop.json', '/candidate/tests/night-shop/',
  '/scripts/content-workbench/examples/rain-radio.json', '/candidate/tests/rain-radio/'];

async function checkFiles(folder, paths) {
  for (const path of paths) {
    assert.doesNotMatch(path, leaked);
    if (!/\.(webp|jpg|png)$/u.test(path)) {
      assert.equal(leaked.test(await readFile(join(folder, path), 'utf8')), false, path);
    }
  }
}

test('historical and research identifiers stay reserved without shipping the banks', async () => {
  assert.equal(allTests.length, 30);
  for (const id of [...allTests.map(row => row.id), 'big-five', 'career-interests', 'logic-challenge-set-2',
    'decision-checklist', 'pair-planning']) assert.ok(reserved.includes(id), id);
  const path = join(work, 'legacy');
  await checkFiles(path, await stagePublicSite(path, { admin: true, recharge: true }));
});

for (const [profile, count] of [['five', 5], ['six', 6], ['v32', 12]]) {
  test(profile + ' has no access to the editor, drafts, reviews or D runtime', async t => {
    const path = join(work, profile);
    const five = profile === 'five';
    const manifest = five ? await buildCandidate(path) : await buildInternalCandidate(path, { profile });
    assert.equal(manifest.testIds.length, count);
    assert.doesNotMatch(JSON.stringify(manifest), leaked);
    await checkFiles(path, manifest.files.map(file => file.path));
    const site = five ? await startCandidateArtifact({ root: path }) : await startInternalCandidate(path, { profile });
    t.after(() => site.close());
    for (const key of hidden) assert.equal((await fetch(site.origin + key)).status, 404, key);
    t.diagnostic(JSON.stringify({ profile, count, files: manifest.files.length,
      manifestSha256: createHash('sha256').update(JSON.stringify(manifest, null, 2) + '\n').digest('hex') }));
    if (profile !== 'v32') return;
    const review = await startContentInspector({ profile, directory: path });
    t.after(() => review.close());
    assert.notEqual(review.origin, site.origin);
    const url = review.origin + '/content-workbench/';
    const response = await fetch(url);
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.match(html, /草稿工作台/);
    assert.doesNotMatch(html, /打断之后，怎样接上手头的事|<script[^>]*>[^<]+<\/script>/u);
    assert.match(response.headers.get('content-security-policy'), /connect-src 'none'/u);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(await new Promise((done, fail) => {
      request(url, { headers: { Host: 'foreign.invalid' } }, res => {
        res.resume();
        done(res.statusCode);
      }).on('error', fail).end();
    }), 403);
    for (const method of ['POST', 'PUT', 'DELETE']) assert.equal((await fetch(url, { method })).status, 405);
    for (const key of ['/admin.html', '/js/data.js', '/api/user/me', '/candidate/', '/content-workbench/site.mjs',
      '/content-workbench/%2e%2e%2fpackage.json', ...hidden.slice(3)]) {
      assert.equal((await fetch(review.origin + key)).status, 404, key);
    }
  });
}
