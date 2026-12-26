import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { buildCandidateReport, getCandidateTest, listCandidateTests } from '../../js/productContent.js';
import { TestEngine } from '../../js/tests.js';
import { validateBank } from '../../scripts/content-registry/validate.mjs';
import {
  MAX_BYTES, THEMES, blankDraft, fromTest, parseDraft, parseProgress, reachability, serializeProgress, toTest,
  validateDraft, validateSource, verifyVersions, versionDraft,
} from '../../scripts/content-workbench/contract.js';

const original = getCandidateTest('communication-style');
const clone = () => fromTest(original, 'conversation-copy');
function run(draft, positions) {
  const bank = toTest(draft);
  const engine = new TestEngine();
  engine.startTest(bank);
  positions.forEach((choice, i) => assert.equal(engine.selectAnswer(i, choice), true));
  return { bank, engine };
}

function check({ bank, engine }, expected, winners, near = []) {
  const result = engine.calculateResult();
  assert.deepEqual(Object.fromEntries(result.allScores.map(({ key, score }) => [key, score])), expected);
  const report = buildCandidateReport(bank, result, engine.answers);
  assert.deepEqual(report.version, bank.versions);
  assert.deepEqual(report.winners.map(entry => entry.key), winners);
  assert.deepEqual(report.near?.map(entry => entry.key) ?? [], near);
}

test('blank drafts remain editable but cannot be run, exported as valid or admitted', async () => {
  const blank = blankDraft('daily-choice');
  assert.equal(blank.source, null);
  assert.deepEqual(Object.keys(blank.results), ['r1', 'r2']);
  const paths = validateDraft(blank).errors.map(e => e.path);
  for (const key of ['name', 'authorNote', 'questions', 'results.r2.action']) assert.ok(paths.includes(key));
  assert.throws(() => toTest(blank));
  assert.throws(() => parseDraft(JSON.stringify(blank)));
  await assert.rejects(versionDraft(blank));
  assert.equal(await verifyVersions(blank), false);
});

test('the five editable banks pass the actual registry, keep source identity and prove each report with a real answer vector', async () => {
  const sources = listCandidateTests();
  assert.deepEqual(THEMES, sources.map(source => source.id));
  for (const source of sources) {
    const frozen = structuredClone(source);
    const draft = await versionDraft(fromTest(source));
    assert.equal(validateSource(draft, sources), true);
    assert.equal(draft.id, source.id);
    assert.deepEqual(draft.source.versions, source.versions);
    assert.notDeepEqual(draft.versions, source.versions);
    assert.deepEqual(parseDraft(JSON.stringify(draft, null, 2)), draft);
    const bank = toTest(draft);
    assert.deepEqual(validateBank(bank, 'weighted', bank.id).items.ids, source.questions.map(q => q.id));
    assert.equal(bank.nearScoreGap, source.nearScoreGap ?? 0);
    assert.deepEqual(bank.questions, source.questions.map(({ id, question, options }) => ({
      id, question, options: options.map(({ id, text, scores }) => ({ id, text, scores })),
    })));
    const outcomes = reachability(draft);
    assert.deepEqual(Object.keys(outcomes), Object.keys(source.results));
    for (const [key, { status, witness, sole }] of Object.entries(outcomes)) {
      assert.equal(status, 'reachable');
      const { engine } = run(draft, witness);
      const report = buildCandidateReport(bank, engine.calculateResult(), engine.answers);
      assert.equal(sole, true);
      assert.deepEqual(report.winners.map(winner => winner.key), [key]);
    }
    draft.questions[0].options[0].scores = {};
    draft.results[Object.keys(draft.results)[0]].action = '草稿专用';
    draft.source.versions.report = 'other';
    assert.deepEqual(source, frozen);
    assert.deepEqual(bank, toTest(await versionDraft(fromTest(source))));
  }
});

test('a copy has a distinct identity, cannot borrow another bank ID or substitute source versions', () => {
  const draft = clone();
  assert.notEqual(draft.id, original.id);
  assert.equal(draft.source.id, original.id);
  assert.equal(validateSource(draft, listCandidateTests()), true);
  draft.source.versions.scoring = 'previous';
  assert.throws(() => validateSource(draft, listCandidateTests()));
  assert.throws(() => validateSource({ ...clone(), id: 'ei-person' }, listCandidateTests()));
  assert.throws(() => fromTest({ id: 'sequence-memory' }));
});

