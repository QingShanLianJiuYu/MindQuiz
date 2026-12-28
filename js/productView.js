/** UI rendering for the isolated MindQuiz candidate. The app owns actions and state. */
import { whenCatalogVisible } from './productRoutes.js';
import { candidateCharacterArt, candidateTopic } from './productArt.js';
import { candidateWordmark, installCandidateBrand } from './productBrand.js';
import { candidateCardLabel, candidateCardFields, candidatePublicUrl, renderCandidateCardPreview } from './productShare.js';
import { guardQuizAdvanceTap } from './quizModal.js';
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function text(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => entities[c]);
}

function cover(url, className, alt = '') {
  return `<img class="${className}" src="${text(url)}" alt="${text(alt)}" width="780" height="520" decoding="async">`;
}

function useTopic(container, testId) {
  if (candidateTopic(testId)) container.dataset.topic = testId;
  else delete container.dataset.topic;
}

function artworkFallback(container) {
  for (const image of container.querySelectorAll('.mq-card-art img, .mq-intro-art img, .mq-result-art img, .mq-next-art img')) {
    const removeFailedImage = () => {
      image.parentElement.dataset.artUnavailable = '';
      image.remove();
    };
    if (image.complete && !image.naturalWidth) removeFailedImage();
    else image.addEventListener('error', removeFailedImage, { once: true });
  }
}

function notice(value, draftStatus = false) {
  return value ? `<p class="mq-notice" role="status" tabindex="-1"${draftStatus ? ' data-candidate-draft-status' : ''}>${text(value)}</p>` : '';
}

/** Swap only the presentation in the existing app shell. Called after candidate entry is authorized. */
export function activateCandidateView() {
  guardQuizAdvanceTap(document.getElementById('modal-content'),
    '[data-action="open-intro"], [data-action="candidate-draft-intro"]');
  const banner = document.querySelector('.hero-banner');
  const nav = document.getElementById('nav-logo').closest('nav');
  const tests = document.getElementById('tests-section');
  const history = document.getElementById('history-section');
  const footer = document.querySelector('footer');
  document.title = 'MindQuiz 心测';
  document.body.classList.add('mq-product');
  installCandidateBrand(document);
  const skip = document.createElement('a');
  skip.className = 'mq-skip-link';
  skip.href = '#tests-section';
  skip.textContent = '跳到测试';
  document.body.prepend(skip);
  tests.tabIndex = -1;

  nav.innerHTML = `<div class="mq-shell mq-sitebar">
    <a class="mq-brand" href="#candidate-home" aria-label="MindQuiz 心测首页">${candidateWordmark()}</a>
    <div class="mq-site-nav"><a href="#tests-section">探索测试</a><a href="#history-section">本机历史</a><a href="#candidate-privacy">方法与隐私</a></div>
  </div>`;
  banner.id = 'candidate-home';
  banner.className = 'mq-shell mq-hero';
  banner.parentElement.className = '';
  const hero = banner.closest('section');
  hero.className = 'mq-hero-section';
  hero.setAttribute('aria-labelledby', 'candidate-hero-heading');
  banner.innerHTML = `<div>
    <h1 id="candidate-hero-heading">慢一点，认识自己。</h1>
    <p>用几分钟探索故事里的自己，或想一想日常里的沟通、休息和选择。做完就能看到依据和一个小建议。</p>
  </div>`;

  const directory = tests.firstElementChild;
  directory.className = 'mq-shell';
  directory.firstElementChild.className = 'mq-section-head';
  directory.firstElementChild.innerHTML = '<h2>选一个想探索的主题</h2><p>免登录 · 免费完整报告</p>';
  tests.after(history);
  history.firstElementChild.className = 'mq-shell';
  footer.className = 'mq-footer';
  footer.innerHTML = `<div class="mq-shell" id="candidate-privacy">
    <h2>方法与隐私</h2>
    <p>测试按这次的选择生成报告。开始前可以查看方法与适用范围。</p>
    <p>进度和摘要只在保存时的浏览器和地址可见。重启后端口可能会变，清除当前地址的记录不会清除其他地址的记录。</p>
    <p>开启本机续答后，最后一次保存起 24 小时内可恢复。草稿包含题号和选项。下次打开这项测试时会尝试清除过期草稿。</p>
    <p>结果摘要需主动保存，包含测试和结果名称、标识、保存时间与版本。在「本机历史」中移除摘要，不会删除续答进度。遇到无法识别的记录时，暂停改写和清除，避免误删。</p>
  </div>`;
}

