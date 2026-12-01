import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const repository = process.argv[2] ?? process.cwd();
const requestedCommit = process.argv[3] ?? 'c5fdc5a';
const git = (...args) => execFileSync('git', ['-C', repository, ...args]);
const commit = git('rev-parse', requestedCommit + '^{commit}').toString().trim();
const sources = ['js/data.js', 'js/tests.js', 'js/components.js'].map(path => {
  const bytes = git('show', `${commit}:${path}`);
  return { path, bytes, blob: git('rev-parse', `${commit}:${path}`).toString().trim(), sha256: createHash('sha256').update(bytes).digest('hex') };
});
const [dataSource, engineSource, componentsSource] = sources;
const importSnapshot = ({ bytes }) => import(`data:text/javascript;base64,${bytes.toString('base64')}`);
const [{ allTests }, { TestEngine }] = await Promise.all([importSnapshot(dataSource), importSnapshot(engineSource)]);

// Run the exact legacy question HTML renderer with encouragement stubbed out.
const rendererSource = componentsSource.bytes.toString();
const renderStart = rendererSource.indexOf('export function renderQuestion(');
const renderEnd = rendererSource.indexOf('\n/**', renderStart);
assert.ok(renderStart >= 0 && renderEnd > renderStart);
const renderFunction = rendererSource.slice(renderStart, renderEnd).replace(/^export /, '');
const renderQuestion = new Function('getEncouragement', `'use strict';\n${renderFunction}\nreturn renderQuestion;`)(() => null);

function leading(values) {
  const max = Math.max(...values);
  return values.flatMap((value, i) => (value === max ? [i] : []));
}

function repeated(signatures) {
  const counts = new Map();
  signatures.forEach((signature, index) => counts.set(signature, [...(counts.get(signature) ?? []), index + 1]));
  const groups = [...counts.values()].sort((a, b) => b.length - a.length);
  return { distinct: counts.size, largestGroup: groups[0].length, repeatedGroups: groups.filter(group => group.length > 1) };
}

function compareEngine(engine, keys, expected) {
  assert.deepEqual(keys.map(key => engine.scores[key]), expected);
  assert.deepEqual(Object.keys(engine.scores).sort(), [...keys].sort());
}

const fixedMinimum = 0.8;
let renderedRows = 0;
let independentlyCheckedOptions = 0;
let independentlyCheckedFixedPaths = 0;

