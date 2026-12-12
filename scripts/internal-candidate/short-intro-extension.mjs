import assert from 'node:assert/strict';

const view = 'js/productView.js';
const introStart = 'export function renderCandidateIntro(';
const introEnd = '  artworkFallback(container);\n}\n\nexport function renderCandidateQuestion';

const responsiveIntro = `const shortIntroViewport = window.matchMedia('(max-width: 390px) and (max-height: 680px)');

function positionCandidateIntroAction(container) {
  const details = container?.querySelector('.mq-intro-main > .mq-intro-copy');
  if (!details || details.parentElement.querySelector('[data-action="resume-test"], [data-report-return]')) return;
  const actions = container.querySelector('.mq-intro-main > .mq-actions');
  const privacy = container.querySelector('.mq-intro-main > .mq-save-hint');
  const focused = document.activeElement;
  if (shortIntroViewport.matches) details.before(actions, privacy);
  else actions.before(details);
  if (actions.contains(focused)) focused.focus({ preventScroll: true });
}

shortIntroViewport.addEventListener('change', () => {
  positionCandidateIntroAction(document.getElementById('modal-content'));
});

`;

export const shortIntroExtension = {
  catalogIds: [],
  routes: {},
  sourceFiles: [],
  adaptFiles(files) {
    const source = files.get(view).toString('utf8');
    assert.equal(source.split(introStart).length, 2, 'Unexpected candidate intro function.');
    assert.equal(source.split(introEnd).length, 2, 'Unexpected candidate intro layout source.');
    const result = source.replace(introStart, () => responsiveIntro + introStart)
      .replace(introEnd, () => '  if (shortIntroViewport.matches) positionCandidateIntroAction(container);\n' + introEnd);
    files.set(view, Buffer.from(result));
  },
};