export function renderCandidateCatalog(tests, container) {
  container.className = 'mq-directory';
  if (!tests.length) {
    container.innerHTML = '<p class="mq-directory-empty" role="status">暂无可用测试，请稍后再来。</p>';
    return;
  }
  container.innerHTML = tests.map(test => {
    const topic = candidateTopic(test.id);
    const teaser = test.id === 'spirit-animal' && test.reportKind === 'character'
      ? '森林里天色渐暗，来时的路已经看不清。你会怎么走？' : test.summary;
    return `<button type="button" class="test-card mq-test${topic ? '' : ' mq-test-no-cover'}" data-action="open-intro" data-topic="${text(test.id)}" data-test-id="${text(test.id)}">
      ${topic ? `<span class="mq-card-art" aria-hidden="true"><img class="mq-cover" data-catalog-src="${text(topic.cover)}" alt="" width="780" height="520" decoding="async"></span>` : ''}
      <span class="mq-test-text"><span class="mq-category">${text(test.claimStatus)}</span><strong>${text(test.name)}</strong><span>${text(teaser)}</span></span>
      <span class="mq-metadata">${test.questions.length} 题 · 约 ${text(test.duration)} 分钟</span>
      <span class="mq-arrow" aria-hidden="true">→</span>
    </button>`;
  }).join('');
  whenCatalogVisible(() => {
    for (const image of container.querySelectorAll('img[data-catalog-src]')) {
      image.src = image.dataset.catalogSrc;
      delete image.dataset.catalogSrc;
      artworkFallback(image.closest('.mq-test'));
    }
  });
}

export function stageBar(action = 'close-modal', label = '返回测试目录') {
  return `<div class="mq-stage-bar"><div class="mq-shell mq-sitebar">
    <span class="mq-brand">${candidateWordmark()}</span>
    <button class="mq-link" type="button" data-action="${action}">${label}</button>
  </div></div>`;
}

export function showReportReturn(container, back) {
  const row = document.createElement('div');
  row.className = 'mq-return';
  row.innerHTML = `<button type="button" class="mq-link" data-report-return aria-describedby="mq-return-hint">返回上一份报告</button>
    <span id="mq-return-hint">开始下一项、返回目录或刷新后，上一份完整报告会关闭。</span>`;
  row.querySelector('button').addEventListener('click', back, { once: true });
  const main = container.querySelector('.mq-intro-main');
  main.querySelector('h2').after(row);
  // A preview adds a second way out. Keep Start with the time commitment,
  // before the longer audience notes. Resume already sits beside the title.
  if (main.querySelector('[data-action="start-test"]')) {
    main.querySelector('.mq-save-hint').after(main.querySelector('.mq-intro-copy'));
  }
  return row;
}

export function renderCandidateIntro(test, container, { progress = null, notice: message = '' } = {}) {
  // Listen before the first Start or Resume touch, not only after it redraws.
  guardQuizAdvanceTap(container);
  useTopic(container, test.id);
  const topic = candidateTopic(test.id);
  container.innerHTML = `${stageBar()}
  <div class="mq-shell mq-stage mq-intro-grid">
    <div class="mq-intro-main">
      <p class="mq-category">${text(test.claimStatus)}</p>
      <h2 id="test-modal-title" data-quiz-heading tabindex="-1">${text(test.name)}</h2>
      ${notice(message)}
      <p class="mq-lead">${text(test.summary)}</p>
      <dl class="mq-facts"><div><dt>题目</dt><dd>${test.questions.length} 题</dd></div><div><dt>时间</dt><dd>约 ${text(test.duration)} 分钟</dd></div><div><dt>报告</dt><dd>免登录 · 免费完整报告</dd></div></dl>
      <div class="mq-intro-copy"><h3>适合谁</h3><p>${text(test.audience)}</p><h3>做完会看到什么</h3><p>${text(test.purpose)}</p></div>
      <div class="mq-actions">
        ${progress ? `<p class="mq-resume-count">已答 ${text(progress.count)} / ${test.questions.length} 题 · <span>回到第 ${text(progress.question)} 题</span></p>
          <button type="button" class="mq-button mq-primary" data-action="resume-test">继续答题</button>
          <button type="button" class="mq-button" data-action="restart-test">清除进度并重答</button>` : '<button type="button" class="mq-button mq-primary" data-action="start-test">开始答题</button>'}
      </div>
      <p class="mq-save-hint">草稿和摘要需主动保存到本机。浏览器后退或刷新时，未保存的选择会丢失。</p>
    </div>
    <aside class="mq-aside"><h3>方法与使用范围</h3><p>${text(test.method)}</p><p>${text(test.limitations)}</p>
      ${topic ? `<div class="mq-intro-art" aria-hidden="true">${cover(topic.cover, 'mq-cover')}</div>` : ''}
    </aside>
  </div>`;
  if (progress) {
    const actions = container.querySelector('.mq-intro-main > .mq-actions');
    const anchor = container.querySelector('.mq-intro-main > .mq-notice') || container.querySelector('.mq-intro-main > h2');
    anchor.after(actions);
  }
  artworkFallback(container);
}

