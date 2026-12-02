/** Only consumes the current redacted view. The controller owns authorization and clearing. */
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&#34;', "'": '&#39;' };
const privacy = '个人选择仅在本页使用。切到后台、退出、刷新或重新开始会清除这次内容。';
const seats = { first: '第一位', second: '第二位' };

function text(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
}

function title(value) {
  return `<h1 data-pair-heading tabindex="-1">${text(value)}</h1>`;
}

function button(action, label, { primary = false, optionId, disabled = false } = {}) {
  return `<button type="button" class="mq-button${primary ? ' mq-primary' : ''}" data-action="pair-${action}"${optionId === undefined ? '' : ` data-option-id="${text(optionId)}"`}${disabled ? ' disabled' : ''}>${text(label)}</button>`;
}

function scenario(definition) {
  return `<section class="mq-pair-scenario" aria-labelledby="mq-pair-scenario-title">
    <h2 id="mq-pair-scenario-title">${text(definition.scenario.name)}</h2>
    <p>${text(definition.scenario.text)}</p>
  </section>`;
}

function privateHeading(view, heading) {
  return `<p class="mq-category">${text(seats[view.seat])}</p>${title(heading)}`;
}

function showIntro(definition) {
  return `<p class="mq-category">同设备研究候选</p>${title(definition.name)}
    <p class="mq-lead">${text(definition.summary)}</p>
    ${scenario(definition)}
    <section aria-labelledby="mq-pair-how-title" class="mq-pair-explain">
      <h2 id="mq-pair-how-title">怎样轮流参与</h2>
      <ol><li>各自选完四题。每人可提出一条想一起谈的办法。</li>
        <li>交接前收起个人页。两位分别确认共同页可以显示什么。</li>
        <li>确认后，只显示一句可以开聊的问题。</li></ol>
      <p>${privacy} 空闲 5 分钟后需重新开始。</p>
    </section>
    <div class="mq-actions">${button('begin', '开始', { primary: true })}</div>`;
}

function showHandoff(view) {
  const seat = seats[view.seat];
  const explanation = view.handoffFor === 'confirm'
    ? '接过设备后，由这一位亲自决定共同页可以显示什么。'
    : '接过设备后，由这一位亲自决定是否参与接下来的选择。';
  return `<section class="mq-pair-handoff">
    ${title(`请把设备交给${seat}`)}
    <p class="mq-lead">${explanation}</p>
    <div class="mq-actions">${button('take-device', `我是${seat}，继续`, { primary: true })}</div>
  </section>`;
}

function showConsent(view, definition) {
  return `${privateHeading(view, '你愿意参与吗？')}
    <p class="mq-lead">${text(definition.consentCopy)}</p>
    <p class="mq-pair-consent-note">共同提示只有在双方提出同一条办法并各自同意显示时，才会提到那条办法。你也可以只同意打开通用问题。</p>
    ${scenario(definition)}
    <div class="mq-actions">${button('consent', '我愿意参与', { primary: true })}${button('withdraw', '结束并清除')}</div>`;
}

function showAnswers(view, definition) {
  const picked = new Map(view.answers.map(({ questionId, optionId }) => [questionId, optionId]));
  return `${privateHeading(view, '分别选出你的做法')}
    <p class="mq-lead">${text(definition.scenario.name)}。每题选一项，交接前可以修改。</p>
    <div class="mq-pair-question-list">${definition.questions.map((question, index) => `<fieldset class="mq-pair-question" data-pair-question="${text(question.id)}">
      <legend><span>第 ${index + 1} 题</span>${text(question.question)}</legend>
      ${question.options.map(option => `<label class="mq-pair-option">
        <input type="radio" name="pair-${text(question.id)}" value="${text(option.id)}" data-action="pair-answer" data-question-id="${text(question.id)}" data-option-id="${text(option.id)}"${picked.get(question.id) === option.id ? ' checked' : ''}>
        <span>${text(option.text)}</span>
      </label>`).join('')}
    </fieldset>`).join('')}</div>
    <p class="mq-pair-progress" data-pair-progress role="status" aria-atomic="true">已选 ${picked.size} / ${definition.questions.length} 题</p>
    <div class="mq-actions">${button('prepare-offer', '选择想谈的办法', { primary: true, disabled: !view.complete })}${button('withdraw', '结束并清除')}</div>`;
}

function showOffer(view, definition) {
  return `${privateHeading(view, '你想提出哪个办法？')}
    <p class="mq-lead">${text(definition.offerCopy)}</p>
    ${view.offers.length ? `<div class="mq-pair-offer-list" role="group" aria-label="选一条提议并交接">${view.offers.map(({ id, text: label }) =>
      button('lock', `提出「${label}」并交接`, { optionId: id }),
    ).join('')}</div>` : '<p class="mq-pair-consent-note">现在可以先不提议。</p>'}
    <div class="mq-actions">${button('lock', '先不提议，继续交接', { primary: !view.offers.length })}${button('edit', '返回我的选择')}${button('withdraw', '结束并清除')}</div>`;
}

function showConfirm(view, definition) {
  return `<section class="mq-pair-confirm">
    ${privateHeading(view, '要一起看提示吗？')}
    <p class="mq-lead">${text(definition.revealCopy)}</p>
    <div class="mq-actions">
      ${button('ack-neutral', '同意，只看通用问题')}
      ${button('ack-theme', '同意，允许显示共同提议')}
      ${button('withdraw', '结束并清除')}
    </div>
  </section>`;
}

export function renderPairPlan(view, root, { stageBar, definition }) {
  let content;
  switch (view.phase) {
    case 'intro':
      content = showIntro(definition);
      break;
    case 'handoff':
      content = showHandoff(view);
      break;
    case 'consent':
      content = showConsent(view, definition);
      break;
    case 'answer':
      content = showAnswers(view, definition);
      break;
    case 'offer':
      content = showOffer(view, definition);
      break;
    case 'confirm':
      content = showConfirm(view, definition);
      break;
    case 'shared':
      content = `<p class="mq-category">一起看</p>${title('从这一句开始聊')}
        <p class="mq-pair-prompt" data-pair-prompt>${text(view.prompt.text)}</p>
        <p>${text(definition.sharedGuide)}</p>
        <div class="mq-actions">${button('exit', '退出并清除', { primary: true })}</div>`;
      break;
    case 'expired':
    case 'withdrawn':
    case 'closed':
      content = `${title('这次练习已清除')}<p class="mq-lead">可以重新开始，或返回测试目录。</p>
        <div class="mq-actions">${button('restart', '重新开始', { primary: true })}</div>`;
      break;
    default:
      return;
  }
  const noActiveSession = ['intro', 'expired', 'withdrawn', 'closed'].includes(view.phase);
  const action = noActiveSession ? 'pair-home' : 'pair-exit';
  const exitLabel = noActiveSession ? '返回测试目录' : '退出并清除';
  root.dataset.pairStage = noActiveSession && view.phase !== 'intro' ? 'ended' : view.phase;
  root.innerHTML = `${stageBar(action, exitLabel)}<div class="mq-shell mq-stage mq-pair-stage">${content}</div>`;
}