const tests = allTests.map(test => {
  const keys = Object.keys(test.results);
  assert.equal(test.questionCount, test.questions.length);
  const rows = test.questions.map((question, qIndex) => {
    const container = { innerHTML: '' };
    renderQuestion(test, qIndex, null, container);
    const rendered = [...container.innerHTML.matchAll(/data-option-index="(\d+)"[^>]*>\s*<span class="option-letter">([^<]+)<\/span>/g)];
    assert.deepEqual(rendered.map(([, index, letter]) => [Number(index), letter]), question.options.map((option, index) => [index, option.letter]));
    question.options.forEach(option => assert.ok(container.innerHTML.includes(option.text)));
    renderedRows++;
    const options = question.options.map(({ letter, scores }, index) => {
      assert.ok(Object.values(scores).every(value => Number.isInteger(value) && value >= 0));
      assert.ok(Object.keys(scores).every(key => keys.includes(key)));
      const vector = keys.map(key => scores[key] ?? 0);
      const engine = new TestEngine();
      engine.startTest(test);
      assert.equal(engine.getOption(qIndex, index), question.options[index]);
      assert.equal(engine.selectAnswer(qIndex, index), true);
      compareEngine(engine, keys, vector);
      // Cross-check max selection using independent subtraction and positive membership.
      const indexes = leading(vector).filter(i => vector[i] > 0);
      const weightsByKey = Object.fromEntries(keys.map((key, i) => [key, vector[i]]));
      const maximumKeys = indexes.map(i => keys[i]);
      assert.deepEqual(maximumKeys, keys.filter(key => weightsByKey[key] > 0 && Object.values(weightsByKey).every(weight => weight <= weightsByKey[key])));
      independentlyCheckedOptions++;
      return { slot: index + 1, letter, weights: vector, highestWeight: Math.max(...vector), highestKeys: maximumKeys };
    });
    return { number: qIndex + 1, type: typeof question.type === 'string' ? question.type : null, options };
  });

  const exact = repeated(rows.map(row => JSON.stringify(row.options.map(({ weights }) => weights))));
  const directions = repeated(rows.map(row => JSON.stringify(row.options.map(({ highestKeys }) => highestKeys))));
  const rowCount = rows.length;
  const maxSlots = Math.max(...rows.map(row => row.options.length));
  const slots = Array.from({ length: maxSlots }, (_, index) => {
    const eligible = rows.flatMap(row => row.options[index] ? [row.options[index]] : []);
    const uniqueHits = Object.fromEntries(keys.map(result => [result, eligible.filter(option => option.highestKeys.length === 1 && option.highestKeys[0] === result).length]));
    const anyHits = Object.fromEntries(keys.map(result => [result, eligible.filter(option => option.highestKeys.includes(result)).length]));
    const highestFrequency = Math.max(...Object.values(uniqueHits));
    const uniqueModalKeys = keys.filter(key => highestFrequency > 0 && uniqueHits[key] === highestFrequency);
    const availableInEveryQuestion = eligible.length === rowCount;
    let fixedPath = null;
    if (availableInEveryQuestion) {
      const rawTotals = keys.map((_, i) => eligible.reduce((sum, option) => sum + option.weights[i], 0));
      const engine = new TestEngine();
      engine.startTest(test);
      rows.forEach((_, qIndex) => assert.equal(engine.selectAnswer(qIndex, index), true));
      compareEngine(engine, keys, rawTotals);
      const result = engine.calculateResult();
      const winnerKeys = leading(rawTotals).map(i => keys[i]);
      assert.equal(result.key, winnerKeys[0]);
      assert.deepEqual(keys.map(key => result.allScores.find(entry => entry.key === key).score), rawTotals);
      const [max, second] = [...rawTotals].sort((a, b) => b - a);
      const weightSum = rawTotals.reduce((sum, value) => sum + value, 0);
      fixedPath = { rawTotals, winnerKeys, firstReportedKey: result.key, topScore: max, runnerGap: max - second, weightSum, legacyMatchPercent: result.matchPercent };
      independentlyCheckedFixedPaths++;
    } else {
      const engine = new TestEngine();
      engine.startTest(test);
      rows.forEach((row, qIndex) => assert.equal(engine.selectAnswer(qIndex, index), Boolean(row.options[index])));
      assert.equal(engine.calculateResult(), null);
    }
    const strictFixed = availableInEveryQuestion && highestFrequency === rowCount;
    if (strictFixed) assert.deepEqual(fixedPath.winnerKeys, uniqueModalKeys);
    return {
      slot: index + 1,
      letters: [...new Set(eligible.map(option => option.letter))],
      availableInEveryQuestion,
      availableRows: eligible.length,
      uniqueHits,
      anyHits,
      highestFrequency,
      uniqueModalKeys,
      strictFixed,
      nearFixed: availableInEveryQuestion && highestFrequency < rowCount && highestFrequency / rowCount >= fixedMinimum,
      fixedPath,
    };
  });
  const expectedLetters = Array.from({ length: maxSlots }, (_, i) => String.fromCharCode(65 + i));
  const letterExceptions = rows.flatMap(row => row.options.filter(option => option.letter !== expectedLetters[option.slot - 1]).map(({ slot, letter }) => ({ row: row.number, slot, letter })));
  const tiedOptions = rows.flatMap(row => row.options.filter(option => option.highestKeys.length > 1).map(({ slot, letter, highestWeight, highestKeys }) => ({ row: row.number, slot, letter, highestWeight, highestKeys })));
  const zeroOptions = rows.flatMap(row => row.options.filter(option => !option.highestKeys.length).map(({ slot, letter }) => ({ row: row.number, slot, letter })));
  return { id: test.id, name: test.name, category: test.category, resultKeys: keys, rowCount,
    optionCount: rows.reduce((total, row) => total + row.options.length, 0), exact, directions, letterExceptions, tiedOptions, zeroOptions, slots, rows };
});

const sum = (getter) => tests.reduce((accumulator, test) => accumulator + getter(test), 0);
const eligibleSlots = tests.flatMap(({ slots }) => slots.filter(slot => slot.availableInEveryQuestion));
const fixedPaths = eligibleSlots.map(({ fixedPath }) => fixedPath);
const range = values => [Math.min(...values), Math.max(...values)];
const outcomeSignatures = tests.map(test => JSON.stringify([test.resultKeys.length, test.rows.map(row => row.options.map(option => option.weights))]));
const crossTestExactGroups = repeated(outcomeSignatures).repeatedGroups.map(group => group.map(index => tests[index - 1].id));
const repeatedTestTemplates = tests.filter(test => test.exact.distinct === 1);
const crossFullRepeatTemplates = repeated(repeatedTestTemplates.map(test => JSON.stringify(test.rows[0].options.map(option => option.weights)))).repeatedGroups
  .map(group => group.map(index => repeatedTestTemplates[index - 1].id));
