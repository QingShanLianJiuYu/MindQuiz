import assert from 'node:assert/strict';
import { test } from 'node:test';
import { request } from 'node:http';
import { listCandidateTests } from '../../js/productContent.js';
import { candidateTopic } from '../../js/productArt.js';
import { startContentPractice } from '../../scripts/serve-content-practice.mjs';

test('pair-turn exposes only first prompts, captions and their covers', async t => {
  const site = await startContentPractice({ profile: 'pair-turn' });
  t.after(() => site.close());
  const response = await fetch(site.origin + '/js/pairPrompts.js');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const entries = listCandidateTests().map(({ id, questions: [first] }) => ({
    id, cover: '/assets/' + candidateTopic(id).cover.split('/assets/').at(-1),
    question: first.question, options: first.options.map(item => item.text),
  }));
  assert.equal(entries.length, 5);
  assert.equal(await response.text(), 'export default ' + JSON.stringify(entries) + ';');
  for (const { cover } of entries) {
    const head = await fetch(site.origin + cover, { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(head.headers.get('content-type'), 'image/webp');
  }
  for (const path of ['/js/productStorage.js', '/js/main.js', '/js/productContent.js', '/.git/HEAD',
    '/js/productDailyResetContent.js', '/js/productStudyRecallContent.js', '/candidate/', '/']) {
    assert.equal((await fetch(site.origin + path)).status, 404, path);
  }
  assert.equal((await fetch(site.url, { method: 'POST' })).status, 405);
  const status = await new Promise((accept, reject) => {
    const req = request(site.url, { headers: { Host: 'foreign.invalid' } }, resp => {
      resp.resume();
      accept(resp.statusCode);
    });
    req.on('error', reject);
    req.end();
  });
  assert.equal(status, 403);
});

test('neither previous practice can open the pair exercise', async t => {
  for (const profile of ['study-recall-practice', 'daily-reset-reflection']) {
    const site = await startContentPractice({ profile });
    t.after(() => site.close());
    for (const path of ['/candidate/research/pair-turn/', '/js/productPairTurn.js', '/js/pairPrompts.js', '/css/product-pair-turn.css']) {
      assert.equal((await fetch(site.origin + path)).status, 404, profile + path);
    }
  }
});