export function renderCandidateQuestion(test, index, selectedOption, container, {
  answeredCount = 0, error = '', draftEnabled = false, showDraftControl = false, notice: message = '', renderVisual,
} = {}) {
  guardQuizAdvanceTap(container);
  const question = test.questions[index];
  const task = test.responsePrompt ?? (index ? '' : '选一项后继续。');
  const hint = showDraftControl
    ? task + (index ? '用「上一题」修改。' : '') + '浏览器后退会退出答题。'
    : test.responsePrompt ?? '选中一项后继续。你可以返回修改。';
  const total = test.questions.length;
  const label = index + 1 === total ? '查看结果' : '下一题';
  const visual = question.visual && renderVisual ? renderVisual(question.visual) : '';
  useTopic(container, test.id);
  container.innerHTML = `${stageBar('close-modal', '退出答题')}
  <div class="mq-shell mq-stage mq-question-grid">
    <aside class="mq-aside mq-progress">
      <p class="mq-progress-name">${text(test.name)}</p>
      <label for="candidate-progress">第 <span data-quiz-current>${index + 1}</span> 题 / 共 ${total} 题</label>
      <progress id="candidate-progress" value="${answeredCount}" max="${total}">${answeredCount} / ${total}</progress>
      <p class="mq-quiet">已答 <span data-quiz-answered>${answeredCount}</span> 题</p>
    </aside>
    <div class="mq-question-body">
      <h2 id="test-modal-title" data-quiz-heading tabindex="-1">${text(question.question)}</h2>
      <p id="candidate-question-hint" class="mq-hint">${text(hint)}</p>${visual ? `\n      ${visual}` : ''}
      <div class="mq-options" role="group" aria-labelledby="test-modal-title" aria-describedby="candidate-question-hint">
        ${question.options.map((option, optionIndex) => {
          const choiceVisual = option.visual && renderVisual ? renderVisual(option.visual, { compact: true }) : '';
          const choiceText = `<span>${text(option.text)}</span>`;
          const choiceContent = choiceVisual ? `<span class="mq-logic-option-content">${choiceVisual}${choiceText}</span>` : choiceText;
          return `<button type="button" class="option-btn mq-option${selectedOption === optionIndex ? ' selected' : ''}${choiceVisual ? ' mq-logic-option--visual' : ''}" data-action="select-option" data-option-index="${optionIndex}" data-option-id="${text(option.id)}" aria-pressed="${selectedOption === optionIndex}">
          <span class="mq-option-marker" aria-hidden="true"></span>${choiceContent}
        </button>`;
        }).join('')}
      </div>
      <p id="candidate-question-error" class="mq-error" role="alert"${error ? '' : ' hidden'}>${text(error)}</p>
      <div class="mq-actions mq-quiz-actions">
        <button type="button" class="mq-button" data-action="go-back" ${index === 0 ? 'disabled' : ''}>上一题</button>
        <button type="button" class="mq-button mq-primary" data-action="next-question">${label}</button>
      </div>
      ${showDraftControl ? `<div class="mq-draft"><label><input type="checkbox" data-action="candidate-draft" aria-describedby="candidate-draft-hint"${draftEnabled ? ' checked' : ''}> 在本机保留进度（24 小时）</label><p id="candidate-draft-hint">保存成功后，用同一浏览器和地址从介绍页继续。取消勾选可清除进度。</p></div>` : ''}
      ${notice(message, showDraftControl)}
    </div>
  </div>`;
}

const reportFormats = {
  character: {
    summary: '这次的选择给了故事角色一些线索。',
    heading: '角色怎样行动',
    card: '<button type="button" class="mq-button mq-primary" data-action="candidate-share">预览邀请卡</button>',
    sections: [
      ['evidence', '这次的选择'],
      ['example', '在什么情境下有用'],
      ['action', '带走一个角色动作'],
      ['strength', '做得顺手的地方'],
      ['limitation', '可能的局限'],
    ],
  },
  communication: {
    summary: '从这次的选择里，看看你通常怎样开启一段对话。',
    heading: '试着开口',
    sections: [
      ['evidence', '计入这一开场方式的选择'],
      ['example', '放进一段真实对话'],
      ['action', '下一次怎么开口'],
      ['strength', '这样回应能帮上什么忙'],
      ['limitation', '什么时候可以换个说法'],
    ],
  },
  reflection: {
    summary: '从这次的选择里，回看哪些近期片段让你觉得满足。',
    heading: '把结果放回最近的生活',
    sections: [
      ['evidence', '让你留意到这个主题的选择'],
      ['example', '回看一个近期片段'],
      ['action', '给这一周留一个小行动'],
      ['strength', '做完可以留意什么'],
      ['limitation', '生活变化时怎样理解结果'],
    ],
  },
  'social-recovery': {
    summary: '从这几次选择里看看，今天可以留出怎样的休息。',
    heading: '给今天留一个恢复安排',
    sections: [
      ['evidence', '你选过的安排'],
      ['example', '放进一个最近的情境'],
      ['action', '今天可以怎么试'],
      ['strength', '试过以后可以留意'],
      ['limitation', '什么时候换个安排'],
    ],
  },
  'team-contribution': {
    summary: '从这几个团队情境里看看，下一次你愿意先补上哪一步。',
    heading: '把这一步放进团队任务',
    sections: [
      ['evidence', '这次你选择的贡献'],
      ['example', '什么时候用得上'],
      ['action', '下次可以实际做什么'],
      ['strength', '怎样知道这个动作有用'],
      ['limitation', '什么时候先换一步'],
    ],
  },
};

