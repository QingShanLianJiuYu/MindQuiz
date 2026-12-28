import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getCandidateTest } from '../../js/productContent.js';
import { fromTest, versionDraft } from '../../scripts/content-workbench/contract.js';
import { startContentInspector } from '../../scripts/serve-content-inspector.mjs';

const [directory, ...extra] = process.argv.slice(2);
assert.ok(directory && !extra.length, 'Usage: node tests/ci/workbench-source-browser.mjs <C artifact>');
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? resolve(process.env.QA_BROWSER_DIR, 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const file = fileURLToPath(new URL('../../docs/evidence/v33/report-trial/spirit-animal-v2.json', import.meta.url));
const sha = data => createHash('sha256').update(data).digest('hex');
const raw = await readFile(file);
assert.equal(sha(raw), '18a6b1c603d38b6ca218db8a32a5692390086846947829eac4f3fc5c1da82a0e');
const original = JSON.parse(raw);
assert.equal(original.source.versions.report, 'spirit-animal-p02-r02-report-v1');
// Keep both the archived v1 source and the verified output of the earlier v1 → v2 migration.
const archivedV2 = structuredClone(original);
archivedV2.revision++;
archivedV2.source.versions.report = 'spirit-animal-p02-r02-report-v2';
archivedV2.versions.content = 'spirit-animal-workbench-content-92c68bee251ad07fa7b5c9c6fecea2d954842c43f75247c8b88b407db2e786e9';
// Reconstruct the v1 → v3 download pinned in v414/migration/browser-{0,1}.jsonl.
// Its author edits differ from today's catalog. The revision is independent of the source report.
const animalV3 = structuredClone(archivedV2);
animalV3.source.versions.report = 'spirit-animal-p02-r02-report-v3';
animalV3.versions.content = 'spirit-animal-workbench-content-f94fb50e887fc91d1ce395ce46ec0bacf8aebfa7db2f3c9733372a935289a455';
assert.equal(sha(JSON.stringify(animalV3)), '17c0ab1bc955968fd377d552f33f13a5030eb7a7a55d6e47f5c41abcb585e4f4');
const expected = structuredClone(animalV3);
expected.source.versions.report = 'spirit-animal-p02-r02-report-v4';
expected.versions.content = 'spirit-animal-workbench-content-f18f73d53127d9a081b71f7e05108e0d97cb966fb90bfadea73b98a210d4b852';

const site = await startContentInspector({ profile: 'v32', directory });
async function delayedEditor(page) {
  const url = site.origin + '/content-workbench/editor.js';
  const desk = page.locator('main.desk');
  const loading = page.locator('#loading');
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route(url, async route => {
    await pending;
    await route.continue();
  }, { times: 1 });
  try {
    await Promise.all([page.waitForRequest(url), page.locator('#open-workbench').click({ noWaitAfter: true })]);
    await loading.waitFor();
    assert.match(await loading.innerText(), /正在加载/);
    await desk.waitFor({ state: 'attached' });
    assert.ok(await desk.isHidden());
    assert.ok(await page.locator('#import-file').isHidden());
  } finally {
    release();
  }
  await desk.waitFor();
  assert.ok(await loading.isHidden());
  assert.ok(await page.locator('#import-file').isVisible());
}

const choose = async (page, input, files) => {
  await page.locator('main.desk').waitFor();
  if (input === '#upgrade-file' && await page.locator(input).isHidden()) {
    await page.locator('summary').filter({ hasText: '迁移旧版草稿或进度' }).click();
  }
  await page.locator(input).setInputFiles(files);
  await page.locator('#editor:not([inert])').waitFor();
};
const json = draft => ({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(draft)) });
const history = page => page.locator('#history option').allTextContents();
const status = page => page.locator('#status').innerText();
const feedback = page => page.locator('#feedback.error').innerText();
// Native dialogs depend on the browser's user activation policy. Check the
// cancellation signal directly, in addition to the real switch confirmations.
const guardsClose = page => page.evaluate(() =>
  !window.dispatchEvent(new Event('beforeunload', { cancelable: true })));

async function download(page, progress = false) {
  const action = progress ? '#save-progress' : '#export';
  const [item] = await Promise.all([page.waitForEvent('download'), page.locator(action).click()]);
  assert.equal(item.suggestedFilename().endsWith('.progress.json'), progress);
  const buffer = await readFile(await item.path());
  assert.match(await status(page), /已请求导出/);
  await page.locator('#confirm-download').click();
  return { name: item.suggestedFilename(), mimeType: 'application/json', buffer };
}

// Bind the old drafts to their pre-upgrade bytes, including a copy with its own ID.
async function previous(id, copy, version, digest) {
  const draft = fromTest(getCandidateTest(id), copy);
  draft.source.versions.report = id + '-p02-r02-report-v' + version;
  const old = await versionDraft(draft);
  assert.equal(sha(JSON.stringify(old)), digest);
  return old;
}

