import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allTests } from '../js/data.js';
import { listCandidateTests } from '../js/productContent.js';
import { bigFiveTest } from '../js/productBigFive.js';
import { logicTest } from '../js/productLogic.js';
import { memoryTest } from '../js/productMemoryContent.js';
import { interestTest } from '../js/productCareerInterests.js';
import { pairPlanningContent } from '../js/productPairPlanContent.js';
import { decisionChecklist } from '../js/productDecisionChecklistContent.js';

const root = new URL('../', import.meta.url);
const scoredVersions = ['content', 'scoring', 'report'];
const researchBanks = [bigFiveTest, logicTest, memoryTest, interestTest, pairPlanningContent, decisionChecklist];
const researchEvidence = {
  'big-five': {
    mode: 'scale', flag: '--research', scoring: 'scale-1-5', report: 'dimensions',
    rights: 'IPIP English items are public domain. The Chinese adaptation and artwork evidence apply to the research candidate.',
    evidence: ['docs/evidence/p03-r02/ipip50-items.json', 'docs/evidence/p03-r02/artwork.json'],
    fixtures: ['tests/ci/product-scale.test.mjs', 'tests/ci/product-scale-browser.mjs'],
  },
  'logic-challenge': {
    mode: 'correctness', flag: '--logic', scoring: 'correctness', report: 'item-explanations',
    rights: 'Original prompts and diagrams recorded for candidate review.',
    evidence: ['docs/evidence/p03-r03/item-review.json'],
    fixtures: ['docs/evidence/p03-r03/independent-key.json', 'tests/ci/product-correctness.test.mjs', 'tests/ci/product-logic-browser.mjs'],
  },
  'sequence-memory': {
    mode: 'memory', flag: '--memory', scoring: 'ordered-recall', report: 'recall-summary',
    rights: 'Original frozen sequences and exercise copy. Formal release approval remains pending.',
    evidence: ['docs/evidence/p03-r04/content.md'],
    fixtures: ['docs/evidence/p03-r04/independent-position-and-lifecycle.json', 'tests/ci/product-memory.test.mjs', 'tests/ci/product-memory-browser.mjs'],
  },
  'career-interests': {
    mode: 'scale', flag: '--career', scoring: 'scale-1-5', report: 'dimensions',
    rights: 'Original Chinese activity prompts use RIASEC as a framework. O*NET items, translations and occupation mappings were excluded.',
    evidence: ['docs/evidence/p03-r05/content.md', 'docs/evidence/p03-r05/ONET-preflight.md'],
    fixtures: ['docs/evidence/p03-r05/independent-language-verified.json', 'tests/ci/product-interest.test.mjs', 'tests/ci/product-interest-browser.mjs'],
  },
  'pair-planning': {
    mode: 'pair-plan', flag: '--pair-plan', scoring: 'unscored', report: 'shared-prompt',
    versionKeys: ['content', 'selection', 'report'],
    rights: 'Original prompts and shared suggestions for the same-device candidate.',
    evidence: ['docs/evidence/p03-r06/content.md'],
    fixtures: ['docs/evidence/p03-r06/independent-pair-plan.json', 'tests/ci/product-pair-plan.test.mjs', 'tests/ci/product-pair-plan-browser.mjs'],
  },
  'decision-checklist': {
    mode: 'checklist', flag: '--decision-checklist', scoring: 'unscored', report: 'selected-checklist',
    versionKeys: ['content', 'interaction', 'report'],
    rights: 'Original borrowing-table scenario, checks, stop conditions and static alternative. Release approval pending.',
    evidence: ['docs/evidence/p03-r07/checklist/content.md'],
    fixtures: ['docs/evidence/p03-r07/checklist/decision-browser.jsonl', 'tests/ci/product-decision-checklist-browser.mjs'],
  },
};

function isId(value) {
  return typeof value === 'string' && value.length > 0 && value === value.trim();
}

function uniqueIds(ids, label) {
  assert.ok(ids.length && [...ids].every(isId), label + ' has missing or invalid IDs');
  assert.equal(new Set(ids).size, ids.length, label + ' has duplicate IDs');
  return ids;
}

function versionsOf(bank, keys) {
  assert.ok(keys.every(key => isId(bank.versions?.[key])), bank.id + ' has missing versions');
  return Object.fromEntries(keys.map(key => [key, bank.versions[key]]));
}

function questionsOf(bank) {
  const questions = bank.questions;
  assert.ok(Array.isArray(questions), bank.id + ' has no questions');
  uniqueIds(questions.map(question => question?.id), bank.id + ' questions');
  const items = questions.map(question => {
    assert.ok(Array.isArray(question.options), question.id + ' has no options');
    return { id: question.id, optionIds: uniqueIds(question.options.map(option => option?.id), question.id + ' options') };
  });
  uniqueIds(items.flatMap(item => item.optionIds), bank.id + ' scoped options');
  return { strategy: 'stable-question-and-option', items };
}

