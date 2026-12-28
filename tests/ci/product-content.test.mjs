import assert from 'node:assert/strict';
import test from 'node:test';
import { allTests } from '../../js/data.js';
import { renderCandidateResult } from '../../js/productView.js';
import { candidateTopic } from '../../js/productArt.js';
import { buildCandidateReport, getCandidateTest, listCandidateTests } from '../../js/productContent.js';
import { candidateCardFields, candidateConversation } from '../../js/productShare.js';
import { TestEngine } from '../../js/tests.js';

const inheritedIds = ['spirit-animal', 'communication-style', 'happiness-source'];

// Fixed expected totals were calculated by hand from the P01-R02 weight tables.
// Letters are stable option ID suffixes, independent of display order.
const vectors = [
  {
    testId: 'spirit-animal', id: 'mixed fox', letters: 'ABCDABCDAD', winners: ['fox'],
    // Fox = A-02-B (3) + A-03-C (3) + A-06-B (2).
    scores: { wolf: 7, eagle: 5, bear: 5, fox: 8, owl: 6, dolphin: 7, deer: 4, leopard: 7, butterfly: 3, turtle: 2, lion: 7, snake: 1 },
  },
  {
    testId: 'spirit-animal', id: 'four-way tie', letters: 'AAAAAACBDC', winners: ['wolf', 'eagle', 'leopard', 'snake'],
    // Wolf 2+3+3, eagle 3+1+2+2, leopard 1+3+2+2, snake 1+3+3+1.
    scores: { wolf: 8, eagle: 8, bear: 5, fox: 2, owl: 5, dolphin: 4, deer: 3, leopard: 8, butterfly: 5, turtle: 3, lion: 3, snake: 8 },
  },
  {
    testId: 'spirit-animal', id: 'all final choices', letters: 'DDDDDDDDDD', winners: ['bear'],
    // Bear 2+3+2+2, wolf 2+3+1+2. The owl receives no contribution.
    scores: { wolf: 8, eagle: 3, bear: 9, fox: 1, owl: 0, dolphin: 6, deer: 7, leopard: 6, butterfly: 7, turtle: 5, lion: 6, snake: 3 },
  },
  {
    testId: 'communication-style', id: 'mixed analytical', letters: 'BADBCD', winners: ['analytical'],
    // Analytical = C-01-B (3) + C-02-A (3) + C-03-D (3) + C-06-D (1).
    scores: { direct: 6, analytical: 10, expressive: 4, amiable: 4 },
  },
  {
    testId: 'communication-style', id: 'three-way tie', letters: 'AAAAAB', winners: ['direct', 'expressive', 'amiable'],
    // Direct 3+1+3, expressive 3+1+3, amiable 1+1+3+1+1.
    scores: { direct: 7, analytical: 3, expressive: 7, amiable: 7 },
  },
  {
    testId: 'communication-style', id: 'every selection prioritizes the same method', letters: 'ABCDAD', winners: ['direct'],
    // Each choice gives direct 3; the first and fifth give amiable 1, the others analytical 1.
    scores: { direct: 18, analytical: 4, expressive: 0, amiable: 2 },
  },
  {
    testId: 'happiness-source', id: 'mixed freedom', letters: 'ACDBCC', winners: ['freedom'],
    // Freedom = H-02-C (3) + H-04-B (1) + H-05-C (3) + H-06-C (3).
    scores: { relational: 4, achievement: 6, freedom: 10, serenity: 4 },
  },
  {
    testId: 'happiness-source', id: 'two-way tie', letters: 'AAABBB', winners: ['relational', 'achievement'],
    // The first three give relational 3; the last three give achievement 3.
    // H-02-A and the last three give freedom 1; the other A choices give serenity 1.
    scores: { relational: 9, achievement: 9, freedom: 4, serenity: 2 },
  },
  {
    testId: 'happiness-source', id: 'same original option across varied display positions', letters: 'DDDDDD', winners: ['serenity'],
    // Each stable D gives serenity 3 and relational 1, regardless of where D is shown.
    scores: { relational: 6, achievement: 0, freedom: 0, serenity: 18 },
  },
];

function complete({ testId, letters }) {
  const quiz = getCandidateTest(testId);
  const engine = new TestEngine();
  engine.startTest(quiz);
  Array.from(letters, (letter, questionIndex) => {
    const question = quiz.questions[questionIndex];
    const optionIndex = question.options.findIndex(option => option.id === `${question.id}-${letter}`);
    assert.ok(optionIndex >= 0);
    engine.selectAnswer(questionIndex, optionIndex);
  });
  assert.equal(engine.isComplete(), true);
  return { quiz, engine, result: engine.calculateResult() };
}

