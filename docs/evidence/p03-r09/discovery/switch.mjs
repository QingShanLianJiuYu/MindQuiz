const root = document.querySelector('[data-writing][data-interactive]');
if (root) {
  const controls = root.querySelector('.writing-controls');
  const buttons = [...controls.querySelectorAll('[data-select-perspective]')];
  const prompts = [...root.querySelectorAll('[data-perspective]')];
  const status = root.querySelector('[data-writing-status]');
  const defaultPerspective = buttons[0].dataset.selectPerspective;
  let current;

  function show(id, announce = false) {
    if (id === current) return;
    current = id;
    for (const prompt of prompts) prompt.hidden = prompt.dataset.perspective !== id;
    for (const button of buttons) {
      const selected = button.dataset.selectPerspective === id;
      button.setAttribute('aria-pressed', String(selected));
      if (selected && announce) status.textContent = `已显示${button.textContent}视角。`;
    }
  }

  function reset() {
    status.textContent = '';
    show(defaultPerspective);
  }

  reset();
  root.setAttribute('data-enhanced','');
  controls.hidden = false;
  for (const button of buttons) {
    button.addEventListener('click', () => show(button.dataset.selectPerspective, true));
  }
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', event => { if (event.persisted) reset(); });
}
