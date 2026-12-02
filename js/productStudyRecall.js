import { candidateWordmark } from './productBrand.js';
import { studyRecallPractice as practice } from './productStudyRecallContent.js';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&#34;', "'": '&#39;' };
const text = value => value.replace(/[&<>"']/g, character => entities[character]);

function heading(value) {
  return `<h1 data-study-heading tabindex="-1">${text(value)}</h1>`;
}

function button(action, label, extra = '') {
  return `<button type="button" class="mq-button ${extra}" data-study-action="${action}">${text(label)}</button>`;
}

function lesson() {
  const { name, setup, answer, reason } = practice.lesson;
  return `<section class="study-lesson" data-study-lesson aria-labelledby="study-lesson-title">
    <h2 id="study-lesson-title">${text(name)}</h2>
    <p data-study-fact="setup">${text(setup)}</p>
    <p data-study-fact="answer">${text(answer)}</p>
    <p data-study-fact="reason">${text(reason)}</p>
  </section>`;
}

function study() {
  return `${heading(practice.name)}
    <p class="mq-lead">读一遍下面的说明。接下来可以先回想，或直接看对照。</p>
    ${lesson()}
    <div class="mq-actions">
      ${button('cover','收起说明，先回想','mq-primary')}
      ${button('review','直接看对照')}
    </div>
    <p class="study-place">可以在心里想，也可以用自己的纸笔。练习只在本页进行。</p>`;
}

function recall() {
  return `${heading('先试着回想')}
    <p class="mq-lead">试着用自己的话回想。卡住了也可以直接打开对照。</p>
    <ol class="study-prompts">
      ${practice.prompts.map(prompt=>`<li data-study-prompt="${text(prompt.id)}">${text(prompt.text)}</li>`).join('')}
    </ol>
    <div class="mq-actions">${button('review','打开对照','mq-primary')}</div>`;
}

function review() {
  return `${heading('对照结论、条件和原因')}
    ${lesson()}
    <section class="study-next"><h2>换一段也可以这样试</h2><p>${text(practice.transfer)}</p></section>
    <div class="mq-actions">
      ${button('check', '自愿核对两题', 'mq-primary')}
      ${button('restart', '从头再练一次')}
    </div>`;
}

function check() {
  return `${heading('核对刚才的说明')}
    <p class="mq-lead">每题选一项。提交后会显示本次答对的题数和原因。</p>
    <form method="post" data-study-check>
      ${practice.questions.map(question => `
        <fieldset>
          <legend>${text(question.prompt)}</legend>
          ${question.options.map(option => `
            <label class="study-check-option">
              <input type="radio" name="${text(question.id)}" value="${text(option.id)}" required>
              ${text(option.text)}
            </label>
          `).join('')}
        </fieldset>
      `).join('')}
      <p role="status" data-study-check-error></p>
      <div class="mq-actions">
        <button class="mq-button mq-primary" type="submit">查看核对</button>
        ${button('review', '回到说明')}
      </div>
    </form>`;
}

function results(checked) {
  const correctCount = checked.filter(row => row.selected.id === row.correct.id).length;
  return `${heading(`本次核对 ${correctCount}/${checked.length}`)}
    <ol class="study-result-list">
      ${checked.map(({ question, selected, correct }) => `
        <li data-study-result="${text(question.id)}">
          <h2>${text(question.prompt)}</h2>
          <p data-study-selected>你的选择：${text(selected.text)}</p>
          <p data-study-correct>正确答案：${text(correct.text)}</p>
          <p data-study-reason>${text(correct.reason)}</p>
          ${selected.id === correct.id ? '' : `<p data-study-selected-reason>${text(selected.reason)}</p>`}
        </li>`).join('')}
    </ol>
    <div class="mq-actions">
      ${button('review', '回到说明')}
      ${button('restart', '从头再练一次')}
    </div>`;
}

const views = { study, recall, review, check, results };

export function mountStudyRecall({ internalCatalog = false } = {}) {
  const root=document.createElement('main');
  root.dataset.studyRecall='';
  document.title=practice.name+' · MindQuiz 心测';
  document.body.classList.add('mq-product');
  document.body.replaceChildren(root);
  let coverPoint;

  function render(phase, checked, focus = true) {
    if (phase !== 'recall') coverPoint = undefined;
    root.dataset.studyPhase = phase;
    root.innerHTML=`<header class="mq-stage-bar"><div class="mq-shell mq-sitebar">
      <span class="mq-brand">${candidateWordmark()}</span>
      ${internalCatalog ? `<a class="mq-button" href="/candidate/#mq-practice-${text(practice.id)}">返回测试目录</a>` : ''}
    </div></header><div class="mq-shell mq-stage study-sheet">${views[phase](checked)}</div>`;
    if (focus && !document.hidden) root.querySelector('[data-study-heading]').focus();
  }

  root.addEventListener('click',event=>{
    const control=event.target.closest('button[data-study-action]');
    if (!control || document.hidden) return;
    const { studyAction }=control.dataset;
    const { detail, clientX, clientY } = event;
    if (studyAction === 'cover') {
      coverPoint = detail > 0 ? { x: clientX, y: clientY } : undefined;
      render('recall');
    } else if (studyAction === 'review') {
      // A repeated press at the cover position should not skip recall. Other
      // controls remain available to fast taps after a change of view.
      if (coverPoint && detail > 1 && Math.hypot(clientX - coverPoint.x, clientY - coverPoint.y) <= 6) return;
      render('review');
    } else if (studyAction === 'check') render('check');
    else if (studyAction === 'restart') render('study');
  });
  root.addEventListener('submit', event => {
    if (!event.target.matches('form[data-study-check]')) return;
    event.preventDefault();
    const submitted = new FormData(event.target);
    const checked = practice.questions.map(question => ({
      question,
      selected: question.options.find(option => option.id === submitted.get(question.id)),
      correct: question.options.find(option => option.id === question.correctOptionId),
    }));
    if (checked.some(row => !row.selected || !row.correct)) {
      event.target.querySelector('[data-study-check-error]').textContent = '请为两题各选一项，再查看核对。';
      return;
    }
    render('results', checked);
  });
  root.addEventListener('keydown',event=>{
    if (event.repeat && (event.key==='Enter' || event.key===' ')) event.preventDefault();
  });
  window.addEventListener('pagehide', () => render('study', undefined, false));
  window.addEventListener('pageshow', event => { if (event.persisted) render('study'); });
  render('study');
}
