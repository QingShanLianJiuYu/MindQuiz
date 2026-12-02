/** The experiment controller passes one phase at a time. Rendering never retains an answer. */
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&#34;', "'": '&#39;' };
const privacy = '数字输入和结果只留在本页会话。退出、刷新或重新开始会清除本次内容。';

function text(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
}

function phaseMarkup(root, phase, stageBar, exitLabel, markup) {
  root.dataset.memoryStage = phase;
  root.innerHTML = `${stageBar('memory-exit', exitLabel)}<div class="mq-shell mq-stage mq-memory-stage">${markup}</div>`;
}

function title(value) {
  return `<h1 data-memory-heading tabindex="-1">${text(value)}</h1>`;
}

function button(action, label, primary = false, disabled = false) {
  return `<button type="button" class="mq-button${primary ? ' mq-primary' : ''}" data-action="${action}"${disabled ? ' disabled' : ''}>${label}</button>`;
}

function newMaterialButton(material) {
  return material.remaining ? button('memory-new', '用新材料练习') : '';
}

function materialLabel(material) {
  const modes = { original: '原材料复练', new: '新材料练习', repeat: '本组复练' };
  return `<p class="mq-category" data-memory-material-id="${text(material.id)}" data-memory-material-mode="${text(material.mode)}">${modes[material.mode]} · ${text(material.label)}</p>`;
}

export function renderMemoryIntro(test, root, { stageBar, material }) {
  phaseMarkup(root, 'intro', stageBar, '返回测试目录', `
    <header class="mq-memory-intro">
      <p class="mq-category">研究候选</p>
      ${title(test.name)}
      <p class="mq-lead">${text(test.summary)}</p>
    </header>
    ${material ? `
      <p class="mq-memory-microcopy">${privacy}</p>
      <p>这个页面有 ${material.remaining} 组新材料，按顺序选择。退出或刷新后重新从第一组开始。</p>
      <div class="mq-actions">${button('memory-begin', '用原材料复练', true)}${newMaterialButton(material)}</div>` : ''}
    <section class="mq-memory-instructions" aria-labelledby="mq-memory-how">
      <h2 id="mq-memory-how">怎样练习</h2>
      <ol><li>从左到右观察一排数字，准备好后收起。</li><li>按看到的顺序填回数字，每次填一位。</li><li>填满后核对，再选择下一轮。</li></ol>
      <p>每轮 3 到 5 位。数字可以重复。核对时把原来的数字和你的输入逐位对照。</p>
    </section>
    ${!material ? `<p class="mq-memory-microcopy">${privacy}</p>
    <div class="mq-actions">${button('memory-begin', '开始练习', true)}</div>` : ''}`);
}

function roundLabel({ roundIndex, roundCount }) {
  return `<p class="mq-category">第 <span data-memory-round>${roundIndex + 1}</span> / ${roundCount} 轮</p>`;
}

function strip(length, digits, study = false) {
  const values = Array.from({ length }, (_, index) => {
    const digit = digits[index] ?? '';
    return `<li${digit ? ' data-filled' : ''}><span aria-hidden="true" data-memory-value>${text(digit || '·')}</span><span class="mq-memory-visually-hidden" data-memory-position-label>第 ${index + 1} 位，${text(digit || '未填')}</span></li>`;
  });
  return `<ol class="mq-memory-strip" role="list" aria-label="${study ? '从左到右观察数字' : '已输入的数字'}" ${study ? 'data-memory-stimulus' : 'data-memory-positions'}>${values.join('')}</ol>`;
}

function recallText({ length, entered, message }) {
  return message || (entered.length === length
    ? `已填 ${entered.length} / ${length} 位。可以核对本轮。`
    : `已填 ${entered.length} / ${length} 位。`);
}

