const root = document.querySelector('[data-experiment][data-filter]');
if (root) {
  const group=root.querySelector('.mq-decision-choices');
  const buttons=[...group.querySelectorAll('[data-choice]')];
  const cases=[...root.querySelectorAll('[data-case]')];
  const status=root.querySelector('[role="status"]');
  let selected;

  function select(id) {
    if (id===selected) return;
    selected=id;
    for (const item of cases) item.hidden=item.dataset.case!==id;
    for (const button of buttons) {
      const active=button.dataset.choice===id;
      button.setAttribute('aria-pressed',String(active));
      if (active) status.textContent=`已显示${button.textContent}的核对建议。`;
    }
    if (!id) status.textContent='';
  }

  select(null);
  group.hidden=false;
  root.setAttribute('data-active','');
  for (const button of buttons) button.addEventListener('click',()=>select(button.dataset.choice));
  window.addEventListener('pagehide',()=>select(null));
  window.addEventListener('pageshow',event=>{if(event.persisted)select(null);});
}
