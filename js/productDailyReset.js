import { candidateWordmark } from './productBrand.js';
import { dailyResetReflection as reflection } from './productDailyResetContent.js';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&#34;', "'": '&#39;' };
const text = value => value.replace(/[&<>"']/g, character => entities[character]);

function plan(choice, showTitle) {
  return `<article class="daily-reset-plan" data-reset-plan="${text(choice.id)}">
    ${showTitle ? `<h2>${text(choice.title)}</h2>` : ''}
    <dl>
      <div><dt>先做什么</dt><dd data-reset-detail="start">${text(choice.start)}</dd></div>
      <div><dt>想继续时</dt><dd data-reset-detail="next">${text(choice.next)}</dd></div>
      <div><dt>什么时候停</dt><dd data-reset-detail="stop">${text(choice.stop)}</dd></div>
    </dl>
  </article>`;
}

export function mountDailyReset({ internalCatalog = false } = {}) {
  const root=document.createElement('main');
  root.dataset.dailyReset='';
  document.title=reflection.name+' · MindQuiz 心测';
  document.body.classList.add('mq-product');
  document.body.replaceChildren(root);

  function render(kind='intro', choice=null, focus=true) {
    root.dataset.dailyResetPhase=kind;
    const heading=choice?.title ?? (kind==='intro' ? reflection.name : '两种做法都可以试一小步');
    const body=kind==='intro' ? `
      <p class="mq-lead" data-reset-scenario>${text(reflection.scenario)}</p>
      <p>${text(reflection.introduction)}</p>
      <div class="mq-actions daily-reset-actions">
        ${reflection.choices.map(item=>`<button type="button" class="mq-button" data-reset-action="choose"
          data-reset-choice="${text(item.id)}">${text(item.title)}</button>`).join('')}
        <button type="button" class="mq-button" data-reset-action="compare">一起看两种做法</button>
      </div>` : `
      <div class="daily-reset-plans">${choice ? plan(choice,false) : reflection.choices.map(item=>plan(item,true)).join('')}</div>
      <div class="mq-actions"><button type="button" class="mq-button" data-reset-action="clear">回到情境</button></div>`;
    root.innerHTML=`<header class="mq-stage-bar"><div class="mq-shell mq-sitebar">
      <span class="mq-brand">${candidateWordmark()}</span>
      ${internalCatalog ? '<a class="mq-button" href="/candidate/">返回测试目录</a>' : ''}
    </div></header>
      <div class="mq-shell mq-stage reset-sheet"><h1 data-reset-heading tabindex="-1">${text(heading)}</h1>${body}</div>`;
    if(focus&&!document.hidden) root.querySelector('[data-reset-heading]').focus();
  }

  root.addEventListener('click',event=>{
    const control=event.target.closest('button[data-reset-action]');
    if (!control || document.hidden) return;
    const { resetAction, resetChoice }=control.dataset;
    if(resetAction==='choose') {
      const choice=reflection.choices.find(item=>item.id===resetChoice);
      if(choice) render('one',choice);
    } else if(resetAction==='compare') render('compare');
    else if(resetAction==='clear') render();
  });
  root.addEventListener('keydown',event=>{
    if(event.repeat&&(event.key==='Enter'||event.key===' ')) event.preventDefault();
  });
  window.addEventListener('pagehide',()=>render('intro',null,false));
  window.addEventListener('pageshow',event=>{if(event.persisted) render();});
  render();
}