function researchKeys(bank) {
  switch (bank.mode) {
    case 'memory': {
      const tokenIds = uniqueIds(bank.tokens.map(token => token.id), bank.id + ' tokens');
      uniqueIds(bank.rounds.map(round => round.id), bank.id + ' rounds');
      assert.equal(bank.repeatPolicy, 'allow');
      const rounds = bank.rounds.map(round => {
        assert.ok(Array.isArray(round.sequence) && round.sequence.length && [...round.sequence].every(token => tokenIds.includes(token)),
          round.id + ' has invalid tokens');
        return { id: round.id, positions: round.sequence.length };
      });
      return { strategy: 'ordered-round-and-token', tokenIds, rounds, repeatPolicy: bank.repeatPolicy };
    }
    case 'checklist':
      assert.ok(bank.options.every(option => !Object.hasOwn(option, 'scores') && option.check && option.stop), bank.id + ' has invalid checklist choices');
      return { strategy: 'single-unscored-choice', optionIds: uniqueIds(bank.options.map(option => option.id), bank.id + ' choices') };
    default: {
      const keys = questionsOf(bank);
      if (bank.mode === 'scale') {
        const dimensions = uniqueIds(bank.dimensions.map(dimension => dimension.id), bank.id + ' dimensions');
        for (const question of bank.questions) {
          assert.ok(dimensions.includes(question.dimension) && ['positive', 'reverse'].includes(question.direction), question.id + ' has an invalid scale key');
          assert.deepEqual(question.options.map(option => option.value).toSorted((a, b) => a - b), [1, 2, 3, 4, 5]);
          assert.ok(question.options.every(option => option.id === question.id + '-' + option.value));
        }
        for (const dimension of bank.dimensions) {
          assert.equal(bank.questions.filter(question => question.dimension === dimension.id).length, dimension.itemCount);
        }
      } else if (bank.mode === 'correctness') {
        for (const item of keys.items) {
          const question = bank.questions.find(entry => entry.id === item.id);
          assert.ok(item.optionIds.includes(question.correctOptionId), item.id + ' has an invalid correct option');
        }
      } else if (bank.mode === 'pair-plan') {
        const options = bank.questions.flatMap(question => question.options);
        const promptIds = options.filter(option => option.sharedPrompt !== null).map(option => option.sharedPrompt?.id);
        return { ...keys, strategy: 'separate-seat-questions',
          promptIds: uniqueIds([bank.neutralPrompt?.id, ...promptIds], bank.id + ' public prompts') };
      }
      return keys;
    }
  }
}

function describeLegacy(bank) {
  assert.ok(Array.isArray(bank.questions) && bank.questions.length, bank.id + ' has no questions');
  assert.ok(bank.versions === undefined, bank.id + ' now declares versions');
  assert.ok(bank.questions.every(question => !Object.hasOwn(question, 'id') &&
    question.options.length && question.options.every(option => !Object.hasOwn(option, 'id'))), bank.id + ' has changed from positional answers');
  checkWeighted(bank);
  return {
    scope: 'legacy', id: bank.id, type: 'weighted', scoring: 'weighted', report: 'legacy-result',
    keys: { strategy: 'question-and-option-index', optionCounts: bank.questions.map(question => question.options.length) },
    versions: null, storage: { draft: 'none', history: 'legacy-guest-or-account-summary' },
    rights: { status: 'review-required', evidence: ['docs/CONTENT.md', 'docs/ISSUES.md'] },
    release: { status: 'existing-legacy' },
    fixtures: ['tests/ci/quiz.test.mjs', 'tests/ci/browser.mjs'],
  };
}

function checkWeighted(bank) {
  assert.ok(bank.results && Object.keys(bank.results).length, bank.id + ' has no weighted results');
  assert.ok(bank.questions.every(question => Array.isArray(question.options) && question.options.length &&
    question.options.every(option => option?.scores && typeof option.scores === 'object' && !Array.isArray(option.scores))),
    bank.id + ' has missing option weights');
}

function describeCatalog(bank) {
  checkWeighted(bank);
  assert.ok(isId(bank.reportKind), bank.id + ' has no report kind');
  return {
    scope: 'catalog', id: bank.id, type: 'weighted', scoring: 'weighted', report: bank.reportKind,
    keys: questionsOf(bank), versions: versionsOf(bank, scoredVersions),
    storage: { draft: 'optional-local-24-hours', history: 'explicit-local-summary' },
    rights: { status: 'candidate-only', evidence: ['docs/CONTENT.md', 'docs/evidence/p03-r01/assets.json'] },
    release: { status: 'local-catalog-candidate', route: '/candidate/tests/' + bank.id },
    fixtures: ['tests/ci/product-content.test.mjs', 'tests/ci/product-expansion.test.mjs', 'tests/ci/product-browser.mjs'],
  };
}

function describeResearch(bank) {
  const source = Object.hasOwn(researchEvidence, bank.id) ? researchEvidence[bank.id] : null;
  assert.ok(source && bank.mode === source.mode, bank.id + ' has no matching research evidence and mode');
  return {
    scope: 'research', id: bank.id, type: bank.mode, scoring: source.scoring, report: source.report,
    keys: researchKeys(bank), versions: versionsOf(bank, source.versionKeys ?? scoredVersions),
    storage: { draft: 'none', history: 'none', session: 'memory-only' },
    rights: { status: 'candidate-only', note: source.rights, evidence: [...source.evidence] },
    release: { status: 'opt-in-research', flag: source.flag, route: '/candidate/research/' + bank.id + '/', marker: bank.id + '-v1' },
    fixtures: [...source.fixtures],
  };
}

/** Inspect checked-in content. The generated facts have no effect on runtime or release. */
export function inspectContentContracts({
  legacy = allTests, catalog = listCandidateTests(), research = researchBanks,
} = {}) {
  for (const [scope, banks] of Object.entries({ legacy, catalog, research })) {
    uniqueIds(banks.map(bank => bank?.id), scope + ' test IDs');
  }
  const entries = [
    ...legacy.map(describeLegacy), ...catalog.map(describeCatalog), ...research.map(describeResearch),
  ].map(entry => ({ key: entry.scope + '/' + entry.id, ...entry }));
  const files = new Set(entries.flatMap(entry => [...entry.rights.evidence, ...entry.fixtures]));
  for (const file of files) {
    assert.ok(statSync(new URL(file, root), { throwIfNoEntry: false })?.isFile(), file + ' is missing');
  }
  return { entries };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(inspectContentContracts(), null, 2));
}
