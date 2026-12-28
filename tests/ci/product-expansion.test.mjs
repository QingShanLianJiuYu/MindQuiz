import assert from 'node:assert/strict';
import test from 'node:test';
import { allTests } from '../../js/data.js';
import { buildCandidateReport, getCandidateTest } from '../../js/productContent.js';
import { TestEngine } from '../../js/tests.js';

// Independent reference transcribed from the reviewed CONTENT.md matrices.
// Each character in a row maps a stable option letter to one point on a
// result key. Read the rows in stable letter order, irrespective of display order.
const social = {
  id: 'ei-person',
  prefix: 'SR',
  keys: { S: 'solo', F: 'familiar', O: 'open', M: 'mixed' },
  rows: ['SFOM', 'FMSO', 'OSMF', 'MOFS', 'SMFO', 'FOSM', 'OFMS'],
  display: ['ABCD', 'ABCD', 'ABCD', 'ABCD', 'ABCD', 'ABCD', 'ABCD'],
  // Expected point totals follow the explicit key order above.
  vectors: [
    { id: 'solo extreme', choices: 'ACBDACD', points: [7, 0, 0, 0], winners: ['solo'] },
    { id: 'familiar extreme', choices: 'BADCCAB', points: [0, 7, 0, 0], winners: ['familiar'] },
    { id: 'open extreme', choices: 'CDABDBA', points: [0, 0, 7, 0], winners: ['open'] },
    { id: 'intentional two-step extreme', choices: 'DBCABDC', points: [0, 0, 0, 7], winners: ['mixed'] },
    { id: 'gap two', choices: 'ACBAAAB', points: [4, 2, 0, 1], winners: ['solo'] },
    { id: 'gap one with one runner-up', choices: 'ACBAADC', points: [4, 0, 0, 3], winners: ['solo'], near: ['mixed'] },
    { id: 'intentional two-step leads by one', choices: 'ACBABDC', points: [3, 0, 0, 4], winners: ['mixed'], near: ['solo'] },
    { id: 'gap one with two runner-ups', choices: 'AAADCCA', points: [3, 2, 2, 0], winners: ['solo'], near: ['familiar', 'open'] },
    { id: 'two-way tie', choices: 'AADDAAA', points: [3, 3, 1, 0], winners: ['solo', 'familiar'] },
    { id: 'three-way tie', choices: 'AAAACCA', points: [2, 2, 2, 1], winners: ['solo', 'familiar', 'open'] },
  ],
  change: {
    from: 'AAADCCA', questionIndex: 2, to: 'AADDCCA', points: [3, 3, 1, 0], winners: ['solo', 'familiar'],
  },
  legacy: {
    questionCount: 5,
    name: '你是 E 人还是 I 人？',
    choices: 'ADBDA',
    scores: { extrovert: 8, introvert: 7 },
    winner: 'extrovert',
    winnerName: 'E人（外向型）',
  },
  enumeration: {
    combinations: 16384,
    clear: 4204,
    nearWidths: { 1: 5460, 2: 2520 },
    tieWidths: { 2: 1680, 3: 2520 },
    singleLeader: { solo: 3046, familiar: 3046, open: 3046, mixed: 3046 },
  },
};

