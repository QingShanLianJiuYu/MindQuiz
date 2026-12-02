/** Research challenge presentation. Its raw score and answer keys come from the scorer. */
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const shapes = {
  circle: 'M29 13a16 16 0 1 1 0 32a16 16 0 1 1 0-32Z',
  triangle: 'M29 12 47 44H11Z',
  square: 'M14 14h30v30H14Z',
  diamond: 'M29 10 47 29 29 48 11 29Z',
  arrow: 'M29 10 47 29H36v17H22V29H11Z',
};
const rotations = { up: 0, right: 90, down: 180, left: 270 };
const cellSize = 58;
const cellGap = 7;
const privacy = '答卷、进度和解析只保留在当前页面会话中，退出、刷新或重开时清除。研究入口没有答卷上传、保存、分享或导出。';

function text(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
}

function drawCell(cell, index, columns) {
  const x = 1 + index % columns * (cellSize + cellGap);
  const y = 1 + Math.floor(index / columns) * (cellSize + cellGap);
  const background = `<rect class="mq-logic-cell" x="0" y="0" width="${cellSize}" height="${cellSize}" rx="3" fill="#fffdf7" stroke="#b7aab7"/>`;
  let mark = '';
  if (cell === null) {
    mark = '<text class="mq-logic-question-mark" x="29" y="39" text-anchor="middle" fill="currentColor" font-size="26" font-weight="650">?</text>';
  } else if (cell && Object.hasOwn(shapes, cell.shape)) {
    const angle = Object.hasOwn(rotations, cell.direction) ? rotations[cell.direction] : 0;
    const fill = cell.fill === 'solid' ? 'currentColor' : 'none';
    mark = `<path class="mq-logic-symbol" d="${shapes[cell.shape]}" transform="rotate(${angle} 29 29)" fill="${fill}" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>`;
  }
  return `<g transform="translate(${x} ${y})">${background}${mark}</g>`;
}

export function renderLogicVisual(visual, { compact = false } = {}) {
  if (visual?.kind !== 'grid' || !Array.isArray(visual.cells) || !visual.cells.length ||
      !Number.isInteger(visual.columns) || visual.columns < 1 || visual.columns > 6) return '';

  const columns = Math.min(visual.columns, visual.cells.length);
  const rows = Math.ceil(visual.cells.length / columns);
  const width = columns * (cellSize + cellGap) - cellGap + 2;
  const height = rows * (cellSize + cellGap) - cellGap + 2;
  const svg = `<svg class="mq-logic-svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false">${visual.cells.map((cell, index) => drawCell(cell, index, columns)).join('')}</svg>`;
  if (compact) return `<span class="mq-logic-visual-compact">${svg}</span>`;
  return `<figure class="mq-logic-figure" data-logic-visual>${svg}
    <details class="mq-logic-description"><summary>图形说明</summary><p>${text(visual.description)}</p></details>
  </figure>`;
}

export function renderLogicIntro(test, container, { stageBar }) {
  container.innerHTML = `${stageBar('close-modal', '返回测试目录')}
  <div class="mq-shell mq-stage mq-logic-stage">
    <header class="mq-logic-intro">
      <p class="mq-category">研究候选</p>
      <h2 id="test-modal-title" data-quiz-heading tabindex="-1">${text(test.name)}</h2>
      <p class="mq-lead">${text(test.purpose)}</p>
      <p>${text(test.limitations)}</p>
      <ul class="mq-logic-facts"><li>${test.questions.length} 题</li><li>不限时</li><li>免登录</li><li>仅当前会话</li></ul>
    </header>
    <div class="mq-logic-intro-grid">
      <section aria-labelledby="mq-logic-how-title">
        <h3 id="mq-logic-how-title">怎样作答</h3>
        <p>读完题目后选一项，再继续下一题。提交前可以返回修改。图形题可打开「图形说明」读出形状、位置与方向。</p>
        <div class="mq-actions"><button type="button" class="mq-button mq-primary" data-action="start-test">开始答题</button></div>
      </section>
      <section aria-labelledby="mq-logic-boundary-title">
        <h3 id="mq-logic-boundary-title">这次会看到什么</h3>
        <p>做完会看到这组题的答对题数。挑一道题，把你的选择和解法对照着看。</p>
        <h3>答卷怎样处理</h3>
        <p>${privacy}</p>
      </section>
    </div>
  </div>`;
}

function showOption(option) {
  return `${renderLogicVisual(option.visual, { compact: true })}<span>${text(option.text)}</span>`;
}

