import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, source, ...extra] = process.argv.slice(2);
assert.ok(artifact && !extra.length, 'Usage: node tests/ci/product-action-copy-browser.mjs <artifact> [source]');
const root = resolve(artifact);
const internal = existsSync(resolve(root, 'internal-manifest.json'));
const manifest = await readFile(resolve(root, internal ? 'internal-manifest.json' : 'artifact-manifest.json'));
const scripts = source ? pathToFileURL(resolve(source, 'scripts') + '/') : new URL('../../scripts/', import.meta.url);
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = internal
  ? await (await import(new URL('serve-internal-candidate.mjs', scripts))).startInternalCandidate(root, { profile: 'v32' })
  : await (await import(new URL('serve-candidate-artifact.mjs', scripts))).startCandidateArtifact({ root });

const catalog = site.origin + '/candidate/';
const history = catalog + '#history-section';
const read = page => page.evaluate(() => localStorage.getItem('mindquiz.p02-r01.history'));
// Install before any application code. Never request permission, inspect the
// system clipboard, or allow even a keyboard copy to write to it.
function installClipboard() {
  const state = window.copyTest = { mode: 'ok', writes: [], attempts: [], manual: [] };
  const fake = {
    writeText(value) {
      state.writes.push(value);
      if (state.mode === 'wait') return new Promise((_, reject) => { state.reject = reject; });
      if (state.mode === 'deny') return Promise.reject(new DOMException('Denied', 'NotAllowedError'));
      return Promise.resolve();
    },
  };
  for (const name of ['read', 'readText', 'write']) {
    Object.defineProperty(fake, name, { get() { state.attempts.push(name); throw new Error(name); } });
  }
  Object.defineProperty(navigator, 'clipboard', { get: () => state.mode === 'absent' ? undefined : fake });
  window.addEventListener('copy', event => {
    event.preventDefault();
    state.manual.push(getSelection().toString());
  }, true);
}