function scoreExplanation(test, winner) {
  const { score, primary, contributions, counted } = winner.basis;
  const numbered = contributions[0]?.questionNumber !== undefined;
  const secondary = contributions.length - primary;
  const counts = [primary && `${primary} 次主分`, secondary && `${secondary} 次辅分`].filter(Boolean);
  const source = (counts.length === 1 ? '全部来自 ' : '来自 ') +
    counts.map((count, i) => `<span>${count}${i === counts.length - 1 ? '。' : ''}</span>`).join('和 ');
  const note = counted ? `${test.questions.length} 题中选了 ${score} 次，共 ${score} 分。`
    : winner.conversation ? `这一组选择计入「${text(winner.name)}」。${score} 分${source}`
      : `${text(winner.name)}的 ${score} 分${source}`;
  const rule = counted ? '每次选择只给一个方向加 1 分。次数相同且最多的方向并列。'
    : numbered
      ? '同一个选择可以给几个方向加分。得分最多的方向记主分，其他有分的方向记辅分。两种分都算，总分同为最高时并列。分数只用于这次排序。'
      : '同一个选择可以给多个角色加分。拿到这个选项最高分的角色记主分，其他有加分的角色记辅分。最后按总分选出角色。';
  const split = !counted && !primary && numbered
    ? '<p>这次没有一题给这个方向主分。分散在几题里的辅分相加，也能达到最高分。</p>' : '';
  const breakdown = `<details class="mq-breakdown">
      <summary>查看全部 ${contributions.length} 次加分</summary>
      <p>${rule}</p>${split}
      <ul>${contributions.map(item => {
        const number = numbered ? `<small>第 ${item.questionNumber} 题</small>` : '';
        let also = '';
        if (numbered && !item.primary) {
          const question = test.questions[item.questionNumber - 1];
          const { scores } = question.options.find(option => option.id === item.optionId);
          const top = Math.max(...Object.values(scores));
          const names = Object.keys(scores).filter(key => scores[key] === top).map(key => test.results[key].name);
          also = `<small>同一选择还给「${text(names.join('」「'))}」<strong>主分 +${top}</strong></small>`;
          const chat = winner.key === 'freedom' && item.optionId === 'H-02-A';
          const opener = winner.key === 'fox' && item.optionId === 'A-06-B';
          if (chat || opener) {
            also += `<small>这是题库预设的关联。单凭这次选择，无法判断${chat ? '你聊天时是否想探索新事物' : '你聊开气氛时是否在寻找新办法'}。</small>`;
          }
        }
        const weight = counted ? '<b>+1 分</b>' : `<b>${item.primary ? '主分' : '辅分'} +${item.weight}</b>`;
        return `<li><div>${number}${weight}</div><span>${text(item.text)}</span>${also}</li>`;
      }).join('')}</ul>
    </details>`;
  return { note, breakdown };
}

function reportEvidence(test, evidence, basis) {
  const numbered = basis?.contributions[0]?.questionNumber !== undefined;
  return `<ul class="mq-evidence-list${numbered ? ' mq-result-rationale' : ''}">${evidence.map(signal => {
    const question = test.questions.find(question => question.id === signal.questionId);
    const option = test.reportKind === 'communication' && question?.options.find(option => option.id === signal.optionId);
    const auxiliary = option && Object.values(option.scores).some(weight => weight > signal.weight);
    const contribution = basis?.contributions.find(row => row.optionId === signal.optionId);
    const label = basis?.counted ? '+1 分' : `${contribution?.primary ? '主分' : '辅分'} +${signal.weight}`;
    return `<li data-option-id="${text(signal.optionId)}">
      <strong>${text(signal.text)}</strong><span>${text(question?.question)}</span>
      ${contribution ? `<span class="mq-weight">${numbered ? `第 ${contribution.questionNumber} 题 · ` : ''}${label}</span>` : ''}
      ${auxiliary ? '<span>按规则给这一方式加辅分。</span>' : ''}
    </li>`;
  }).join('')}</ul>`;
}

function reportArtwork(winner) {
  const art = candidateCharacterArt(winner.key);
  return art ? `<figure class="mq-result-art">${cover(art, 'mq-cover', `${winner.name}的原创角色插画`)}</figure>` : '';
}

// The first two examples can both be wishes. Show the memory behind
// the look-back prompt without changing the saved report or ranking.
function recallSource(test, winner) {
  if (test.versions?.report !== 'happiness-source-p02-r02-report-v5' ||
      winner.key === 'freedom' || winner.preferenceOnly || winner.secondaryRecall) return '';
  const memory = winner.basis?.contributions.find(row =>
    row.primary && ['H-01', 'H-05', 'H-06'].includes(row.questionId));
  if (!memory || winner.evidence.some(row => row.optionId === memory.optionId)) return '';
  return `<span class="mq-hint" data-recall-source>第 ${memory.questionNumber} 题 · 主分 +${memory.weight}<br>你选了「${text(memory.text)}」。</span>`;
}