for (const vector of vectors) {
  test(`candidate score and evidence: ${vector.testId} ${vector.id}`, () => {
    const { quiz, engine, result } = complete(vector);
    assert.deepEqual(Object.fromEntries(result.allScores.map(({ key, score }) => [key, score])), vector.scores);

    const report = buildCandidateReport(quiz, result, engine.answers);
    assert.deepEqual(report.winners.map(winner => winner.key), vector.winners);
    assert.deepEqual(report.version, quiz.versions);
    assert.equal(Object.hasOwn(report, 'matchPercent'), false);

    for (const winner of report.winners) {
      assert.ok(winner.evidence.length >= 1 && winner.evidence.length <= 2);
      for (const evidence of winner.evidence) {
        const questionIndex = quiz.questions.findIndex(question => question.id === evidence.questionId);
        const answer = engine.answers.find(choice => choice.questionIndex === questionIndex);
        const option = quiz.questions[questionIndex].options[answer.optionIndex];
        assert.deepEqual(evidence, {
          questionId: quiz.questions[questionIndex].id,
          optionId: option.id,
          text: option.text,
          weight: option.scores[winner.key],
        });
      }
    }

    const partial = engine.answers.slice(0, -1);
    assert.equal(buildCandidateReport(quiz, result, partial), null);
    assert.equal(buildCandidateReport(quiz, result, [...partial, partial[0]]), null);
    assert.equal(buildCandidateReport(quiz, result, [...partial, null]), null);
    assert.equal(buildCandidateReport(quiz, result, [...partial, { questionIndex: partial.length, optionIndex: 4 }]), null);
    assert.equal(buildCandidateReport(quiz, result, [...partial, { questionIndex: partial.length, optionIndex: '0' }]), null);
    assert.equal(buildCandidateReport(quiz, result, [...partial, { questionIndex: quiz.questionCount, optionIndex: 0 }]), null);
    assert.equal(buildCandidateReport(quiz, { ...result, allScores: result.allScores.slice(1) }, engine.answers), null);
  });
}

test('candidate content has stable option IDs and inherits legacy weights without replacing the legacy catalog', () => {
  assert.deepEqual(listCandidateTests().map(({ id }) => id), [...inheritedIds, 'ei-person', 'meeting-role']);
  assert.equal(getCandidateTest('constructor'), null);
  assert.equal(getCandidateTest('not-a-candidate'), null);

  for (const id of inheritedIds) {
    const candidate = getCandidateTest(id);
    const legacy = allTests.find(quiz => quiz.id === candidate.id);
    assert.notEqual(candidate, legacy);
    assert.equal(candidate.questionCount, legacy.questions.length);
    assert.deepEqual(Object.keys(candidate.results), Object.keys(legacy.results));
    assert.equal(new Set(Object.values(candidate.results).map(result => result.headline)).size, Object.keys(candidate.results).length);

    candidate.questions.forEach((question, index) => {
      const oldQuestion = legacy.questions[index];
      assert.equal(question.options.length, oldQuestion.options.length);
      assert.equal(new Set(question.options.map(option => option.id)).size, oldQuestion.options.length);
      for (const option of question.options) {
        assert.equal(option.id, `${question.id}-${option.letter}`);
        assert.deepEqual(option.scores, oldQuestion.options.find(oldOption => oldOption.letter === option.letter).scores);
      }
    });
  }
});

test('happiness-source rotates displayed positions while keeping stable option IDs', () => {
  const quiz = getCandidateTest('happiness-source');
  assert.deepEqual(quiz.questions.map(question => question.options.map(option => option.letter).join('')), [
    'CADB', 'DBAC', 'BDCA', 'ACBD', 'DCBA', 'BACD',
  ]);
});

test('five public invitations offer distinct conversation starters without reading the report', () => {
  const forbidden = () => assert.fail('An invitation accessed a private report');
  const report = new Proxy({}, { get: forbidden, has: forbidden, ownKeys: forbidden });
  const questions = new Set();
  for (const quiz of listCandidateTests()) {
    const card = candidateCardFields(quiz, report);
    assert.equal(card.variant, 'invite');
    assert.equal(card.title, quiz.name);
    assert.equal(card.imageUrl, candidateTopic(quiz.id).cover);
    assert.deepEqual(card.items, []);
    if (quiz.id !== 'spirit-animal') assert.deepEqual(candidateCardFields(quiz, report, true), card);

    assert.deepEqual(card.prompt, candidateConversation(quiz.id));
    const { lines, options, rule } = card.prompt;
    assert.equal(lines.length, 2);
    assert.ok(lines.every(line => line.trim() && !/[\r\n]/u.test(line)));
    assert.match(lines[1], /[？?]$/u);
    questions.add(lines.join(''));
    assert.equal(options.length, 2);
    assert.match(options[0], /^A\s+\S/u);
    assert.match(options[1], /^B\s+\S/u);
    assert.notEqual(options[0].slice(1).trim(), options[1].slice(1).trim());
    assert.match(rule, /猜/u);
    assert.match(rule, /自创|别的答案|其他答案/u);
    // The visible caption and accessible label use footer. Canvas paints the prompt fields.
    assert.deepEqual(card.footer.split('\n'), [lines.join(''), options.join('　'), rule]);
    assert.doesNotMatch(card.footer, /https?:|二维码|账号|得分|已答/u);
  }
  assert.equal(questions.size, 5);
});