const team = {
  id: 'meeting-role',
  prefix: 'T',
  keys: { A: 'framing', B: 'alternatives', C: 'verification', D: 'coordination', E: 'handoff' },
  rows: ['ABCDE', 'ABCDE', 'ABCDE', 'ABCDE', 'ABCDE'],
  display: ['ABCDE', 'CDEAB', 'EABCD', 'BCDEA', 'DEABC'],
  vectors: [
    { id: 'framing extreme', choices: 'AAAAA', points: [5, 0, 0, 0, 0], winners: ['framing'] },
    { id: 'alternatives extreme', choices: 'BBBBB', points: [0, 5, 0, 0, 0], winners: ['alternatives'] },
    { id: 'verification extreme', choices: 'CCCCC', points: [0, 0, 5, 0, 0], winners: ['verification'] },
    { id: 'coordination extreme', choices: 'DDDDD', points: [0, 0, 0, 5, 0], winners: ['coordination'] },
    { id: 'handoff extreme', choices: 'EEEEE', points: [0, 0, 0, 0, 5], winners: ['handoff'] },
    { id: 'gap two', choices: 'AAABC', points: [3, 1, 1, 0, 0], winners: ['framing'] },
    { id: 'gap one with one runner-up', choices: 'AAABB', points: [3, 2, 0, 0, 0], winners: ['framing'], near: ['alternatives'] },
    { id: 'gap one with three runner-ups', choices: 'AABCD', points: [2, 1, 1, 1, 0], winners: ['framing'],
      near: ['alternatives', 'verification', 'coordination'] },
    { id: 'handoff leads by one', choices: 'EEABC', points: [1, 1, 1, 0, 2], winners: ['handoff'],
      near: ['framing', 'alternatives', 'verification'] },
    { id: 'two-way tie', choices: 'AABBC', points: [2, 2, 1, 0, 0], winners: ['framing', 'alternatives'] },
    { id: 'five-way tie', choices: 'ABCDE', points: [1, 1, 1, 1, 1],
      winners: ['framing', 'alternatives', 'verification', 'coordination', 'handoff'] },
    { id: 'first displayed option on every question', choices: 'ACEBD', points: [1, 1, 1, 1, 1],
      winners: ['framing', 'alternatives', 'verification', 'coordination', 'handoff'] },
  ],
  change: {
    from: 'AABCD', questionIndex: 0, to: 'EABCD', points: [1, 1, 1, 1, 1],
    winners: ['framing', 'alternatives', 'verification', 'coordination', 'handoff'],
  },
  legacy: {
    questionCount: 6,
    name: '你是会议中的什么角色？',
    choices: 'AAAAAA',
    scores: { facilitator: 16, innovator: 1, analyst: 0, coordinator: 1, executor: 6 },
    winner: 'facilitator',
    winnerName: '主持人型',
  },
  enumeration: {
    combinations: 3125,
    clear: 705,
    nearWidths: { 1: 200, 3: 1200 },
    tieWidths: { 2: 900, 5: 120 },
    singleLeader: { framing: 421, alternatives: 421, verification: 421, coordination: 421, handoff: 421 },
  },
};

const contracts = [social, team];
const letters = 'ABCDE';

function questionId(contract, index) {
  return `${contract.prefix}-${String(index + 1).padStart(2, '0')}`;
}

function expectedKey(contract, questionIndex, letter) {
  return contract.keys[contract.rows[questionIndex][letters.indexOf(letter)]];
}

function optionIndex(quiz, questionIndex, letter) {
  const question = quiz.questions[questionIndex];
  const index = question.options.findIndex(({ id }) => id === `${question.id}-${letter}`);
  assert.ok(index >= 0, `${question.id}-${letter} exists`);
  return index;
}

function attempt(quiz, choices, reverse = false) {
  const engine = new TestEngine();
  engine.startTest(quiz);
  const selectionIndexes = [...choices].map((_, index) => index);
  if (reverse) selectionIndexes.reverse();
  for (const index of selectionIndexes) {
    assert.equal(engine.selectAnswer(index, optionIndex(quiz, index, choices[index])), true);
  }
  return engine;
}

function calculate(quiz, engine) {
  const score = engine.calculateResult();
  return {
    score,
    scores: score && Object.fromEntries(score.allScores.map(({ key, score: points }) => [key, points])),
    report: buildCandidateReport(quiz, score, engine.answers),
  };
}

function assertOutcome(contract, quiz, engine, fixture) {
  const actual = calculate(quiz, engine);
  const keys = Object.values(contract.keys);
  assert.deepEqual(actual.scores, Object.fromEntries(keys.map((key, index) => [key, fixture.points[index]])));
  assert.deepEqual(actual.report.winners.map(({ key }) => key), fixture.winners);
  assert.deepEqual((actual.report.near ?? []).map(({ key }) => key), fixture.near ?? []);
  assert.deepEqual(actual.report.version, quiz.versions);
  for (const key of ['matchPercent', 'percentile', 'profile', 'allScores']) {
    assert.equal(Object.hasOwn(actual.report, key), false);
  }
  for (const direction of [...actual.report.winners, ...(actual.report.near ?? [])]) {
    const actualChoiceEvidence = [];
    Array.from(fixture.choices).forEach((letter, index) => {
      if (expectedKey(contract, index, letter) !== direction.key) return;
      const option = quiz.questions[index].options[optionIndex(quiz, index, letter)];
      actualChoiceEvidence.push({
        questionId: questionId(contract, index), optionId: option.id, text: option.text, weight: 1,
      });
    });
    assert.ok(actualChoiceEvidence.length > 0);
    assert.deepEqual(direction.evidence, actualChoiceEvidence.slice(0, 2));
  }
  return actual.report;
}