const totals = {
  tests: tests.length,
  questionRows: sum(test => test.rowCount),
  rowsByOptionCount: Object.fromEntries([...new Set(tests.flatMap(test => test.rows.map(row => row.options.length)))].sort((left, right) => left - right)
    .map(optionCount => [optionCount, sum(test => test.rows.filter(row => row.options.length === optionCount).length)])),
  optionCount: sum(test => test.optionCount),
  uniquePositiveHighestOptions: sum(test => test.optionCount - test.tiedOptions.length - test.zeroOptions.length),
  tiedPositiveHighestOptions: sum(test => test.tiedOptions.length),
  questionRowsWithAnyTiedOption: sum(test => new Set(test.tiedOptions.map(({ row }) => row)).size),
  testsWithAnyTiedOption: tests.filter(test => test.tiedOptions.length).length,
  zeroHighestOptions: sum(test => test.zeroOptions.length),
  letterExceptions: sum(test => test.letterExceptions.length),
  completeFixedPaths: fixedPaths.length,
  uniqueWinFixedPaths: fixedPaths.filter(path => path.winnerKeys.length === 1).length,
  tiedWinFixedPaths: fixedPaths.filter(path => path.winnerKeys.length > 1).length,
  fixedPathLegacyIndicatorRange: range(fixedPaths.map(path => path.legacyMatchPercent)),
  strictFixedDirectionLegacyIndicatorRange: range(eligibleSlots.filter(slot => slot.strictFixed).map(slot => slot.fixedPath.legacyMatchPercent)),
  fixedPathsLegacyIndicatorAtLeast80: fixedPaths.filter(path => path.legacyMatchPercent >= 80).length,
  slotsStrictFixedDirection: eligibleSlots.filter(slot => slot.strictFixed).length,
  slotsNearFixedDirectionExclusive: eligibleSlots.filter(slot => slot.nearFixed).length,
  testsAnyStrictFixedDirection: tests.filter(test => test.slots.some(slot => slot.strictFixed)).length,
  testsEverySlotStrictFixedDirection: tests.filter(test => test.slots.every(slot => slot.strictFixed)).length,
  testsAnyNearFixedExclusive: tests.filter(test => test.slots.some(slot => slot.nearFixed)).length,
  testsExactSameMatrixEveryQuestion: tests.filter(test => test.exact.distinct === 1).length,
  testsExactRepeatAny: tests.filter(test => test.exact.repeatedGroups.length).length,
  exactRepeatRedundantRows: sum(test => test.rowCount - test.exact.distinct),
  exactRepeatParticipatingRows: sum(test => test.exact.repeatedGroups.flat().length),
  testsSameDirectionEveryQuestion: tests.filter(test => test.directions.distinct === 1).length,
  testsDirectionRepeatAny: tests.filter(test => test.directions.repeatedGroups.length).length,
  directionRepeatRedundantRows: sum(test => test.rowCount - test.directions.distinct),
};
assert.equal(totals.tests, 30);
assert.equal(totals.questionRows, 199);
assert.equal(renderedRows, totals.questionRows);
assert.equal(independentlyCheckedOptions, totals.optionCount);
assert.equal(independentlyCheckedFixedPaths, totals.completeFixedPaths);
assert.equal(totals.uniqueWinFixedPaths + totals.tiedWinFixedPaths, totals.completeFixedPaths);
assert.equal(totals.uniquePositiveHighestOptions + totals.tiedPositiveHighestOptions + totals.zeroHighestOptions, totals.optionCount);

const report = { commit, sources: sources.map(({ bytes: _, ...source }) => source), totals, crossTestExactGroups, crossFullRepeatTemplates,
  method: {
    position: 'actual option-array index plus one, checked against exact legacy HTML order and printed letter',
    highest: 'all result keys with the greatest strictly positive option weight, ties kept as a set',
    strictlyFixed: 'same unique positive highest-weight result for this physical slot in every question; slot must exist in every row',
    nearlyFixed: 'at least 80% but less than 100% of all questions give the slot the same unique positive highest direction; cutoff is an audit flag',
    exactMatrix: 'identical vectors ordered by actual slot and results key declaration; omitted scores equal zero; no text or construct comparison',
    directionMatrix: 'same ordered positive-highest key sets, dropping lower scores and strengths; a set is not broken by order',
    fixedAnswer: 'select one physical slot in every question where full vector exists; compare raw totals, winner set, first reported key and reported legacy indicator',
    exclusions: 'no real answers, fit or validity evidence, population inference, full Cartesian choice enumeration, browser or current candidate behavior; report may be read from shell-independent exact Git snapshot',
  }, tests };
const output = process.argv[4];
if (output) writeFileSync(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ commit, totals, crossTestExactGroups, crossFullRepeatTemplates }, null, 2));
