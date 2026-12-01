import assert from 'node:assert/strict';
import test from 'node:test';
import { allTests, categoryConfig } from '../../js/data.js';
import { TestEngine } from '../../js/tests.js';

// All registered tests, not a hard-coded subset. Failure output names the quiz.
test('catalog identifiers are unique and no baseline quizzes were silently removed', () => {
  assert.ok(Array.isArray(allTests));
  assert.ok(allTests.length >= 30, 'baseline has 30 quizzes; intentional removals require a reviewed baseline change');
  assert.equal(new Set(allTests.map(q => q.id)).size, allTests.length);
});

test('only a complete set of distinct legal answers can generate a report', () => {
  const quiz = allTests.find(item => item.id === 'spirit-animal');
  const engine = new TestEngine();
  assert.equal(engine.selectAnswer(0, 0), false);
  engine.startTest(quiz);
  assert.equal(engine.goNext(), false);
  assert.equal(engine.selectAnswer('0', 0), false);
  assert.equal(engine.selectAnswer(0, '0'), false);
  assert.equal(engine.selectAnswer(0, -1), false);
  assert.equal(engine.selectAnswer(0.5, 0), false);
  assert.equal(engine.selectAnswer(quiz.questions.length, 0), false);
  assert.equal(engine.selectAnswer(0, quiz.questions[0].options.length), false);
  assert.equal(engine.selectAnswer(0, 0), true);
  assert.equal(engine.goNext(), true);
  for (let index = 2; index < quiz.questions.length; index++) engine.selectAnswer(index, 0);
  assert.equal(engine.firstUnansweredIndex(), 1);
  assert.equal(engine.isComplete(), false);
  assert.equal(engine.calculateResult(), null);
  engine.answers.push({ questionIndex: 0, optionIndex: 0 });
  assert.equal(engine.answers.length, quiz.questions.length);
  assert.equal(engine.isComplete(), false);
  engine.answers.pop();
  engine.selectAnswer(1, 0);
  assert.equal(engine.isComplete(), true);
  assert.equal(engine.calculateResult().key, 'owl');
  engine.answers.at(-1).optionIndex = 999;
  assert.equal(engine.calculateResult(), null);
});

function complete(quiz, choices) {
  const e = new TestEngine();
  e.startTest(quiz);
  choices.forEach((choice, i) => e.selectAnswer(i, choice));
  assert.equal(e.isComplete(), true);
  const result = e.calculateResult();
  assert.ok(result && Object.hasOwn(quiz.results, result.key), 'valid result key');
  assert.ok(Number.isFinite(result.matchPercent) && result.matchPercent >= 45 && result.matchPercent <= 98);
  assert.equal(result.allScores.length, Object.keys(quiz.results).length);
  for (const row of result.allScores) {
    assert.ok(Number.isFinite(row.score));
    assert.ok(Number.isFinite(row.percent) && row.percent >= 0 && row.percent <= 100);
  }
  assert.equal(result.score, Math.max(...Object.values(e.scores)));
  return { e, result };
}
function expectedScores(quiz, choices) {
  const out = Object.fromEntries(Object.keys(quiz.results).map(k => [k, 0]));
  choices.forEach((choice, i) => {
    for (const [key, value] of Object.entries(quiz.questions[i].options[choice].scores)) {
      out[key] += value;
    }
  });
  return out;
}

test('legacy explanation reports a unique highest raw score', () => {
  const quiz = allTests.find(item => item.id === 'life-movie');
  const choices = Array.from('AAADDAA', letter => 'ABCD'.indexOf(letter));
  const { result } = complete(quiz, choices);
  assert.equal(result.key, 'romance');
  assert.equal(result.score, 10);
  assert.ok(result.profile.includes(`「${result.name}」得 10 分，为本次最高`));
  assert.doesNotMatch(result.profile, /罕见|测试者|人格|心理/);
});

