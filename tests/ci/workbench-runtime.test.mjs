import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { parseModule } from '../../scripts/candidate-build/policy.mjs';
import { projectContent, projectView } from '../../scripts/content-workbench/project-view.mjs';
import { runtimeFiles } from '../../scripts/content-workbench/site.mjs';

const read = path => readFile(new URL('../../' + path, import.meta.url));

test('D preserves the product engine, attempt lifecycle and report builder verbatim', async () => {
  const files = await runtimeFiles(['happiness-source', 'ei-person']);
  for (const path of ['js/tests.js', 'js/quizAttemptLifecycle.js', 'js/quizModal.js', 'js/productReportPresentation.js']) {
    assert.deepEqual(files.get(path), await read(path));
  }
  const source = (await read('js/productContent.js')).toString();
  const fn = parseModule(source).body.find(node => node.declaration?.id?.name === 'buildCandidateReport');
  const content = files.get('js/productContent.js').toString();
  assert.ok(content.startsWith(source.slice(fn.start, fn.end)));
  assert.doesNotMatch(content, /candidateTests|defineCandidate|createSocialRecovery|createTeamContribution/);
  assert.doesNotMatch(files.get('js/productView.js').toString(), /candidate-(?:save|share)|renderCandidateHistory/);
  // The standalone view has no question bank or memory citation helper.
  assert.doesNotMatch(files.get('js/productView.js').toString(), /recallSource|data-recall-source/);
  assert.deepEqual([...files.keys()].filter(path => path.endsWith('.webp')).sort(),
    ['assets/p02-r02/everyday.webp', 'assets/p03-r01/social-recovery.webp']);
  for (const [path, bytes] of files) {
    assert.doesNotMatch(path, /editor|productHistory|productStorage|productShare|productRoutes|candidate-entry|auth|api|paywall/);
    if (!path.endsWith('.js')) continue;
    for (const node of parseModule(bytes.toString()).body) {
      if (node.type !== 'ImportDeclaration') continue;
      assert.match(node.source.value, /^\.{1,2}\//u);
      const dependency = new URL(node.source.value, 'https://example.invalid/' + path).pathname.slice(1);
      assert.ok(files.has(dependency), path + ' is missing ' + dependency);
    }
  }
});

test('D rejects projection drift and an unregistered illustration', async () => {
  const view = (await read('js/productView.js')).toString();
  assert.throws(() => projectContent('export function other() {}'), /buildCandidateReport/);
  assert.throws(() => projectView(view.replace('candidateCharacterArt(winner.key)', 'null')), /Unexpected product view/);
  assert.throws(() => projectView(view.replace('class="mq-report-tools"', 'class="tools"')), /Unexpected report tools/);
  assert.throws(() => projectView(view.replace('recallSource(test, winner) :', 'unexpectedCue() :')), /Unexpected product view/);
  await assert.rejects(runtimeFiles(['../assets/p02-r02/everyday.webp']), assert.AssertionError);
});