function forEachVector(rows, fn, choices = '') {
  if (choices.length === rows.length) {
    fn(choices);
    return;
  }
  for (const letter of letters.slice(0, rows[choices.length].length)) {
    forEachVector(rows, fn, choices + letter);
  }
}

function count(counts, key) {
  counts[key] = (counts[key] ?? 0) + 1;
}

for (const contract of contracts) {
  const keys = Object.values(contract.keys);

  test(`${contract.id}: independent matrix, display order, versions and separate legacy identity`, () => {
    const quiz = getCandidateTest(contract.id);
    const legacy = allTests.find(({ id }) => id === contract.id);
    assert.ok(quiz && legacy);
    assert.notEqual(quiz, legacy);
    assert.equal(legacy.questionCount, contract.legacy.questionCount);
    assert.equal(legacy.name, contract.legacy.name);
    const legacyEngine = new TestEngine();
    legacyEngine.startTest(legacy);
    for (const [index, letter] of [...contract.legacy.choices].entries()) {
      const selected = legacy.questions[index].options.findIndex(option => option.letter === letter);
      assert.equal(legacyEngine.selectAnswer(index, selected), true);
    }
    const legacyResult = legacyEngine.calculateResult();
    assert.deepEqual(Object.fromEntries(legacyResult.allScores.map(({ key, score }) => [key, score])), contract.legacy.scores);
    assert.equal(legacyResult.key, contract.legacy.winner);
    assert.equal(legacyResult.name, contract.legacy.winnerName);
    assert.equal(quiz.questionCount, contract.rows.length);
    assert.deepEqual(Object.keys(quiz.results), keys);
    assert.deepEqual(quiz.versions, {
      content: `${contract.id}-p03-r01-content-v1`,
      scoring: `${contract.id}-p03-r01-scoring-v1`,
      report: `${contract.id}-p03-r01-report-v${contract === team ? 3 : 2}`,
    });
    quiz.questions.forEach((question, index) => {
      assert.equal(question.id, questionId(contract, index));
      assert.equal(question.options.map(({ letter }) => letter).join(''), contract.display[index]);
      for (const option of question.options) {
        assert.equal(option.id, `${question.id}-${option.letter}`);
        assert.deepEqual(option.scores, { [expectedKey(contract, index, option.letter)]: 1 });
      }
    });
    for (const section of ['name', 'headline', 'rationale', 'example', 'strength', 'limitation', 'action']) {
      const content = keys.map(key => quiz.results[key][section]);
      assert.ok(content.every(value => typeof value === 'string' && value.trim()), section);
      assert.equal(new Set(content).size, keys.length, section);
    }
  });

  for (const fixture of contract.vectors) {
    test(`${contract.id}: fixed score and literal evidence for ${fixture.id}`, () => {
      const quiz = getCandidateTest(contract.id);
      assertOutcome(contract, quiz, attempt(quiz, fixture.choices), fixture);
    });
  }

  test(`${contract.id}: option presentation and answer arrival order preserve semantics`, () => {
    const quiz = getCandidateTest(contract.id);
    const reordered = {
      ...quiz,
      questions: quiz.questions.map(question => ({ ...question, options: [...question.options].reverse() })),
    };
    for (const fixture of contract.vectors) {
      const original = assertOutcome(contract, quiz, attempt(quiz, fixture.choices), fixture);
      const reversed = assertOutcome(contract, reordered, attempt(reordered, fixture.choices, true), fixture);
      assert.deepEqual(reversed, original);
    }
  });

  test(`${contract.id}: incomplete or malformed attempts never produce a report`, () => {
    const quiz = getCandidateTest(contract.id);
    const { choices } = contract.vectors[0];
    const finalIndex = choices.length - 1;
    const engine = attempt(quiz, choices.slice(0, -1));
    assert.equal(engine.isComplete(), false);
    assert.equal(engine.firstUnansweredIndex(), finalIndex);
    for (const [question, option] of [[-1, 0], [choices.length, 0], [finalIndex, -1], [finalIndex, 99],
      [finalIndex, '0'], [String(finalIndex), 0], [finalIndex, 1.5]]) {
      assert.equal(engine.selectAnswer(question, option), false);
    }
    assert.equal(engine.calculateResult(), null);
    const { score, report } = calculate(quiz, attempt(quiz, choices));
    assert.ok(report);
    const partial = engine.answers;
    for (const answers of [partial, [...partial, partial[0]], [...partial, null],
      [...partial, { questionIndex: finalIndex, optionIndex: 99 }],
      [...partial, { questionIndex: finalIndex, optionIndex: '0' }]]) {
      assert.equal(buildCandidateReport(quiz, score, answers), null);
    }
    const complete = attempt(quiz, choices);
    const mismatched = { ...score, allScores: score.allScores.map((entry, index) =>
      index === 0 ? { ...entry, score: entry.score - 1 } : entry) };
    assert.equal(buildCandidateReport(quiz, mismatched, complete.answers), null);
  });

  test(`${contract.id}: go back, revise and repeat selection without accumulating points`, () => {
    const quiz = getCandidateTest(contract.id);
    const { from, questionIndex, to, points, winners, near } = contract.change;
    const engine = new TestEngine();
    engine.startTest(quiz);
    for (const [index, letter] of Array.from(from).entries()) {
      assert.equal(engine.selectAnswer(index, optionIndex(quiz, index, letter)), true);
      if (index < from.length - 1) assert.equal(engine.goNext(), true);
    }
    while (engine.currentIndex > questionIndex) assert.equal(engine.goBack({ keepAnswer: true }), true);
    const revisedChoice = optionIndex(quiz, questionIndex, to[questionIndex]);
    assert.equal(engine.selectAnswer(questionIndex, revisedChoice), true);
    assert.equal(engine.selectAnswer(questionIndex, revisedChoice), true);
    assert.equal(engine.answers.length, from.length);
    assertOutcome(contract, quiz, engine, { choices: to, points, winners, near });
  });

  test(`${contract.id}: exhaustive independent classification of every legal stable-ID vector`, context => {
    const quiz = getCandidateTest(contract.id);
    const totals = { combinations: 0, clear: 0, nearWidths: {}, tieWidths: {}, singleLeader: {} };
    forEachVector(contract.rows, choices => {
      const points = Object.fromEntries(keys.map(key => [key, 0]));
      for (const [index, letter] of Array.from(choices).entries()) points[expectedKey(contract, index, letter)]++;
      const top = Math.max(...Object.values(points));
      const winners = keys.filter(key => points[key] === top);
      const near = winners.length === 1 ? keys.filter(key => points[key] === top - 1) : [];
      const actual = calculate(quiz, attempt(quiz, choices));
      assert.deepEqual(actual.scores, points, choices);
      assert.deepEqual(actual.report.winners.map(({ key }) => key), winners, choices);
      assert.deepEqual((actual.report.near ?? []).map(({ key }) => key), near, choices);
      for (const entry of [...actual.report.winners, ...actual.report.near ?? []]) {
        const lines = contract === social ? entry.breaks : entry.steps;
        const chosen = [...choices].flatMap((letter, i) => expectedKey(contract, i, letter) === entry.key
          ? [questionId(contract, i) + '-' + letter] : []);
        assert.deepEqual(lines.map(row => row.optionId), chosen, choices);
        assert.equal(entry.action, lines[0].action);
        assert.equal(entry.example, lines[0].example);
        assert.ok(entry.personalAction && entry.basis.counted);
        assert.ok(lines.every(row => row.topic && row.action && row.example && row.questionNumber > 0));
      }
      totals.combinations++;
      if (winners.length === 1) count(totals.singleLeader, winners[0]);
      if (winners.length > 1) count(totals.tieWidths, winners.length);
      else if (near.length) count(totals.nearWidths, near.length);
      else totals.clear++;
    });
    assert.deepEqual(totals, contract.enumeration);
    context.diagnostic(`${contract.id} scoring enumeration ${JSON.stringify(totals)}`);
  });
}

