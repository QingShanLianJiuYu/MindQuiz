import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { allTests } from '../../../../js/data.js';
import { TestEngine } from '../../../../js/tests.js';

const [thinking, decision] = ['thinking-patterns', 'decision-style'].map((id) => allTests.find((test) => test.id === id));
const thinkingKey = { logical: 'analysis', intuitive: 'intuition', emotional: 'values', practical: 'action' };
const decisionKey = { rational: 'analysis', intuitive: 'intuition', emotional: 'values', practical: 'action' };
const keys = ['analysis', 'intuition', 'values', 'action'];
const letters = ['A', 'B', 'C', 'D'];

const normalized = (scoreMap, mapping) => Object.fromEntries(Object.entries(scoreMap).map(([key, score]) => [mapping[key], score]));
const weightGrid = (test, mapping) => test.questions.map(({ options }) => options.map(({ letter, scores }) => [letter, normalized(scores, mapping)]));
const tally = (test, mapping, indexes) => {
    const scores = Object.fromEntries(keys.map((key) => [key, 0]));
    indexes.forEach((choice, row) => {
        for (const [key, score] of Object.entries(test.questions[row].options[choice].scores)) {
            scores[mapping[key]] += score;
        }
    });
    return keys.map((key) => scores[key]);
};
const engineResult = (test, indexes) => {
    const engine = new TestEngine();
    engine.startTest(test);
    indexes.forEach((choice, row) => assert.equal(engine.selectAnswer(row, choice), true));
    return engine.calculateResult();
};

assert.deepEqual(weightGrid(thinking, thinkingKey), weightGrid(decision, decisionKey));
assert.deepEqual(Object.keys(thinking.results).map((key) => thinkingKey[key]), keys);
assert.deepEqual(Object.keys(decision.results).map((key) => decisionKey[key]), keys);
assert.ok(weightGrid(thinking, thinkingKey).every((row) => JSON.stringify(row) === JSON.stringify(weightGrid(thinking, thinkingKey)[0])));

const summary = {
    analysisScope: 'synthetic exhaustive letters, independent arithmetic and actual old engine cross-check, no users',
    sources: ['js/data.js', 'js/tests.js'].map(path => ({
        path,
        sha256: createHash('sha256').update(readFileSync(new URL('../../../../' + path, import.meta.url))).digest('hex'),
    })),
    candidateIds: [thinking.id, decision.id],
    normalizedKeyOrder: keys,
    sameWeightsAtEveryAlignedRowAndLetter: 24,
    repeatedRowsWithinEachTest: 6,
    perPositionWeights: weightGrid(thinking, thinkingKey)[0],
    matchedOutputs: { rawScores: 0, leadingKey: 0, rankedRelativeShares: 0, legacyDisplayedMatchPercent: 0 },
    ties: {},
    leadingGapHistogram: {},
    maximumSecondaryShare: 0,
    legacyFirstKeyCounts: {},
    legacyFirstKeyWhenTiedCounts: {},
    fixedExamples: {},
};

const add = (counts, key) => { counts[key] = (counts[key] ?? 0) + 1; };
const possibleScoreVectors = new Set();
const exampleLetters = new Set(['AAAAAA', 'ABCDAB', 'AABBCC', 'AAABBB', 'ABABAB', 'AACCDD', 'AABBDD']);
for (let n = 0; n < 4 ** 6; n++) {
    const indexes = n.toString(4).padStart(6, '0').split('').map(Number);
    const vector = indexes.map((i) => letters[i]).join('');
    const rawA = tally(thinking, thinkingKey, indexes);
    const rawB = tally(decision, decisionKey, indexes);
    assert.deepEqual(rawA, rawB);
    assert.equal(rawA.reduce((sum, raw) => sum + raw, 0), 24);
    const countsByLetter = keys.map((_, index) => indexes.filter((pick) => pick === index).length);
    assert.deepEqual(rawA, countsByLetter.map((count, index) => count * 3 + countsByLetter[(index + 3) % 4]));
    possibleScoreVectors.add(rawA.join('|'));
    summary.matchedOutputs.rawScores++;
    const rankedScores = [...rawA].sort((a, b) => b - a);
    const tied = keys.filter((_, index) => rawA[index] === rankedScores[0]);
    add(summary.ties, tied.length);
    add(summary.leadingGapHistogram, rankedScores[0] - rankedScores[1]);
    const first = engineResult(thinking, indexes);
    const second = engineResult(decision, indexes);
    assert.equal(thinkingKey[first.key], tied[0]);
    assert.equal(decisionKey[second.key], tied[0]);
    add(summary.legacyFirstKeyCounts, tied[0]);
    if (tied.length > 1) add(summary.legacyFirstKeyWhenTiedCounts, tied[0]);
    summary.matchedOutputs.leadingKey++;
    const shares = (result, mapping) => result.allScores.map(({ key, score, percent }) => [mapping[key], score, percent]);
    const firstShares = shares(first, thinkingKey);
    const secondShares = shares(second, decisionKey);
    const scoresForEachKey = (entries) => keys.map((key) => entries.find(([rankedKey]) => rankedKey === key)[1]);
    assert.deepEqual(scoresForEachKey(firstShares), rawA);
    assert.deepEqual(scoresForEachKey(secondShares), rawB);
    assert.deepEqual(firstShares, secondShares);
    summary.matchedOutputs.rankedRelativeShares++;
    assert.equal(first.matchPercent, second.matchPercent);
    summary.matchedOutputs.legacyDisplayedMatchPercent++;
    summary.maximumSecondaryShare = Math.max(first.allScores[1].percent, summary.maximumSecondaryShare);
    assert.equal(first.subType, null);
    assert.equal(second.subType, null);
    if (exampleLetters.has(vector) || (tied.length > 1 && !summary.fixedExamples[`first${tied.length}WayTie`])) {
        const data = { vector, scores: rawA, allTopKeys: tied, legacyFirst: tied[0], oldMatchPercent: first.matchPercent, secondaryShare: first.allScores[1].percent };
        if (exampleLetters.has(vector)) summary.fixedExamples[vector] = data;
        if (tied.length > 1 && !summary.fixedExamples[`first${tied.length}WayTie`]) summary.fixedExamples[`first${tied.length}WayTie`] = data;
    }
}
summary.distinctRawScoreVectors = possibleScoreVectors.size;

const legacyResults = [thinking, decision].map((test) => Object.fromEntries(Object.entries(test.results).map(([key, value]) => [key, {
    name: value.name, subtitle: value.symbol, traits: value.traits,
}])));
summary.pairedResultNames = keys.map((key, index) => ({
    key,
    thinking: Object.values(legacyResults[0])[index],
    decision: Object.values(legacyResults[1])[index],
    identicalOrderedTraits: JSON.stringify(Object.values(legacyResults[0])[index].traits) === JSON.stringify(Object.values(legacyResults[1])[index].traits),
}));

console.log(JSON.stringify(summary, null, 2));
