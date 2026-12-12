import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [dir, engine, out] = process.argv.slice(2);
assert.ok(dir && ['chromium', 'webkit'].includes(engine), 'node audit-display.mjs <new A> chromium|webkit [shots-dir]');
const root = existsSync(resolve(dir, 'artifact-manifest.json')) ? resolve(dir) : resolve(dir, 'a');
const req = createRequire(resolve(process.env.QA_BROWSER_DIR, 'package.json'));
const { startCandidateArtifact } = await import(pathToFileURL(resolve(root, '../source/scripts/serve-candidate-artifact.mjs')));
const site = await startCandidateArtifact({ root });
const log = obj => console.log(JSON.stringify(obj));
const sha = createHash('sha256').update(readFileSync(resolve(root, 'artifact-manifest.json'))).digest('hex');
let browser;
try {
  assert.equal(new URL(site.origin).hostname, '127.0.0.1');
  browser = await req('playwright')[engine].launch();
  log({ engine, version: browser.version(), playwright: req('playwright/package.json').version, node: process.version, manifest: sha });
  const faults = [];
  async function open(path) {
    const page = await browser.newPage({
      viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block',
    });
    page.setDefaultTimeout(8500);
    page.on('pageerror', e => faults.push(e.name));
    page.on('download', () => faults.push('download'));
    page.on('dialog', async dialog => { faults.push('dialog'); await dialog.dismiss(); });
    await page.route('**/*', route => {
      const req = route.request();
      if (req.method() === 'GET' && new URL(req.url()).origin === site.origin) return route.continue();
      faults.push('external-or-write');
      return route.abort();
    });
    await page.goto(site.origin + path);
    return page;
  }

  // Detached DOM checks the delivered renderer for every vector. The real taps below cover separate examples.
  const bulk = await open('/candidate/');
  for (const id of ['communication-style', 'happiness-source']) {
    const counts = await bulk.evaluate(async id => {
      const { TestEngine } = await import('/js/tests.js');
      const { getCandidateTest, buildCandidateReport } = await import('/js/productContent.js');
      const { renderCandidateResult } = await import('/js/productView.js');
      const test = getCandidateTest(id);
      const holder = document.createElement('div');
      const counters = { vectors: 0, winners: 0, primary: 0, secondaryWithOtherName: 0 };
      const keys = Object.keys(test.results);
      for (let n = 0; n < 4096; n++) {
        const letters = n.toString(4).padStart(6, '0').replace(/./g, c => 'ABCD'[c]);
        const check = (ok, context) => { if (!ok) throw Error(id + ' ' + letters + ': ' + context); };
        const run = new TestEngine();
        run.startTest(test);
        const choices = test.questions.map((question, i) => {
          const index = question.options.findIndex(o => o.letter === letters[i]);
          check(run.selectAnswer(i, index), 'select');
          if (i < 5) check(run.goNext(), 'next');
          return question.options[index];
        });
        const scores = keys.map(k => choices.reduce((sum, o) => sum + (o.scores[k] || 0), 0));
        const top = Math.max(...scores);
        const winners = keys.filter((_, i) => scores[i] === top);
        renderCandidateResult(test, buildCandidateReport(test, run.calculateResult(), run.answers), holder);
        const cards = [...holder.querySelectorAll('[data-result-key]')];
        check(cards.length === winners.length, 'winner count');
        cards.forEach((card, j) => {
          const key = winners[j];
          const title = test.results[key].name;
          check(card.dataset.resultKey === key, key);
          const expected = [];
          for (const value of [3, 1]) choices.forEach((opt, i) => {
            if (opt.scores[key] === value) expected.push({ opt, num: i + 1, value });
          });
          const primary = expected.filter(r => r.value === 3).length;
          const secondary = expected.length - primary;
          const note = card.querySelector('.mq-score-note').textContent;
          check(note.includes(title) && note.includes(' ' + top + ' 分') && note.includes(primary + ' 次主分'), note);
          check(secondary ? note.includes(secondary + ' 次辅分') : !note.includes('辅分'), note);
          const panel = card.querySelector('details.mq-breakdown');
          check(!panel.open && panel.querySelector('summary').textContent.includes(' ' + expected.length + ' 次'), 'details');
          const li = [...panel.querySelectorAll('li')];
          check(li.length === expected.length, 'detail count');
          li.forEach((el, k) => {
            const { opt, num, value } = expected[k];
            const lines = [...el.querySelectorAll('small')].map(s => s.textContent);
            check(lines[0] === '第 ' + num + ' 题', lines);
            check(el.querySelector('span').textContent === opt.text, opt.id);
            check(el.querySelector('b').textContent === (value === 3 ? '主分 +3' : '辅分 +1'), opt.id + ' weight');
            if (value === 3) {
              check(lines.length === 1, lines);
              counters.primary++;
            } else {
              const primaryKey = keys.find(k => opt.scores[k] === 3);
              check(lines.length === 2 && lines[1] === '同一选择还给「' + test.results[primaryKey].name + '」主分 +3', lines);
              counters.secondaryWithOtherName++;
            }
          });
          counters.winners++;
        });
        counters.vectors++;
      }
      return counters;
    }, id);
    log({ detached: id, ...counts });
    assert.equal(counts.vectors, 4096);
  }
  await bulk.close();
  for (const [id, letters, expected] of [
    ['happiness-source', 'AADBCC', ['freedom']],
    ['happiness-source', 'ADABCC', ['relational', 'freedom']],
    ['communication-style', 'AAAAAB', ['direct', 'expressive', 'amiable']],
  ]) {
    const page = await open('/candidate/tests/' + id);
    const panel = page.locator('#modal-content');
    const action = a => panel.locator('[data-action="' + a + '"]');
    await action('start-test').tap();
    for (const [i, c] of [...letters].entries()) {
      const opt = panel.locator('[data-option-id="' + id[0].toUpperCase() + '-0' + (i + 1) + '-' + c + '"]');
      await opt.tap();
      assert.equal(await opt.getAttribute('aria-pressed'), 'true');
      await action('next-question').tap();
    }
    await panel.locator('.mq-report-heading').waitFor();
    const keys = await panel.locator('[data-result-key]').evaluateAll(cards => cards.map(c => c.dataset.resultKey));
    assert.deepEqual(keys, expected);
    const target = expected.at(-1);
    if (keys.length > 1) await panel.locator('[data-winner-key="' + target + '"]').tap();
    const card = panel.locator('[data-result-key="' + target + '"]');
    const details = card.locator('.mq-breakdown');
    const opener = details.locator('summary');
    await opener.tap();
    assert.equal(await details.evaluate(el => el.open), true);
    const note = await card.locator('.mq-score-note').innerText();
    const lines = await details.locator('li').allInnerTexts();
    const text = lines.join('').replace(/\s+/g, '');
    const hasAux = (number, choice, recipient) => lines.some(line => {
      const compact = line.replace(/\s+/g, '');
      return compact.includes('第' + number + '题') && compact.includes(choice) &&
        compact.includes('同一选择还给「' + recipient + '」主分+3') && compact.includes('辅分+1');
    });
    if (letters === 'AADBCC') {
      assert.ok(note.includes('8 分'));
      assert.ok(hasAux(2, '约熟悉的人聊一会儿', '连接与陪伴'));
    } else if (letters === 'ADABCC') {
      assert.ok(note.includes('7 分'));
      assert.ok(!text.includes('第2题'));
    } else {
      assert.ok(hasAux(1, '先回建议的方案和预计时间', '先讲重点'));
    }
    const overflow = await details.evaluate(d => [d, ...d.querySelectorAll('li')].some(n => n.scrollWidth > n.clientWidth + 1));
    assert.equal(overflow, false);
    if (out) {
      await details.evaluate(el => el.scrollIntoView({ block: 'center' }));
      await page.screenshot({ path: resolve(out, engine + '-' + letters + '-detail.png') });
    }
    await opener.tap();
    assert.equal(await details.evaluate(el => el.open), false);
    const stored = await page.evaluate(() => [localStorage.length, sessionStorage.length]);
    assert.deepEqual(stored, [0, 0]);
    assert.deepEqual(faults, []);
    log({ tap: id, letters, keys, target, note, lines, overflow, stored });
    await page.close();
  }
  log({ verified: true, faults });
} finally {
  await browser?.close();
  await site.close();
}
