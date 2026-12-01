import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';

const repository = process.argv[2] ?? process.cwd();
const git = (...args) => execFileSync('git', ['-C', repository, ...args]);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const beforeCommit = git('rev-parse', '07a1718^{commit}').toString().trim();
const afterCommit = git('rev-parse', 'fbb5324^{commit}').toString().trim();
const paths = ['js/data.js', 'js/tests.js', 'js/history.js', 'js/main.js', 'js/share.js'];
const snapshot = commit => Object.fromEntries(paths.map(path => [path, git('show', `${commit}:${path}`)]));
const beforeSources = snapshot(beforeCommit);
const afterSources = snapshot(afterCommit);
const importSource = bytes => import(`data:text/javascript;base64,${bytes.toString('base64')}`);
const [{ allTests: beforeTests }, { TestEngine: BeforeEngine }, { allTests: afterTests }, { TestEngine: AfterEngine }] = await Promise.all([
  importSource(beforeSources['js/data.js']), importSource(beforeSources['js/tests.js']),
  importSource(afterSources['js/data.js']), importSource(afterSources['js/tests.js']),
]);

const sourceHashes = Object.fromEntries(paths.map(path => [path, { before: hash(beforeSources[path]), after: hash(afterSources[path]) }]));
assert.ok(beforeSources['js/history.js'].equals(afterSources['js/history.js']));
assert.ok(beforeSources['js/share.js'].equals(afterSources['js/share.js']));
const historyCall = 'saveTestResult(attempt.test.id, result.key, result.emoji, result.name)';
for (const sources of [beforeSources, afterSources]) {
  assert.equal(sources['js/main.js'].toString().split(historyCall).length, 2);
}
assert.equal(beforeTests.length, 30);
assert.deepEqual(beforeTests.map(({ id }) => id), afterTests.map(({ id }) => id));

const optionCopyChanges = [];
const banks = beforeTests.map((prior, index) => {
  const current = afterTests[index];
  assert.deepEqual(prior.results, current.results);
  assert.deepEqual(Object.keys(prior.results), Object.keys(current.results));
  assert.equal(prior.name, current.name);
  assert.equal(prior.questions.length, current.questions.length);
  const radices = prior.questions.map((question, questionIndex) => {
    const after = current.questions[questionIndex];
    assert.equal(question.question, after.question);
    assert.equal(question.type, after.type);
    assert.equal(question.options.length, after.options.length);
    question.options.forEach((option, optionIndex) => {
      const next = after.options[optionIndex];
      assert.equal(option.letter, next.letter);
      assert.deepEqual(option.scores, next.scores);
      if (option.text !== next.text) optionCopyChanges.push({ testId: prior.id, question: questionIndex + 1, letter: option.letter, before: option.text, after: next.text });
    });
    return question.options.length;
  });
  return { prior, current, radices, expected: radices.reduce((total, count) => total * count, 1), index };
});
assert.deepEqual(optionCopyChanges.map(({ testId, question, letter }) => [testId, question, letter]), [['life-movie', 5, 'B']]);
const expectedTotal = banks.reduce((total, { expected }) => total + expected, 0);
const checks = {
  comparisons: 'Exact JSON representation of every own enumerable result property except the string profile; assert identical published history-source arguments and byte-identical history module. No browser history behavior claimed.',
  checksums: 'SHA-256 streams over the synthetic selections in ascending mixed-radix order, each payload without profile followed by one LF. Source files loaded directly from frozen Git object bytes.',
  profile: 'Assert each observed profile maps to its highest-scoring keys and score. Each distinct observed string is first validated against the leaders in the previous exact result. Each bank also has a raw-weight representative recomputed from item values and result order.',
};
const artifact = { beforeCommit, afterCommit, expectedTotal, sourceHashes, optionCopyChanges, checks, tests: [] };
const progress = new URL('./coverage.json', import.meta.url);
writeFileSync(progress, '', { flag: 'wx' });
const log = event => console.log(JSON.stringify(event));
const put = () => writeFileSync(progress, JSON.stringify(artifact, null, 2) + '\n');
const engineBefore = new BeforeEngine();
const engineAfter = new AfterEngine();
const start = performance.now();

function reportWithWeights(test, indexes) {
  const keys = Object.keys(test.results);
  const entries = keys.map(key => ({ key, name: test.results[key].name, score:
    indexes.reduce((total, value, questionIndex) => total + (test.questions[questionIndex].options[value].scores[key] ?? 0), 0),
  }));
  const top = Math.max(...entries.map(({ score }) => score));
  const leaders = entries.filter(({ score }) => score === top);
  return { entries, top, leaders };
}

function profileText(top, leaders) {
  if (leaders.length === 1) return `各项得分按本次所选答案的预设权重相加。「${leaders[0].name}」得 ${top} 分，为本次最高。`;
  const names = leaders.map(({ name }) => `「${name}」`).join('、');
  return `各项得分按本次所选答案的预设权重相加。${names}均得 ${top} 分，并列本次最高。上方标题按题库顺序显示其中一项。`;
}

function evaluate(engine, test, indexes) {
  engine.startTest(test);
  for (let question = 0; question < indexes.length; question++) {
    if (!engine.selectAnswer(question, indexes[question])) throw new Error(`Invalid executable input ${test.id} ${question} ${indexes[question]}`);
  }
  const result = engine.calculateResult();
  if (!result) throw new Error(`Complete vector did not produce a result in ${test.id}`);
  return result;
}