async function check(browser, answers, winners) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, locale: 'zh-CN',
    hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const modal = page.locator('#modal-content');
  const action = name => modal.locator('[data-action="' + name + '"]');
  const press = name => action(name).press('Enter');
  const setMode = value => page.evaluate(mode => { window.copyTest.mode = mode; }, value);
  const expected = [], rows = [];
  const verifyWrites = async () => assert.deepEqual(await page.evaluate(() => {
    const { writes, attempts } = window.copyTest;
    return { writes, attempts };
  }), { writes: expected, attempts: [] });
  async function later(other) {
    await setMode('wait');
    await rows[0].button.press('Enter');
    expected.push(rows[0].text);
    await verifyWrites();
    await other();
    // Compare actual focus and selection after the user's new action, including
    // WebKit's different pointer focus convention. Never force focus back.
    await page.evaluate(async () => {
      const settled = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      await settled();
      const before = document.activeElement, selection = getSelection().toString();
      const panel = document.querySelector('#modal-content'), top = panel.scrollTop;
      window.copyTest.reject(new DOMException('Late denial', 'NotAllowedError'));
      await settled();
      if (document.activeElement !== before || getSelection().toString() !== selection || panel.scrollTop !== top)
        throw new Error('Late denial disturbed the next action');
    });
  }
  try {
    await page.addInitScript(installClipboard);
    await page.goto(catalog + 'tests/spirit-animal');
    await press('start-test');
    for (const letter of answers) {
      await modal.locator('[data-option-id$="-' + letter + '"]').press('Enter');
      await press('next-question');
    }
    const cards = modal.locator('[data-result-key]');
    await cards.first().waitFor();
    assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(n => n.dataset.resultKey)), winners);
    assert.equal(await action('candidate-copy-action').count(), winners.length);
    for (const key of winners) {
      const note = modal.locator('[data-result-key="' + key + '"] .mq-action-note[data-report-block=action]');
      const button = note.locator('button[data-action=candidate-copy-action]');
      const status = note.locator('[role=status]');
      const text = await note.locator('p').first().innerText();
      assert.ok(text.trim());
      assert.equal(await button.count(), 1);
      assert.ok(await button.evaluate(node => !node.disabled && node.tabIndex >= 0));
      assert.equal(await status.count(), 1);
      rows.push({ button, status, text });
    }
    assert.equal(new Set(rows.map(row => row.text)).size, winners.length);
    await verifyWrites();
    const { button, status, text } = rows[0];
    for (const [index, row] of rows.entries()) {
      if (index === 0) {
        await row.button.focus();
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Tab');
        assert.ok(await row.button.evaluate(node => node === document.activeElement));
        await page.keyboard.down('Enter');
        await page.keyboard.down('Enter');
        await page.keyboard.up('Enter');
      } else await row.button.tap();
      expected.push(row.text);
      await row.status.filter({ hasText: /已复制/ }).waitFor();
      for (const laterRow of rows.slice(index + 1)) assert.doesNotMatch(await laterRow.status.innerText(), /已复制/);
      await verifyWrites();
    }

    if (winners.length === 1) {
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      for (const mode of ['deny', 'absent']) {
        await setMode(mode);
        await page.evaluate(() => getSelection().removeAllRanges());
        if (mode === 'deny') {
          await button.press('Enter');
          expected.push(text);
        } else await button.tap();
        await status.filter({ hasText: /手动/ }).waitFor();
        assert.equal(await page.evaluate(() => getSelection().toString()), text);
        assert.ok(await modal.locator('.mq-action-note p').first().evaluate(node => {
          const style = getComputedStyle(node);
          return style.userSelect !== 'none' && style.webkitUserSelect !== 'none' && style.webkitTouchCallout !== 'none';
        }), 'The selected suggestion must also permit manual touch selection');
        assert.ok(await button.evaluate(node => {
          const { width, left, right } = node.getBoundingClientRect();
          return width > 0 && left >= 0 && right <= innerWidth && node.closest('#modal-content').scrollWidth <= innerWidth;
        }));
        await verifyWrites();
        if (mode === 'deny') {
          await page.keyboard.press('Control+c');
          const events = await page.evaluate(() => window.copyTest.manual);
          if (engine === webkit && !events.length) {
            // Linux WebKit may omit the copy event even on a plain page.
            // Compare the same key on an isolated, fully selected control.
            const control = await browser.newPage({ hasTouch: true });
            try {
              await control.addInitScript(installClipboard);
              await control.goto('data:text/html,<p>reference</p>');
              await control.evaluate(() => getSelection().selectAllChildren(document.querySelector('p')));
              await control.keyboard.press('Control+c');
              assert.deepEqual(await control.evaluate(() => [getSelection().toString(), window.copyTest.manual]), ['reference', []]);
              assert.equal(await page.evaluate(() => getSelection().toString()), text);
              console.log(JSON.stringify({ manualSelection: true, nativeCopyEvent: 'unavailable on control and report' }));
            } finally { await control.close(); }
          } else assert.deepEqual(events, [text]);
        }
      }
      await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
      await setMode('ok');
      await button.press('Enter');
      expected.push(text);
      await status.filter({ hasText: /已复制/ }).waitFor();
      await verifyWrites();
      await later(() => modal.locator('.mq-versions summary').click());
      await later(() => modal.locator('.mq-result-entry h3').evaluate(heading => {
        const range = document.createRange();
        range.selectNodeContents(heading);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
      }));
    } else {
      await later(async () => {
        await rows[1].button.press('Enter');
        await verifyWrites();
      });
      await setMode('ok');
      await rows[1].button.press('Enter');
      expected.push(rows[1].text);
      await rows[1].status.filter({ hasText: /已复制/ }).waitFor();
      await verifyWrites();
    }
    await later(async () => {
      await press('candidate-share');
      await modal.locator('.mq-share-preview canvas').waitFor();
    });
    const toggle = action('candidate-share-toggle');
    assert.ok(!await toggle.isChecked());
    for (const include of [false, true]) {
      if (include) await toggle.press('Space');
      await modal.locator('.mq-share-preview canvas').waitFor();
      assert.equal(await toggle.isChecked(), include);
      assert.equal(await action('candidate-copy-action').count(), 0);
      const preview = await modal.innerText();
      for (const row of rows) assert.ok(!preview.includes(row.text));
    }
    await press('candidate-share-back');
    await action('candidate-save').waitFor();
    assert.match(await modal.locator('.mq-report-tools > .mq-hint').innerText(), /通用建议/);
    assert.equal(await read(page), null);
    await press('candidate-save');
    const receipt = modal.locator('.mq-report-tools [role=status]');
    await receipt.filter({ hasText: /已保存/ }).waitFor();
    assert.match(await receipt.innerText(), /通用建议/);
    const raw = await read(page);
    const [record] = JSON.parse(raw);
    assert.deepEqual(Object.keys(record).sort(), ['completedAt','testId','testName','version','winners']);
    assert.equal(record.version.report, 'spirit-animal-p02-r02-report-v4');
    assert.deepEqual(Object.keys(record.version).sort(), ['content', 'report', 'scoring']);
    assert.deepEqual(record.winners.map(w => w.key), winners);
    for (const winner of record.winners) assert.deepEqual(Object.keys(winner).sort(), ['key','name']);
    for (const row of rows) assert.ok(!raw.includes(row.text));
    await setMode('wait');
    await rows[0].button.press('Enter');
    expected.push(rows[0].text);
    await verifyWrites();
    // Reject during the closing animation, before the panel removes its controls.
    await page.evaluate(() => {
      window.addEventListener('keydown', () => {
        const state = window.copyTest;
        const panel = document.querySelector('#test-modal');
        const status = panel.querySelector('.mq-action-note [role=status]');
        state.leaving = panel.classList.contains('modal-leave');
        const initial = [status.innerText, getSelection().toString()];
        state.reject(new DOMException('Late denial', 'NotAllowedError'));
        queueMicrotask(() => {
          state.closeCheck = { initial, final: [status.innerText, getSelection().toString()] };
        });
      }, { once: true });
    });
    await page.keyboard.press('Escape');
    const { leaving, closeCheck } = await page.evaluate(() => {
      const { leaving, closeCheck } = window.copyTest;
      return { leaving, closeCheck };
    });
    assert.ok(leaving);
    assert.deepEqual(closeCheck.final, closeCheck.initial);
    await page.goto(history);
    await page.locator('[data-action=candidate-history][data-record-id=spirit-animal]').press('Enter');
    const reader = modal.locator('.mq-history-reader');
    const practices = reader.locator('button[data-history-practice]');
    await practices.first().waitFor();
    assert.equal(await practices.count(), winners.length);
    assert.equal(await action('candidate-copy-action').count(), 0);
    for (const [index, row] of rows.entries()) {
      await practices.nth(index).press('Enter');
      const visible = await reader.innerText();
      assert.match(visible, /通用建议/);
      assert.ok(!visible.includes(row.text));
      if (winners[index] === 'fox') assert.match(visible, /除了等回复，我还能找谁确认/);
    }
    assert.equal(await read(page), raw);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ winners, writes: expected.length, history: true, share: true }));
  } finally { await page.close(); }
}

