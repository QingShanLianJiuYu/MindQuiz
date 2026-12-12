import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [base, root] = process.argv.slice(2);
const { chromium } = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'))('playwright');
const { startCandidateArtifact } = await import(pathToFileURL(resolve(base, 'scripts/serve-candidate-artifact.mjs')));
const { results } = JSON.parse(await readFile(new URL('summary.json', import.meta.url)));
const site = await startCandidateArtifact({ root });
const browser = await chromium.launch({ executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
const samples = [];
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  page.setDefaultTimeout(8000);
  const modal = page.locator('#modal-content');
  for (const [id, key, mode] of [
    ['spirit-animal', 'fox', 'sole'], ['spirit-animal', 'bear', 'tied'],
    ['communication-style', 'amiable', 'tied'],
    ['spirit-animal', 'dolphin', 'hidden'],
  ]) {
    const test = results.find(t => t.id === id);
    const result = test.results.find(r => r.key === key);
    const { vector, winners, evidence } = mode === 'hidden'
      ? { vector: test.display.sole.example.letters, winners: [key], evidence: [['A-02-A'], ['A-03-A']] }
      : result[mode];
    await page.goto(site.origin + '/candidate/tests/' + id);
    await modal.locator('[data-action=start-test]').click();
    for (const letter of vector) {
      await modal.locator('[data-option-id$="-' + letter + '"]').click();
      await modal.locator('[data-action=next-question]').click();
    }
    await modal.locator('.mq-report-grid').waitFor();
    const rendered = await modal.locator('[data-result-key]').evaluateAll(nodes => nodes.map(n => n.dataset.resultKey));
    assert.deepEqual(rendered, winners);
    const entry = modal.locator('[data-result-key="' + key + '"]');
    const rows = await entry.locator('.mq-evidence-list li').allInnerTexts();
    assert.equal(rows.length, evidence.length);
    const choices = await page.evaluate(async ({ id, evidence }) => {
      const { getCandidateTest } = await import('/js/productContent.js');
      const options = getCandidateTest(id).questions.flatMap(q => q.options);
      return evidence.map(([key]) => options.find(o => o.id === key).text);
    }, { id, evidence });
    assert.ok(rows.every((row, index) => row.startsWith(choices[index])));
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    samples.push({ id, key, vector, rendered, rows });
  }
  console.log(JSON.stringify({ chromium: browser.version(), samples }, null, 2));
} finally {
  await browser.close();
  await site.close();
}
