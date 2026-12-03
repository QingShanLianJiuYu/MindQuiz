import assert from 'node:assert/strict';

function replace(files, path, marker, replacement, count = 1) {
  const source = files.get(path).toString('utf8');
  assert.equal(source.split(marker).length, count + 1, `Unexpected content presentation marker in ${path}`);
  files.set(path, Buffer.from(source.replaceAll(marker, () => replacement)));
}

const view = 'js/productView.js';

function describeDirectory(files) {
  for (const [old, next] of [
    ['跳到测试', '跳到内容'],
    ['探索测试', '探索内容'],
    ['用几分钟探索故事里的自己，或想一想日常里的沟通、休息和选择。做完就能看到依据和一个小建议。',
      '读原创故事，做认知练习，或用几道小测回看日常选择。'],
    ['<h2>选一个想探索的主题</h2><p>免登录 · 免费完整报告</p>', '<h2>选一个想探索的主题</h2><p>免登录 · 小测、练习和故事</p>'],
    ['测试按这次的选择生成报告。开始前可以查看方法与适用范围。',
      '小测解释这次的选择，练习可核对答案或过程，故事会呈现由选择带来的情节。'],
    ['开启本机续答后，最后一次保存起 24 小时内可恢复。', '仅支持保存的内容在你主动开启本机续答后，最后一次保存起 24 小时内可恢复。'],
    ['暂无可用测试，请稍后再来。', '暂无可用内容，请稍后再来。'],
  ]) replace(files, view, old, next);
}

function describeStoryAndObservation(files) {
  replace(files, view, '${test.questions.length} 题 · 约 ${text(test.duration)} 分钟',
    "${test.questions.length} ${test.id === 'twilight-station-story' ? '幕' : '题'} · 约 ${text(test.duration)} 分钟");
  const intro = 'export function renderCandidateIntro(test, container, { canResume = false, notice: message = \'\' } = {}) {';
  replace(files, view, intro, `${intro}\n  const story = test.id === 'twilight-station-story';`);
  replace(files, view,
    '<dl class="mq-facts"><div><dt>题目</dt><dd>${test.questions.length} 题</dd></div><div><dt>时间</dt><dd>约 ${text(test.duration)} 分钟</dd></div><div><dt>报告</dt><dd>免登录 · 免费完整报告</dd></div></dl>',
    '<dl class="mq-facts"><div><dt>${story ? \'幕数\' : \'题目\'}</dt><dd>${test.questions.length} ${story ? \'幕\' : \'题\'}</dd></div><div><dt>时间</dt><dd>约 ${text(test.duration)} 分钟</dd></div><div><dt>${story ? \'读完可看\' : \'报告\'}</dt><dd>${story ? \'故事尾声\' : \'免登录 · 免费完整报告\'}</dd></div></dl>');
  replace(files, view, ': \'<button type="button" class="mq-button mq-primary" data-action="start-test">开始答题</button>\'}',
    ': `<button type="button" class="mq-button mq-primary" data-action="start-test">${story ? \'走进车站\' : \'开始答题\'}</button>`}');
  replace(files, view, "  const label = index + 1 === total ? '查看结果' : '下一题';", `  const stages = {
    'twilight-station-story': { unit: '幕', next: '下一幕', finish: '读尾声', progress: '已选', back: '上一幕' },
    'observation-challenge': { unit: '回合', next: '下一回合', finish: '查看本次核对', progress: '已核对', back: '上一回合' },
  };
  const stage = stages[test.id] ?? { unit: '题', next: '下一题', finish: '查看结果', progress: '已答', back: '上一题' };
  const label = index + 1 === total ? stage.finish : stage.next;`);
  replace(files, view, '第 <span data-quiz-current>${index + 1}</span> 题 / 共 ${total} 题',
    '第 <span data-quiz-current>${index + 1}</span> ${stage.unit} / 共 ${total} ${stage.unit}');
  replace(files, view, '已答 <span data-quiz-answered>${answeredCount}</span> 题',
    '${stage.progress} <span data-quiz-answered>${answeredCount}</span> ${stage.unit}');
  replace(files, view, "${index === 0 ? 'disabled' : ''}>上一题</button>", "${index === 0 ? 'disabled' : ''}>${stage.back}</button>");
  replace(files, view, "${text(test.claimStatus)}结果</p>", "${test.id === 'twilight-station-story' ? '故事尾声' : `${text(test.claimStatus)}结果`}</p>");
  replace(files, view, 'data-action="restart-test">重新测试</button><button',
    'data-action="restart-test">${test.id === \'twilight-station-story\' ? \'从头再选\' : \'重新测试\'}</button><button');
}

export const mixedContentExtension = {
  catalogIds: [],
  routes: {},
  sourceFiles: [],
  adaptFiles(files) {
    describeDirectory(files);
    describeStoryAndObservation(files);
    replace(files, 'js/productObservationView.js', '      <footer class="mq-observation-note">',
      `      <footer class="mq-observation-note">
        <p>想从核对变化转为找规律，可以试一道逻辑推理题。</p>
        <p><a class="mq-link" href="/candidate/research/logic-challenge/">试试找规律</a></p>`);
    replace(files, 'js/productStudyRecall.js', "${button('restart', '从头再练一次')}\n    </div>`;",
      "${button('restart', '从头再练一次')}\n      <a class=\"mq-button\" href=\"/candidate/research/sequence-memory/\">试试数字顺序记忆</a>\n    </div>`;", 2);
    replace(files, 'js/productDailyReset.js', '<div class="mq-actions"><button type="button" class="mq-button" data-reset-action="clear">回到情境</button></div>',
      '<p>可以先不选，也可以在想试时从其中一小步开始。</p><div class="mq-actions"><button type="button" class="mq-button" data-reset-action="clear">回到情境</button></div>');
  },
};