function reviewQuestion(question, outcome, category, index, open) {
  const selected = question.options.find(option => option.id === outcome.selectedOptionId);
  const correct = question.options.find(option => option.id === outcome.correctOptionId);
  const distractors = question.options.filter(option => option.id !== outcome.correctOptionId);
  return `<details class="mq-logic-review-item" data-logic-question="${text(question.id)}"${open ? ' open' : ''}>
    <summary><span class="mq-logic-review-title">第 ${index + 1} 题 <small>${text(category.name)}</small></span>
      <span class="mq-logic-review-status">${outcome.isCorrect ? '答对' : '未答对'}</span><span class="mq-logic-chevron" aria-hidden="true"></span></summary>
    <div class="mq-logic-review-body">
      <p class="mq-logic-question-text">${text(question.question)}</p>
      ${renderLogicVisual(question.visual)}
      <dl class="mq-logic-answer-pair">
        <div><dt>你的选择</dt><dd data-logic-selected="${text(selected.id)}">${showOption(selected)}</dd></div>
        <div><dt>正确答案</dt><dd data-logic-correct="${text(correct.id)}">${showOption(correct)}</dd></div>
      </dl>
      <h4>解题过程</h4><p data-logic-explanation>${text(question.explanation)}</p>
      <h4>怎样排除其他选项</h4>
      <ul class="mq-logic-distractors">${distractors.map(option => `<li><strong>${text(option.text)}</strong><p>${text(option.feedback)}</p></li>`).join('')}</ul>
    </div>
  </details>`;
}

export function renderLogicReport(test, result, container, { stageBar }) {
  const categories = new Map(test.categories.map(category => [category.id, category]));
  const questions = new Map(test.questions.map(question => [question.id, question]));
  const firstMiss = result.questions.findIndex(outcome => !outcome.isCorrect);
  const firstReview = Math.max(0, firstMiss);
  const missed = result.total - result.correctCount;
  container.innerHTML = `${stageBar('close-modal', '退出并清除')}
  <div class="mq-shell mq-stage mq-logic-stage">
    <header class="mq-logic-result-head">
      <div><p class="mq-category">${text(test.name)} · 本次结果</p>
      <h2 id="test-modal-title" data-quiz-heading tabindex="-1">本次挑战报告</h2>
      <p class="mq-lead">正确率是本套答对的比例，四舍五入为整数。可以逐题查看选择和解法。</p>
      <p>${text(test.limitations)}</p></div>
      <dl class="mq-logic-raw"><div><dt>答对题数</dt><dd><strong data-logic-correct-count>${result.correctCount}</strong> / <span data-logic-total>${result.total}</span> 题</dd></div>
      <div><dt>本套正确率</dt><dd><strong data-logic-accuracy>${result.accuracyPercent}%</strong></dd></div></dl>
      <div class="mq-logic-review-start"><button type="button" class="mq-button" data-logic-review-start>查看第 ${firstReview + 1} 题解析</button></div>
    </header>
    <section class="mq-logic-categories" aria-labelledby="mq-logic-categories-title">
      <h3 id="mq-logic-categories-title">各题型答对情况</h3>
      <ul>${result.categories.map(category => `<li data-logic-category="${text(category.id)}"><span>${text(categories.get(category.id).name)}</span><strong>${category.correctCount} / ${category.total} 题</strong></li>`).join('')}</ul>
    </section>
    <section class="mq-logic-review" aria-labelledby="mq-logic-review-title">
      <h3 id="mq-logic-review-title">逐题解析</h3>
      <p>${firstMiss < 0 ? '可以先想一遍推导，再对照解法。' : '可以先看这次未答对的题，核对推导经过。'}</p>
      ${missed > 0 && missed < result.total ? `<div class="mq-actions">
        <button type="button" class="mq-button" aria-pressed="false" data-logic-missed-filter>只看未答对的 ${missed} 题</button>
        <p role="status" data-logic-review-count>显示全部 ${result.total} 题</p>
      </div>` : ''}
      <div class="mq-logic-review-list">${result.questions.map((outcome, index) => {
        const question = questions.get(outcome.questionId);
        return reviewQuestion(question, outcome, categories.get(question.category), index, index === firstReview);
      }).join('')}</div>
    </section>
    <section class="mq-logic-practice" aria-labelledby="mq-logic-practice-title">
      <h3 id="mq-logic-practice-title">接下来怎么练</h3>
      <ul>${test.categories.map(category => `<li><strong>${text(category.name)}</strong><p>${text(category.practice)}</p></li>`).join('')}</ul>
    </section>
    <footer class="mq-logic-report-footer">
      <p>${privacy}</p>
      <details><summary>题库与报告版本</summary><dl>
        <div><dt>题库</dt><dd>${text(result.version.content)}</dd></div>
        <div><dt>计分</dt><dd>${text(result.version.scoring)}</dd></div>
        <div><dt>报告</dt><dd>${text(result.version.report)}</dd></div>
      </dl></details>
      <div class="mq-actions"><button type="button" class="mq-button" data-action="restart-test">用同一套题再练</button><button type="button" class="mq-button mq-primary" data-action="close-modal">退出并清除</button></div>
    </footer>
  </div>`;
  const reviews = container.querySelectorAll('[data-logic-question]');
  const filter = container.querySelector('[data-logic-missed-filter]');
  filter?.addEventListener('click', () => {
    const missedOnly = filter.getAttribute('aria-pressed') !== 'true';
    filter.setAttribute('aria-pressed', String(missedOnly));
    reviews.forEach((review, index) => { review.hidden = missedOnly && result.questions[index].isCorrect; });
    container.querySelector('[data-logic-review-count]').textContent = missedOnly
      ? `显示 ${missed} 道未答对的题` : `显示全部 ${result.total} 题`;
  });
  const review = reviews[firstReview];
  container.querySelector('[data-logic-review-start]').addEventListener('click', () => {
    review.open = true;
    review.querySelector('summary').focus();
  });
}
