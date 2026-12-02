/** Research-only presentation. Scoring and the question lifecycle live in the application. */
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const privacy = '答卷、进度和报告只留在当前页面会话，在本机计算。退出、刷新或重新开始会清除本次内容。此研究入口不提供保存、分享或导出，也不会上传作答。';

const guardedScaleContainers = new WeakSet();
const touchRepeatWindowMs = 350;
const touchRepeatRadius = 6;

const bigFivePresentation = {
  responseGuide: '每题选一项，判断描述与你一般情况的符合程度。所有题目都需作答，你可以返回修改。',
  introNote: '本候选从官方英文独立翻译为简体中文，待认知访谈和试测。',
  reportTitle: '这次的大五人格作答',
  reportLead: '五个维度分别记分。请结合具体情境阅读这次的自我描述。',
  scoreHeading: '五个维度的原始分',
  scoreGuide: '每维 10 题。图条从 10 到 50 分，30 分是理论中点。',
  readingHeading: '分别读这五个方向',
  readingGuide: '中点只来自计分范围，用于帮助阅读这次作答。分值没有人群排名或优劣含义。',
  reportNote: '这版简体中文仍待认知访谈和试测，目前没有适用于目标用户的常模。',
};

function text(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
}

function sourceInfo({ source }, versions) {
  const links = source.links ?? [
    { label: 'IPIP 量表来源', url: source.questionnaireUrl },
    { label: 'IPIP 计分键', url: source.scoringKeyUrl },
    { label: 'IPIP 使用权限', url: source.permissionUrl },
    { label: 'IPIP 繁中对照', url: source.traditionalChineseUrl },
  ];
  const sourceLinks = links.map(({ label, url }) =>
    `<a class="mq-link" href="${text(url)}" target="_blank" rel="noopener noreferrer">${text(label)}</a>`,
  ).join('\n    ');
  return `<p lang="${text(source.lang ?? 'en')}" class="mq-scale-source-name">${text(source.name)}</p>
    <p class="mq-scale-source-links">${sourceLinks}</p>
    <dl class="mq-scale-versions">
      <div><dt>来源版本</dt><dd>${text(source.version)}</dd></div>
      <div><dt>题库版本</dt><dd>${text(versions.content)}</dd></div>
      <div><dt>计分版本</dt><dd>${text(versions.scoring)}</dd></div>
      <div><dt>报告版本</dt><dd>${text(versions.report)}</dd></div>
    </dl>`;
}

function sameTouchPoint(first, second) {
  return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY) <= touchRepeatRadius;
}