test('axis digests separate text, scores, explanations and row order, and are rechecked after import', async () => {
  const draft = await versionDraft(clone());
  assert.equal(await verifyVersions(draft), true);
  const unchanged = await versionDraft({ ...draft, revision: 7 });
  assert.deepEqual(unchanged.versions, draft.versions);
  for (const [change, changed] of [
    [value => { value.questions[0].options[0].text += '。'; }, ['content']],
    [value => { value.questions[0].options[0].scores.amiable = 2; }, ['scoring']],
    [value => { value.nearScoreGap = 1; }, ['scoring']],
    [value => { value.results.amiable.example += '。'; }, ['report']],
    [value => { value.results.amiable.asset = 'spirit-animal'; }, ['report']],
    [value => { value.questions[0].options.reverse(); }, ['content', 'scoring']],
    [value => { value.questions.reverse(); }, ['content', 'scoring']],
  ]) {
    const imported = structuredClone(draft);
    change(imported);
    assert.equal(await verifyVersions(parseDraft(JSON.stringify(imported))), false);
    const next = await versionDraft(imported);
    assert.deepEqual(Object.keys(draft.versions).filter(axis => draft.versions[axis] !== next.versions[axis]), changed);
    assert.equal(await verifyVersions(next), true);
    assert.equal(await verifyVersions(draft), true);
  }
});

test('field errors reject invalid IDs, scores, directions, themes, policies and proof claims before real scoring', () => {
  for (const [path, replacement] of [
    ['id', '../unsafe'], ['id', 'constructor'], ['id', 'x'.repeat(49)], ['revision', 0], ['mode', 'scale'],
    ['name', ' '], ['summary', 10], ['duration', -2], ['format', 2], ['authorNote', ''],
    ['purpose', 'x'.repeat(601)], ['theme', 'https://invalid.example'], ['source.id', 'unknown'],
    ['source.versions.content', ''], ['versions.report', 'copied'], ['nearScoreGap', 2], ['ties', 'first'],
    ['assetSource', 'remote'], ['storage', 'persistent'], ['publication', 'approved'], ['rights', 'approved'],
    ['scope', 'public'], ['questions.1.id', 'C-01'], ['questions.1.question', ''],
    ['questions.1.options.1.id', 'C-01-A'], ['questions.1.options.0.text', ''],
    ['questions.1.options', []], ['results.direct.rationale', ' '], ['results.amiable.asset', '../image.svg'],
    ...[{}, { unknown: 1 }, { direct: '3' }, { direct: 0 }, { direct: -1 }, { direct: 1.5 },
      { direct: 10 }, { direct: Infinity }, { direct: NaN }, { direct: 2, amiable: 2 }]
      .map(value => ['questions.0.options.0.scores', value]),
  ]) {
    const draft = clone();
    const fields = path.split('.');
    const last = fields.pop();
    fields.reduce((value, field) => value[field], draft)[last] = replacement;
    assert.ok(validateDraft(draft).errors.some(e => e.path === path), path);
    assert.throws(() => toTest(draft));
    assert.throws(() => parseDraft(JSON.stringify(draft)));
  }
  const unused = clone();
  unused.results.extra = { ...unused.results.direct };
  assert.ok(validateDraft(unused).errors.some(error => error.path === 'results.extra'));
});

test('untrusted JSON keys, duplicate fields, oversized values and unsupported shapes cannot become executable content', () => {
  const json = JSON.stringify(clone());
  const withField = text => '{' + text + ',' + json.slice(1);
  for (const invalid of [
    '', 'null', '{', '{}', '[]', ' '.repeat(MAX_BYTES + 1), '字'.repeat(MAX_BYTES / 3 + 1),
    withField('"__proto__":{"injected":true}'), withField('"constructor":{"prototype":{}}'),
    withField('"approvals":{"rights":"approved"}'), withField('"preview":"file:///tmp/test"'),
    withField('"format":0'), withField('"for\\u006dat":0'), withField('"module":"./anything.js"'),
    withField('"extra":[[[[[[[1]]]]]]]'), withField('"extra":[' + '1,'.repeat(6000) + '1]'),
  ]) assert.throws(() => parseDraft(invalid));
  assert.equal({}.injected, undefined);
  const draft = clone();
  draft.summary = '<b onclick="bad()">普通文本 {}</b> } {"field": "value"}';
  assert.equal(parseDraft(JSON.stringify(draft)).summary, draft.summary);
});