async function reflection(browser, digits, key) {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, locale: 'zh-CN', reducedMotion: 'reduce' });
  page.setDefaultTimeout(45000);
  try {
    await page.addInitScript(installClipboard);
    const modal = page.locator('#modal-content');
    const press = action => modal.locator('[data-action="' + action + '"]').press('Enter');
    await page.goto(catalog + 'tests/happiness-source');
    await press('start-test');
    for (const d of digits) {
      await modal.locator('[data-option-index="' + (Number(d) - 1) + '"]').press('Enter');
      await press('next-question');
    }
    const entry = modal.locator('[data-result-key="' + key + '"]');
    const example = entry.locator('[data-report-block=example]');
    assert.equal(await example.locator('h4').innerText(), '想象一个你期待的片段');
    assert.match(await example.locator('p').innerText(), /^想象/);
    const text = await entry.locator('.mq-action-note p').innerText();
    assert.equal(await modal.locator('[data-action=candidate-copy-action]').count(), 1);
    if (key === 'relational') {
      assert.equal(await modal.locator('[data-result-key=serenity] .mq-action-note').count(), 1);
      assert.match(text, /聊聊近况/);
      const jump = modal.locator('.mq-report-tools [data-action=candidate-find-action]');
      assert.equal(await jump.getAttribute('data-winner-key'), key);
      assert.match(await jump.innerText(), /连接与陪伴/);
      await jump.press('Enter');
      assert.ok(await entry.locator('.mq-action-note p').evaluate(p => p === document.activeElement));
      await page.keyboard.press('Tab');
      assert.ok(await entry.locator('[data-action=candidate-copy-action]').evaluate(b => b === document.activeElement));
      assert.deepEqual(await page.evaluate(() => window.copyTest.writes), []);
      assert.equal(await read(page), null);
      await page.keyboard.press('Enter');
    } else {
      assert.match(text, /没试过/);
      await entry.locator('[data-action=candidate-copy-action]').press('Enter');
    }
    assert.deepEqual(await page.evaluate(() => window.copyTest.writes), [text]);
    await press('candidate-share');
    await modal.locator('.mq-share-preview canvas').waitFor();
    assert.equal(await modal.locator('[data-action=candidate-share-toggle]').count(), 0);
    assert.ok(!(await modal.innerText()).includes(text));
    await press('candidate-share-back');
    await press('candidate-save');
    await modal.locator('.mq-report-tools [role=status]').filter({ hasText: /已保存.*通用建议/ }).waitFor();
    const raw = await read(page);
    assert.equal(JSON.parse(raw)[0].version.report, 'happiness-source-p02-r02-report-v5');
    assert.ok(!raw.includes(text));
    await page.goto(history);
    await page.locator('[data-action=candidate-history][data-record-id=happiness-source]').press('Enter');
    await modal.locator('button[data-history-practice]').first().press('Enter');
    assert.match(await modal.innerText(), key === 'relational' ? /有空再回就好/ : /为一次散步或休息/);
    assert.ok(!(await modal.innerText()).includes(text));
    console.log(JSON.stringify({ reflection: digits, key, history: true, invitationOnly: true }));
  } finally { await page.close(); }
}