function bindScaleTouchGuard(container) {
  if (guardedScaleContainers.has(container)) return;
  guardedScaleContainers.add(container);

  let touchDown;
  let advance;
  container.addEventListener('pointerdown', event => {
    touchDown = event.isTrusted && event.pointerType === 'touch' ? event : undefined;
  }, { capture: true });
  container.addEventListener('pointercancel', () => { touchDown = undefined; }, { capture: true });

  container.addEventListener('click', event => {
    // WebKit dispatches touch clicks with pointerType "mouse" and detail 1.
    const trustedTouch = event.isTrusted && touchDown && sameTouchPoint(touchDown, event);
    touchDown = undefined;
    if (!trustedTouch) {
      advance = undefined;
      return;
    }

    const action = event.target.closest('[data-action]')?.dataset.action;
    const question = container.querySelector('[data-quiz-current]')?.textContent;
    const movedToNewQuestion = question && advance && advance.question !== question;
    if (action === 'select-option' && movedToNewQuestion
        && event.timeStamp - advance.timeStamp <= touchRepeatWindowMs && sameTouchPoint(advance, event)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    advance = action === 'next-question' && question
      ? { question, timeStamp: event.timeStamp, clientX: event.clientX, clientY: event.clientY }
      : undefined;
  }, { capture: true });
}

export function renderScaleIntro(test, container, { stageBar, notice = '' }) {
  bindScaleTouchGuard(container);
  const presentation = test.presentation ?? bigFivePresentation;
  container.innerHTML = `${stageBar('close-modal', '返回测试目录')}
  <div class="mq-shell mq-stage mq-scale-stage">
    <header class="mq-scale-intro-head">
      <p class="mq-category">中文研究候选</p>
      <h2 id="test-modal-title" data-quiz-heading tabindex="-1">${text(test.name)}</h2>
      <p class="mq-lead">${text(test.summary)}</p>
      <dl class="mq-scale-facts">
        <div><dt>题量</dt><dd>${test.questions.length} 题</dd></div>${Number.isFinite(test.duration) && test.duration > 0 ? `
        <div><dt>预计用时</dt><dd>约 ${text(test.duration)} 分钟</dd></div>` : ''}
        <div><dt>参与方式</dt><dd>免登录 · 仅当前会话</dd></div>
      </dl>
    </header>
    <div class="mq-scale-intro-grid">
      <section class="mq-scale-panel" aria-labelledby="mq-scale-how-title">
        <h3 id="mq-scale-how-title">怎样作答</h3>
        <p>${text(presentation.responseGuide)}</p>
        <p>${text(test.audience)}</p>
        <h3>做完会看到什么</h3>
        <p>${text(test.purpose)}</p>
        <h3>答卷怎样处理</h3>
        <p>${privacy}</p>
      </section>
      <section class="mq-scale-panel" aria-labelledby="mq-scale-method-title">
        <h3 id="mq-scale-method-title">方法与使用范围</h3>
        <p>${text(test.method)}</p>
        <p>${text(test.limitations)}</p>
        <p>${text(presentation.introNote)}</p>
        ${test.cover ? `<figure class="mq-scale-cover"><img src="${text(test.cover)}" alt="" width="780" height="520" decoding="async"></figure>` : ''}
      </section>
    </div>
    <div class="mq-actions"><button type="button" class="mq-button mq-primary" data-action="start-test">开始答题</button></div>
    ${notice ? `<p class="mq-notice" role="status" tabindex="-1">${text(notice)}</p>` : ''}
    <details class="mq-versions mq-scale-source"><summary>量表来源与版本</summary>${sourceInfo(test, test.versions)}</details>
  </div>`;
  const image = container.querySelector('.mq-scale-cover img');
  if (image) {
    const removeCover = () => image.parentElement.remove();
    if (image.complete && !image.naturalWidth) removeCover();
    else image.addEventListener('error', removeCover, { once: true });
  }
}

function readDimension(dimension) {
  const midpoint = (dimension.min + dimension.max) / 2;
  let interpretation = dimension.atMid;
  if (dimension.score < midpoint) interpretation = dimension.belowMid;
  if (dimension.score > midpoint) interpretation = dimension.aboveMid;
  return `<article class="mq-scale-panel mq-scale-dimension-text">
    <h4>${text(dimension.name)}</h4>
    <p>${text(dimension.definition)}</p>
    <p><strong>计分方向</strong> ${text(dimension.direction)}</p>
    <p><strong>这次的作答</strong> ${text(interpretation)}</p>
    <p class="mq-scale-reflection"><strong>可以想一想</strong> ${text(dimension.reflection)}</p>
  </article>`;
}

export function renderScaleReport(test, report, container, { stageBar }) {
  const presentation = test.presentation ?? bigFivePresentation;
  const results = new Map(report.dimensions.map(result => [result.id, result]));
  const dimensions = test.dimensions.map(dimension => ({ ...dimension, ...results.get(dimension.id) }));
  container.innerHTML = `${stageBar('close-modal', '退出并清除')}
  <div class="mq-shell mq-stage mq-scale-stage">
    <header class="mq-scale-intro-head">
      <p class="mq-category">中文研究候选</p>
      <h2 id="test-modal-title" data-quiz-heading tabindex="-1">${text(presentation.reportTitle)}</h2>
      <p class="mq-lead">${text(presentation.reportLead)}</p>
    </header>
    <section class="mq-scale-panel mq-scale-results" aria-labelledby="mq-scale-scores-title">
      <h3 id="mq-scale-scores-title">${text(presentation.scoreHeading)}</h3>
      <p>${text(presentation.scoreGuide)}</p>
      <ul class="mq-scale-scores">${dimensions.map(({ id, name, score, min, max }) => `
        <li class="mq-scale-score-row" data-scale-dimension="${text(id)}">
          <h4>${text(name)}</h4>
          <div class="mq-scale-score-value"><meter class="mq-scale-meter" min="${min}" max="${max}" value="${score}" aria-hidden="true"></meter><strong data-scale-score="${score}">${score} 分</strong></div>
        </li>`).join('')}
      </ul>
    </section>
    <section class="mq-scale-reading" aria-labelledby="mq-scale-reading-title">
      <h3 id="mq-scale-reading-title">${text(presentation.readingHeading)}</h3>
      <p>${text(presentation.readingGuide)}</p>
      <div class="mq-scale-reading-grid">${dimensions.map(readDimension).join('')}</div>
    </section>
    <section class="mq-scale-panel mq-scale-source" aria-labelledby="mq-scale-source-title">
      <h3 id="mq-scale-source-title">来源、版本与使用范围</h3>
      <p>${text(test.method)}</p>
      <p>${text(test.limitations)}</p>
      <p>${text(presentation.reportNote)}</p>
      ${sourceInfo(test, report.version)}
      <h3>本次作答的隐私</h3>
      <p>${privacy}</p>
      <div class="mq-actions"><button type="button" class="mq-button" data-action="restart-test">重新开始</button><button type="button" class="mq-button mq-primary" data-action="close-modal">退出并清除</button></div>
    </section>
  </div>`;
}