test('text risks and design warnings are distinct from structural errors', () => {
  const draft = clone();
  draft.results.direct.headline = '天生就是这类人';
  draft.questions[0].options[0].scores.amiable = 2;
  const { errors, risks, warnings } = validateDraft(draft);
  assert.deepEqual(errors, []);
  assert.ok(risks.some(risk => risk.includes('results.direct.headline')));
  assert.ok(warnings.some(warning => warning.includes('总量')));
});

// Calculated from the published P01-R02 table, independently of TestEngine.
// AAAAAB yields direct 3+1+3, expressive 3+1+3, amiable 1+1+3+1+1.
// Changing just C-01-A's amiable weight adds one to the last total.
test('ordinary, extreme and three-way tie vectors, retained IDs after reorder, modified auxiliary and near scores', () => {
  const draft = clone();
  function withLetters(letters) {
    return run(draft, draft.questions.map((q, i) => q.options.findIndex(o => o.id === q.id + '-' + letters[i])));
  }
  check(withLetters('BADBCD'), { direct: 6, analytical: 10, expressive: 4, amiable: 4 }, ['analytical']);
  check(withLetters('ABCDAD'), { direct: 18, analytical: 4, expressive: 0, amiable: 2 }, ['direct']);
  check(withLetters('AAAAAB'), { direct: 7, analytical: 3, expressive: 7, amiable: 7 }, ['direct', 'expressive', 'amiable']);
  draft.questions[0].options[0].scores.amiable = 2;
  draft.questions[0].options.reverse();
  const expected = { direct: 7, analytical: 3, expressive: 7, amiable: 8 };
  check(withLetters('AAAAAB'), expected, ['amiable']);
  draft.nearScoreGap = 1;
  const attempt = withLetters('AAAAAB');
  check(attempt, expected, ['amiable'], ['direct', 'expressive']);
  assert.equal(attempt.engine.selectAnswer(0, 3), true); // Re-selecting C-01-A must not double count.
  check(attempt, expected, ['amiable'], ['direct', 'expressive']);
  assert.equal(attempt.engine.selectAnswer(0, 2), true); // C-01-B adds analytical 3, direct 1.
  check(attempt, { direct: 5, analytical: 6, expressive: 7, amiable: 6 }, ['expressive'], ['analytical', 'amiable']);
});

test('missing, illegal, duplicate and mismatched answers cannot produce a product report', () => {
  const { bank, engine } = run(clone(), [0, 0, 0, 0, 0]);
  for (const [question, option] of [[5, -1], [5, 4], [5, '0'], [5, NaN], [6, 0]]) {
    assert.equal(engine.selectAnswer(question, option), false);
    assert.equal(engine.calculateResult(), null);
  }
  assert.equal(engine.selectAnswer(5, 1), true);
  const result = engine.calculateResult();
  const answers = structuredClone(engine.answers);
  const changed = structuredClone(result);
  changed.allScores[0].score++;
  assert.equal(buildCandidateReport(bank, changed, answers), null);
  engine.answers[5] = engine.answers[0];
  assert.equal(engine.calculateResult(), null);
  assert.equal(buildCandidateReport(bank, result, engine.answers), null);
  answers[1].optionIndex = 51;
  assert.equal(buildCandidateReport(bank, result, answers), null);
});

test('reachability proves small impossibility, uses strict margins for large spaces and never guesses from missed witnesses', () => {
  const draft = clone();
  delete draft.results.amiable;
  function rows(count, dominated) {
    draft.questions = Array.from({ length: count }, (_, i) => ({
      id: 'q' + i, question: '场景' + i, options: [
        { id: 'a' + i, text: '选甲', scores: { direct: 3, expressive: 1 } },
        { id: 'b' + i, text: '选乙', scores: { analytical: 3, expressive: 1, ...(dominated ? { direct: 2 } : {}) } },
      ],
    }));
    return reachability(draft);
  }
  assert.equal(rows(4, false).expressive.status, 'unreachable');
  assert.equal(rows(32, true).expressive.status, 'unreachable');
  assert.equal(rows(32, false).expressive.status, 'unknown');
  const proof = rows(3, false);
  assert.equal(proof.direct.status, 'reachable');
  assert.equal(proof.analytical.status, 'reachable');
});