async function conversation(browser, digits) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, locale: 'zh-CN',
    hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.addInitScript(installClipboard);
    const modal = page.locator('#modal-content');
    const press = action => modal.locator('[data-action="' + action + '"]').press('Enter');
    await page.goto(catalog + 'tests/communication-style');
    await press('start-test');
    for (const d of digits) {
      await modal.locator('[data-option-index="' + (Number(d) - 1) + '"]').press('Enter');
      await press('next-question');
    }
    const cards = modal.locator('[data-result-key]');
    await cards.first().waitFor();
    const tie = digits === '111112';
    const direct = modal.locator('[data-result-key=direct]');
    if (tie) {
      const heard = modal.locator('[data-result-key=amiable] .mq-result-headline');
      assert.match(await heard.innerText(), /第 4 题.*先问/);
      assert.doesNotMatch(await heard.innerText(), /第 1 题/);
    } else {
      assert.match(await modal.locator('[data-quiz-heading]').innerText(), /立场/);
      assert.match(await modal.locator('.mq-report-heading .mq-lead').innerText(), /第 5、6 题/);
      assert.match(await direct.locator('.mq-score-note').innerText(), /先讲重点.*8 分/);
    }
    const picker = direct.getByRole('combobox', { name: /场景.*先讲重点/ });
    const line = direct.locator('.mq-action-note p');
    const button = direct.locator('[data-action=candidate-copy-action]');
    const status = direct.locator('.mq-action-note [role=status]');
    const values = await picker.locator('option').evaluateAll(rows => rows.map(item => item.value));
    assert.deepEqual(values, tie ? ['C-01-A','C-05-A'] : ['C-05-A','C-06-D']);
    assert.equal(await cards.count(), tie ? 3 : 1);
    const start = await line.innerText();
    const blocks = direct.locator('[data-report-block]:not([data-report-block=evidence]) p');
    const first = await blocks.allTextContents();
    assert.equal(first.length, 4);
    assert.match(start, tie ? /群里/ : /用不上/);
    const others = modal.locator('[data-result-key]:not([data-result-key=direct]) .mq-action-note p');
    const untouched = await others.allTextContents();
    if (tie) {
      const listen = modal.locator('[data-result-key=amiable]');
      assert.equal(await listen.getByRole('combobox').count(), 0);
      assert.match(await listen.locator('[data-report-block=example]').innerText(), /第 4 题/);
      assert.match(await listen.locator('.mq-action-note p').innerText(), /担心/);
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    const fit = await picker.evaluate(menu => {
      const probe = menu.cloneNode(true);
      probe.style.cssText = 'width:max-content;max-width:none;position:fixed;visibility:hidden';
      menu.after(probe);
      const fits = menu.getBoundingClientRect().width >= probe.getBoundingClientRect().width;
      probe.remove();
      return fits;
    });
    assert.ok(fit, 'a selected topic must remain readable with doubled type');
    await picker.focus();
    await page.keyboard.press('Tab');
    assert.ok(await button.evaluate(el => el === document.activeElement));
    await page.evaluate(() => { window.copyTest.mode = 'wait'; });
    await button.press('Enter');
    await status.filter({ hasText: '复制中' }).waitFor();
    await picker.selectOption(values[1]);
    await picker.selectOption(values[0]);
    await page.evaluate(() => {
      window.copyTest.reject(new DOMException('Late denial', 'NotAllowedError'));
      window.copyTest.mode = 'ok';
    });
    assert.equal(await status.textContent(), '');
    await picker.selectOption(values[1]);
    const second = await line.innerText();
    assert.match(second, tie ? /用不上/ : /不同看法/);
    assert.ok((await blocks.allTextContents()).every((item, index) => item !== first[index]));
    assert.deepEqual(await others.allTextContents(), untouched);
    assert.equal(await modal.evaluate(el => el.scrollWidth <= el.clientWidth), true);
    await button.tap();
    await status.filter({ hasText: /已复制/ }).waitFor();
    assert.deepEqual(await page.evaluate(() => [window.copyTest.writes, window.copyTest.attempts]), [[start, second], []]);
    await press('candidate-share');
    await modal.locator('.mq-share-preview canvas').waitFor();
    assert.ok(!(await modal.innerText()).includes(second));
    await press('candidate-share-back');
    assert.equal(await picker.inputValue(), values[1]);
    assert.equal(await line.innerText(), second);
    assert.equal(await status.textContent(), '');
    await press('candidate-save');
    await modal.locator('.mq-report-tools [role=status]').filter({ hasText: /已保存.*通用建议/ }).waitFor();
    assert.equal(await picker.inputValue(), values[1]);
    const raw = await read(page);
    assert.equal(JSON.parse(raw)[0].version.report, 'communication-style-p02-r02-report-v5');
    assert.ok(!raw.includes(start) && !raw.includes(second) && !raw.includes('C-0'));
    await page.goto(history);
    await page.locator('[data-action=candidate-history][data-record-id=communication-style]').press('Enter');
    await modal.locator('button[data-history-practice]').first().press('Enter');
    assert.match(await modal.innerText(), /今晚发。你最担心哪一步/);
    assert.ok(!(await modal.innerText()).includes(second));
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ conversation: digits, values, saved: 'summary', invitation: true, lateDenial: true }));
  } finally { await page.close(); }
}