test('legacy explanation includes every tied leader, even past the display chart limit', () => {
  const quiz = allTests.find(item => item.id === 'spirit-animal');
  const choices = Array.from('DABAABAABB', letter => 'ABCD'.indexOf(letter));
  const { result } = complete(quiz, choices);
  const leaders = ['fox', 'dolphin', 'deer', 'turtle', 'lion', 'snake'];
  assert.equal(result.key, leaders[0]);
  assert.deepEqual(result.allScores.filter(row => row.score === 7).map(row => row.key), leaders);
  for (const key of leaders) assert.ok(result.profile.includes(`「${quiz.results[key].name}」`));
  assert.match(result.profile, /均得 7 分，并列本次最高/);
});

for (const quiz of allTests) {
  test(quiz.id + ' / data integrity', () => {
    assert.ok(quiz.id && quiz.name && Object.hasOwn(categoryConfig, quiz.category));
    assert.ok(Array.isArray(quiz.questions) && quiz.questions.length > 0);
    assert.equal(quiz.questionCount, quiz.questions.length);
    assert.ok(quiz.results && Object.keys(quiz.results).length >= 2);
    for (const [key, value] of Object.entries(quiz.results)) {
      assert.ok(typeof value.name === 'string' && value.name.trim(), key + ': name');
      assert.ok(typeof value.description === 'string' && value.description.trim(), key + ': description');
    }
    for (const [i, q] of quiz.questions.entries()) {
      assert.ok(typeof q.question === 'string' && q.question.trim(), 'question ' + i);
      assert.ok(Array.isArray(q.options) && q.options.length >= 2, 'options ' + i);
      for (const option of q.options) {
        assert.ok(typeof option.text === 'string' && option.text.trim());
        assert.ok(option.scores && Object.keys(option.scores).length > 0);
        for (const [key, score] of Object.entries(option.scores)) {
          assert.ok(Object.hasOwn(quiz.results, key), 'unknown result key: ' + key);
          assert.ok(Number.isFinite(score), 'invalid score: ' + key);
        }
      }
    }
  });

  test(quiz.id + ' / deterministic scores and result', () => {
    const n = quiz.questions.length;
    const patterns = [
      Array(n).fill(0),
      quiz.questions.map(q => q.options.length - 1),
      quiz.questions.map((q, i) => i % q.options.length),
    ];
    // Fixed PRNG seed, no nondeterministic distribution thresholds.
    let seed = 0x4d515a;
    for (let i = 0; i < 32; i++) {
      patterns.push(quiz.questions.map(q => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed % q.options.length;
      }));
    }
    for (const choices of patterns) {
      const a = complete(quiz, choices);
      const b = complete(quiz, choices);
      assert.deepEqual(a.e.scores, expectedScores(quiz, choices));
      assert.deepEqual(a.result, b.result, 'same inputs must yield same result');
    }
  });

  test(quiz.id + ' / revise, back, invalid input, reset', () => {
    const e = new TestEngine();
    e.startTest(quiz);
    assert.equal(e.isComplete(), false);
    assert.equal(e.goBack(), false);
    e.selectAnswer(0, 0);
    e.selectAnswer(0, 1);
    e.selectAnswer(0, 1);
    assert.equal(e.answers.length, 1);
    assert.equal(e.getSelectedOption(0), 1);
    const expected = Object.fromEntries(Object.keys(quiz.results).map(k => [k, 0]));
    for (const [key, value] of Object.entries(quiz.questions[0].options[1].scores)) expected[key] += value;
    assert.deepEqual(e.scores, expected);
    e.selectAnswer(-1, 0);
    e.selectAnswer(0, 999999);
    assert.deepEqual(e.scores, expected);
    if (quiz.questions.length > 1) {
      assert.equal(e.goNext(), true);
      assert.equal(e.goBack(), true);
      assert.equal(e.getSelectedOption(0), null);
      assert.ok(Object.values(e.scores).every(v => v === 0));
    }
    e.startTest(quiz);
    assert.equal(e.answers.length, 0);
    assert.ok(Object.values(e.scores).every(v => v === 0));
    e.reset();
    assert.equal(e.calculateResult(), null);
    assert.equal(e.isComplete(), false);
  });
}