function reportEntry(test, winner, format, tied) {
  const roleCaption = test.reportKind === 'character' && winner.headline !== winner.name ? winner.headline : '';
  const score = winner.basis && scoreExplanation(test, winner);
  const numbered = winner.basis?.contributions[0]?.questionNumber !== undefined;
  const caption = numbered && tied ? (winner.conversation?.detail ?? winner.headline) : (tied || !winner.basis) && roleCaption;
  function block([key, heading]) {
    if (key === 'evidence' && !winner.evidence.length) return '';
    if (key === 'example' && winner.sceneFrom) {
      const cue = winner.basis.contributions.find(row => row.optionId === winner.sceneFrom);
      heading = `从第 ${cue.questionNumber} 题续写一幕${cue.primary ? '' : '（辅分）'}`;
    }
    if (key === 'action' && winner.sceneFrom) heading = '想试试这一招吗？';
    if (key === 'example' && test.reportKind === 'reflection' &&
        (winner.preferenceOnly || winner.secondaryRecall || winner.personalAction)) {
      heading = '想象一个你期待的片段';
    }
    let picker = '';
    const choices = winner.openings ?? winner.breaks ?? winner.steps;
    if (choices && key === 'example') {
      const label = winner.steps ? '选件事，试着记一笔' : winner.breaks ? '挑个时候歇一歇' : '选个场景试着说';
      const [first] = choices;
      const multiple = choices.length > 1;
      heading = multiple ? label : `第 ${first.questionNumber} 题 · ${text(first.topic)}`;
      if (multiple) {
        picker = `<select class="${winner.steps ? 'mq-team-step' : winner.breaks ? 'mq-break-choice' : 'mq-conversation'}" aria-label="${label} · ${text(winner.name)}">${choices.map(row =>
          `<option value="${text(row.optionId)}">${row.questionNumber}. ${text(row.topic)}</option>`).join('')}</select><span class="mq-hint" data-practice-choice hidden></span>`;
      }
    }
    if (winner.steps && key === 'action') heading = '可以这样记';
    if (winner.openings && key === 'action') heading = '试读一句，换成自己的话';
    const decision = key === 'example' && winner.decisionFrom &&
      winner.basis.contributions.find(row => row.primary && row.questionId === winner.decisionFrom);
    const source = decision
      ? `<span class="mq-hint" data-decision-source>第 ${decision.questionNumber} 题也选了「${text(decision.text)}」，主分 +${decision.weight}。</span>`
      : key === 'example' ? recallSource(test, winner) : '';
    const content = key === 'evidence' ? reportEvidence(test, winner.evidence, winner.basis) :
      `<p${key === 'action' && choices ? ' aria-live="polite" aria-atomic="true"' : ''}>${text(winner[key])}</p>`;
    return `<section class="mq-report-block${key === 'action' ? ' mq-action-note' : ''}" data-report-block="${key}">
        <h4>${heading}</h4>${picker}${source}${content}
        ${key === 'action' && winner.personalAction ? `
          <div class="mq-copy-action">
            <button type="button" class="mq-link" data-action="candidate-copy-action" aria-label="复制这条建议 · ${text(winner.name)}">复制这条建议</button>
            <span class="mq-hint" role="status"></span>
          </div>` : ''}
      </section>`;
  }
  const context = ([key]) => key === 'strength' || key === 'limitation';
  const sections = numbered ? format.sections.filter(row => !context(row)) : format.sections;
  return `<article class="mq-result-entry" data-result-key="${text(winner.key)}">
    <div class="mq-result-entry-head">
      <h3 data-result-heading tabindex="-1">${text(tied ? winner.name : winner.conversation ? '这些选择怎样计分？' : winner.basis ? `为什么是${winner.name}？` : format.heading)}</h3>
      ${caption ? `<p class="mq-result-headline">${text(caption)}</p>` : ''}
      ${(tied || winner.basis) && !numbered && winner.rationale ? `<p class="mq-result-rationale">${text(winner.rationale)}</p>` : ''}
      ${score ? `<p class="mq-score-note">${score.note}</p>` : ''}
      ${winner.preferenceOnly ? '<p class="mq-preference-note">这一项的分数都来自你想做的事或打动你的话。即使最近没有这样的经历，也可以从这个愿望出发。</p>' : ''}
      ${winner.secondaryRecall ? '<p class="mq-preference-note">主分来自愿望或打动你的话。回忆题只按规则加辅分。</p>' : ''}
    </div>
    ${tied && test.reportKind === 'character' ? reportArtwork(winner) : ''}
    ${sections.map(block).join('')}
    ${numbered ? `<details class="mq-context"><summary>${winner.sceneFrom ? '这个角色还有哪些长处和局限？' : '什么时候适合，什么时候换个做法？'}</summary>
      ${format.sections.filter(context).map(block).join('')}</details>` : ''}
    ${score?.breakdown ?? ''}
    ${tied ? '<div class="mq-result-return"><button class="mq-link" type="button" data-action="candidate-report-top">返回并列结果</button></div>' : ''}
  </article>`;
}

function reportNear(test, near) {
  if (!near.length) return '';
  return `<section class="mq-near-results">
    <h3>还有接近的方向</h3>
    <p>以下方向与最高分相差 ${test.nearScoreGap} 分。可以结合当时的情境比较。</p>
    ${near.map(result => `<article data-near-key="${text(result.key)}">
      <h4>${text(result.name)}${result.basis ? ` · ${result.basis.score} 分` : ''}</h4>
      ${result.conversation ? `<p>${text(result.conversation.detail)}</p>` : ''}
      <p>${text(result.action)}</p>
      ${reportEvidence(test, result.evidence, result.basis)}
      ${result.basis ? scoreExplanation(test, result).breakdown : ''}
    </article>`).join('')}
  </section>`;
}