async function socialBreak(browser, digits) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, locale: 'zh-CN', reducedMotion: 'reduce' });
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const tie = digits === '1111331';
  const key = tie ? 'solo' : 'mixed';
  const values = tie ? ['SR-01-A', 'SR-06-C'] : ['SR-01-D', 'SR-04-A', 'SR-06-D', 'SR-07-C'];
  try {
    await page.addInitScript(installClipboard);
    const modal = page.locator('#modal-content');
    const press = name => modal.locator('[data-action="' + name + '"]').press('Enter');
    await page.goto(catalog + 'tests/ei-person');
    await press('start-test');
    for (const d of digits) {
      await modal.locator('[data-option-index="' + (Number(d) - 1) + '"]').press('Enter');
      await press('next-question');
    }
    const entry = modal.locator('[data-result-key="' + key + '"]');
    const picker = entry.getByRole('combobox', { name: /挑个时候歇一歇/ });
    const action = entry.locator('.mq-action-note p');
    const others = modal.locator('[data-result-key]:not([data-result-key="' + key + '"]) .mq-action-note p');
    const cue = entry.locator('[data-practice-choice]');
    await picker.waitFor();
    const untouched = await others.allTextContents();
    assert.equal(untouched.length, tie ? 2 : 0);
    assert.deepEqual(await picker.locator('option').evaluateAll(rows => rows.map(item => item.value)), values);
    assert.match(await action.innerText(), tie ? /散场/ : /先.*安静.*再.*聊/);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.evaluate(() => document.fonts.ready);
    const fit = await picker.evaluate(menu => {
      const probe = menu.cloneNode(true);
      probe.style.cssText = 'width:max-content;max-width:none;position:fixed;visibility:hidden';
      menu.after(probe);
      const sizes = [menu.getBoundingClientRect().width, probe.getBoundingClientRect().width];
      probe.remove();
      return sizes;
    });
    assert.ok(fit[0] >= fit[1], 'Break picker at 200%: ' + fit);
    if (!tie) {
      await picker.selectOption('SR-07-C');
      assert.match(await action.innerText(), /顺序.*自己/);
      assert.match(await cue.innerText(), /第 7 题.*一段时间有人相伴/);
    }
    const selected = tie ? 'SR-06-C' : 'SR-06-D';
    await picker.selectOption(selected);
    assert.equal(await cue.isVisible(), !tie);
    if (!tie) assert.equal(await cue.innerText(), '第 6 题你选了「先去旁听一小段感兴趣的交流，退出后安静待几分钟」。');
    const text = await action.innerText();
    assert.match(text, tie ? /静音/ : /先.*旁听.*再.*安静/);
    assert.deepEqual(await others.allTextContents(), untouched);
    assert.ok(await modal.evaluate(node => node.scrollWidth <= node.clientWidth));
    await picker.focus();
    await page.keyboard.press('Tab');
    assert.ok(await entry.locator('[data-action=candidate-copy-action]').evaluate(el => document.activeElement === el));
    await page.keyboard.press('Enter');
    await entry.getByText('已复制', { exact: true }).waitFor();
    assert.deepEqual(await page.evaluate(() => window.copyTest.writes), [text]);
    await press('candidate-share');
    await modal.locator('canvas').waitFor();
    assert.ok(!(await modal.innerText()).includes(text));
    await page.keyboard.press('Escape');
    assert.equal(await picker.inputValue(), selected);
    assert.equal(await action.innerText(), text);
    assert.deepEqual(await others.allTextContents(), untouched);
    await press('candidate-save');
    await modal.locator('.mq-report-tools [role=status]').filter({ hasText: /已保存.*通用建议/ }).waitFor();
    const raw = await read(page);
    const [saved] = JSON.parse(raw);
    assert.equal(saved.version.report, 'ei-person-p03-r01-report-v2');
    assert.equal(saved.winners.length, tie ? 3 : 1);
    assert.ok(!raw.includes(text) && !raw.includes('SR-0'));
    await page.goto(history);
    await page.locator('[data-action=candidate-history][data-record-id=ei-person]').press('Enter');
    await modal.locator('button[data-history-practice]').first().press('Enter');
    assert.match(await modal.innerText(), tie ? /安静五分钟/ : /五分钟自己待着/);
    assert.ok(!(await modal.innerText()).includes(text));
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ social: digits, key, selected, fit, unaffected: untouched.length, history: 'generic' }));
  } finally { await page.close(); }
}