test('search prefers a sole winner when found, while preserving genuine tie witnesses', () => {
  const draft = clone();
  delete draft.results.amiable;
  delete draft.results.expressive;
  function options(i, ...scores) {
    return { id: 'q' + i, question: '场景' + i, options: scores.map((points, j) => ({
      id: 'q' + i + '-' + j, text: '选项' + j, scores: points,
    })) };
  }

  // [0,1] ties, but a later [1,1] is a sole winner for analytical.
  draft.questions = [0, 1].map(i => options(i, { direct: 1 }, { analytical: 1 }));
  assert.deepEqual(reachability(draft).analytical, { status: 'reachable', sole: true, witness: [1, 1] });

  // The only way analytical can appear is to tie direct on [0,1].
  draft.questions[0] = options(0, { direct: 1 }, { direct: 2 });
  const tied = reachability(draft).analytical;
  assert.deepEqual(tied, { status: 'reachable', sole: false, witness: [0, 1] });
  check(run(draft, tied.witness), { direct: 1, analytical: 1 }, ['direct', 'analytical']);

  // 65,536 combinations exceed the enumeration budget. Maximising direct
  // alone first yields 16:16, then maximising its lead yields 16:8.
  draft.questions = Array.from({ length: 16 }, (_, i) => i < 8
    ? options(i, { direct: 2, analytical: 1 }, { direct: 2 })
    : options(i, { analytical: 1 }, { analytical: 2 }));
  const lead = reachability(draft).direct;
  assert.equal(lead.sole, true);
  check(run(draft, lead.witness), { direct: 16, analytical: 8 }, ['direct']);
});

// Simulate a file writer which can recompute a checksum. This independent
// serializer is deliberately available even for malformed or complete drafts.
function signedProgress(draft) {
  const data = { progress: 1, draft, resultOrder: Object.keys(draft.results) };
  const bytes = JSON.stringify(data, (_, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1))
      : value);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  return JSON.stringify({ progress: 1, draft, sha256 });
}

test('progress is an unfinished, editable revision, separate from all executable snapshots', async () => {
  const empty = blankDraft('return-later');
  const partial = clone();
  partial.revision = 8;
  partial.results.direct.action = '';
  partial.questions[0].options[1].text = '';
  partial.questions[0].options[1].scores = {};
  const unusedDirection = clone();
  unusedDirection.results.pending = { ...unusedDirection.results.direct, name: '新方向' };
  for (const draft of [empty, partial, unusedDirection]) {
    const json = await serializeProgress(draft);
    assert.equal(json, signedProgress(draft));
    const restored = await parseProgress(json);
    assert.deepEqual(restored, draft);
    for (const item of [JSON.parse(json), restored]) {
      assert.ok(validateDraft(item).errors.length > 0);
      assert.throws(() => parseDraft(JSON.stringify(item)));
      assert.equal(await verifyVersions(item), false);
      assert.throws(() => toTest(item));
      assert.throws(() => reachability(item));
      await assert.rejects(versionDraft(item));
    }
  }
  const resumed = await parseProgress(await serializeProgress(partial));
  resumed.results.direct.action = original.results.direct.action;
  resumed.questions[0].options[1] = clone().questions[0].options[1];
  const complete = await versionDraft(resumed);
  assert.equal(complete.revision, 8);
  assert.equal(await verifyVersions(complete), true);
  await assert.rejects(serializeProgress(complete), /已完整/);
  await assert.rejects(parseProgress(signedProgress(complete)), /已完整/);
  await assert.rejects(parseProgress(JSON.stringify(complete)));
  const reviewed = await readFile(new URL('../../scripts/content-workbench/examples/resume-task.json', import.meta.url), 'utf8');
  assert.equal(await verifyVersions(parseDraft(reviewed)), true);
});