function relatedCard(item) {
  const topic = candidateTopic(item.id);
  const id = text(item.id);
  return `<button type="button" class="mq-next-card" data-action="open-recommend" data-topic="${id}" data-test-id="${id}"
      aria-labelledby="mq-name-${id}" aria-describedby="mq-scene-${id} mq-time-${id}">
    ${topic ? `<span class="mq-next-art" aria-hidden="true">${cover(topic.cover, 'mq-cover')}</span>` : ''}
    <span class="mq-next-text">
      <strong id="mq-name-${id}">${text(item.name)}</strong>
      <span id="mq-scene-${id}">${text(topic?.scene || item.summary)}</span>
      <span class="mq-next-meta" id="mq-time-${id}"><span>${item.questions.length} ${text(topic?.unit || '题')} · 约 ${text(item.duration)} 分钟</span>
        <span>先看介绍 <span aria-hidden="true">→</span></span></span>
    </span>
  </button>`;
}

function actionHint(winners, near) {
  const actions = winners.filter(winner => winner.personalAction);
  if (!actions.length) return '';
  if (actions.length === winners.length && !near.length) {
    return '<p class="mq-hint">历史只显示通用建议。本次建议可单独复制。</p>';
  }
  return `<p class="mq-hint">历史只显示通用建议。${actions.map(winner =>
    `<button type="button" class="mq-link" data-action="candidate-find-action" data-winner-key="${text(winner.key)}">查看可复制的建议 · ${text(winner.name)}</button>`
  ).join('')}</p>`;
}

export function renderCandidateResult(test, report, container, { saved = false, notice: message = '', relatedTests = [] } = {}) {
  const { winners, near = [] } = report;
  const tied = winners.length > 1;
  const format = reportFormats[test.reportKind];
  const roleCard = !tied && winners[0].basis && format.card;
  const heroArt = !tied && test.reportKind === 'character' ? reportArtwork(winners[0]) : '';
  const related = relatedTests.filter(item => item.id !== test.id);
  const first = winners[0];
  const conversation = !tied && first.conversation;
  const lead = first.basis
    ? (tied ? '点选下方名称，查看每一项对应的选择。' : conversation?.detail ?? first.headline)
    : (tied ? '这些结果在本次选择中的分数相同。可选择一个结果查看依据。' : first.rationale || format.summary);
  useTopic(container, test.id);
  container.innerHTML = `${stageBar()}
  <div class="mq-shell mq-stage">
    <header class="mq-report-heading${heroArt ? ' mq-report-with-art' : ''}">
      <div>
        <p class="mq-category">${text(test.claimStatus)}结果</p>
        <h2 id="test-modal-title" data-quiz-heading tabindex="-1">${conversation ? text(conversation.title) : tied ? '并列结果' : text(winners[0].name)}</h2>
        ${tied ? `<button type="button" class="mq-link" data-action="candidate-report-actions">${report.counts ? '跳到分享预览' : '跳到分享与保存'}</button>` : ''}
        ${roleCard ? `<p class="mq-result-headline">${text(winners[0].headline)}</p>${roleCard}`
          : `<p class="mq-lead">${text(lead)}</p>`}
        ${tied && winners[0].basis ? `<p class="mq-tie-score">${winners.length} 个方向各得 ${winners[0].basis.score} 分</p>` : ''}
        ${near.length ? '<p class="mq-hint">还有相差 1 分的选法，依据与建议见下方。</p>' : ''}
        ${tied ? `<ul class="mq-winner-list" aria-label="本次并列结果">${winners.map(winner => `<li><button type="button" data-action="candidate-report-jump" data-winner-key="${text(winner.key)}">${text(winner.name)}</button></li>`).join('')}</ul>` : ''}
      </div>
      ${heroArt}
    </header>
    <div class="mq-report-grid">
      <div class="mq-report-entries">${winners.map(winner => reportEntry(test, winner, format, tied)).join('')}
        ${reportNear(test, near)}
        <div class="mq-report-tools">
          ${actionHint(winners, near)}
          <div class="mq-summary-check" hidden>
            <button type="button" class="mq-link" data-check-summary aria-expanded="false" aria-controls="mq-local-summary">核对本机历史</button>
            <p id="mq-local-summary" class="mq-hint" aria-live="polite" aria-atomic="true"></p>
          </div>
          <div class="mq-actions">${roleCard ? '' : '<button type="button" class="mq-button" data-action="candidate-share">预览分享</button>'}<button type="button" class="mq-button" data-action="candidate-save"${saved ? ' disabled' : ''}>${saved ? '已保存摘要' : '保存结果摘要'}</button></div>
          <p class="mq-save-hint">结果摘要只包含测试和最高分结果的名称与标识、保存时间，以及题目、计分和解释版本。续答进度单独保存。</p>
          ${notice(message)}
        </div>
      </div>
      <aside class="mq-aside"><h3>结果如何计算</h3><p>${text(test.method)}</p><h3>使用范围</h3><p>${text(test.limitations)}</p>
        <details class="mq-versions"><summary>本次内容版本</summary><p>题目 ${text(report.version.content)}<br>计分 ${text(report.version.scoring)}<br>解释 ${text(report.version.report)}</p></details>
      </aside>
    </div>
    ${related.length ? `<section class="mq-related" aria-labelledby="mq-next-title">
      <h3 id="mq-next-title">继续探索</h3>
      <p class="mq-hint">先看看介绍，开始下一项前还能回到这份报告。</p>
      <div class="mq-next-grid">${related.map(relatedCard).join('')}</div>
    </section>` : ''}
    <div class="mq-actions"><button type="button" class="mq-button" data-action="restart-test">重新测试</button><button type="button" class="mq-button" data-action="close-modal">返回目录</button></div>
  </div>`;
  artworkFallback(container);
}

