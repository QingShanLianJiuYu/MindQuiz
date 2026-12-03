import { observationPositions } from './productObservationContent.js';

const inkNames = { blue: '深蓝', rust: '赤褐', ochre: '金棕' };
const shapeNames = { circle: '圆形', square: '方形', diamond: '菱形', 'arrow-up': '向上箭头', 'arrow-right': '向右箭头' };
const privacy = '答题只在当前页面进行。退出或刷新会清除进度，本练习不会上传、保存或分享答卷。';

export function describeObservationMark({ ink, shape, fill }) {
  const fillName = shape.startsWith('arrow-') ? '' : fill === 'outline' ? '空心' : '实心';
  return `${inkNames[ink]} · ${fillName}${shapeNames[shape]}`;
}

function renderPrint(label, marks) {
  const cells = marks.map((mark, index) => {
    const position = observationPositions[index];
    return `<li class="mq-observation-cell">
      <span class="mq-observation-position">${position.suffix} · ${position.label}</span>
      <span class="mq-observation-mark mq-observation-${mark.ink} mq-observation-${mark.shape} mq-observation-${mark.fill}" aria-hidden="true"></span>
      <span class="mq-observation-description">${describeObservationMark(mark)}</span>
    </li>`;
  }).join('');
  return `<section class="mq-observation-print" aria-label="${label}">
    <h3>${label}</h3><ul role="list">${cells}</ul>
  </section>`;
}

export function renderObservationVisual(visual, { compact = false } = {}) {
  if (compact || visual?.kind !== 'observation-pair') return '';
  return `<div class="mq-observation-prints" data-observation-pair>
    ${renderPrint('原印样', visual.before)}
    ${renderPrint('复印样', visual.after)}
  </div>`;
}

export function renderObservationIntro(test, container, { stageBar }) {
  container.innerHTML = `${stageBar('close-modal', '返回测试目录')}
    <div class="mq-shell mq-stage mq-observation-stage">
      <header class="mq-observation-lead">
        <p class="mq-category">趣味观察</p>
        <h2 id="test-modal-title" data-quiz-heading tabindex="-1">${test.name}</h2>
        <p class="mq-lead">${test.purpose}</p>
        <p>共 ${test.questions.length} 回合 · 不限时</p>
        <div class="mq-actions"><button type="button" class="mq-button mq-primary" data-action="start-test">开始核对</button></div>
      </header>
      <section class="mq-observation-note" aria-labelledby="mq-observation-method">
        <h3 id="mq-observation-method">怎样核对</h3>
        <p>两张印样会一直并排显示。按左上、右上、左下、右下核对形状、方向、空心或实心，以及写出的墨色。可以看图，也可以直接读每一格的文字。选好位置后按「下一题」，提交前可以返回改选。</p>
        <h3>怎样读结果</h3>
        <p>${test.limitations}</p>
        <h3>答题会保存吗？</h3>
        <p>${privacy}</p>
      </section>
    </div>`;
}

function renderReview(question, outcome, index, open) {
  const selected = question.options.find(option => option.id === outcome.selectedOptionId);
  const correctIndex = question.options.findIndex(option => option.id === outcome.correctOptionId);
  const correct = question.options[correctIndex];
  const { before, after } = question.visual;
  return `<details class="mq-observation-review" data-observation-review="${question.id}"${open ? ' open' : ''}>
    <summary>第 ${index + 1} 回合 · ${outcome.isCorrect ? '找对' : '找错'}</summary>
    <dl>
      <div><dt>你的选择</dt><dd data-observation-selected="${selected.id}">${selected.text}</dd></div>
      <div><dt>变动位置</dt><dd data-observation-correct="${correct.id}">${correct.text}</dd></div>
      <div><dt>原印样</dt><dd>${describeObservationMark(before[correctIndex])}</dd></div>
      <div><dt>复印样</dt><dd>${describeObservationMark(after[correctIndex])}</dd></div>
    </dl>
  </details>`;
}

export function renderObservationReport(test, result, container, { stageBar }) {
  const firstMiss = result.questions.findIndex(outcome => !outcome.isCorrect);
  const firstOpen = Math.max(0, firstMiss);
  container.innerHTML = `${stageBar('close-modal', '退出并清除')}
    <div class="mq-shell mq-stage mq-observation-stage">
      <header class="mq-observation-lead">
        <p class="mq-category">趣味观察 · 本次结果</p>
        <h2 id="test-modal-title" data-quiz-heading tabindex="-1">这次核对完了</h2>
        <p class="mq-lead">本次找对 <strong data-observation-count>${result.correctCount}</strong> / ${result.total} 处</p>
        <p>${test.limitations}</p>
      </header>
      <section class="mq-observation-note" aria-labelledby="mq-observation-review-title">
        <h3 id="mq-observation-review-title">看看每一处变动</h3>
        <p>打开一回合，核对你所选的位置和实际变动。下次可以按固定路线逐格对照。</p>
        ${result.questions.map((outcome, index) => renderReview(test.questions[index], outcome, index, index === firstOpen)).join('')}
      </section>
      <footer class="mq-observation-note">
        <p>${privacy}</p>
        <div class="mq-actions">
          <button type="button" class="mq-button" data-action="restart-test">再核对同一套印样</button>
          <button type="button" class="mq-button mq-primary" data-action="close-modal">退出并清除</button>
        </div>
      </footer>
    </div>`;
}