test('progress rejects invalid edits even if a new checksum was supplied by the file', async () => {
  for (const change of [
    item => { item.name = ' '; },
    item => { item.name = '字'.repeat(81); },
    item => { item.summary = '\u0000'; },
    item => { item.id = 'bad/path'; },
    item => { item.scope = 'candidate'; },
    item => { item.rights = 'approved'; },
    item => { item.approvals = {}; },
    item => { item.storage = 'local'; },
    item => { item.nearScoreGap = 2; },
    item => { item.source.id = 'fake-test'; },
    item => { item.source.versions.scoring = ''; },
    item => { item.versions.scoring = item.id + '-workbench-scoring-forged'; },
    item => { item.revision = 1.5; },
    item => { delete item.authorNote; },
    item => { delete item.results.direct.action; },
    item => { item.results.direct.asset = '../../unknown.webp'; },
    item => { item.questions[0].id = item.questions[1].id; },
    item => { item.questions[0].options.length = 1; },
    item => { item.questions[0].options[0].id = item.questions[1].options[0].id; },
    item => { item.questions[0].options[0].scores = { unknown: 2 }; },
    item => { item.questions[0].options[0].scores = { direct: 2, amiable: 2 }; },
    ...[NaN, Infinity, -1, 0, 10, null, false, 1.5, '1'].map(weight =>
      item => { item.questions[0].options[0].scores.direct = weight; }),
  ]) {
    const draft = clone();
    draft.purpose = '';
    change(draft);
    await assert.rejects(serializeProgress(draft));
    await assert.rejects(parseProgress(signedProgress(draft)));
  }
});

test('progress envelope binds revision, result order and body, and applies file limits to the whole download', async () => {
  const item = blankDraft('editing');
  item.name = '原名';
  const pending = serializeProgress(item);
  item.name = '保存后继续写的标题';
  const json = await pending;
  const envelope = JSON.parse(json);
  assert.equal(envelope.draft.name, '原名');
  const { draft } = envelope;
  for (const file of [
    { ...envelope, extra: 1 }, { ...envelope, progress: 2 }, { ...envelope, sha256: '' },
    { ...envelope, draft: { ...draft, revision: 2 } },
    { ...envelope, draft: { ...draft, name: '改名' } },
    { ...envelope, draft: { ...draft, results: { r2: draft.results.r2, r1: draft.results.r1 } } },
  ]) await assert.rejects(parseProgress(JSON.stringify(file)));
  await assert.rejects(parseProgress('{"progress":0,' + json.slice(1)), /重复字段/);
  await assert.rejects(parseProgress(' '.repeat(MAX_BYTES) + json), /256 KiB/);

  const large = blankDraft('long-form');
  large.questions = Array.from({ length: 32 }, (_, i) => ({
    id: 'q' + i, question: '', options: Array.from({ length: 8 }, (_, j) => ({
      id: 'q' + i + 'o' + j, text: '字'.repeat(300), scores: {},
    })),
  }));
  let fill = MAX_BYTES - 1 - Buffer.byteLength(JSON.stringify(large));
  for (const option of large.questions.flatMap(row => row.options)) {
    const n = Math.min(300, fill);
    option.text += 'a'.repeat(n);
    fill -= n;
  }
  assert.equal(Buffer.byteLength(JSON.stringify(large)), MAX_BYTES - 1);
  await assert.rejects(serializeProgress(large), /256 KiB/);
});

test('preview rejects scores left over from an earlier draft when the leading direction still matches', () => {
  const draft = clone();
  const before = run(draft, [0, 0, 0, 0, 0, 0]);
  const result = before.engine.calculateResult();
  const revised = structuredClone(draft);
  revised.questions[0].options[0].scores.amiable += 1;
  const after = run(revised, [0, 0, 0, 0, 0, 0]);
  const current = after.engine.calculateResult();
  assert.notDeepEqual(current.allScores, result.allScores);
  assert.equal(current.allScores[0].key, result.allScores[0].key);
  assert.ok(buildCandidateReport(after.bank, current, after.engine.answers));
  assert.equal(buildCandidateReport(after.bank, result, after.engine.answers), null);
});

test('weight errors retain the option path and identify only malformed cells', () => {
  const draft = clone();
  const group = 'questions.0.options.0.scores';
  const errors = scores => {
    draft.questions[0].options[0].scores = scores;
    return validateDraft(draft).errors.filter(row => row.path === group);
  };
  const bad = errors({ direct: 3, amiable: 10, analytical: NaN, expressive: -2 });
  assert.equal(bad.length, 1);
  assert.deepEqual(bad[0].invalidKeys, ['amiable', 'analytical', 'expressive']);
  assert.equal(errors({})[0].invalidKeys, undefined);
  assert.equal(errors({ direct: 2, amiable: 2 })[0].invalidKeys, undefined);
  assert.deepEqual(errors({ direct: 3, amiable: 1 }), []);
});