test('opted-in role and tie cards and extension topics keep their original invitations', () => {
  for (const [letters, variant] of [['CDBADBBCAC', 'role'], ['AAAAAAAACB', 'tie']]) {
    const { quiz, engine, result } = complete({ testId: 'spirit-animal', letters });
    const report = buildCandidateReport(quiz, result, engine.answers);
    const card = candidateCardFields(quiz, report, true);
    assert.equal(card.variant, variant);
    assert.deepEqual(card.items.map(item => item.key), report.winners.map(winner => winner.key));
    assert.equal(card.prompt, null);
    assert.equal(card.footer, candidateTopic(quiz.id).invitation + '\n' + quiz.name);
  }
  for (const id of ['relationship-plans', 'twilight-station-story', 'tide-letter-story', 'constructor']) {
    assert.equal(candidateConversation(id), null);
  }
});

test('new advice has its own report version and preserves completed-record names', () => {
  const stableNames = {
    'spirit-animal': ['狼', '鹰', '熊', '狐狸', '猫头鹰', '海豚', '鹿', '豹', '蝴蝶', '龟', '狮子', '蛇'],
    'communication-style': ['先讲重点', '先核对信息', '先说感受与意图', '先听清彼此需求'],
    'happiness-source': ['连接与陪伴', '推进与完成', '探索与选择', '安静与舒缓'],
  };
  for (const id of inheritedIds) {
    const quiz = getCandidateTest(id);
    assert.deepEqual(quiz.versions, {
      content: `${quiz.id}-p02-r01-content-v1`,
      scoring: 'p02-r01-weighted-highest-ties-v1',
      report: `${quiz.id}-p02-r02-report-v${id === 'spirit-animal' ? 4 : 5}`,
    });

    const results = Object.values(quiz.results);
    assert.deepEqual(results.map(result => result.name), stableNames[quiz.id]);
    for (const section of ['headline', 'rationale', 'example', 'strength', 'limitation', 'action']) {
      const text = results.map(result => result[section]);
      assert.ok(text.every(value => typeof value === 'string' && value.trim()), `${quiz.id} ${section}`);
      assert.equal(new Set(text).size, results.length, `${quiz.id} ${section} differentiates every result`);
    }
    if (quiz.id === 'communication-style') {
      assert.ok(results.every(result => /「[^」]+[？。]」/.test(result.action)), 'each action includes words users can try');
    }
    if (quiz.id === 'happiness-source') {
      assert.ok(results.every(result => /(?:愿意的话|可以).*过去两周/.test(result.example)), 'recall is recent and optional');
      assert.ok(results.every(result => /^(?:愿意的话|如果)/.test(result.action)), 'actions remain optional');
    }
  }
});

test('similar answers keep the result but show different actual responses', () => {
  const run = letters => {
    const { quiz, engine, result } = complete({ testId: 'communication-style', letters });
    const { winners } = buildCandidateReport(quiz, result, engine.answers);
    assert.equal(winners.length, 1);
    assert.equal(winners[0].key, 'analytical');
    assert.equal(winners[0].rationale, quiz.results.analytical.rationale);
    return winners[0].evidence.map(({ optionId }) => optionId);
  };

  assert.deepEqual(run('BADCDA'), ['C-01-B', 'C-02-A']);
  assert.deepEqual(run('AADCDA'), ['C-02-A', 'C-03-D']);
});

test('the second question can break a tie on an otherwise unseen secondary point', () => {
  for (const [letters, keys, score] of [['AADBCC', ['freedom'], 8], ['ADABCC', ['relational', 'freedom'], 7]]) {
    const { quiz, engine, result } = complete({ testId: 'happiness-source', letters });
    const { winners } = buildCandidateReport(quiz, result, engine.answers);
    assert.deepEqual(winners.map(item => item.key), keys);
    const { evidence, basis } = winners.find(item => item.key === 'freedom');
    assert.deepEqual(evidence.map(row => row.optionId), ['H-05-C', 'H-06-C']);
    assert.equal(basis.primary, 2);
    assert.equal(basis.score, score);
    const chat = basis.contributions.find(row => row.optionId === 'H-02-A');
    if (score === 8) {
      assert.equal(chat.weight, 1);
      assert.equal(chat.primary, false);
      assert.equal(chat.questionNumber, 2);
      assert.equal(chat.text, '约熟悉的人聊一会儿');
    } else assert.equal(chat, undefined);
    const old = { ...quiz, versions: { ...quiz.versions, report: 'happiness-source-p02-r02-report-v1' } };
    assert.ok(buildCandidateReport(old, result, engine.answers).winners.every(item => !item.basis));
  }
});