function completedDate(record) {
  const date = new Date(record.completedAt);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }).format(date) : '时间未记录';
}

export function renderCandidateHistory(rows, container, { notice: message = '', partial = false, readable = true } = {}) {
  const total = rows.length;
  container.innerHTML = `<div class="mq-section-head"><h2 tabindex="-1">本机历史</h2></div>
    ${notice(message)}
    ${!readable ? '<button type="button" class="mq-button" data-action="candidate-retry-history">重新读取本机历史</button>'
      : total ? `<ul class="mq-history-list">${rows.map(({ record, ordinal, count, practices }, index) => `<li>
      <div>
        <button type="button" class="mq-link" data-action="candidate-history" id="mq-history-${ordinal}-${text(record.testId)}" data-record-id="${text(record.testId)}" aria-describedby="mq-record-${index}">${text(record.testName)} · ${text(historyResultName(record))}</button>
        <small id="mq-record-${index}"><span>${text(completedDate(record))}</span><span>${count > 1 ? `同一测试第 ${ordinal + 1} 条` : practices.length ? '摘要与小行动' : '查看结果摘要'}</span></small>
      </div>
      ${total > 1 && !partial ? `<button type="button" class="mq-link mq-remove" data-action="candidate-remove-one" aria-expanded="false" aria-label="移除第 ${index + 1} 条摘要，${text(historyResultName(record))}">移除</button>` : ''}
    </li>`).join('')}</ul>` : partial ? '' : '<p>当前地址还没有摘要。重启后如果换了端口，旧记录可能仍在原地址。</p>'}
    ${total && !partial ? `<button type="button" class="mq-link mq-remove" data-action="candidate-clear-history" aria-expanded="false">清除全部 ${total} 条摘要</button>` : ''}
    <div class="mq-draft-lookup">
      <button type="button" id="mq-find-drafts" class="mq-button" data-action="candidate-find-drafts" aria-expanded="false" aria-controls="mq-draft-results" aria-describedby="mq-draft-hint">查找本机进度</button>
      <p id="mq-draft-message" aria-live="polite"></p>
      <div id="mq-draft-results" hidden></div>
      <p class="mq-hint" id="mq-draft-hint">续答进度单独保存。查找会显示当前地址可续答的测试名称。要清除进度，请打开对应的测试介绍，选择「清除进度并重答」。</p>
    </div>`;
}

export function renderRemovalPrompt(button, row, total) {
  const panel = document.createElement('div');
  panel.className = 'mq-remove-panel';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-labelledby', 'mq-remove-question');
  const label = row?.record.winners.length === 1
    ? historyResultName(row.record) : row?.record.testName;
  const subject = row
    ? `移除当前地址第 ${row.index + 1} 条「${text(label)}」摘要吗？`
    : `清除当前地址的全部 ${total} 条摘要吗？`;
  panel.innerHTML = `<p id="mq-remove-question">${subject}</p>
    <p id="mq-remove-effect" class="mq-hint">${row ? '只移除本条，无法恢复。' : '移除后无法恢复。'}续答进度保留。</p>
    <div class="mq-actions">
      <button type="button" class="mq-button" data-action="candidate-remove-cancel" aria-describedby="mq-remove-question mq-remove-effect">取消</button>
      <button type="button" class="mq-button" data-action="candidate-remove-confirm" aria-describedby="mq-remove-question mq-remove-effect">${row ? '确认移除' : '确认清除全部'}</button>
    </div>`;
  button.setAttribute('aria-expanded', 'true');
  button.after(panel);
  const cancel = panel.querySelector('button');
  cancel.focus({ preventScroll: true });
  const target = panel.offsetHeight + 28 > innerHeight ? cancel.parentElement : panel;
  target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  return panel;
}

export function localSummaryText(history, testId) {
  if (!history.readable) return '暂时无法读取本机历史。请稍后再核对。';
  if (history.partial) return '部分摘要无法识别，暂时无法核对这项测试。';
  const matches = history.records.filter(record => record.testId === testId);
  if (matches.length > 1) return '这项测试有多条摘要。请在本机历史中逐条核对。';
  if (!matches.length) return '当前地址没有这项测试的摘要。';
  const [record] = matches;
  return `本机上次保存（${completedDate(record)}）为「${historyResultName(record)}」。`;
}

function historyResultName(record) {
  return record.winners.map(winner => winner.name).join('、');
}

function historyPractices(practices) {
  if (!practices.length) return '';
  return `<div class="mq-practices">
    ${practices.map(({ name }, index) => `<div class="mq-practice">
      <button type="button" data-history-practice aria-expanded="false" aria-controls="mq-practice-${index}">小行动 · ${text(name)}</button>
      <p id="mq-practice-${index}" hidden></p>
    </div>`).join('')}
    <p>小行动来自同版本的通用建议。摘要里没有保存你的选项和得分明细。</p>
  </div>`;
}