// Original downloads. Migrating a source must not substitute today's report
// text for the author's copy, even when the input ID matches.
async function archivedFile(commit, name, digest) {
  const buffer = await readFile(new URL('./fixtures/workbench-' + commit + '/' + name, import.meta.url));
  assert.equal(sha(buffer), digest);
  return { name, mimeType: 'application/json', buffer };
}

function progress(draft) {
  const ordered = (_, value) => !value || typeof value !== 'object' || Array.isArray(value) ? value
    : Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
  const sha256 = sha(JSON.stringify({ progress: 1, draft, resultOrder: Object.keys(draft.results) }, ordered));
  return { ...json({ progress: 1, draft, sha256 }), name: 'old.progress.json' };
}

async function migrations(browser) {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(7000);
  const prompts = [], errors = [], results = [];
  page.on('pageerror', error => errors.push(error.message));
  let approve = false;
  page.on('dialog', async dialog => {
    prompts.push(dialog.message());
    if (approve) await dialog.accept();
    else await dialog.dismiss();
  });
  await page.goto(site.origin + '/content-workbench/');
  const partial = { ...original, name: '' };
  const badHash = JSON.parse(progress(partial).buffer);
  badHash.draft.summary += '改动';
  for (const invalid of [
    { ...json(badHash), name: 'test.progress.json' }, { ...progress(partial), name: 'test.json' },
    { ...json(original), name: 'test.progress.json' }, progress(original),
    progress({ ...partial, publication: 'approved' }), progress({ ...partial, revision: Number.MAX_SAFE_INTEGER }),
    progress({ ...partial, source: { ...partial.source, versions: { ...partial.source.versions,
      report: 'communication-style-p02-r02-report-v2' } } }),
  ]) {
    await choose(page, '#upgrade-file', invalid);
    assert.ok(await feedback(page));
    assert.ok(await page.locator('#welcome').isVisible());
    assert.deepEqual(prompts, []);
  }
  const communicationV2 = await previous('communication-style', 'previous-conversation', 2,
    '50cf3c497f68ae463368d5c1bc317e2ecd71440882cd9cdd4fddb2c562dc01bb');
  // Reproduce both 8a2cad5 downloads with the author's changed weight and advice.
  // The draft revision (2/3) and the source report (v3) are independent.
  const edited = fromTest(getCandidateTest('communication-style'));
  edited.source.versions.report = 'communication-style-p02-r02-report-v3';
  edited.revision = 2;
  edited.questions[0].options[0].scores.amiable = 2;
  edited.results.direct.action = '轮到你排值班表时，试着问「我先填周三，谁方便接周四？」';
  const communicationV3 = await versionDraft(edited);
  const communicationFiles = [
    { ...json(communicationV3), name: 'communication-style-v2.json' },
    { ...progress({ ...communicationV3, name: '', revision: 3 }), name: 'communication-style-v3-4c0bec747c.progress.json' },
  ];
  assert.equal(sha(communicationFiles[0].buffer), '9ce32b63546333114c52afe94b18bd7a5a0a1d4a45f2134b327129d0a3e74074');
  assert.equal(sha(communicationFiles[1].buffer), '534ef763c78435a79d7a314d5953a1cacd6aae10a518a328f0d439b0c903c845');
  // Replay v419/migration-copied.jsonl. The migrated progress file still
  // references the last complete v3 snapshot, not the new v4 source.
  const communicationV4 = structuredClone(communicationV3);
  communicationV4.revision++;
  communicationV4.source.versions.report = 'communication-style-p02-r02-report-v4';
  communicationV4.versions.content = 'communication-style-workbench-content-f270e67cf5f62f64a92cfd7c6dec3e4351333434f0664077adf20e02de6c8bb3';
  const conversationPartial = { ...communicationV4, name: '', revision: 4, versions: communicationV3.versions };
  const conversationFiles = [
    { ...json(communicationV4), name: 'communication-style-v3.json' },
    { ...progress(conversationPartial), name: 'communication-style-v4-08ca937ff5.progress.json' },
  ];
  assert.equal(sha(conversationFiles[0].buffer), 'f8314e236b8ed1a27b91e8b75db574ac1728b9b50679aa7e85a6b52cdf9f230f');
  assert.equal(sha(conversationFiles[1].buffer), '611b74da9a22dbbc907975d1d51d3c7020355f68c076ada23dd60fba6f796101');
  assert.equal(sha(json({ ...communicationV4, revision: 4 }).buffer), 'ba0c4fea958d3e888743ff5b7af3496509878c529052e31bef1b079618ef0ce8');
  const previousHappiness = await archivedFile('53bcfe4', 'happiness-source-v1.json',
    'b891c1fffeb4f6031742a5933b254657474b16d53c10d4fc4c02e29fd6d7edbf');
  const happinessV2 = JSON.parse(previousHappiness.buffer);
  const happiness = structuredClone(happinessV2);
  happiness.source.versions.report = 'happiness-source-p02-r02-report-v1';
  happiness.versions.content = 'happiness-source-workbench-content-f628d58506d6ec7e5c1f8a5a5bad3eef069c63721052c4c4d187f4fc10ad1739';
  assert.equal(sha(JSON.stringify(happiness)), '8f63b8fd2720b3b69e0dab21b16b423568212ea61f68e4f64afbd1a4bdd622c1');
  const v3Files = [
    await archivedFile('1b5d9db', 'happiness-source-v1.json',
      'b058f6470075f3e23b729ee218ff1716b4ca4740a05df40cef799349e7c77c6b'),
    await archivedFile('1b5d9db', 'happiness-source-v2-6ec0ae05f0.progress.json',
      '4a9cdb0288a8ad2387058e5eec2ddb5ac1c3368021bac371db99142b8e07552d'),
  ];
  const happinessV3 = JSON.parse(v3Files[0].buffer);
  assert.equal(happinessV3.source.versions.report, 'happiness-source-p02-r02-report-v3');
  assert.equal(happinessV3.versions.content, 'happiness-source-workbench-content-f9c718085bef70e779e8fe49659eb27672f6b31cfc3036e090ab8b6663311a85');
  assert.deepEqual(v3Files[1].buffer, progress({ ...happinessV3, name: '', revision: 2 }).buffer);
  // Reconstruct the v414/migration downloads, not a copy of the current test.
  // The partial file still carries the last completed draft's versions (v3 source).
  const happinessV4 = structuredClone(happinessV3);
  happinessV4.revision++;
  happinessV4.source.versions.report = 'happiness-source-p02-r02-report-v4';
  happinessV4.versions.content = 'happiness-source-workbench-content-691cc2fad6272224aadc0b8320886c75e2087f7a1f6132746934bd4a390eab9f';
  const v4Partial = { ...happinessV4, name: '', revision: 3, versions: happinessV3.versions };
  const v4Files = [
    { ...json(happinessV4), name: 'happiness-source-v2.json' },
    { ...progress(v4Partial), name: 'happiness-source-v3-e9b16aaea0.progress.json' },
  ];
  assert.equal(sha(v4Files[0].buffer), '15f445447b6bab282f64f867ad28dac2df61864189381ad331bd584a161876a8');
  assert.equal(sha(v4Files[1].buffer), 'a0d740aadda19bdb9524f6d3820d3cfd33d9ac953e53bc598a28f0e55cdf9541');
  assert.equal(sha(JSON.stringify({ ...happinessV4, revision: 3 })), 'b02d42be1d6891654cd40cefa98f31f758ac723988994879c3a9ec6ce64531c6');
  assert.notEqual(happinessV4.results.relational.action, getCandidateTest('happiness-source').results.relational.action);
  // 87d6267 editor export via Node. Freeze the old bank independently of the live catalog.
  const previousSocial = await archivedFile('87d6267', 'ei-person-v1.json',
    'f8a60dbc43fc3ccb725ed10c0ad2e3ce5a0c7bb946adf75500491cb46c2ad035');
  const social = JSON.parse(previousSocial.buffer);
  assert.equal(social.source.versions.report, 'ei-person-p03-r01-report-v1');
  assert.equal(social.versions.content, 'ei-person-workbench-content-bc825f827642eac4c2b833c64713847aca4d333a9b6fffc53efb94c857b90dfc');
  const socialFiles = [
    previousSocial,
    { ...progress({ ...social, name: '', revision: 2 }), name: 'ei-person-v2-361407e34c.progress.json' },
  ];
  assert.equal(sha(socialFiles[1].buffer), 'e5b6e5d82a49bd02c8805d768844c2ad26fc471fa9cff14e8108b8ce5a3a4900');
  const previousTeam = await archivedFile('53bcfe4', 'previous-team-v1.json',
    '0aa75701b308e2e33d393055fcc26eec16159138d558c3363024465b38618399');
  const team = JSON.parse(previousTeam.buffer);
  assert.equal(team.source.versions.report, 'meeting-role-p03-r01-report-v1');
  // Keep the pinned v1 → v2 copy as a check on the old content fingerprint.
  const copy = structuredClone(team);
  copy.source.versions.report = 'meeting-role-p03-r01-report-v2';
  copy.revision++;
  const previousCopy = await versionDraft(copy);
  assert.equal(previousCopy.versions.content, 'previous-team-workbench-content-ba2aeb980394786c09c0ad5d2acb4baf38484da50b81e824bfc0d1b767e22b1e');
  assert.equal(sha(JSON.stringify(previousCopy)), '543062534369ee130ac8b6bb66751b6355e7a91a9c889b298aec3de9f0cc3fb8');
  // Reproduce 6bdeba8 editor exports from the frozen v1 bytes. The v2 bank
  // changed a limitation. The author revised T-02-C and the verification action.
  const teamV2 = structuredClone(copy);
  teamV2.id = 'meeting-role';
  teamV2.results.verification.limitation = '暂时查不到可靠来源时，先标为「待核对」，等查到原件再更新。';
  assert.equal(teamV2.questions[1].options[0].id, 'T-02-C');
  teamV2.questions[1].options[0].scores.verification = 2;
  teamV2.results.verification.action = '把工具分成已清点和还没数的两堆，给每堆留张小纸条。';
  teamV2.versions = {
    content: 'meeting-role-workbench-content-26914f5da0679096ed23099f8db7842aec29c1d1cc793ef43128c10af2ce68b5',
    scoring: 'meeting-role-workbench-scoring-c49653b6d6292ed455db18df4fbbb5acce301840769382a8a48a39496378716c',
    report: 'meeting-role-workbench-report-a16f1f3fb715108c58bc41e967712bb46c9257542976efbf5b330f8795564020',
  };
  const teamFiles = [
    { ...json(teamV2), name: 'meeting-role-v2.json' },
    { ...progress({ ...teamV2, name: '', revision: 3 }), name: 'meeting-role-v3-1ad1088cc1.progress.json' },
  ];
  assert.equal(sha(teamFiles[0].buffer), '70f06bf1f7f90849a0a74c2e76c250974579e78adc6e213a68dd88f3282ae57a');
  assert.equal(sha(teamFiles[1].buffer), '5b4bac21e99b3042b98f79b0e21eb14c09afe2e22b0c33bc121eb72696b7b6ed');
  const changedConversation = JSON.parse(conversationFiles[1].buffer);
  changedConversation.draft.questions[0].options[0].scores.amiable = 1;
  const changedProgress = JSON.parse(teamFiles[1].buffer);
  changedProgress.draft.questions[1].options[0].scores.verification = 1;
  for (const invalid of [
    json({ ...teamV2, summary: teamV2.summary + '改动' }),
    { ...json(changedProgress), name: teamFiles[1].name },
    json({ ...communicationV4, summary: communicationV4.summary + '改动' }),
    { ...json(changedConversation), name: conversationFiles[1].name },
  ]) {
    await choose(page, '#upgrade-file', invalid);
    assert.match(await feedback(page), /摘要不一致/);
    assert.ok(await page.locator('#welcome').isVisible());
    assert.deepEqual(prompts, []);
  }
  // Changing either source axis or borrowing another report must fail
  // even with valid draft and progress digests.
  for (const [old, versions] of [
    [communicationV2, { report: 'communication-style-p02-r02-report-v1' }],
    [communicationV3, { content: 'communication-style-p02-r01-content-v2' }],
    [communicationV3, { scoring: 'p02-r01-weighted-highest-ties-v2' }],
    [communicationV3, { report: 'spirit-animal-p02-r02-report-v3' }],
    [communicationV4, { content: 'communication-style-p02-r01-content-v2' }],
    [communicationV4, { scoring: 'p02-r01-weighted-highest-ties-v2' }],
    [communicationV4, { report: 'happiness-source-p02-r02-report-v4' }],
    [communicationV4, { report: 'communication-style-p02-r02-report-v6' }],
    [social, { content: 'ei-person-p03-r01-content-v2' }],
    [social, { scoring: 'p02-r01-weighted-highest-ties-v1' }],
    [social, { scoring: 'meeting-role-p03-r01-scoring-v1' }],
    [social, { report: 'meeting-role-p03-r01-report-v1' }],
    [team, { content: 'meeting-role-p02-r01-content-v1' }],
    [team, { scoring: 'p02-r01-weighted-highest-ties-v1' }],
    [team, { report: 'happiness-source-p02-r02-report-v2' }],
    [teamV2, { content: 'meeting-role-p03-r01-content-v2' }],
    [teamV2, { scoring: 'meeting-role-p03-r01-scoring-v2' }],
    [teamV2, { scoring: 'ei-person-p03-r01-scoring-v1' }],
    [teamV2, { report: 'ei-person-p03-r01-report-v1' }],
    [teamV2, { report: 'meeting-role-p03-r01-report-v4' }],
    [happinessV3, { content: 'happiness-source-p02-r01-content-v2' }],
    [happinessV3, { scoring: 'p02-r01-weighted-highest-ties-v2' }],
    [happinessV3, { report: 'spirit-animal-p02-r02-report-v2' }],
    [happinessV4, { content: 'happiness-source-p02-r01-content-v2' }],
    [happinessV4, { scoring: 'p02-r01-weighted-highest-ties-v2' }],
    [happinessV4, { report: 'spirit-animal-p02-r02-report-v3' }],
    [animalV3, { content: 'spirit-animal-p02-r01-content-v2' }],
    [animalV3, { scoring: 'p02-r01-weighted-highest-ties-v2' }],
    [animalV3, { report: 'happiness-source-p02-r02-report-v3' }],
  ]) {
    const invalid = structuredClone(old);
    Object.assign(invalid.source.versions, versions);
    for (const input of [json(await versionDraft(invalid)), progress({ ...invalid, name: '' })]) {
      await choose(page, '#upgrade-file', input);
      assert.match(await feedback(page), /仅支持/);
      assert.ok(await page.locator('#welcome').isVisible());
      assert.deepEqual(prompts, []);
    }
  }
  const instructions = await page.locator('details').filter({ has: page.locator('#upgrade-file') }).innerText();
  assert.match(instructions, /幸福来源报告 v1、v2、v3、v4/);
  assert.match(instructions, /沟通风格报告 v2、v3、v4/);
  assert.match(instructions, /社交恢复报告 v1/);
  assert.match(instructions, /团队协作报告 v1、v2/);
  const conversationContent = 'communication-style-workbench-content-4ed0037a2ebe2c56bd136d17ce2f7bb7dcbbc572c895049e66bd5c4d242c5002';
  const happyContent = 'happiness-source-workbench-content-f57d6672fc2e2a82a99c5db63b6f9c9ef7a995a68ffad6760d56a63253ad9e92';
  for (const [old, version, content, downloads] of [
    [original, 4, expected.versions.content], [archivedV2, 4, expected.versions.content],
    [animalV3, 4, expected.versions.content],
    [communicationV2, 5, 'previous-conversation-workbench-content-5e60c7e0799f665b7bb0f9bdd80f213883c56297c9050632c65b44cf4dec0b8f'],
    [communicationV3, 5, conversationContent, communicationFiles],
    [communicationV4, 5, conversationContent, conversationFiles],
    [happiness, 5, happyContent], [happinessV2, 5, happyContent],
    [happinessV3, 5, happyContent, v3Files], [happinessV4, 5, happyContent, v4Files],
    [social, 2, 'ei-person-workbench-content-fda54368c76b7b0599e790d403359e4cb0c1729da531390c49fe87ae3f43a362', socialFiles],
    [team, 3, 'previous-team-workbench-content-e8274f85dcb31e4f64e59786cf0e4d2397ef2b0ca116f8c1e9480fee1d3093ae'],
    [teamV2, 3, 'meeting-role-workbench-content-789ce6937d2d6d42e4ec62f85d3ffa80f2f0d8da9b38c9f21f55cf2b041ce887', teamFiles],
  ]) {
    const next = structuredClone(old);
    next.revision++;
    next.source.versions.report = old.source.versions.report.replace(/v\d+$/u, 'v' + version);
    next.versions.content = content;
    const unfinished = old === happinessV4 ? v4Partial : old === communicationV4 ? conversationPartial
      : { ...old, name: '', revision: old.revision + 1 };
    const inputs = downloads ?? [json(old), progress(unfinished)];
    if (old === animalV3) {
      assert.equal(sha(inputs[1].buffer), 'a580e01f044035d42239de9a6be0e15ec4aad401f87a6e93caa183aac4629143');
    }
    for (const input of inputs) {
      await choose(page, '#import-file', input);
      assert.match(await feedback(page), /来源/);
      approve = false;
      await choose(page, '#upgrade-file', input);
      assert.equal(prompts.length, 1, old.source.versions.report);
      const declined = prompts.pop();
      assert.ok(await page.locator('#welcome').isVisible());
      assert.deepEqual(await history(page), []);
      approve = true;
      await choose(page, '#upgrade-file', input);
      assert.equal(prompts.length, 1);
      assert.equal(prompts[0], declined);
      assert.ok(prompts.pop().includes('报告从 ' + old.source.versions.report.split('-').at(-1) + ' 更新到 v' + version));
      assert.ok(await guardsClose(page));
      if (input.name.endsWith('.progress.json')) {
        assert.match(await status(page), /未完成稿.*尚未导出/);
        for (const action of ['#preview', '#export']) {
          await page.locator(action).click();
          assert.match(await feedback(page), /结构错误/);
          assert.ok(await page.locator('#session').isHidden());
          assert.deepEqual(await history(page), []);
        }
        next.revision = unfinished.revision + 1;
        const saved = await download(page, true);
        assert.deepEqual(saved.buffer, progress({ ...unfinished, source: next.source, revision: next.revision }).buffer);
        if (old === team || old === teamV2) {
          assert.equal(saved.name, old === team ? 'previous-team-v3-5bc9c42577.progress.json' : 'meeting-role-v4-bd69bae661.progress.json');
          assert.equal(sha(saved.buffer), old === team
            ? 'ce3680da0963e605dc10f96bdde8a9ac2252b4c19158f58be6772f1faaa55f30'
            : '9d300af72bf32def1d5b7b68afe0922dc62fec973a98ff00f1a56b062e5e54e5');
        }
        if (old === social) {
          assert.equal(saved.name, 'ei-person-v3-a097d45c1f.progress.json');
          assert.equal(sha(saved.buffer), '5dfa2bf7c4a77c3845a6118c2b24da6749d67ef06c016a9dda41b044794792e5');
        }
        if (old === communicationV2) {
          assert.equal(saved.name, 'previous-conversation-v3-8e500e7d76.progress.json');
          assert.equal(sha(saved.buffer), 'f314d6ead0a06ca5e679fb15253a44781e1491a6b3460aec7b0f9209694b2852');
        }
        if (old === communicationV3) {
          assert.equal(saved.name, 'communication-style-v4-ae6f2f9198.progress.json');
          assert.equal(sha(saved.buffer), '72e9a7d1b444441bbec649377d71099fae88e9fdcb443cb4635e3f1077c4dbb7');
        }
        if (old === communicationV4) {
          assert.equal(saved.name, 'communication-style-v5-00560756b5.progress.json');
          assert.equal(sha(saved.buffer), '32a4db38a0bdf3149979caed5329e2ba09e0c56889d025e27fc6cab9fd7f0402');
        }
        if (old === animalV3) {
          assert.equal(saved.name, 'spirit-animal-v5-6a6e67987d.progress.json');
          assert.equal(sha(saved.buffer), '8f76b97d77a3d07d5b55e8c16be99c0c1207267ca93ccb07c03ebefc3063f5a5');
        }
        if (old === happinessV3) {
          assert.equal(saved.name, 'happiness-source-v3-6673d2c7f7.progress.json');
          assert.equal(sha(saved.buffer), '840aa7f0d1d4685dc19038637b65828d21ad1999458ae84f3aab3b8f4ae8553e');
        }
        if (old === happinessV4) {
          assert.equal(saved.name, 'happiness-source-v4-409a7e53df.progress.json');
          assert.equal(sha(saved.buffer), '65f46c11cc21da637aac660c80e80b97604d006ab0caa647cd5f1ed464c45d17');
        }
        await page.reload();
        await choose(page, '#import-file', saved);
        assert.match(await status(page), /未完成稿.*文件已核对/);
        await page.locator('[data-path=name]').fill(old.name);
      }
      const full = await download(page);
      assert.deepEqual(JSON.parse(full.buffer), next);
      if (old === team) {
        assert.equal(sha(full.buffer), input === inputs[0]
          ? '2d48cfa1a862548bbb4b1738617e43cf2bdf1eb0e3cde72c62c3045b2cf19ae7'
          : '8df7363c95822c64a89fec3c203d1a6cbba4094b651b80ff4b8a835d9bd04f0b');
      }
      if (old === teamV2) {
        assert.equal(sha(full.buffer), input === teamFiles[0]
          ? '33ded1c1736cf0a3e9d8bb08f211d71fc6857d727f1f9806c9f8e0423380898d'
          : '2075b9c4f03c81fcee5f24bedc702ffce5023e8f78db794419afe016179a746a');
      }
      if (old === social) {
        assert.equal(sha(full.buffer), input === socialFiles[0]
          ? '630f5e126faf060e17ae52dde346e9f04515e8c51fd89428956fe284cd1a8356'
          : '5f82282f83f4c2997122eefae7a31000d58253d22b40cec6e7b5bf8a51673bde');
      }
      if (old === communicationV2) {
        assert.equal(sha(full.buffer), input === inputs[0]
          ? '7988e011ec45812f25273020fbb8cb3378ec0360a6c8e52befd085e07fa38f7c'
          : 'aec1cccd80e130561820e27dd9f5d7c600a075b8aff4a9d6d4a7dc900552627c');
      }
      if (old === communicationV3) {
        assert.equal(sha(full.buffer), input === communicationFiles[0]
          ? 'f5bfc6f7d2e02144b27ec3662093fc9fa570d368b0924e808ab09129ca48217e'
          : 'a30defc0939fd3f6c8b442a2912be6ad6c9594ea1cc084c1081494c2a6f12c15');
      }
      if (old === communicationV4) {
        assert.equal(sha(full.buffer), input === conversationFiles[0]
          ? 'a30defc0939fd3f6c8b442a2912be6ad6c9594ea1cc084c1081494c2a6f12c15'
          : 'b21f511673de714634c366767bb32de47eb9d31d9551e88b6e5ca908441b5f8e');
      }
      if (old === animalV3) {
        assert.equal(sha(full.buffer), input === inputs[0]
          ? 'b5eeef08b579ee33886e5c046807eae503596669f21d8e48e01c70118d539ca9'
          : '306f6a29943bd5a8a20686cae739b1c138e1e51d809d4c83d55785ca9d1ff157');
      }
      if (old === happinessV3) {
        assert.equal(sha(full.buffer), input === v3Files[0]
          ? 'be19aee9dfe9920435967a9ca5a0de5af54208952174dbf8360ba08ff46bb189'
          : '88a00ab54632a648b3e77306fe19a35d56baf54b0b83dc5675d8afbf4e5af417');
      }
      if (old === happinessV4) {
        assert.equal(sha(full.buffer), input === v4Files[0]
          ? '88a00ab54632a648b3e77306fe19a35d56baf54b0b83dc5675d8afbf4e5af417'
          : 'ac7d93d2466392e7bc96320a6edeea201b47ccfb85267d3d3197c96325f8d571');
      }
      results.push({ from: old.source.versions.report, input: input.name, sha256: sha(full.buffer) });
      await page.reload();
      await choose(page, '#import-file', full);
      assert.match(await status(page), /草稿.*文件已核对/);
      assert.deepEqual((await download(page)).buffer, full.buffer);
      if (downloads || old === animalV3 || old === team) {
        await choose(page, '#upgrade-file', full);
        assert.match(await feedback(page), /当前版本请使用普通导入/);
        assert.deepEqual(prompts, []);
        await page.locator('[data-path=name]').fill('待撤销的标题');
        await page.locator('#restore').click();
        await page.locator('#editor:not([inert])').waitFor();
        assert.match(prompts.pop(), /恢复.*新建版本/);
        assert.equal((await history(page)).length, 2);
        const restored = await download(page);
        assert.deepEqual(JSON.parse(restored.buffer), { ...next, revision: next.revision + 1 });
      }
      await page.reload();
    }
  }
  assert.deepEqual(errors, []);
  await page.close();
  return results;
}