test('meeting-role: repeatedly choosing any one display position cannot privilege one contribution', () => {
  const quiz = getCandidateTest(team.id);
  const winners = Object.values(team.keys);
  const fixedPositionVectors = ['ACEBD', 'BDACE', 'CEBDA', 'DACEB', 'EBDAC'];
  for (const [slot, choices] of fixedPositionVectors.entries()) {
    const engine = new TestEngine();
    engine.startTest(quiz);
    for (const index of quiz.questions.keys()) assert.equal(engine.selectAnswer(index, slot), true);
    assertOutcome(team, quiz, engine, { choices, points: [1, 1, 1, 1, 1], winners });
  }
});
test('ei-person: choose a break where the answers actually earned a point, preserving the order', () => {
  const quiz = getCandidateTest(social.id);
  const read = (digits, bank = quiz) =>
    calculate(bank, attempt(bank, [...digits].map(n => 'ABCD'[Number(n) - 1]).join(''), true)).report;
  const alone = read('2324314'), outside = read('1123132');
  const [a] = alone.winners, [b] = outside.winners;
  assert.notEqual(a.action, b.action);
  assert.match(a.action, /半小时/);
  assert.doesNotMatch(a.action, /散场|聚会|消息/);
  assert.match(b.action, /散场/);
  assert.equal(alone.near[0].key, 'familiar');
  assert.match(alone.near[0].action, /散场.*熟/);
  const puzzle = read('1411312').near.find(entry => entry.key === 'open');
  assert.equal(puzzle.breaks[0].optionId, 'SR-02-D');
  assert.match(puzzle.action, /拼图.*边角/);
  const [quiet] = read('4141123').winners;
  const [company] = read('2114243').winners;
  assert.match(quiet.action, /先.*安静.*再.*聊/);
  assert.match(company.action, /先.*聊.*再.*自己/);
  const [edited] = read('4141143').winners;
  assert.deepEqual(edited.evidence, quiet.evidence);
  assert.deepEqual(edited.breaks.map(item => item.optionId), ['SR-01-D', 'SR-04-A', 'SR-06-D', 'SR-07-C']);
  assert.match(edited.breaks[2].action, /先.*听.*再.*安静/);
  assert.match(edited.breaks[3].action, /顺序.*自己/);
  const previous = { ...quiz, versions: { ...quiz.versions, report: 'ei-person-p03-r01-report-v1' } };
  for (const entry of read('4141143', previous).winners) {
    assert.equal(entry.breaks, undefined);
    assert.equal(entry.action, quiz.results[entry.key].action);
    assert.equal(entry.basis.counted, true);
  }
});

