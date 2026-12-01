import { installCandidateBrand } from './productBrand.js';
import { decisionChecklist } from './productDecisionChecklistContent.js';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&#34;', "'": '&#39;' };

function text(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
}

function heading(value) {
  return `<h1 data-decision-heading tabindex="-1">${text(value)}</h1>`;
}

function chooseView({ name, scenario, staticAlternative, question, options }) {
  return `<p class="mq-category">${text(name)}</p>${heading(scenario.title)}
    <p class="mq-lead">${text(scenario.text)}</p>
    <ul class="mq-decision-alternatives" aria-label="两种可以先试的摆法">
      ${scenario.alternatives.map(item => `<li>${text(item.text)}</li>`).join('')}
    </ul>
    <details class="mq-decision-static" data-decision-static>
      <summary>直接看通用清单</summary><div>
      <h2>${text(staticAlternative.title)}</h2>
      <ul>${staticAlternative.items.map(item => `<li>${text(item)}</li>`).join('')}</ul>
      <p>${text(staticAlternative.close)}</p></div>
    </details>
    <section class="mq-decision-guide" aria-labelledby="decision-uncertainty-title">
      <h2 id="decision-uncertainty-title">${text(question)}</h2>
      <div class="mq-decision-choices">${options.map(option => `<button type="button" class="mq-button" data-action="decision-select" data-decision-option="${text(option.id)}">${text(option.text)}</button>`).join('')}</div>
    </section>
    <p class="mq-decision-small">只在本页使用这次选择。离开或清除后可以重新选。</p>`;
}

function checklistView(choice) {
  return `<p class="mq-category">先核对这一件</p>${heading(choice.text)}
    <div class="mq-decision-notes">
      <section><h2>为什么先查这个</h2><p>${text(choice.why)}</p></section>
      <section><h2>可以试的一小步</h2><p data-decision-check>${text(choice.check)}</p></section>
      <section><h2>什么情况先停下</h2><p data-decision-stop>${text(choice.stop)}</p></section>
    </div>
    <div class="mq-actions"><button type="button" class="mq-button" data-action="decision-clear">清除并重选</button></div>`;
}

export function mountDecisionChecklist({ stageBar }) {
  const root = document.createElement('main');
  root.setAttribute('data-decision-checklist', '');
  document.title = `${decisionChecklist.name} · MindQuiz 心测`;
  document.body.classList.add('mq-product');
  document.body.replaceChildren(root);
  installCandidateBrand(document);

  let selected = null;
  let lastPointer;

  function render(focus = true) {
    root.dataset.decisionStage = selected ? 'checklist' : 'choose';
    const content = selected ? checklistView(selected) : chooseView(decisionChecklist);
    root.innerHTML = `${stageBar('decision-home', '返回测试目录')}<div class="mq-shell mq-stage mq-decision-stage">${content}</div>`;
    if (focus && !document.hidden) root.querySelector('[data-decision-heading]').focus();
  }

  function reset(focus = true) {
    selected = null;
    lastPointer = undefined;
    render(focus);
  }

  root.addEventListener('click', event => {
    const target = event.target.closest('button[data-action^="decision-"]');
    if (!target || document.hidden) return;
    const phase = root.dataset.decisionStage;
    const { clientX: x, clientY: y, detail } = event;
    if (detail > 1 && lastPointer && lastPointer.phase !== phase &&
        Math.hypot(x - lastPointer.x, y - lastPointer.y) <= 6) return;
    lastPointer = detail > 0 ? { x, y, phase } : undefined;

    if (target.dataset.action === 'decision-home') {
      reset(false);
      location.assign('/candidate/');
    } else if (target.dataset.action === 'decision-select' && !selected) {
      const choice = decisionChecklist.options.find(option => option.id === target.dataset.decisionOption);
      if (!choice) return;
      selected = choice;
      render();
    } else if (target.dataset.action === 'decision-clear' && selected) {
      selected = null;
      render();
    }
  });
  root.addEventListener('keydown', event => {
    if (event.repeat && [' ', 'Enter'].includes(event.key)) event.preventDefault();
  });
  window.addEventListener('pagehide', () => reset(false));
  window.addEventListener('pageshow', event => { if (event.persisted) reset(); });
  reset();
}