function recallMarkup(view) {
  const complete = view.entered.length === view.length;
  return `${roundLabel(view)}${title('按顺序填数字')}
    <p class="mq-lead">按刚才看到的顺序填回数字。</p>
    ${strip(view.length, view.entered)}
    <p class="mq-memory-status" data-memory-status role="status" aria-atomic="true">${text(recallText(view))}</p>
    <div class="mq-memory-keypad" role="group" aria-label="输入数字">
      ${view.tokens.map(token => `<button type="button" class="mq-button" data-action="memory-digit" data-digit="${text(token.id)}" aria-label="输入 ${text(token.text)}" aria-disabled="${complete}"${complete ? ' tabindex="-1"' : ''}>${text(token.text)}</button>`).join('')}
    </div>
    <div class="mq-actions mq-memory-recall-actions">
      ${button('memory-backspace', '删除末位', false, !view.entered.length)}
      ${button('memory-clear', '清空输入', false, !view.entered.length)}
      ${button('memory-submit', '核对本轮', true, !complete)}
    </div>
    <p class="mq-memory-microcopy">相同数字可以连续输入。也可用数字键和退格键。</p>`;
}

function flags(feedback) {
  return `<strong>${feedback.correctPositions} / ${feedback.totalPositions} 位</strong><span>${feedback.exactMatch ? '完整复原' : '有位置不同'}</span>`;
}

function feedbackTable(feedback, ordinal) {
  const differences = feedback.positions.flatMap((position, index) => position.isCorrect ? [] : [index + 1]);
  return `${differences.length ? `<p class="mq-memory-microcopy" data-memory-differences>与原顺序不同的位置是第 ${differences.join('、')} 位。</p>` : ''}
  <table class="mq-memory-comparison" data-memory-feedback="${text(feedback.roundId)}">
    <caption class="mq-memory-visually-hidden">第 ${ordinal} 轮逐位核对</caption>
    <thead><tr><th scope="col">位置</th><th scope="col">原顺序</th><th scope="col">你的输入</th><th scope="col">核对</th></tr></thead>
    <tbody>${feedback.positions.map((position, index) => `<tr data-memory-position-match="${position.isCorrect}">
      <th scope="row">第 ${index + 1} 位</th><td>${text(position.expectedTokenId)}</td><td>${text(position.selectedTokenId)}</td><td>${position.isCorrect ? '相同' : '不同'}</td>
    </tr>`).join('')}</tbody>
  </table>`;
}

export function renderMemoryStage(view, root, { stageBar, material }) {
  let markup;
  switch (view.phase) {
    case 'study':
      markup = `${roundLabel(view)}${title('先看这一排数字')}
        <p class="mq-lead">请从左到右记住顺序。准备好后收起，再填回这 ${view.length} 位数字。</p>
        ${strip(view.length, view.studySequence, true)}
        <div class="mq-actions">${button('memory-cover', '收起并回忆', true)}</div>`;
      break;
    case 'covered':
      markup = `${roundLabel(view)}${title('数字已收起')}
        <p class="mq-lead">页面转到后台后已收起数字。你可以继续观察同一轮。</p>
        <div class="mq-actions">${button('memory-resume', '继续观察', true)}</div>`;
      break;
    case 'recall':
      markup = recallMarkup(view);
      break;
    case 'feedback': {
      const ordinal = view.roundIndex + 1;
      markup = `${roundLabel(view)}${title('核对这一轮')}
        <p class="mq-memory-round-outcome">${flags(view.feedback)}</p>
        ${feedbackTable(view.feedback, ordinal)}
        <div class="mq-actions">${button('memory-next', ordinal === view.roundCount ? '查看本次总结' : '下一轮', true)}</div>`;
      break;
    }
    default:
      return;
  }
  phaseMarkup(root, view.phase, stageBar, '退出练习', material ? materialLabel(material) + markup : markup);
}