async function teamNote(browser, digits) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, locale: 'zh-CN', reducedMotion: 'reduce' });
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const tie = digits === '11111';
  try {
    await page.addInitScript(installClipboard);
    const modal = page.locator('#modal-content');
    const press = name => modal.locator('[data-action="' + name + '"]').press('Enter');
    await page.goto(catalog + 'tests/meeting-role');
    await press('start-test');
    for (const digit of digits) {
      await modal.locator('[data-option-index="' + (Number(digit) - 1) + '"]').press('Enter');
      await press('next-question');
    }
    const entry = modal.locator('[data-result-key=verification]');
    const line = entry.locator('.mq-action-note p');
    const button = entry.locator('[data-action=candidate-copy-action]');
    await button.waitFor();
    const start = await line.innerText();
    const others = modal.locator('[data-result-key]:not([data-result-key=verification]) .mq-action-note p');
    const before = await others.allTextContents();
    const picker = entry.getByRole('combobox', { name: /选件事，试着记一笔.*核实信息/ });
    const status = entry.locator('.mq-action-note [role=status]');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.evaluate(() => document.fonts.ready);
    let fit;
    if (tie) {
      assert.equal(before.length, 4);
      assert.equal(await modal.locator('[data-result-key] select').count(), 0);
      assert.equal(await modal.locator('[data-action=candidate-copy-action]').count(), 5);
      assert.match(start, /工具.*示范.*人.*分组.*人/);
      assert.match(await entry.locator('[data-report-block=example] h4').innerText(), /第 2 题.*新手体验/);
    } else {
      assert.match(start, /场地.*待核对/);
      assert.deepEqual(await picker.locator('option').evaluateAll(nodes => nodes.map(n => n.value)),
        ['T-01-C', 'T-02-C', 'T-05-C']);
      fit = await picker.evaluate(menu => {
        const probe = menu.cloneNode(true);
        probe.style.cssText = 'width:max-content;max-width:none;position:fixed;visibility:hidden';
        menu.after(probe);
        const sizes = [menu.getBoundingClientRect().width, probe.getBoundingClientRect().width];
        probe.remove();
        return sizes;
      });
      assert.ok(fit[0] >= fit[1], 'team note options must fit at 200%: ' + fit);
      await picker.selectOption('T-02-C');
      assert.match(await line.innerText(), /工具.*人/);
      await picker.selectOption('T-05-C');
      assert.match(await line.innerText(), /清单.*库存/);
      assert.equal(await entry.locator('[data-practice-choice]').innerText(),
        '第 5 题你选了「核对清单里的现有数量和实际库存」。');
      await picker.focus();
      await page.keyboard.press('Tab');
      assert.ok(await button.evaluate(el => el === document.activeElement));
    }
    assert.ok(await modal.evaluate(el => el.scrollWidth <= el.clientWidth));
    const text = await line.innerText();
    await button.press('Enter');
    await status.filter({ hasText: /已复制/ }).waitFor();
    assert.deepEqual(await page.evaluate(() => [window.copyTest.writes, window.copyTest.attempts]), [[text], []]);
    assert.deepEqual(await others.allTextContents(), before);
    await press('candidate-share');
    await modal.locator('canvas').waitFor();
    assert.ok(!(await modal.innerText()).includes(text));
    await page.keyboard.press('Escape');
    assert.equal(await line.innerText(), text);
    if (!tie) assert.equal(await picker.inputValue(), 'T-05-C');
    await press('candidate-save');
    await modal.locator('.mq-report-tools [role=status]').filter({ hasText: /已保存.*通用建议/ }).waitFor();
    const raw = await read(page);
    const [saved] = JSON.parse(raw);
    assert.equal(saved.version.report, 'meeting-role-p03-r01-report-v3');
    assert.equal(saved.winners.length, tie ? 5 : 1);
    assert.ok(!raw.includes(text) && !raw.includes('T-0'));
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ team: digits, fit, copied: 1, others: before.length, history: 'generic' }));
  } finally { await page.close(); }
}

let browser;
try {
  browser = await engine.launch({ executablePath });
  console.log(JSON.stringify({ scope: internal ? 'C' : 'A', engine: engine.name(), version: browser.version(),
    digest: createHash('sha256').update(manifest).digest('hex') }));
  await teamNote(browser, '31215');
  await teamNote(browser, '11111');
  await socialBreak(browser, '4141143');
  await socialBreak(browser, '1111331');
  await conversation(browser, '444314');
  await conversation(browser, '111112');
  await reflection(browser, '143112', 'freedom');
  await reflection(browser, '344134', 'relational');
  await check(browser, 'CDBADBBCAC', ['fox']);
  await check(browser, 'AAAAAAAACB', ['owl', 'dolphin', 'lion']);
} finally {
  await browser?.close();
  await site.close();
}
