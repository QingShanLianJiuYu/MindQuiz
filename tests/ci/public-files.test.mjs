import assert from 'node:assert/strict';
import { lstat, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { stagePublicSite } from '../../scripts/stage-public-site.mjs';

async function workspace(t) {
  const root = await mkdtemp(join(tmpdir(), 'mindquiz-public-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

function staticImports(source) {
  return Array.from(source.matchAll(/^import\s+(?:.+?\s+from\s+)?['"](\.\/[^'"]+)['"]/gm), match => match[1]);
}

test('homepage artifact includes static module dependencies and only its declared public files', async t => {
  const root = await workspace(t);
  const output = join(root, 'site');
  const files = await stagePublicSite(output);
  const reachable = new Set(['js/main.js']);
  for (const file of reachable) {
    const module = await readFile(join(output, file), 'utf8');
    for (const reference of staticImports(module)) {
      const dependency = resolve(output, dirname(file), reference);
      reachable.add(dependency.slice(output.length + 1));
    }
  }
  assert.deepEqual(files.toSorted(), ['index.html', 'favicon.svg', 'css/style.css', ...reachable].toSorted());
  const entries = await readdir(output, { recursive: true, withFileTypes: true });
  assert.equal(entries.filter(entry => entry.isFile()).length, files.length);
  for (const absent of ['docs', 'server', 'deploy', '.git', 'admin.html', 'recharge.html', 'assets',
    'js/productContent.js', 'js/productBigFiveItems.js', 'js/productLogic.js', 'css/product-logic.css', 'home-real.zip']) {
    await assert.rejects(lstat(join(output, absent)), { code: 'ENOENT' });
  }
});

test('administrator and recharge static files require separate explicit inclusion', async t => {
  const root = await workspace(t);
  const admin = await stagePublicSite(join(root, 'admin'), { admin: true });
  assert.deepEqual(admin.filter(file => /admin|recharge|pay\.jpg/.test(file)), ['admin.html', 'js/admin.js']);
  const recharge = await stagePublicSite(join(root, 'recharge'), { recharge: true });
  assert.deepEqual(recharge.filter(file => /admin|recharge|pay\.jpg/.test(file)),
    ['recharge.html', 'js/recharge.js', 'assets/pay.jpg', 'assets/wechat_pay.jpg']);
});

test('existing output remains intact', async t => {
  const root = await workspace(t);
  const output = join(root, 'site');
  await mkdir(output);
  const file = join(output, 'index.html');
  await writeFile(file, 'keep this');
  await assert.rejects(stagePublicSite(output), { code: 'EEXIST' });
  assert.equal(await readFile(file, 'utf8'), 'keep this');
});

test('source links are rejected before any output is created', async t => {
  const root = await workspace(t);
  const source = join(root, 'source');
  await mkdir(source);
  await symlink(join(root, 'unlisted'), join(source, 'index.html'));
  await writeFile(join(root, 'unlisted'), 'a fixture outside the staging source');
  const output = join(root, 'site');
  await assert.rejects(stagePublicSite(output, { source }), /regular checked-in public file/);
  await assert.rejects(lstat(output), { code: 'ENOENT' });
});