/** Update the entered values without replacing the focused keypad or its controls. */
export function updateMemoryRecall(view, root) {
  if (view.phase !== 'recall' || root.dataset.memoryStage !== 'recall') return;
  const { entered, length } = view;
  const complete = entered.length === length;
  root.querySelectorAll('[data-memory-positions] > li').forEach((slot, index) => {
    const digit = entered[index] ?? '';
    slot.toggleAttribute('data-filled', Boolean(digit));
    slot.querySelector('[data-memory-value]').textContent = digit || '·';
    slot.querySelector('[data-memory-position-label]').textContent = `第 ${index + 1} 位，${digit || '未填'}`;
  });
  root.querySelector('[data-memory-status]').textContent = recallText(view);
  root.querySelector('[data-action="memory-backspace"]').disabled = !entered.length;
  root.querySelector('[data-action="memory-clear"]').disabled = !entered.length;
  root.querySelector('[data-action="memory-submit"]').disabled = !complete;
  root.querySelectorAll('[data-digit]').forEach(key => {
    key.setAttribute('aria-disabled', String(complete));
    key.tabIndex = complete ? -1 : 0;
  });
}

export function renderMemoryReport(test, result, root, { stageBar, material }) {
  const firstDifference = Math.max(0, result.rounds.findIndex(round => !round.exactMatch));
  phaseMarkup(root, 'summary', stageBar, '退出并清除', `
    <header class="mq-memory-summary">
      ${material ? materialLabel(material) : `<p class="mq-category">${text(test.name)}</p>`}
      ${title('本次练习总结')}
      <dl class="mq-memory-totals">
        <div><dt>完整复原</dt><dd><strong data-memory-exact-rounds>${result.exactRounds}</strong> / <span data-memory-total-rounds>${result.totalRounds}</span> 轮</dd></div>
        <div><dt>位置相同</dt><dd><strong data-memory-correct-positions>${result.correctPositions}</strong> / <span data-memory-total-positions>${result.totalPositions}</span> 位</dd></div>
      </dl>
      <p>整轮每一位都相同，才计为完整复原。位置数按同一位置上的数字核对。</p>
      <div class="mq-actions"><button type="button" class="mq-button" data-memory-review-start>核对第 ${firstDifference + 1} 轮</button></div>
    </header>
    <section class="mq-memory-reviews" aria-labelledby="mq-memory-rounds-title">
      <h2 id="mq-memory-rounds-title">逐轮核对</h2>
      ${result.rounds.map((round, index) => `<details data-memory-review="${text(round.roundId)}"${index === firstDifference ? ' open' : ''}>
        <summary><span>第 ${index + 1} 轮</span><span class="mq-memory-round-outcome">${flags(round)}</span></summary>${feedbackTable(round, index + 1)}
      </details>`).join('')}
    </section>
    <section class="mq-memory-practice" aria-labelledby="mq-memory-practice-title">
      <h2 id="mq-memory-practice-title">下次可以试试</h2>
      ${result.exactRounds < result.totalRounds ? `<p>先核对第 ${firstDifference + 1} 轮的不同位置，再挑下面一种记法试试。</p>` : ''}
      <p>四五位数字可以分成两小段，先复原前两位，再接后面。遇到同一个数字连续出现，可以一起记住出现的次数。</p>
      <p>${text(test.limitations)}</p>
      ${material ? '<p>每组分数只描述当次作答。想比较记法时，可以留意自己用了哪些步骤。</p>' : ''}
    </section>
    <footer class="mq-memory-footer">
      <p>${privacy}</p>
      ${material ? `<details>
        <summary>材料与计分版本</summary>
        <dl><div><dt>材料</dt><dd>${text(result.version.content)}</dd></div>
          <div><dt>计分</dt><dd>${text(result.version.scoring)}</dd></div>
          <div><dt>报告</dt><dd>${text(result.version.report)}</dd></div></dl>
      </details>` : ''}
      ${material?.remaining === 0 ? '<p>这个页面的新材料都已使用，可以复练当前组或原材料。</p>' : ''}
      <div class="mq-actions">
        ${button('memory-restart', '用同一组数字再练')}
        ${material ? newMaterialButton(material) : ''}
        ${material && material.mode !== 'original' ? button('memory-original', '用原材料复练') : ''}
        ${button('memory-exit', '退出并清除', true)}
      </div>
    </footer>`);
  const review = root.querySelectorAll('[data-memory-review]')[firstDifference];
  root.querySelector('[data-memory-review-start]').addEventListener('click', () => {
    review.open = true;
    review.querySelector('summary').focus();
  });
}
