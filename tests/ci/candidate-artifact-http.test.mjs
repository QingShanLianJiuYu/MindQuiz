import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { startCandidateArtifact } from '../../scripts/serve-candidate-artifact.mjs';

const buildScript = fileURLToPath(new URL('../../scripts/build-candidate.mjs', import.meta.url));

test('standalone HTTP host serves the verified bytes and only the release paths', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'mindquiz-rc-http-'));
  const root = join(temp, 'artifact');
  let site;
  try {
    execFileSync(process.execPath, [buildScript, root]);
    site = await startCandidateArtifact({ root });
    const { files, routes } = site.manifest;
    const byPath = new Map(files.map(file => [file.path, file]));
    const requests = new Map(files.map(file => ['/' + file.path, file]));
    for (const [route, file] of Object.entries(routes)) requests.set(route, byPath.get(file));
    for (const id of site.manifest.testIds) {
      const route = '/candidate/tests/' + id;
      requests.set(route + '/', byPath.get(routes[route] ?? routes[route + '/']));
      requests.set(route, byPath.get(routes[route] ?? routes[route + '/']));
    }

    for (const [path, file] of requests) {
      const response = await fetch(site.origin + path);
      assert.equal(response.status, 200, path);
      assert.equal(response.headers.get('content-length'), String(file.bytes), path);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      assert.match(response.headers.get('content-security-policy'), /connect-src 'none'/);
      assert.equal(response.headers.has('set-cookie'), false, path);
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256, path);
    }

    const head = await fetch(site.url, { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal((await head.arrayBuffer()).byteLength, 0);
    assert.equal(head.headers.get('content-type'), 'text/html; charset=utf-8');
    const redirect = await fetch(site.origin + '/candidate', { redirect: 'manual' });
    assert.equal(redirect.status, 302);
    assert.equal(redirect.headers.get('location'), '/candidate/');

    const excluded = [
      '/api/health', '/api/auth/status', '/api/points/consume', '/api/orders/create',
      '/js/data.js', '/js/main.js', '/js/auth.js', '/js/admin.js', '/js/paywall.js',
      '/admin.html', '/recharge.html', '/assets/pay.jpg', '/artifact-manifest.json',
      '/candidate/tests/big-five', '/candidate/tests/unknown', '/docs/QA.md', '/server/package.json',
      '/js/productDailyReset.js', '/js/productStudyRecall.js',
      ...['big-five', 'logic-challenge', 'sequence-memory', 'career-interests', 'pair-planning', 'decision-checklist',
        'daily-reset-reflection', 'study-recall-practice']
        .map(id => `/candidate/research/${id}/`),
    ];
    for (const path of excluded) {
      const denied = await fetch(site.origin + path);
      assert.equal(denied.status, 404, path);
      await denied.arrayBuffer();
    }
    const rejected = await fetch(site.url, { method: 'POST' });
    assert.equal(rejected.status, 405);
    assert.equal(rejected.headers.get('allow'), 'GET, HEAD');
    const unsupportedHost = await new Promise((done, fail) => {
      request(site.url, { headers: { Host: 'invalid.test' } }, response => {
        response.resume();
        done(response.statusCode);
      }).on('error', fail).end();
    });
    assert.equal(unsupportedHost, 403);

    // Replacing the directory on disk cannot change bytes already verified by this listener.
    await writeFile(join(root, 'index.html'), 'tampered release fixture');
    const intact = await fetch(site.origin + '/');
    const body = Buffer.from(await intact.arrayBuffer());
    assert.equal(createHash('sha256').update(body).digest('hex'), byPath.get('index.html').sha256);
    await assert.rejects(startCandidateArtifact({ root }), /Unexpected candidate shell file: index\.html/);
  } finally {
    await site?.close();
    await rm(temp, { recursive: true, force: true });
  }
});