async function preserveHistory(browser) {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(7000);
  const owned = fileURLToPath(new URL('../../scripts/content-workbench/examples/resume-task.json', import.meta.url));
  const prompts = [], errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', async dialog => {
    prompts.push(dialog.message());
    if (dialog.message().startsWith('将 spirit-animal')) await dialog.accept();
    else await dialog.dismiss();
  });
  await page.goto(site.origin + '/content-workbench/');
  await choose(page, '#import-file', owned);
  assert.equal(await guardsClose(page), false);
  const summary = page.locator('[data-path=summary]');
  const revise = async value => {
    await summary.fill(value);
    await page.locator('#validate').click();
    await page.locator('#editor:not([inert])').waitFor();
  };
  const middle = '仅保存在本页的第二版。';
  const latest = '已导出并核对的第三版。';
  await revise(middle);
  await revise(latest);
  const v3 = await download(page);
  assert.equal(JSON.parse(v3.buffer).summary, latest);
  assert.ok(!v3.buffer.includes(middle));
  assert.match(await status(page), /v3.*文件已核对.*快照 v2/);
  assert.equal(await guardsClose(page), true);
  const before = await history(page);
  assert.equal(before.length, 3);
  await choose(page, '#upgrade-file', file);
  assert.equal(prompts.length, 2);
  assert.match(prompts[1], /切换草稿.*\n.*v2/);
  assert.deepEqual(await history(page), before);
  assert.equal(await summary.inputValue(), latest);

  const pick = index => page.locator('#history').selectOption(String(index));
  const unsaved = '第四版的文字还在编辑。';
  await summary.fill(unsaved);
  await pick(1);
  const [old] = await Promise.all([page.waitForEvent('download'), page.locator('#export-snapshot').click()]);
  const v2 = { name: old.suggestedFilename(), mimeType: 'application/json', buffer: await readFile(await old.path()) };
  assert.equal(v2.name, 'resume-task-v2.json');
  assert.equal(JSON.parse(v2.buffer).summary, middle);
  assert.equal(await guardsClose(page), true);
  await pick(0);
  assert.ok(await page.locator('#confirm-snapshot').isHidden());
  await page.locator('#revise').click();
  assert.equal(prompts.length, 3);
  assert.match(prompts.at(-1), /快照 v2/);
  await pick(1);
  await page.locator('#confirm-snapshot').click();
  assert.equal(await summary.inputValue(), unsaved);
  assert.equal(await guardsClose(page), true);
  await summary.fill(latest);
  assert.equal(await guardsClose(page), false);
  assert.equal(await summary.inputValue(), latest);
  assert.deepEqual(await history(page), before);
  assert.doesNotMatch(await status(page), /待导出/);

  await page.reload();
  await choose(page, '#import-file', [v3, v2]);
  assert.equal(await guardsClose(page), false);
  assert.equal((await history(page)).length, 2);
  assert.equal(await summary.inputValue(), latest);
  await choose(page, '#upgrade-file', file);
  assert.equal(prompts.length, 4, 'verified imports need only the migration confirmation');
  assert.match(await status(page), /spirit-animal.*v3.*尚未导出/);
  assert.equal(await guardsClose(page), true, 'a new draft can reuse a previously checked revision');
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
  assert.deepEqual(errors, []);
  await page.close();
  return { intermediate: sha(v2.buffer), latest: sha(v3.buffer), cancelledSwitch: true, guardedClose: true };
}