function representative(bank) {
  const { prior, current, radices, index } = bank;
  const indexes = radices.map((radix, question) => (3 * question + index) % radix);
  const inferred = reportWithWeights(prior, indexes);
  const before = evaluate(engineBefore, prior, indexes);
  const after = evaluate(engineAfter, current, indexes);
  assert.equal(after.profile, profileText(inferred.top, inferred.leaders));
  assert.equal(after.key, inferred.leaders[0].key);
  assert.equal(before.key, after.key);
  for (const { key, score } of inferred.entries) {
    assert.equal(after.allScores.find(entry => entry.key === key).score, score);
  }
  return { letters: indexes.map((value, position) => prior.questions[position].options[value].letter).join(''),
    expectedTop: inferred.top, expectedLeaders: inferred.leaders.map(({ key }) => key), currentProfile: after.profile };
}

function updateDigits(digits, radices) {
  for (let question = digits.length - 1; question >= 0; question--) {
    digits[question]++;
    if (digits[question] < radices[question]) return;
    digits[question] = 0;
  }
}

function runBank(bank) {
  const { prior, current, radices, expected } = bank;
  const beforeHash = createHash('sha256');
  const afterHash = createHash('sha256');
  const seenProfiles = new Map();
  const digits = radices.map(() => 0);
  const samples = [];
  const started = performance.now();
  let parityMismatches = 0;
  let profileMismatches = 0;
  let firstTie = null;
  for (let i = 0; i < expected; i++) {
    const before = evaluate(engineBefore, prior, digits);
    const after = evaluate(engineAfter, current, digits);
    const { profile: profileBefore, ...sameBefore } = before;
    const { profile: profileAfter, ...sameAfter } = after;
    const encodedBefore = JSON.stringify(sameBefore);
    const encodedAfter = JSON.stringify(sameAfter);
    beforeHash.update(encodedBefore).update('\n');
    afterHash.update(encodedAfter).update('\n');
    if (encodedBefore !== encodedAfter || Object.keys(before).length !== Object.keys(after).length || typeof profileBefore !== 'string') {
      parityMismatches++;
      if (samples.length < 4) samples.push({ vector: [...digits], before: sameBefore, after: sameAfter });
    }
    const ranks = before.allScores;
    const top = ranks[0].score;
    let count = 1;
    while (count < ranks.length && ranks[count].score === top) count++;
    const existing = seenProfiles.get(profileAfter);
    let valid;
    if (!existing) {
      const leaders = ranks.slice(0, count);
      valid = typeof profileAfter === 'string' && profileAfter === profileText(top, leaders);
      seenProfiles.set(profileAfter, { top, leaders: leaders.map(({ key }) => key), valid });
    } else {
      valid = existing.valid && existing.top === top && existing.leaders.length === count &&
        existing.leaders.every((key, index) => key === ranks[index].key);
    }
    if (!valid) {
      profileMismatches++;
      if (samples.length < 4) samples.push({ vector: [...digits], profileAfter, expectedTop: top, expectedLeaders: ranks.slice(0, count) });
    }
    if (!firstTie && count > 1) firstTie = { indexes: [...digits], leaders: ranks.slice(0, count).map(({ key }) => key), score: top };
    updateDigits(digits, radices);
    if ((i + 1) % 100000 === 0) log({ event: 'progress', testId: prior.id, completeInBank: i + 1, expectedInBank: expected, elapsedMs: Math.round(performance.now() - started) });
  }
  const record = { testId: prior.id, compared: expected, expected, beforeSha256: beforeHash.digest('hex'), afterSha256: afterHash.digest('hex'),
    parityMismatches, profileMismatches, distinctProfileStringsChecked: seenProfiles.size, firstTie, representative: representative(bank), samples,
    elapsedMs: Math.round(performance.now() - started) };
  assert.equal(record.beforeSha256 === record.afterSha256, parityMismatches === 0);
  return record;
}

function recordTotals() {
  artifact.coverage = { completedBanks: artifact.tests.length, compared: artifact.tests.reduce((total, bank) => total + bank.compared, 0),
    parityMismatches: artifact.tests.reduce((total, bank) => total + bank.parityMismatches, 0),
    profileMismatches: artifact.tests.reduce((total, bank) => total + bank.profileMismatches, 0), elapsedMs: Math.round(performance.now() - start) };
}

log({ event: 'start', beforeCommit, afterCommit, expectedTotal, expectedBankCounts: Object.fromEntries(banks.map(({ prior, expected }) => [prior.id, expected])) });
recordTotals();
put();
for (const bank of [...banks].sort((a, b) => a.expected - b.expected)) {
  const evidence = runBank(bank);
  artifact.tests.push(evidence);
  recordTotals();
  put();
  log({ event: 'bank-complete', testId: evidence.testId, compared: evidence.compared, parityMismatches: evidence.parityMismatches,
    profileMismatches: evidence.profileMismatches, elapsedMs: evidence.elapsedMs, totalCompared: artifact.coverage.compared });
}
assert.equal(artifact.coverage.compared, expectedTotal);
log({ event: 'complete', ...artifact.coverage, expectedTotal });
if (artifact.coverage.parityMismatches || artifact.coverage.profileMismatches) process.exitCode = 1;