test('meeting-role: use the actual source of each point for a working note', () => {
  const quiz = getCandidateTest(team.id);
  const read = (letters, bank = quiz) => calculate(bank, attempt(bank, letters, true)).report;
  const [framing] = read('AAAAA').winners;
  assert.match(framing.steps[0].action, /碰头前.*明天/);
  assert.match(framing.steps[2].action, /旧材料.*待补/);
  const other = read('ABCCD').near.find(row => row.key === 'alternatives');
  assert.match(other.action, /短示范.*分组试做.*示范一步/);
  const [supplies] = read('ACBDC').winners;
  const [publication] = read('ABCCD').winners;
  assert.equal(supplies.key, 'verification');
  assert.equal(publication.key, supplies.key);
  assert.notEqual(supplies.action, publication.action);
  assert.match(supplies.action, /工具.*人/);
  assert.doesNotMatch(supplies.example, /通知/);
  assert.match(supplies.steps[1].action, /库存/);
  assert.match(publication.action, /通知.*时间.*地点/);
  assert.match(publication.steps[1].action, /原书.*页/);
  const [book] = read('CCACB').winners;
  const [count] = read('CCABC').winners;
  assert.deepEqual(book.evidence, count.evidence);
  assert.deepEqual(book.steps.map(row => row.optionId), ['T-01-C', 'T-02-C', 'T-04-C']);
  assert.equal(count.steps[2].optionId, 'T-05-C');
  assert.notEqual(book.steps[2].action, count.steps[2].action);
  for (const revision of [1, 2]) {
    const prior = { ...quiz, versions: { ...quiz.versions, report: 'meeting-role-p03-r01-report-v' + revision } };
    const [old] = read('CCABC', prior).winners;
    assert.equal(old.steps, undefined);
    assert.equal(old.action, quiz.results.verification.action);
    assert.deepEqual(old.basis, count.basis);
  }
});
