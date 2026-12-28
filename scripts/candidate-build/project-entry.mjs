import assert from 'node:assert/strict';

// Reuse the guarded candidate handlers and their shared modules. The named selectors and
// exactly-once edits are deliberate scope boundaries, so source drift fails before emission.
export function projectCandidateEntry(js, parseModule) {
  const program = parseModule(js);
  const nodeText = node => js.slice(node.start, node.end);
  function take(items, verify, label) {
    const found = items.filter(verify);
    assert.equal(found.length, 1, `Expected one candidate projection source node: ${label}`);
    return found[0];
  }
  function fn(name) {
    return take(program.body, node => node.type === 'FunctionDeclaration' && node.id.name === name, name);
  }
  function replace(text, pattern, replacement = '') {
    const flags = typeof pattern === 'string' ? '' : pattern.flags;
    const re = typeof pattern === 'string'
      ? new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')
      : new RegExp(pattern.source, flags + 'g');
    assert.equal([...text.matchAll(re)].length, 1, `Unexpected candidate projection source shape at ${String(pattern)}`);
    return text.replace(pattern, replacement);
  }
  const transformed = (name, edits = []) => edits.reduce((state, edit) => replace(state, ...edit), nodeText(fn(name)));
  function onlyBranch(name) {
    const hit = take(fn(name).body.body, node => node.type === 'IfStatement' && nodeText(node.test) === 'product', name);
    return nodeText(fn(name)).slice(0, fn(name).body.start - fn(name).start) + nodeText(hit.consequent);
  }
  const generated = [
    "import { TestEngine } from './tests.js';",
    ...['quizModal', 'quizAttemptLifecycle'].map(name => nodeText(take(program.body, node =>
      node.type === 'ImportDeclaration' && node.source.value === './' + name + '.js', name + ' shared import'))),
    "import * as content from './productContent.js';",
    "import * as view from './productView.js';",
    "import { createCandidateShareActions } from './productShareActions.js';",
    "import * as storage from './productStorage.js';",
    "import { createCandidateRoutes } from './productRoutes.js';",
    "import { createCandidateReportPresentation } from './productReportPresentation.js';",
    "import { mountCandidateHistory } from './productHistory.js';",
    ...['engine', 'attemptLifecycle', 'reviewedDrafts', 'candidateIntroPath', 'currentTestData',
      'testCardsGrid', 'testModal', 'modalOverlay', 'modalContent', 'quizModal', 'historyContainer']
      .map(name => nodeText(take(program.body, node => node.type === 'VariableDeclaration' &&
        node.declarations.length === 1 && node.declarations[0].id.name === name, name))),
    nodeText(take(program.body, node => node.type === 'VariableDeclaration' &&
      nodeText(node) === 'const { open: openModal, focusHeading: focusModalHeading } = quizModal;', 'shared modal method bindings')),
    'const candidateHistory = mountCandidateHistory(historyContainer, openCandidateHistoryRecord, attemptLifecycle, modalContent, openTestIntro);',
    'const reportPresentation = createCandidateReportPresentation(modalContent, focusModalHeading, candidateHistory.revealLookup);',
    'const product = { content, view, storage, reportPresentation, routes: createCandidateRoutes(candidateIntroPath),\n' +
      '  handleShareAction: createCandidateShareActions(modalContent, {\n' +
      '    isCurrentAttempt, focusHeading: focusModalHeading, renderReport: reportPresentation.show,\n' +
      '  }),\n' +
      '  refreshHistory: candidateHistory.refresh };',
    'function refreshCards() { product.view.renderCandidateCatalog(product.content.listCandidateTests(), testCardsGrid); }',
    'function findTestById(testId) { return product.content.getCandidateTest(testId); }',
    ...['cancelAttempt', 'forceCloseModal'].map(name => transformed(name)),
    transformed('closeModal', [
      ["  const clearingResearch = isResearchTest(currentTestData);\n"],
      [/    if \(clearingResearch\) \{[\s\S]*?    \}\n/],
      ['    resetCombo();\n'],
      ['  if (product && returnToCatalog && product.routes.returnToCatalog() && clearingResearch) refreshHistory();',
        '  if (returnToCatalog) product.routes.returnToCatalog();'],
    ]),
    transformed('draftExitNotice'),
    transformed('showConfirmDialog', [[
      "isResearchTest(currentTestData) ? { message: '退出会清除这次作答，下次需要重新开始。' } : draftExitNotice(attempt)",
      'draftExitNotice(attempt)',
    ]]),
    transformed('openTestIntro', [
      ['  if (candidateRequested && !product) return false;\n'],
      ['      authRevision: getAuthRevision(),\n'],
      [/  if \(product\) \{[\s\S]*?(?=      const \{ draft, notice, cleanup \})/],
      [/\n    \}\n  \} else \{\n    renderTestIntro\(test, modalContent\);\n  \}/],
    ]),
    transformed('startAnswering', [
      ['  const research = isResearchTest(currentTestData);\n'],
      ['    id: createOperationKey(),\n'],
      ['    authRevision: getAuthRevision(),\n'],
      ['!research && Boolean(draft)', 'Boolean(draft)'],
      ["  if (!product) playSound('success');\n"],
      ['product && !research && !draft', '!draft'],
      ['  if (product && !research && draft) {', '  if (draft) {'],
    ]),
    transformed('isCurrentAttempt', [['    getAuthRevision() === attempt.authRevision && !testModal', '    !testModal']]),
    transformed('showCurrentQuestion', [
      ['  if (product) {\n    const research = isResearchTest(attempt.test) ? product.research : null;\n', '  {\n'],
      ['showDraftControl: !research', 'showDraftControl: true'],
      ['      renderVisual: research?.renderVisual,\n'],
      [/\} else \{\n    renderQuestion[\s\S]*?(?=  focusModalHeading\(\);)/, '}\n'],
    ]),
    transformed('handleOptionSelect', [
      ['product && engine.getSelectedOption', 'engine.getSelectedOption'],
      ['  if (product) {', '  {'],
      [/    return;\n  \}\n  playSound\('click'\);[\s\S]*?(?=\n\}$)/, '  }'],
    ]),
    transformed('advanceQuestion', [
      ['    if (product) {', '    {'],
      ["    if (product) persistCandidateDraft(attempt);\n    else playSound('whoosh');", '    persistCandidateDraft(attempt);'],
    ]),
    transformed('goBack', [
      ['keepAnswer: Boolean(product)', 'keepAnswer: true'],
      ['if (product) persistCandidateDraft(attempt);', 'persistCandidateDraft(attempt);'],
    ]),
    transformed('showResult', [
      [/  const research = isResearchTest\(attempt.test\);\n  const result = [^\n]+/, '  const result = engine.calculateResult();'],
      [/  if \(research\) \{[\s\S]*?  \}\n\n/],
      ['  resetCombo();\n'],
      ['await finishResult(attempt, result);', 'publishCandidateReport(attempt, result);'],
    ]),
    ...['persistCandidateDraft', 'stopDraftSaving', 'showDraftNotice', 'setCandidateDraft', 'restartCandidate', 'publishCandidateReport',
      'handleCandidateCompleteAction'].map(name =>
        transformed(name, name === 'setCandidateDraft' ? [[' || isResearchTest(attempt.test)']] : [])),
    transformed('openCandidateHistoryRecord'),
    onlyBranch('refreshHistory'),
  ];
  function forEvent(id) {
    return take(program.body, node => node.type === 'IfStatement' && nodeText(node.test) === id, id);
  }
  generated.push(nodeText(forEvent('modalOverlay')));
  generated.push(replace(nodeText(forEvent('testCardsGrid')),
    /    \/\/ 处理空状态[\s\S]*?(?=    \/\/ 查找最近的卡片)/));
  const modalEvent = forEvent('modalContent');
  const modalHandler = modalEvent.consequent.body[0].expression.arguments[1].body;
  const modalSwitch = take(modalHandler.body, node => node.type === 'SwitchStatement', 'modal action switch');
  const allowedActions = ['close-modal', 'start-test', 'select-option', 'go-back', 'next-question',
    'candidate-draft', 'retry-draft-clear', 'resume-test', 'restart-test', 'retry-test', 'go-home', 'open-recommend'];
  const actionCases = allowedActions.map(action => take(modalSwitch.cases, item => item.test?.value === action, action));
  assert.ok(actionCases.every(item => item.consequent.at(-1)?.type === 'BreakStatement' ||
    item.consequent.length === 1 && item.consequent[0].type === 'BlockStatement' &&
    item.consequent[0].body.at(-1)?.type === 'BreakStatement'), 'Candidate modal actions cannot fall through.');
  let modalEvents = replace(nodeText(modalEvent), nodeText(modalSwitch),
    'switch (action) {\n' + actionCases.map(nodeText).join('\n') + '\n    }');
  for (const [pattern, replacement] of [
    [/    \/\/ The second tap[^\n]*\n[^\n]*\n/],
    ["if (product && action.startsWith('candidate-')", "if (action.startsWith('candidate-')"],
    [/        \/\/ A repeated touch[^\n]*\n[^\n]*\n/],
    [' && (allowsRepeatedClick || e.detail <= 1)'],
    ['if (product && e.detail <= 1)', 'if (e.detail <= 1)'],
    ['if (product) setCandidateDraft', 'setCandidateDraft'],
    ['if (!product || !currentTestData || isResearchTest(currentTestData)) break;', 'if (!currentTestData) break;'],
    ['if (product) restartCandidate(target);', 'restartCandidate(target);'],
  ]) modalEvents = replace(modalEvents, pattern, replacement);
  generated.push(modalEvents);
  generated.push(transformed('initKeyboardShortcuts', [
    ['.points-confirm-modal, .points-insufficient-modal, .paywall-modal, .confirm-dialog', '.confirm-dialog'],
    ["event.key === 'Tab' && (!dialog || dialog.classList.contains('confirm-dialog'))", "event.key === 'Tab'"],
    ['[data-act="cancel"], [data-confirm="cancel"]', '[data-confirm="cancel"]'],
    ['product ? attempt.test.questions[engine.currentIndex].options.length : 4',
      'attempt.test.questions[engine.currentIndex].options.length'],
  ]));
  generated.push(transformed('showMissingCandidateIntro'));
  generated.push(replace(replace(replace(onlyBranch('init'),
    'if (!researchPath) refreshHistory();', 'refreshHistory();'),
    '    const research = product.research;\n'),
    /      research: research && \{[\s\S]*?\n      \},\n/));
  generated.push('export { init as mountCandidate };');
  const entry = '// Generated from the checked-in candidate branch of js/main.js.\n' + generated.join('\n\n') + '\n';
  parseModule(entry);
  assert.doesNotMatch(entry, /\b(?:requestAnimationFrame|setTimeout|clearTimeout|closeModalTimer|modalReturnFocus|modalView|currentAttempt|questionView|questionRevision|advanceTimer|scheduleAdvance)\b|function (?:openModal|focusModalHeading)\b/);
  assert.match(entry, /quizModal\.close\(/);
  assert.match(entry, /renderReport: reportPresentation\.show/);
  assert.match(entry, /product\.reportPresentation\.jumpToWinner/);
  assert.doesNotMatch(entry, /renderCurrentCandidateReport|renderCandidateResult|data-result-heading/);
  assert.match(entry, /product\.handleShareAction\(action, target, attempt\)/);
  assert.doesNotMatch(entry, /renderCurrentCandidateShare|downloadCandidateCard|navigator\.clipboard|attempt\.downloading|case 'candidate-(?:share|download|copy-link)/);
  assert.match(entry, /mountCandidateHistory\(historyContainer, openCandidateHistoryRecord, attemptLifecycle, modalContent, openTestIntro\)/);
  assert.doesNotMatch(entry, /\bhistoryNotice\b|candidate-clear-history|data-action="candidate-history"|readCandidateHistory|clearCandidateHistory|renderCandidateHistory\(/);
  assert.doesNotMatch(entry, /\b(?:popstate|pagehide|pageshow|followRoute)\b|history\.(?:pushState|replaceState)/);
  for (const method of ['mount', 'pushIntro', 'returnToCatalog']) {
    assert.ok(entry.includes('product.routes.' + method + '('), method);
  }
  for (const method of ['start', 'isCurrent', 'cancel', 'invalidateAdvance']) {
    assert.ok(entry.includes('attemptLifecycle.' + method + '('), method);
  }
  return entry;
}