test('animal v2, v3 and v4 keep top weights, surface co-primary evidence and account for every point', () => {
  for (const [letters, keys] of [
    ['AAAAAACDCB', ['dolphin']],
    ['AAAAAAAACB', ['owl', 'dolphin', 'lion']],
  ]) {
    const { quiz, engine, result } = complete({ testId: 'spirit-animal', letters });
    const report = buildCandidateReport(quiz, result, engine.answers);
    assert.deepEqual(report.winners.map(item => item.key), keys);
    const dolphin = report.winners.find(item => item.key === 'dolphin');
    assert.deepEqual(dolphin.evidence.map(row => row.optionId), ['A-02-A', 'A-10-B']);
    assert.equal(dolphin.basis.score, 8);
    assert.equal(dolphin.basis.primary, 1);
    assert.deepEqual(dolphin.basis.contributions.map(row => [row.optionId, row.weight, row.primary]), [
      ['A-02-A', 2, false], ['A-03-A', 2, false], ['A-09-C', 2, false], ['A-10-B', 2, true],
    ]);
    const previous = { ...quiz, versions: { ...quiz.versions, report: 'spirit-animal-p02-r02-report-v1' } };
    const second = { ...quiz, versions: { ...quiz.versions, report: 'spirit-animal-p02-r02-report-v2' } };
    const prior = buildCandidateReport(second, result, engine.answers).winners.find(item => item.key === 'dolphin');
    assert.deepEqual(prior.evidence, dolphin.evidence);
    assert.deepEqual(prior.basis.contributions, dolphin.basis.contributions.map(({ questionNumber, ...row }) => row));
    const oldReport = buildCandidateReport(previous, result, engine.answers);
    const old = oldReport.winners.find(item => item.key === 'dolphin');
    assert.deepEqual(old.evidence.map(row => row.optionId), ['A-02-A', 'A-03-A']);
    assert.equal(old.basis, undefined);
    const wrong = structuredClone(result);
    wrong.allScores.find(row => row.key === 'dolphin').score++;
    assert.equal(buildCandidateReport(quiz, wrong, engine.answers), null);
  }
});

test('a unique animal winner can come entirely from secondary contributions', () => {
  const { quiz, engine, result } = complete({ testId: 'spirit-animal', letters: 'CDBADBBCAC' });
  const { winners } = buildCandidateReport(quiz, result, engine.answers);
  assert.deepEqual(winners.map(item => item.key), ['fox']);
  const [fox] = winners;
  assert.deepEqual(fox.evidence.map(row => row.optionId), ['A-06-B', 'A-07-B']);
  assert.equal(fox.basis.score, 7);
  assert.equal(fox.basis.primary, 0);
  assert.deepEqual(fox.basis.contributions.map(row => row.weight), [2, 2, 1, 1, 1]);
});

for (const [testId, other, equivalent] of [
  ['communication-style', 'AAAAAB', 'ABADAD'],
  ['happiness-source', 'AAAAAA', 'ABABCD'],
]) {
  test(testId + ' rejects a real score table from different choices, even if every winner has evidence', () => {
    const { quiz, engine, result } = complete({ testId, letters: 'ABCDAB' });
    const swapped = complete({ testId, letters: other });
    const valid = buildCandidateReport(quiz, result, engine.answers);
    const elsewhere = buildCandidateReport(quiz, swapped.result, swapped.engine.answers);
    assert.notDeepEqual(valid.winners.map(w => w.key), elsewhere.winners.map(w => w.key));
    assert.equal(buildCandidateReport(quiz, swapped.result, engine.answers), null);
    const equal = complete({ testId, letters: equivalent });
    const totals = data => Object.fromEntries(data.allScores.map(({ key, score }) => [key, score]));
    assert.deepEqual(totals(equal.result), totals(result));
    assert.deepEqual(buildCandidateReport(quiz, equal.result, engine.answers), valid,
      'the current choices, not the order or source of matching totals, supply the report evidence');
    const nonWinner = result.allScores.find(row => !valid.winners.some(w => w.key === row.key));
    nonWinner.score += 0.5;
    assert.equal(buildCandidateReport(quiz, result, engine.answers), null);
  });
}

