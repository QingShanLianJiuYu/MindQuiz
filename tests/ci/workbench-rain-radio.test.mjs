import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, realpath, rm, writeFile, lstat } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { TestEngine } from '../../js/tests.js';
import { buildCandidateReport, listCandidateTests } from '../../js/productContent.js';
import { parseDraft, verifyVersions, versionDraft, toTest, THEMES, fromTest } from '../../scripts/content-workbench/contract.js';
import { buildWorkbenchCandidate, verifyWorkbenchCandidate } from '../../scripts/build-workbench-candidate.mjs';

const source = fileURLToPath(new URL('../../scripts/content-workbench/examples/rain-radio.json', import.meta.url));
const draft = parseDraft(await readFile(source,'utf8'));
// Editorial mapping by choice position. 1 = distance, 2 = handoff, 3 = rhythm.
// Each direction occurs twice in each position across the six scenes.
const order = ['312','123','231','213','132','321'];
const keys = ['r1','r2','r3'];

test('workbench cover artwork cannot assign a topic to an original or a copy', () => {
  const source = listCandidateTests().find(test => test.id === 'communication-style');
  const revision = fromTest(source);
  const copy = fromTest(source,'new-listening-task');
  for (const theme of THEMES) {
    assert.equal(toTest({...draft,theme}).claimStatus,'本次测试');
    assert.equal(toTest({...copy,theme}).claimStatus,'本次测试');
    assert.equal(toTest({...revision,theme}).claimStatus,'沟通反思');
  }
});

test('rain-radio preserves the six listening decisions, all winning paths and the selected evidence', async t => {
  assert.equal(await verifyVersions(draft),true);
  assert.equal(draft.source,null);
  assert.equal(draft.id,'rain-radio');
  assert.equal(draft.nearScoreGap,1);
  assert.deepEqual(Object.keys(draft.results),keys);
  assert.deepEqual(Object.values(draft.results).map(row => row.name),['一张会响的地图','开市前的接力','多出来的半拍']);
  assert.equal(new Set(Object.values(draft.results).map(row => row.action)).size,3);
  const bank = toTest(draft);
  assert.deepEqual(bank.questions.map(q => q.options.length),[3,3,3,3,3,3]);
  const sole = [0,0,0];
  let double = 0, triple = 0, near = 0;
  for (let n = 0; n < 3 ** order.length; n++) {
    const engine = new TestEngine();
    engine.startTest(bank);
    const votes = [[],[],[]];
    const vector = n.toString(3).padStart(order.length,'0');
    for (const [i,j] of [...vector].entries()) {
      const option = bank.questions[i].options[Number(j)];
      votes[Number(order[i][j])-1].push(option.id);
      assert.ok(engine.selectAnswer(i,Number(j)));
    }
    const expected = votes.map(ids => ids.length);
    const totals = engine.calculateResult();
    assert.deepEqual(keys.map(key => totals.allScores.find(r => r.key === key).score),expected);
    const report = buildCandidateReport(bank,totals,engine.answers);
    const high = Math.max(...expected);
    const winners = keys.filter((key,i) => expected[i] === high);
    const close = keys.filter((key,i) => winners.length === 1 && expected[i] > 0 && expected[i] === high - 1);
    assert.deepEqual(report.winners.map(r => r.key),winners);
    assert.deepEqual((report.near ?? []).map(r => r.key),close);
    for (const row of [...report.winners,...(report.near ?? [])]) {
      assert.deepEqual(row.evidence.map(item => item.optionId),votes[keys.indexOf(row.key)].slice(0,2));
      assert.equal(row.action,draft.results[row.key].action);
    }
    if (winners.length === 1) sole[keys.indexOf(winners[0])]++;
    if (winners.length === 2) double++;
    if (winners.length === 3) triple++;
    if (close.length) near++;
  }
  assert.deepEqual({sole,double,triple,near},{sole:[193,193,193],double:60,triple:90,near:360});
  t.diagnostic(JSON.stringify({id:draft.id,combinations:729,sole,double,triple,near}));
});

test('only the reviewed rain-radio export is admitted to its isolated preview', async t => {
  assert.ok(!listCandidateTests().some(item => item.id === draft.id));
  const work = await mkdtemp(join(await realpath(tmpdir()),'mq-radio-'));
  t.after(() => rm(work,{recursive:true,force:true}));
  const target = join(work,'standalone');
  const receipt = await buildWorkbenchCandidate(source,target);
  const { manifest } = await verifyWorkbenchCandidate(target);
  assert.deepEqual(manifest.testIds,['rain-radio']);
  assert.equal(manifest.publication,'pending');
  assert.equal(receipt.admission,'internal-only');
  assert.deepEqual(manifest.recommendations,[]);
  for (const axis of ['rights','professional','privacy','release']) assert.equal(receipt.readiness[axis].status,'pending');
  assert.equal(receipt.readiness.privacy.storage,'session-only');
  const changed = structuredClone(draft);
  changed.revision++;
  changed.questions[5].options[0].scores = {r1:1};
  const file = join(work,'revised.json');
  await writeFile(file,JSON.stringify(await versionDraft(changed)));
  const denied = join(work,'denied');
  await assert.rejects(buildWorkbenchCandidate(file,denied),/准入/);
  await assert.rejects(lstat(denied),{code:'ENOENT'});
  t.diagnostic(JSON.stringify({id:draft.id,files:manifest.files.length+1,manifestSha256:receipt.manifestSha256}));
});
