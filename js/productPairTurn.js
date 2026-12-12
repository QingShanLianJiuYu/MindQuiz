import { candidateWordmark } from './productBrand.js';
import cards from './pairPrompts.js';

const topics = new Map([
  ['spirit-animal', ['林间迷路', '如果两个人想走不同的路，你们会怎么商量？']],
  ['communication-style', ['群里求助', '换成你来求助，最想先听见哪句话？']],
  ['happiness-source', ['满足的一刻', '说说那一刻，哪个小细节你还记得？']],
  ['ei-person', ['散场之后', '下次散场，我可以怎么陪你？']],
  ['meeting-role', ['旧书交换', '如果只剩十分钟，你会把哪件事交给我？']],
]);

// A single round. Only the reveal screen renders both choices. No route or
// persisted identifiers, and the hidden turn is removed from the DOM entirely.
export function mountPairTurn() {
  const main = document.querySelector('main');
  main.classList.add('pair');
  let card;
  let first;
  let guess;
  let choice;
  const button = (action, label) => `<button type="button" class="mq-button mq-primary" data-action="${action}">${label}</button>`;

  function draw(phase, focus = true) {
    choice = undefined;
    main.dataset.phase = phase;
    main.dataset.topic = card?.id ?? '';
    const start = phase === 'choose';
    main.innerHTML = `<div class="pair-top">
      <span class="mq-brand">${candidateWordmark()}</span>
      ${start ? '<span>双人同屏 · 内部体验</span>' : '<button type="button" class="mq-link" data-action="reset">清空退出</button>'}
    </div><div class="pair-content"></div>`;
    const body = main.lastElementChild;
    const heading = (title, lead) => `<h1 tabindex="-1" aria-describedby="pair-description">${title}</h1><p class="pair-lead" id="pair-description">${lead}</p>`;
    if (start) {
      body.innerHTML = heading('你猜我会怎么选？', '挑个场景。你先答，朋友再猜，最后一起看。') +
        `<div class="pair-shelf">${cards.map((item, i) =>
          `<button type="button" data-card="${i}" data-topic="${item.id}">
            <img src="${item.cover}" alt=""><span>${topics.get(item.id)[0]}</span>
            <b aria-hidden="true">↗</b></button>`).join('')}</div>
        <p class="pair-foot">每轮一题，揭晓时两人都能看到选择。随时清空，刷新也会清除。</p>`;
    } else {
      const [name, follow] = topics.get(card.id);
      body.innerHTML = `<aside class="pair-scene"><img src="${card.cover}" alt=""><span>${name}</span></aside><section></section>`;
      const panel = body.lastElementChild;
      if (phase === 'answer' || phase === 'guess') {
        const answering = phase === 'answer';
        panel.innerHTML = `<p class="pair-turn" id="pair-description">${answering ? '第一位 · 选你的答案' : '第二位 · 猜朋友选了什么'}</p>
          <h1 tabindex="-1" aria-describedby="pair-description"></h1><div class="pair-options" role="group" aria-label="选一项"></div>
          <div class="pair-actions">${button('confirm', answering ? '藏好答案，准备换手' : '猜好了，准备揭晓')}</div>`;
        panel.querySelector('h1').textContent = card.question;
        panel.querySelector('[data-action="confirm"]').disabled = true;
        const options = panel.querySelector('.pair-options');
        card.options.forEach((label, index) => {
          const option = document.createElement('button');
          option.type = 'button';
          option.dataset.option = String(index);
          option.setAttribute('aria-pressed', 'false');
          option.textContent = label;
          options.append(option);
        });
      } else if (phase === 'pass') {
        panel.innerHTML = heading('把屏幕递给朋友', '答案已藏好。接过屏幕的人，猜猜朋友刚才选了哪一项。') +
          button('take', '我来猜');
      } else if (phase === 'ready') {
        panel.innerHTML = heading('两个人都在吗？', '把屏幕放在中间。下一步会同时显示答案和猜测。') +
          button('reveal', '一起揭晓');
      } else {
        panel.innerHTML = heading(first === guess ? '猜中了！' : '原来你选了这个！', '') +
          `<dl class="pair-results"><div><dt>第一位的选择</dt><dd data-picked></dd></div>
          <div><dt>第二位的猜测</dt><dd data-guessed></dd></div></dl>
          <p class="pair-follow">${follow}</p>${button('reset', '清空，再挑一题')}`;
        panel.querySelector('.pair-lead').textContent = card.question;
        panel.querySelector('[data-picked]').textContent = card.options[first];
        panel.querySelector('[data-guessed]').textContent = card.options[guess];
      }
    }
    if (focus) {
      body.querySelector('h1').focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  function reset(focus = true) {
    card = first = guess = undefined;
    draw('choose', focus);
  }
  main.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target || target.disabled || !main.contains(target)) return;
    const { action, option, card: index } = target.dataset;
    const phase = main.dataset.phase;
    if (action === 'reset') return reset();
    if (index !== undefined && phase === 'choose') {
      card = cards[Number(index)];
      draw('answer');
    } else if (option !== undefined && (phase === 'answer' || phase === 'guess')) {
      choice = Number(option);
      for (const item of main.querySelectorAll('[data-option]')) item.setAttribute('aria-pressed', String(item === target));
      main.querySelector('[data-action="confirm"]').disabled = false;
    } else if (action === 'confirm' && choice !== undefined) {
      if (phase === 'answer') {
        first = choice;
        draw('pass');
      } else if (phase === 'guess') {
        guess = choice;
        draw('ready');
      }
    } else if (phase === 'pass' && action === 'take') draw('guess');
    else if (phase === 'ready' && action === 'reveal') draw('reveal');
  });
  window.addEventListener('pagehide', () => reset(false));
  reset(false);
}