test('published answer positions explain every point, including single-choice near scores and exact ties', () => {
  const cases = [
    ['spirit-animal', '3421422313', 7, ['fox']],
    ['spirit-animal', '1222223241', 8, ['wolf']],
    ['spirit-animal', '1222223141', 10, ['owl']],
    ['communication-style', '111112', 7, ['direct', 'expressive', 'amiable']],
    ['communication-style', '214234', 10, ['analytical']],
    ['happiness-source', '243212', 9, ['freedom']],
    ['meeting-role', '31425', 5, ['verification']],
    ['happiness-source', '232323', 8, ['freedom']],
    ['happiness-source', '214323', 7, ['relational', 'freedom']],
    ['happiness-source', '212323', 7, ['freedom', 'serenity']],
    ['meeting-role', '11111', 1, ['framing', 'alternatives', 'verification', 'coordination', 'handoff']],
    ['meeting-role', '14253', 5, ['framing']],
    ['ei-person', '1114331', 3, ['solo'], ['familiar', 'open']],
    ['ei-person', '2143312', 7, ['familiar']],
  ];
  for (const [id, positions, total, keys, near = []] of cases) {
    const quiz = getCandidateTest(id);
    const engine = new TestEngine();
    engine.startTest(quiz);
    const chosen = Array.from(positions, (digit, i) => {
      assert.ok(engine.selectAnswer(i, Number(digit) - 1));
      return quiz.questions[i].options[Number(digit) - 1];
    });
    const result = engine.calculateResult();
    const report = buildCandidateReport(quiz, result, engine.answers);
    assert.equal(result.score, total, positions);
    assert.deepEqual(report.winners.map(row => row.key), keys, positions);
    assert.deepEqual((report.near ?? []).map(row => row.key), near);
    for (const { key, basis } of [...report.winners, ...report.near ?? []]) {
      assert.ok(basis, id + ' lacks the complete contribution list for ' + key);
      const expected = chosen.flatMap((option, i) => option.scores[key] > 0
        ? [[i + 1, option.id, option.scores[key]]] : []).sort((a, b) => b[2] - a[2]);
      assert.deepEqual(basis.contributions.map(c => [c.questionNumber, c.optionId, c.weight]), expected);
      assert.equal(basis.score, expected.reduce((sum, row) => sum + row[2], 0));
      assert.equal(basis.score, near.includes(key) ? total - 1 : total);
      if (quiz.nearScoreGap) assert.equal(basis.counted, true);
    }
  }
});

test('report footer identifies only the copyable actions among generic or one-point alternatives', () => {
  for (const [id, positions, buttons, links] of [
    ['happiness-source', '112213', ['freedom'], ['freedom']],
    ['happiness-source', '111122', ['freedom'], ['freedom']],
    ['happiness-source', '114121', ['relational', 'freedom'], []],
    ['happiness-source', '111112', [], []],
    ['happiness-source', '114111', ['relational'], ['relational']],
    ['ei-person', '1111112', ['familiar'], ['familiar']],
    ['meeting-role', '11112', ['handoff'], ['handoff']],
    ['meeting-role', '11111', ['framing', 'alternatives', 'verification', 'coordination', 'handoff'], []],
  ]) {
    const quiz = getCandidateTest(id);
    const engine = new TestEngine();
    engine.startTest(quiz);
    [...positions].forEach((digit, index) => engine.selectAnswer(index, Number(digit) - 1));
    const report = buildCandidateReport(quiz, engine.calculateResult(), engine.answers);
    const view = { dataset: {}, querySelectorAll: () => [] };
    renderCandidateResult(quiz, report, view);
    const html = view.innerHTML;
    const labels = [...html.matchAll(/data-action="candidate-copy-action" aria-label="复制这条建议 · ([^"]+)"/g)];
    assert.deepEqual(labels.map(m => m[1]), buttons.map(key => quiz.results[key].name), positions);
    const footer = html.split('<div class="mq-report-tools">')[1].split('<div class="mq-summary-check"')[0];
    const jumps = [...footer.matchAll(/data-action="candidate-find-action" data-winner-key="([^"]+)">([^<]*)</g)];
    assert.deepEqual(jumps.map(m => m[1]), links, positions);
    for (const [, key, label] of jumps) assert.ok(label.includes(quiz.results[key].name));
    assert.equal(footer.includes('历史只显示通用建议'), Boolean(buttons.length));
    assert.equal(footer.includes('本次建议可单独复制'), Boolean(buttons.length && !links.length));
  }
});

test('reflection distinguishes preference-only contributions and the action works with a single change', () => {
  for (const [letters, onlyPreferences] of [['ACCCDA', true], ['AADBCC', false]]) {
    const { quiz, engine, result } = complete({ testId: 'happiness-source', letters });
    const [current] = buildCandidateReport(quiz, result, engine.answers).winners;
    assert.equal(current.key, 'freedom');
    assert.equal(Boolean(current.preferenceOnly), onlyPreferences);
    assert.match(current.action, /只改一项/);
    assert.match(current.strength, /自己选的那一项/);
    const previous = { ...quiz, versions: { ...quiz.versions, report: 'happiness-source-p02-r02-report-v2' } };
    const [old] = buildCandidateReport(previous, result, engine.answers).winners;
    assert.deepEqual(old.basis, current.basis);
    assert.equal(old.preferenceOnly, undefined);
  }
});

test('verification uses the same pending label in the action and limit while coordination keeps its own', () => {
  const { quiz, engine, result } = complete({ testId: 'meeting-role', letters: 'CCCCC' });
  const [current] = buildCandidateReport(quiz, result, engine.answers).winners;
  assert.equal(current.key, 'verification');
  assert.match(current.action, /「待核对」/);
  assert.match(current.limitation, /「待核对」/);
  assert.match(quiz.results.coordination.limitation, /「待确认」/);
  const previous = { ...quiz, versions: { ...quiz.versions, report: 'meeting-role-p03-r01-report-v1' } };
  const [old] = buildCandidateReport(previous, result, engine.answers).winners;
  assert.deepEqual(old.basis, current.basis);
});