export function renderCandidateHistoryRecord(record, container, practices = []) {
  useTopic(container, record.testId);
  container.innerHTML = `${stageBar('close-modal', '返回本机历史')}
  <div class="mq-shell mq-stage">
    <article class="mq-aside mq-history-reader"><p class="mq-category">本机结果摘要</p>
      <h2 id="test-modal-title" data-quiz-heading tabindex="-1">${text(historyResultName(record))}</h2>
      <p>${text(record.testName)} · ${text(completedDate(record))}</p>
      <p>这条摘要显示测试名称、最高分结果、保存时间和版本。你可以查看测试介绍并重新开始。</p>
      <details class="mq-versions"><summary>记录版本</summary><p>题目 ${text(record.version?.content || '未知')}<br>计分 ${text(record.version?.scoring || '未知')}<br>解释 ${text(record.version?.report || '未知')}</p></details>
      ${historyPractices(practices)}
      <div class="mq-actions"><button type="button" class="mq-button mq-primary" data-action="open-recommend" data-test-id="${text(record.testId)}">查看测试介绍</button></div>
    </article>
  </div>`;
}

export function renderCandidateShare(test, report, container, { includeResult = false } = {}) {
  const fields = candidateCardFields(test, report, includeResult);
  const downloadLabel = '下载' + candidateCardLabel(test, fields.variant);
  const names = fields.items.map(item => item.name).join('、');
  const scope = fields.variant === 'tie' ? `将加入全部 ${fields.items.length} 个并列角色\n${names}`
    : fields.variant === 'role' ? `将加入「${names}」。` : '';
  const described = scope ? ' aria-describedby="mq-share-scope"' : '';
  const publicUrl = candidatePublicUrl(test.id);
  const localPreview = /(?:^|\.)localhost$|^(?:\[::1\]|127(?:\.\d{1,3}){3})$/.test(location.hostname);
  const shareNote = publicUrl ? '邀请链接打开测试介绍。卡片内容以预览为准。'
    : `${localPreview ? '本机预览' : '内部体验'}可下载卡片，不会自动发送。暂无公开邀请链接。`;
  useTopic(container, test.id);
  container.innerHTML = `${stageBar('candidate-share-back', '返回结果')}
  <div class="mq-shell mq-stage mq-share-grid">
    <div><h2 id="test-modal-title" data-quiz-heading tabindex="-1">预览分享</h2>
      <p class="mq-lead">${shareNote}</p>
      ${test.reportKind === 'character' ? `<label class="mq-share-select"><input type="checkbox" data-action="candidate-share-toggle"${includeResult ? ' checked' : ''}${described}> 在卡片中加入角色名和插画</label>` : ''}
      ${scope ? `<p id="mq-share-scope">${text(scope)}</p>` : ''}
      <div class="mq-actions">
        <button type="button" class="mq-button mq-primary" data-action="candidate-download" data-download-label="${downloadLabel}"${described}>${downloadLabel}</button>
        ${publicUrl ? '<button type="button" class="mq-button" data-action="candidate-copy-link">复制测试链接</button>' : ''}
      </div>
      <div data-candidate-copy-feedback></div>
      <div data-candidate-download-feedback></div>
    </div>
    <figure class="mq-share-preview">
      <div class="mq-share-art"><p role="status">正在生成卡片预览</p></div>
      <figcaption><p>${text(fields.label)}</p><strong>${text(fields.title)}</strong>
        ${fields.items.length > 1 ? `<p>${text(names)}</p>` : ''}
        ${fields.footer ? `<small>${text(fields.footer)}</small>` : ''}
      </figcaption>
    </figure>
  </div>`;
  const preview = container.querySelector('.mq-share-art');
  // Keep one rendering per share view. A fallback symbol is a successful
  // preview. Only a failed card can be drawn again on an explicit retry.
  let drawing;
  function ensurePreview() {
    if (drawing) return drawing;
    preview.firstElementChild.textContent = '正在生成卡片预览';
    drawing = renderCandidateCardPreview(fields).then(canvas => {
      if (!preview.isConnected) return null;
      preview.replaceChildren(canvas);
      if (canvas.hasAttribute('data-card-art-fallback')) {
        preview.insertAdjacentHTML('beforeend', '<p class="mq-save-hint" role="status">部分插画未能加载。卡片保留角色名称和对应图符。</p>');
      }
      return canvas;
    }).catch(() => {
      drawing = null;
      if (preview.isConnected) preview.firstElementChild.textContent = '图片预览暂时不可用。你可以重试下载。';
      return null;
    });
    return drawing;
  }
  ensurePreview();
  return ensurePreview;
}

export function renderCandidateCopyFeedback(url, container, copied) {
  const feedback = container.querySelector('[data-candidate-copy-feedback]');
  if (copied) {
    feedback.innerHTML = notice('已复制测试介绍链接。');
    return container.querySelector('[data-action="candidate-copy-link"]');
  }
  feedback.innerHTML = `${notice('浏览器无法复制，可手动复制下方链接。')}
    <label class="mq-copy-field">手动复制测试链接 <input type="url" data-candidate-copy-value readonly value="${text(url)}"></label>`;
  return feedback.querySelector('input');
}

export function renderCandidateDownloadFeedback(container, { pending = false, message = '' } = {}) {
  const button = container.querySelector('[data-action="candidate-download"]');
  button.disabled = pending;
  button.textContent = pending ? '正在生成图片' : button.dataset.downloadLabel;
  container.querySelector('[data-candidate-download-feedback]').innerHTML = notice(message);
}
