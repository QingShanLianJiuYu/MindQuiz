import assert from 'node:assert/strict';
import { request } from 'node:http';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { buildInternalCandidate } from '../../scripts/build-internal-candidate.mjs';
import { buildCandidate } from '../../scripts/build-candidate.mjs';
import { startCandidateArtifact } from '../../scripts/serve-candidate-artifact.mjs';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';
import { startContentInspector } from '../../scripts/serve-content-inspector.mjs';

const work = await mkdtemp(join(tmpdir(), 'mindquiz-inspector-fixture-'));
test.after(() => rm(work, { recursive: true, force: true }));
const prior = process.env.MQ_INSPECTOR_V3_ARTIFACT ?? join(work, 'v3');
const current = process.env.MQ_INSPECTOR_V31_ARTIFACT ?? join(work, 'v31');
if (!process.env.MQ_INSPECTOR_V3_ARTIFACT) await buildInternalCandidate(prior, { profile: 'v3' });
if (!process.env.MQ_INSPECTOR_V31_ARTIFACT) await buildInternalCandidate(current, { profile: 'v31' });

function requestWithHost(url, host) {
  return new Promise((done, reject) => {
    request(url, { headers: { Host: host } }, response => {
      response.resume();
      response.on('end', () => done(response.statusCode));
    }).on('error', reject).end();
  });
}

test('inspector exposes verified entries, version differences and one safe cover per covered item', async () => {
  const site = await startContentInspector({
    profile: 'v31', directory: current, baseline: { profile: 'v3', directory: prior },
  });
  try {
    assert.equal(new URL(site.url).hostname, '127.0.0.1');
    const document = await fetch(site.url);
    assert.equal(document.status, 200);
    assert.match(document.headers.get('content-security-policy'), /connect-src 'none'/);
    assert.match(document.headers.get('x-robots-tag'), /noindex/);
    assert.equal(document.headers.get('cache-control'), 'no-store');
    assert.match(await document.text(), /<h1>内容检查<\/h1>/);
    const script = await fetch(site.url + 'snapshot.js');
    assert.equal(script.status, 200);
    const body = await script.text();
    assert.equal(body.includes(current), false, 'Absolute candidate path is server-side only');
    assert.equal(body.includes(prior), false, 'Absolute comparison path is server-side only');
    const report = JSON.parse(body.match(/^export const snapshot = (.*);\n$/s)[1]);
    assert.equal(report.profile, 'v31');
    assert.equal(report.entries.length, 13);
    const find = id => report.entries.find(entry => entry.id === id);
    const memory = find('sequence-memory');
    assert.equal(memory.generation.groupLimit, 12);
    assert.deepEqual(report.comparison.added, ['observation-challenge', 'tide-letter-story']);
    assert.deepEqual(report.comparison.changed.map(row => row.id), ['sequence-memory']);
    const observation = find('observation-challenge');
    assert.deepEqual(observation.items, { unit: 'questions', count: 4, ids: ['OBS-01', 'OBS-02', 'OBS-03', 'OBS-04'] });
    assert.ok(!Object.hasOwn(observation, 'questions'));
    assert.equal(find('daily-reset-reflection').placement, 'related');
    assert.equal(find('daily-reset-reflection').cover, null);
    assert.equal(observation.publication, 'pending');
    assert.match(observation.rights.content.evidence, /^docs\//);
    const picture = await fetch(site.origin + observation.cover);
    assert.equal(picture.status, 200);
    assert.equal(picture.headers.get('content-type'), 'image/webp');
    assert.equal(Buffer.from(await picture.arrayBuffer()).toString('ascii', 8, 12), 'WEBP');
    assert.equal(await requestWithHost(site.url, 'localhost'), 403);
    assert.equal((await fetch(site.url, { method: 'POST' })).status, 405);
    for (const path of [
      '/docs/CONTENT.md', '/scripts/content-registry/registrations.mjs', '/api/user/me', '/admin.html', '/recharge.html',
      '/js/productObservationContent.js', '/candidate/', '/internal-manifest.json',
      '/content-inspector/covers/nonexistent.webp',
    ]) assert.equal((await fetch(site.origin + path)).status, 404, path);
  } finally {
    await site.close();
  }
});

test('artifact verification gates the whole inspector instead of serving a partial register', async () => {
  const invalid = join(work, 'invalid');
  await cp(current, invalid, { recursive: true, errorOnExist: true });
  await writeFile(join(invalid, 'assets/internal-candidate/observation-challenge.webp'), 'invalid controlled fixture');
  await assert.rejects(startContentInspector({ profile: 'v31', directory: invalid }), /Unverified internal artifact file: assets\/internal-candidate\/observation-challenge\.webp/);
});

test('ordinary five and internal candidate products do not serve the separate inspector', async () => {
  const five = join(work, 'five');
  await buildCandidate(five);
  const ordinary = await startCandidateArtifact({ root: five });
  const internal = await startInternalCandidate(current, { profile: 'v31' });
  try {
    for (const site of [ordinary, internal]) {
      for (const path of ['/content-inspector/', '/content-inspector/snapshot.js', '/content-inspector/inspector.css']) {
        assert.equal((await fetch(site.origin + path)).status, 404, path);
      }
    }
  } finally {
    await ordinary.close();
    await internal.close();
  }
});