test('all four preference-only prompts offer a next occasion as well as optional recall', () => {
  for (const [letters, key] of [['ACCCDA', 'freedom'], ['ABBBDA', 'achievement'], ['CDDDCB', 'serenity'], ['CDAACB', 'relational']]) {
    const { quiz, engine, result } = complete({ testId: 'happiness-source', letters });
    const [entry] = buildCandidateReport(quiz, result, engine.answers).winners;
    assert.equal(entry.key, key);
    assert.ok(entry.preferenceOnly);
    assert.match(entry.example, /下次|下一次|想象/);
  }
});

test('reflection distinguishes secondary recall from both direct recall and wishes alone, even in a tie', () => {
  // CAAA / DAAA / AAAA differ only at H-01. Check all scoring rows,
  // including the one-point choice outside the two visible examples.
  for (const [letters, only, secondary] of [
    ['CAAACB', true, false], ['DAAACB', false, true], ['AAAACB', false, false],
    ['DADACB', false, true], ['DCAABD', false, true],
  ]) {
    const { quiz, engine, result } = complete({ testId: 'happiness-source', letters });
    const report = buildCandidateReport(quiz, result, engine.answers);
    const connection = report.winners.find(winner => winner.key === 'relational');
    assert.equal(Boolean(connection.preferenceOnly), only, letters);
    assert.equal(Boolean(connection.secondaryRecall), secondary, letters);
    const v3 = { ...quiz, versions: { ...quiz.versions, report: 'happiness-source-p02-r02-report-v3' } };
    const old = buildCandidateReport(v3, result, engine.answers);
    const v4 = { ...quiz, versions: { ...quiz.versions, report: 'happiness-source-p02-r02-report-v4' } };
    const previous = buildCandidateReport(v4, result, engine.answers);
    assert.deepEqual(previous.winners.map(({ secondaryRecall, ...entry }) => entry), old.winners);
    for (const [index, winner] of report.winners.entries()) {
      const prior = previous.winners[index];
      assert.equal(winner.secondaryRecall, prior.secondaryRecall);
      assert.equal(winner.preferenceOnly, prior.preferenceOnly);
      assert.deepEqual(winner.basis, prior.basis);
      assert.deepEqual(winner.evidence, prior.evidence);
      if (!winner.secondaryRecall && !winner.preferenceOnly && winner.key !== 'freedom') {
        assert.deepEqual(winner, prior);
      }
    }
    if (letters === 'DCAABD') {
      assert.deepEqual(report.winners.map(w => [w.key, w.basis.score, Boolean(w.secondaryRecall)]),
        [['relational', 8, true], ['serenity', 8, false]]);
    }
  }
});

test('a character scene starts with a visible contribution, even for a tie or a secondary-only result', () => {
  const pairs = [
    ['1222223241', '2241314113', 'wolf', 8],
    ['3421422313', '3231314444', 'fox', 7],
    ['1111113311', '1113113424', 'bear', 8],
  ];
  function read(digits) {
    const letters = [...digits].map(n => 'ABCD'[Number(n) - 1]).join('');
    const { quiz, engine, result } = complete({ testId: 'spirit-animal', letters });
    const report = buildCandidateReport(quiz, result, engine.answers);
    const oldQuiz = { ...quiz, versions: { ...quiz.versions, report: 'spirit-animal-p02-r02-report-v3' } };
    const old = buildCandidateReport(oldQuiz, result, engine.answers);
    for (const [index, winner] of report.winners.entries()) {
      assert.deepEqual(winner.basis, old.winners[index].basis);
      assert.deepEqual(winner.evidence, old.winners[index].evidence);
      const from = winner.basis.contributions.find(c => c.optionId === winner.sceneFrom);
      assert.ok(from && winner.evidence.some(row => row.optionId === from.optionId), digits);
      assert.equal(from.primary, winner.basis.primary > 0);
      assert.equal(old.winners[index].sceneFrom, undefined);
      assert.equal(old.winners[index].action, quiz.results[winner.key].action);
      assert.notEqual(winner.action, old.winners[index].action);
    }
    for (const include of [false,true]) {
      assert.deepEqual(candidateCardFields(quiz, report, include), candidateCardFields(oldQuiz, old, include));
    }
    return report.winners;
  }
  for (const [left, right, key, score] of pairs) {
    const [a, b] = [read(left)[0], read(right)[0]];
    for (const x of [a,b]) {
      assert.equal(x.key, key);
      assert.equal(x.basis.score, score);
    }
    assert.notEqual(a.example, b.example);
    assert.notEqual(a.action, b.action);
  }
  assert.match(read('1222223241')[0].example, /直觉/);
  assert.match(read('3421422313')[0].example, /冷场/);
  assert.equal(read('1222223141')[0].key, 'owl');
  const tie = read('1111111132');
  assert.deepEqual(tie.map(x => x.key), ['owl','dolphin','lion']);
  assert.equal(new Set(tie.map(x => x.action)).size, tie.length);
  const shared = read('1143134442').filter(row => row.sceneFrom === 'A-10-B');
  assert.deepEqual(shared.map(x => x.key), ['dolphin', 'lion']);
  assert.notEqual(shared[0].action, shared[1].action);
  assert.notEqual(shared[0].example, shared[1].example);
});