async function preview(page) {
  await page.locator('#preview').click();
  await page.locator('[data-action=start-test]').click();
  for (const [index, letter] of [...'CDBADBBCAC'].entries()) {
    const id = 'A-' + String(index + 1).padStart(2, '0') + '-' + letter;
    await page.locator('[data-option-id="' + id + '"]').click();
    await page.locator('[data-action=next-question]').click();
  }
  await page.locator('[data-result-key=fox]').waitFor();
  assert.equal(await page.locator('[data-result-key]').count(), 1);
  assert.equal(await page.locator('.mq-lead').textContent(), original.results.fox.rationale);
  assert.deepEqual(await page.locator('.mq-evidence-list li').evaluateAll(nodes =>
    nodes.map(node => node.dataset.optionId)), ['A-06-B', 'A-07-B']);
  assert.equal(await page.locator('[data-action=candidate-share],[data-action=candidate-save]').count(), 0);
  await page.locator('[data-action=close-modal]').first().click();
}

let browser;
try {
  browser = await engine.launch({ executablePath });
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  context.setDefaultTimeout(7000);
  const errors = [], dialogs = [], rejected = {};
  let approve = false;
  context.on('weberror', event => errors.push(event.error().message));
  context.on('dialog', async dialog => {
    dialogs.push([dialog.type(), dialog.message()]);
    if (approve) await dialog.accept();
    else await dialog.dismiss();
  });
  const page = await context.newPage();
  await page.goto(site.url);
  await delayedEditor(page);
  await choose(page, '#import-file', file);
  rejected.ordinary = await feedback(page);
  assert.match(rejected.ordinary, /来源/);
  assert.equal(await page.locator('#upgrade-file').count(), 1);
  // The three invalid source versions carry matching content hashes. Reject
  // them even when all three draft checksums are self-consistent.
  const malformed = {
    summary: draft => { draft.summary += '未核实的改动'; },
    score: draft => { draft.questions[0].options[0].scores.owl = 1; },
    report: draft => { draft.results.fox.rationale += '改动'; },
    digest: draft => { draft.versions.content = expected.versions.content; },
    overflow: draft => { draft.revision = Number.MAX_SAFE_INTEGER; },
    unknown: draft => {
      draft.source.versions.report = 'spirit-animal-p02-r02-report-v9';
      draft.versions.content = 'spirit-animal-workbench-content-9ca3590cfcd892ccf235123528f92074c2f309db960deefb84d82fa8e513f276';
    },
    changedScoring: draft => {
      draft.source.versions.scoring = 'p02-r01-weighted-highest-ties-v2';
      draft.versions.content = 'spirit-animal-workbench-content-7427cc5242311b8e3f11363c8ace9e1ae2f7856dc642716ed0ccf2cba75aa99b';
    },
    changedContent: draft => {
      draft.source.versions.content = 'spirit-animal-p02-r01-content-v2';
      draft.versions.content = 'spirit-animal-workbench-content-560967f7edf021ce1e7a84af47c4aa700df7813d74ddfbe264018426a8e5cd21';
    },
  };
  for (const [label, change] of Object.entries(malformed)) {
    const draft = structuredClone(original);
    change(draft);
    await choose(page, '#upgrade-file', json(draft));
    rejected[label] = await feedback(page);
    const expectedError = ['unknown', 'changedScoring', 'changedContent'].includes(label)
      ? /仅支持.*报告 v1/ : label === 'overflow' ? /版本|revision/ : /摘要不一致/;
    assert.match(rejected[label], expectedError, label);
    assert.deepEqual(dialogs, [], label);
    assert.ok(await page.locator('#welcome').isVisible());
  }

  await choose(page, '#upgrade-file', file);
  assert.deepEqual(dialogs.map(([type]) => type), ['confirm']);
  assert.match(dialogs[0][1], /spirit-animal.*v2.*v3/);
  assert.match(dialogs[0][1], /报告从 v1 更新到 v4/);
  assert.match(await page.locator('details').filter({ has: page.locator('#upgrade-file') }).innerText(), /灵魂动物报告 v1、v2、v3/);
  assert.ok(await page.locator('#welcome').isVisible());
  assert.ok(await page.locator('#draft').isHidden());
  assert.deepEqual(await history(page), []);
  approve = true;
  await choose(page, '#upgrade-file', file);
  approve = false;
  assert.deepEqual(dialogs, [dialogs[0], dialogs[0]]);
  assert.match(await page.locator('#feedback').innerText(), /旧稿 v2 迁移为 v3.*另行导出/);
  assert.match(await status(page), /草稿 v3.*尚未导出/);
  const upgraded = await download(page);
  assert.deepEqual(JSON.parse(upgraded.buffer), expected);
  assert.equal(sha(upgraded.buffer), '2625c0347938e2aa3a7a394e1c5915bff998b4b8b68ddf22e3f3ff2d8a9953b2');

  await page.reload();
  assert.ok(await page.locator('#draft').isHidden());
  await choose(page, '#upgrade-file', upgraded);
  rejected.current = await feedback(page);
  assert.match(rejected.current, /普通导入/);
  assert.ok(await page.locator('#draft').isHidden());
  await choose(page, '#import-file', upgraded);
  assert.match(await status(page), /草稿 v3.*文件已核对/);
  assert.deepEqual((await download(page)).buffer, upgraded.buffer);
  await preview(page);

  const summary = page.locator('[data-path=summary]');
  const pending = '这次修改仍在编辑中。';
  await summary.fill(pending);
  const before = await history(page);
  await choose(page, '#upgrade-file', file);
  rejected.sameId = await feedback(page);
  assert.match(rejected.sameId, /标签/);
  assert.equal(await summary.inputValue(), pending);
  assert.match(await status(page), /未保存修改/);
  assert.deepEqual(await history(page), before);
  assert.equal(dialogs.length, 2);
  assert.deepEqual(errors, []);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
  const preserved = await preserveHistory(browser);
  const upgrades = await migrations(browser);
  console.log(JSON.stringify({ engine: engine.name(), version: browser.version(), delayedEditor: true, rejected, confirm: dialogs[0][1],
    revision: expected.revision, versions: expected.versions, sha256: sha(upgraded.buffer), preserved, upgrades, preview: 'CDBADBBCAC → fox' }));
} finally {
  await browser?.close();
  await site.close();
}
