import assert from 'node:assert/strict';

const firstRoute = '/candidate/research/logic-challenge/';
const secondRoute = '/candidate/research/logic-challenge-set-2/';
const firstDocument = 'candidate/research/logic-challenge/index.html';
const secondDocument = 'candidate/research/logic-challenge-set-2/index.html';

function replaceOnce(source, previous, next) {
  assert.equal(source.split(previous).length, 2, 'Unexpected logic set composition marker.');
  return source.replace(previous, () => next);
}

function extendBoot(source) {
  const select = "  if (!internalPractice) return '';";
  const mount = "    mountInternalLogic({ returnToCatalog: () => returnFromPractice('logic-challenge', true) });";
  source = replaceOnce(source, select, `  if (internalPractice === 'logic-2' && path === '${secondRoute.slice(0, -1)}') return 'logic-2';\n${select}`);
  source = replaceOnce(source, "  if (practice === 'logic') {", "  if (practice === 'logic' || practice === 'logic-2') {");
  return replaceOnce(source, mount, `    const isSecondSet = practice === 'logic-2';
    const test = isSecondSet ? (await import('./productLogicSecondSet.js')).secondLogicTest : undefined;
    const setChoice = isSecondSet
      ? { label: '第二套 · 8 道新题', href: '${firstRoute}', otherLabel: '回到第一套（16 道原题）' }
      : { label: '第一套 · 16 道原题', href: '${secondRoute}', otherLabel: '挑战第二套（8 道新题）' };
    mountInternalLogic({ test, setChoice, returnToCatalog: () => returnFromPractice('logic-challenge', true) });`);
}

function extendEntry(source) {
  source = replaceOnce(source, "import { logicTest } from './productLogic.js';",
    "import { logicTest as defaultLogicTest } from './productLogic.js';");
  source = replaceOnce(source,
    "export function mountInternalLogic({ returnToCatalog = () => location.replace('/candidate/') } = {}) {",
    `export function mountInternalLogic({
  test: logicTest = defaultLogicTest, setChoice, returnToCatalog = () => location.replace('/candidate/'),
} = {}) {`);
  source = replaceOnce(source, '  function intro() {', `  function addSetChoice(action) {
    const label = content.querySelector('.mq-category');
    label.dataset.logicSet = '';
    label.textContent = setChoice.label;
    const link = document.createElement('a');
    link.className = 'mq-button';
    link.dataset.logicSetLink = '';
    link.href = setChoice.href;
    link.textContent = setChoice.otherLabel;
    content.querySelector(action).parentElement.append(link);
  }
  function intro() {`);
  const intro = '    renderLogicIntro(logicTest, content, { stageBar });';
  source = replaceOnce(source, intro, `${intro}
    if (setChoice) addSetChoice('[data-action="start-test"]');`);
  const report = '    renderLogicReport(logicTest, report, content, { stageBar });';
  return replaceOnce(source, report, `${report}
    if (setChoice) addSetChoice('[data-logic-review-start]');`);
}

export const logicSetsExtension = {
  catalogIds: [],
  routes: { [secondRoute]: secondDocument },
  sourceFiles: ['js/productLogicSecondSet.js'],
  adaptFiles(files) {
    const modify = (path, render) => files.set(path, Buffer.from(render(files.get(path).toString('utf8'))));
    modify('js/candidate-boot.js', extendBoot);
    modify('js/internal-logic-entry.js', extendEntry);
    files.set(secondDocument, Buffer.from(replaceOnce(files.get(firstDocument).toString('utf8'),
      'data-internal-practice="logic"', 'data-internal-practice="logic-2"')));
  },
};