test('reflection cites the first unshown primary memory only when asking to look back', () => {
  function show(digits, key, edition = 5) {
    const quiz = getCandidateTest('happiness-source');
    const letters = [...digits].map((d, i) => quiz.questions[i].options[Number(d) - 1].id.at(-1)).join('');
    const { engine, result } = complete({ testId: quiz.id, letters });
    const source = { ...quiz, versions: { ...quiz.versions, report: 'happiness-source-p02-r02-report-v' + edition } };
    const report = buildCandidateReport(source, result, engine.answers);
    const container = { dataset: {}, querySelectorAll: () => [] };
    const before = structuredClone(report);
    renderCandidateResult(source, report, container);
    assert.deepEqual(report, before);
    const section = container.innerHTML.split('data-result-key="' + key + '">')[1].split('</article>')[0];
    return section.split('<details')[0];
  }
  for (const [wish, memory, key, item, answer] of [
    ['121323', '121221', 'achievement', 6, '一件事情有了进展'],
    ['112423', '112213', 'serenity', 5, '从容做完之后还能停下来休息'],
    ['134121', '134232', 'relational', 6, '和熟悉的人自在相处'],
  ]) {
    const prior = show(wish, key);
    const current = show(memory, key);
    assert.match(prior, /想象一个你期待的片段/);
    assert.doesNotMatch(prior, /data-recall-source/);
    assert.equal(current.match(/data-recall-source/g)?.length, 1, memory);
    assert.match(current, new RegExp('回看一个近期片段.*?第 ' + item + ' 题 · 主分 [+]3<br>你选了「' + answer + '」', 's'));
    assert.deepEqual(current.match(/data-option-id="[^"]+"/g), prior.match(/data-option-id="[^"]+"/g));
    assert.doesNotMatch(show(memory, key, 4), /data-recall-source/);
  }
  const both = show('111331', 'achievement');
  assert.match(both, /data-recall-source[^>]*>第 5 题/);
  assert.doesNotMatch(both, /一件事情有了进展/);
  assert.doesNotMatch(show('311414', 'serenity'), /data-recall-source/);
  const separate = show('143113', 'freedom');
  assert.match(separate, /data-decision-source/);
  assert.doesNotMatch(separate, /data-recall-source/);
});

test('reflection v5 distinguishes novelty, choice and a mix, including primary answers below the fold', () => {
  function read(digits) {
    const quiz = getCandidateTest('happiness-source');
    const letters = [...digits].map((d, i) => quiz.questions[i].options[Number(d) - 1].id.at(-1)).join('');
    const { engine, result } = complete({ testId: quiz.id, letters });
    const v4 = { ...quiz, versions: { ...quiz.versions, report: 'happiness-source-p02-r02-report-v4' } };
    const old = buildCandidateReport(v4, result, engine.answers);
    const report = buildCandidateReport(quiz, result, engine.answers);
    for (const [index, winner] of report.winners.entries()) {
      const previous = old.winners[index];
      assert.equal(winner.key, previous.key);
      assert.deepEqual(winner.basis, previous.basis);
      assert.deepEqual(winner.evidence, previous.evidence);
      assert.equal(winner.preferenceOnly, previous.preferenceOnly);
      assert.equal(winner.secondaryRecall, previous.secondaryRecall);
      assert.equal(previous.personalAction, undefined);
      assert.equal(Boolean(winner.personalAction), winner.action !== quiz.results[winner.key].action);
      if (winner.preferenceOnly || winner.secondaryRecall) {
        assert.doesNotMatch(winner.example + winner.action, /回想过去|再试一次/);
        assert.match(winner.example, /想象/);
      }
    }
    for (const include of [false, true]) {
      assert.deepEqual(candidateCardFields(quiz, report, include), candidateCardFields(v4, old, include));
    }
    return Object.fromEntries(report.winners.map(row => [row.key, row]));
  }
  const novelty = read('143112').freedom;
  const agency = read('214223').freedom;
  assert.equal(novelty.basis.score, 9);
  assert.equal(agency.basis.score, 9);
  assert.notEqual(novelty.example, agency.example);
  assert.match(novelty.action, /没试过/);
  assert.match(agency.action, /自己决定/);
  assert.doesNotMatch(agency.action, /没试过/);
  const mixed = read('143113').freedom;
  assert.deepEqual(mixed.evidence, novelty.evidence);
  assert.equal(mixed.decisionFrom, 'H-06');
  assert.equal(novelty.decisionFrom, undefined);
  assert.equal(agency.decisionFrom, undefined);
  // With just one novelty choice, the decision is already visible.
  assert.equal(read('114121').freedom.decisionFrom, undefined);
  assert.match(mixed.action, /自己决定.*没试过/);
  assert.notEqual(mixed.example, novelty.example);
  const wish = read('134121').relational;
  assert.equal(wish.preferenceOnly, true);
  const tie = read('344134');
  assert.equal(tie.relational.secondaryRecall, true);
  assert.deepEqual([tie.relational.basis.score, tie.serenity.basis.score], [8, 8]);
  assert.equal(tie.serenity.action, getCandidateTest('happiness-source').results.serenity.action);
  for (const digits of ['232323', '214323', '212323']) {
    assert.equal(read(digits).freedom.action, agency.action);
  }
});

test('a communication opener comes from each primary choice, never the auxiliary side of a tie', () => {
  const report = digits => {
    const { quiz, result, engine } = complete({ testId: 'communication-style',
      letters: [...digits].map(n => 'ABCD'[n - 1]).join('') });
    const build = q => buildCandidateReport(q, result, engine.answers);
    const old = build({ ...quiz, versions: { ...quiz.versions, report: 'communication-style-p02-r02-report-v3' } });
    const current = build(quiz);
    assert.deepEqual(current.winners.map(row => row.basis), old.winners.map(row => row.basis));
    for (const row of old.winners) assert.equal(row.openings, undefined);
    return current.winners;
  };
  const [plan] = report('121141'), [gift] = report('444314');
  assert.equal(plan.basis.score, 8);
  assert.equal(gift.basis.score, 8);
  assert.notEqual(plan.action, gift.action);
  assert.deepEqual(gift.openings.map(row => row.optionId), ['C-05-A','C-06-D']);
  assert.match(gift.action, /谢谢.*用不上/);
  assert.match(gift.openings[1].action, /不同|分歧/);
  const listen = report('111112').find(row => row.key === 'amiable');
  assert.deepEqual(listen.openings.map(row => row.optionId), ['C-04-A']);
  const [direct] = report('123414');
  assert.equal(direct.openings.length, 6);
});

test('conversation lead describes the primary choices even when totals match and the fixed direction covers two ways of speaking', () => {
  function row(digits, key) {
    const { quiz, engine, result } = complete({ testId: 'communication-style',
      letters: [...digits].map(n => 'ABCD'[n - 1]).join('') });
    const current = buildCandidateReport(quiz, result, engine.answers);
    const prior = buildCandidateReport({ ...quiz, versions: { ...quiz.versions, report: 'communication-style-p02-r02-report-v4' } }, result, engine.answers);
    assert.deepEqual(current.winners.map(({ conversation, ...rest }) => rest), prior.winners);
    assert.deepEqual(candidateCardFields(quiz, current, true), candidateCardFields(quiz, prior, true));
    const winner = current.winners.find(w => w.key === key);
    assert.equal(winner.name, quiz.results[key].name);
    assert.ok(winner.conversation, digits);
    return winner.conversation;
  }
  for (const digits of ['134333', '333333']) {
    const chat = row(digits, 'amiable');
    assert.match(chat.title, /私下/);
    assert.match(chat.detail, /第 2、5、6 题.*私下/);
    assert.doesNotMatch(chat.detail, /先问|需要什么/);
  }
  const needs = row('412111', 'amiable');
  assert.match(needs.detail, /第 1、3、4 题.*先问/);
  assert.doesNotMatch(needs.title + needs.detail, /私下/);
  assert.match(row('144332', 'expressive').detail, /第 2、6 题.*例子/);
  assert.match(row('111121', 'expressive').detail, /第 3、5 题.*感受/);
  assert.match(row('444314', 'direct').detail, /第 5、6 题.*立场/);
  assert.notEqual(row('121141', 'direct').title, row('444314', 'direct').title);
  assert.match(row('112113', 'amiable').detail, /第 3、4 题.*先问.*第 6 题.*私下/);
  assert.match(row('111122', 'expressive').detail, /第 3、5 题.*感受.*第 6 题.*例子/);
  assert.match(row('111112', 'amiable').detail, /第 4 题.*先问/);
});

test('conversation captions name the selected concern, without appending unchosen questions', () => {
  const byDigits = digits => {
    const { quiz, result, engine } = complete({ testId: 'communication-style',
      letters: [...digits].map(n => 'ABCD'[n - 1]).join('') });
    return buildCandidateReport(quiz, result, engine.answers);
  };
  const heard = byDigits('111112').winners.find(row => row.key === 'amiable');
  assert.match(heard.conversation.detail, /担心/);
  assert.doesNotMatch(heard.conversation.detail, /看法|朋友|支持|私下|礼物/);
  assert.doesNotMatch(byDigits('111121').winners[0].conversation.detail, /听完|先听|支持/);
  assert.match(byDigits('134333').winners[0].conversation.detail, /数字.*礼物.*讲者/);
  assert.match(byDigits('144332').winners[0].conversation.detail, /数字.*讲者/);
  const [privateOnly] = byDigits('111213').winners.filter(row => row.key === 'amiable');
  assert.match(privateOnly.conversation.detail, /第 6 题.*请教讲者/);
  assert.doesNotMatch(privateOnly.conversation.detail, /数字|礼物|担心|支持/);
});
