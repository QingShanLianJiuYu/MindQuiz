import { samples } from './questions.js';
import { reports } from './reports.js';
import { findIncomplete, fixtureVersion, resultExamples, score } from './scoring.js';
import { readDraft, writeDraft, clearDraft } from './storage.js';

const details = {
  'spirit-animal': {
    title: '你的灵魂动物是什么？',
    label: '灵魂动物',
    kind: '趣味角色',
    time: '约 3 分钟',
    intro: '用十个想象场景，找到一个与你这次选择接近的动物角色。',
    outcome: '你会看到接近的角色、支持它的选择，以及一次可以尝试的小行动。',
    example: '如果本次结果是猫头鹰，可以试着在决定前先补齐一个事实。',
    limit: '角色来自这次选择的趣味规则，可以随情境和答案改变。',
    invitation: '去看看你的灵魂动物',
    reportSections: ['角色小传', '带走一个角色动作', '理解角色的边界'],
    mark: 'paw',
  },
  'communication-style': {
    title: '你的沟通风格是什么？',
    label: '沟通风格',
    kind: '行为反思',
    time: '约 2 分钟',
    intro: '想象群聊、会议和分歧中的选择，整理你惯用的表达与倾听方式。',
    outcome: '你会看到一次沟通倾向提醒和可以放进下一次对话的尝试。',
    example: '如果你经常先说重点，可以再问一句对方有没有别的顾虑。',
    limit: '答案只描述这些情境中的做法，情境和对话对象都可能影响偏好。',
    invitation: '试试你的沟通方式',
    reportSections: ['这个做法可能出现在哪里', '下次对话可以试试', '换个场景时'],
    mark: 'talk',
  },
  'happiness-source': {
    title: '你的幸福感来源于什么？',
    label: '幸福感来源',
    kind: '生活反思',
    time: '约 2 分钟',
    intro: '回看你重视的生活片段，想一想接下来可以为哪件小事留点时间。',
    outcome: '你会看到当前选择偏向的生活线索，并获得一项可以自选的小练习。',
    example: '如果你这次更看重陪伴，可以约一位信任的人聊十分钟。',
    limit: '结果用于日常反思，幸福感会随处境与时间变化。',
    invitation: '看看近期在意的生活线索',
    reportSections: ['看一个生活片段', '给这周留个小位置', '这条线索会变化'],
    mark: 'sun',
  },
};

const palettes = {
  a: { asset: 'warm-pages', paper: '#f8efe5', ink: '#2f252c', accent: '#763e4d', mist: '#efded2' },
  b: { asset: 'clear-record', paper: '#f7faff', ink: '#142138', accent: '#173eb0', mist: '#dce8fb' },
  c: { asset: 'character-field', paper: '#fff9e7', ink: '#241d32', accent: '#43245e', mist: '#f8cf67' },
};

const markers = {
  paw: '<circle cx="12" cy="7" r="2.2"/><circle cx="6.5" cy="10.5" r="2.2"/><circle cx="17.5" cy="10.5" r="2.2"/><path d="M8 17c0-2.3 1.8-4.5 4-4.5s4 2.2 4 4.5c0 1.4-1 2.1-2.2 1.7l-1.8-.5-1.8.5C9 19.1 8 18.4 8 17Z"/>',
  talk: '<path d="M4 7.5C4 6.7 4.7 6 5.5 6h13c.8 0 1.5.7 1.5 1.5v6c0 .8-.7 1.5-1.5 1.5H11l-4 3v-3H5.5c-.8 0-1.5-.7-1.5-1.5Z"/><path d="M8 10.5h8"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  arrow: '<path d="M5 12h13m-5-5 5 5-5 5"/>',
};

const main = document.querySelector('main');
const sessions = new Map();
const completed = new Map();
const routeNotices = new Map();
let direction = getDirection();
let cardPersonalized = false;
let viewedShareId = null;

function getDirection() {
  const requested = new URLSearchParams(location.search).get('direction');
  return Object.hasOwn(palettes, requested) ? requested : 'a';
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
}

function glyph(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${markers[name]}</svg>`;
}

function artwork(className = '') {
  return `<img class="artwork ${className}" src="artwork/${palettes[direction].asset}.webp" alt="" width="1200" height="800" decoding="async">`;
}

function getRoute() {
  const [view = 'home', id] = location.hash.slice(1).split('/');
  return { view: view || 'home', sample: samples.find(item => item.id === id) };
}

function go(view, sample) {
  const hash = '#' + [view, sample?.id].filter(Boolean).join('/');
  if (location.hash === hash) render();
  else location.hash = hash;
}

function focusHeading() {
  const heading = main.querySelector('h1');
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function notice(message, cls = '') {
  return message ? `<p class="notice ${cls}" role="status">${escapeHtml(message)}</p>` : '';
}

function action(text, actionName, className = 'primary', attrs = '') {
  return `<button class="button ${className}" type="button" data-action="${actionName}" ${attrs}>${text}</button>`;
}

function link(text, href, className = 'text-link') {
  return `<a class="${className}" href="${href}">${text}</a>`;
}

function path(view, sample) {
  return '#' + view + '/' + sample.id;
}

function sampleItems(choices) {
  return choices.map(sample => {
    const item = details[sample.id];
    return `<li class="sample-item">
      <a href="${path('test', sample)}" class="sample-link">
        <span class="tile-mark mark-${item.mark}">${glyph(item.mark)}</span>
        <div class="sample-info"><span class="eyeline">${item.kind}</span>
          <h3>${item.title}</h3><p>${item.intro}</p>
        </div>
        <small class="sample-meta">${sample.questions.length} 题 · ${item.time}</small>
        <span class="tile-arrow">${glyph('arrow')}</span>
      </a>
    </li>`;
  }).join('');
}

function home() {
  return `<section class="hero">
    <div class="hero-copy">
      <h1><span>慢一点，</span><span>认识自己。</span></h1>
      <p>从一个角色、一段对话或一个生活片段开始。做完就能看见结果和一个可试的小行动。</p>
      ${link('浏览测试', '#library', 'button primary')}
    </div>
    <figure class="hero-art">${artwork()}</figure>
  </section>
  <section class="directory" id="library" tabindex="-1" aria-labelledby="library-title">
    <div class="section-title"><h2 id="library-title">选一个想探索的主题</h2><span>免登录 · 完整基础报告</span></div>
    <ul class="sample-list">${sampleItems(samples)}</ul>
  </section>`;
}

function testDetail(sample) {
  const item = details[sample.id];
  const { draft, notice: draftNotice } = readDraft(sample);
  const completion = completed.get(sample.id);
  const pageNotice = routeNotices.get(sample.id) || draftNotice;
  routeNotices.delete(sample.id);
  return `<div class="breadcrumbs">${link('探索测试', '#home')} <span aria-hidden="true">/</span> ${item.label}</div>
  <article class="detail-layout">
    <div class="detail-main">
      <span class="eyeline">${item.kind}</span>
      <h1>${item.title}</h1><p class="lead">${item.intro}</p>
      <dl class="fact-list">
        <div><dt>题量</dt><dd>${sample.questions.length} 题</dd></div>
        <div><dt>用时</dt><dd>${item.time}</dd></div>
        <div><dt>基础报告</dt><dd>免费查看</dd></div>
        <div><dt>参与</dt><dd>无需登录</dd></div>
      </dl>
      ${notice(pageNotice)}
      <div class="actions">
        ${draft ? action('继续上次答题', 'resume') : action('开始答题', 'start')}
        ${draft ? action('重新开始', 'start', 'secondary') : ''}
        ${draft ? action('清除本机进度', 'forget', 'textual') : ''}
        ${completion ? link('查看本次结果', path('report', sample), 'button secondary') : ''}
      </div>
    </div>
    <aside class="detail-aside">
      <span class="tile-mark mark-${item.mark}">${glyph(item.mark)}</span>
      <section><h2>完成后你会得到</h2><p>${item.outcome}</p><p><strong>示例</strong> ${item.example}</p></section>
      <section><h2>使用范围</h2><p>${item.limit}</p></section>
      <p class="data-note">可在答题时选择保存进度。结果只在本次打开的页面查看。${link('方法与隐私', '#privacy')}</p>
    </aside>
  </article>`;
}

function questionView(sample, session) {
  const question = sample.questions[session.index];
  const label = details[sample.id].label;
  const options = question.options.map((option, index) => {
    const checked = session.picks[question.id] === option.id ? 'checked' : '';
    return `<label class="option">
      <input type="radio" name="response" value="${option.id}" ${checked}>
      <span class="option-key" aria-hidden="true">${String.fromCharCode(65 + index)}</span>
      <span>${escapeHtml(option.text)}</span>
    </label>`;
  }).join('');
  const selected = question.options.some(option => session.picks[question.id] === option.id);
  const last = session.index === sample.questions.length - 1;
  return `<article class="workspace">
    <aside class="progress-panel" aria-label="测试进度">
      <div><strong>${label}</strong><p>第 ${session.index + 1} 题 / 共 ${sample.questions.length} 题</p></div>
      <progress max="${sample.questions.length}" value="${session.index + 1}" aria-label="作答进度"></progress>
      ${action('退出答题', 'showExit', 'textual')}
    </aside>
    <div class="quiz-body">
      <h1 id="question-title">${escapeHtml(question.text)}</h1>
      <p class="question-hint">请选择一项后继续。</p>
      <div class="options" role="radiogroup" aria-labelledby="question-title">${options}</div>
      ${notice(session.notice)}
      <div class="actions quiz-actions">
        ${action('上一题', 'previous', 'secondary', session.index === 0 ? 'disabled' : '')}
        ${action(last ? '查看结果' : '下一题', 'next', 'primary', selected ? '' : 'disabled')}
      </div>
      <div class="draft-setting"><label><input type="checkbox" id="save-progress" ${session.persist ? 'checked' : ''}> 在本机保留进度（24 小时）</label>
        <p id="storage-status" role="status">可随时取消或清除。刷新后可在详情页选择继续。</p></div>
    </div>
  </article>
  <dialog id="leave-dialog" aria-labelledby="leave-title">
    <form method="dialog"><h2 id="leave-title">退出本次答题？</h2>
      <p>${session.persist ? '已保存的进度可在本机继续。' : '重新打开时需要从第一题开始。'}</p>
      <div class="actions"><button class="button secondary" autofocus>继续答题</button>${action('退出答题', 'exit', 'primary')}</div>
    </form>
  </dialog>`;
}

function resultLabel(sample, key) {
  return sample.id === 'spirit-animal' ? sample.results[key].name : reports[sample.id][key].headline;
}

function resultName(sample, keys) {
  return keys.map(key => resultLabel(sample, key)).join('、');
}

function reportBlock(sample, key, picks) {
  const entry = reports[sample.id][key];
  const examples = resultExamples(sample, picks, key);
  const [exampleLabel, actionLabel, limitLabel] = details[sample.id].reportSections;
  return `<section class="report-block">
    <h2>${escapeHtml(resultLabel(sample, key))}</h2>
    ${sample.id === 'spirit-animal' ? `<p class="report-headline">${escapeHtml(entry.headline)}</p>` : ''}
    ${examples.length ? `<div class="signals"><h3>参考了这次的选择</h3><ul>${examples.map(option => `<li>${escapeHtml(option.text)}</li>`).join('')}</ul></div>` : ''}
    <h3>${exampleLabel}</h3><p>${escapeHtml(entry.example)}</p>
    <h3>${actionLabel}</h3><p>${escapeHtml(entry.action)}</p>
    <h3>${limitLabel}</h3><p>${escapeHtml(entry.limit)}</p>
  </section>`;
}

function reportView(sample, completion) {
  const item = details[sample.id];
  const { winners, picks } = completion;
  return `<div class="breadcrumbs">${link('测试详情', path('test', sample))} <span aria-hidden="true">/</span> 结果</div>
  <article class="report">
    <header class="report-cover">
      <div><span class="eyeline">${item.kind}结果</span>
        <h1>${escapeHtml(resultName(sample, winners))}</h1>
        <p class="lead">${winners.length > 1 ? '多个结果并列。可以分别读读，挑一个更贴近眼下的情境。' : '以下内容来自这一次的选择。'}</p>
        ${notice(completion.notice)}
        <div class="actions">${link('预览分享', path('share', sample), 'button primary')}${link('重新测试', path('test', sample), 'button secondary')}</div>
      </div>
      <figure class="report-illustration">${direction === 'c'
        ? `<span class="tile-mark mark-${item.mark}">${glyph(item.mark)}</span>`
        : artwork()}</figure>
    </header>
    <div class="report-layout">
      <div class="report-body">${winners.map(key => reportBlock(sample, key, picks)).join('')}</div>
      <aside class="method-note">
        <h2>结果如何计算</h2>
        <p>把每个选择对应的规则分值按结果相加，显示得分最高的结果。若同分，则一起展示。</p>
        <p>${item.limit}</p><small>解释版本 ${fixtureVersion}</small>
      </aside>
    </div>
  </article>
  <section class="directory more" aria-labelledby="more-title">
    <div class="section-title"><h2 id="more-title">继续探索</h2></div>
    <ul class="sample-list">${sampleItems(samples.filter(row => row !== sample))}</ul>
  </section>`;
}

function shareText(sample, completion) {
  const item = details[sample.id];
  if (!cardPersonalized || sample.id === 'happiness-source') return item.invitation;
  if (sample.id === 'communication-style') return '下一次对话，留意一种沟通动作';
  return resultName(sample, completion.winners);
}

function publicLink(sample) {
  const url = new URL('.', location.href);
  url.hash = 'test/' + sample.id;
  return url.href;
}

function shareView(sample, completion) {
  const item = details[sample.id];
  const allowed = sample.id !== 'happiness-source';
  const optionLabel = sample.id === 'spirit-animal' ? '卡片显示角色名称' : '卡片显示沟通练习提示';
  return `<div class="breadcrumbs">${link('返回结果', path('report', sample))} <span aria-hidden="true">/</span> 分享</div>
  <article class="share-layout">
    <div class="share-controls">
      <h1>预览分享</h1><p class="lead">卡片只包含此处所见内容。链接会打开公开测试介绍。</p>
      ${allowed ? `<label class="share-option"><input type="checkbox" id="share-result" ${cardPersonalized ? 'checked' : ''}> ${optionLabel}</label>` : ''}
      <div class="actions">
        ${action('下载卡片', 'download')}
        ${action('复制测试链接', 'copy', 'secondary')}
      </div>
      <label class="manual-link" hidden>手动复制测试链接 <input readonly value="${escapeHtml(publicLink(sample))}"></label>
      <p id="share-status" role="status"></p>
    </div>
    <figure class="share-card">
      ${artwork()}
      <figcaption><span>MindQuiz 心测 · ${item.kind}</span><strong id="share-title">${escapeHtml(shareText(sample, completion))}</strong><small>${item.label}</small></figcaption>
    </figure>
  </article>`;
}

function privacyView() {
  return `<article class="privacy">
    <h1>方法与隐私</h1>
    <section><h2>关于这些测试</h2><p>趣味角色、沟通和生活反思使用针对场景的规则计分。我们用这次的选择解释结果。结果用于启发思考，使用范围见各测试详情。</p></section>
    <section><h2>存在哪里</h2><p>页面会在本次打开期间保留结果。选择保存进度后，未完成的选项会留在当前浏览器。最后一次写入后可恢复 24 小时，已过期草稿会在下次读取时清理。完成测试、取消保存或主动清除时会尝试删除草稿。</p></section>
    <section><h2>清除本机进度</h2><p>公共测试链接只包含测试信息。分享卡片会先展示内容，你可以选择是否下载。</p>
      ${action('清除所有样板进度', 'clearAll', 'secondary')}
      <p id="privacy-status" role="status"></p></section>
    ${link('返回探索测试', '#home', 'button primary')}
  </article>`;
}

function render({ focus = true } = {}) {
  const { view, sample } = getRoute();
  direction = getDirection();
  document.body.dataset.direction = direction;
  document.body.dataset.view = view;
  if (view !== 'share' || viewedShareId !== sample?.id) cardPersonalized = false;
  viewedShareId = view === 'share' ? sample?.id : null;
  for (const button of document.querySelectorAll('button[data-direction]')) {
    button.setAttribute('aria-pressed', String(button.dataset.direction === direction));
  }

  if (view === 'view') {
    main.focus();
    return;
  }
  if (view === 'library' && main.querySelector('#library')) {
    const directory = main.querySelector('#library');
    directory.scrollIntoView({ block: 'start' });
    directory.focus({ preventScroll: true });
    return;
  }

  if (view === 'privacy') main.innerHTML = privacyView();
  else if (sample && view === 'test') main.innerHTML = testDetail(sample);
  else if (sample && view === 'quiz') {
    const session = sessions.get(sample.id);
    if (!session) {
      const { draft, notice: draftNotice } = readDraft(sample);
      routeNotices.set(sample.id, draftNotice || (draft
        ? '发现本机进度，你可以选择继续。' : '本页没有可恢复的作答，你可以重新开始。'));
      location.replace(path('test', sample));
      return;
    }
    main.innerHTML = questionView(sample, session);
  } else if (sample && (view === 'report' || view === 'share')) {
    const completion = completed.get(sample.id);
    if (!completion) {
      routeNotices.set(sample.id, '关闭或刷新页面后，本次结果不再保留。');
      location.replace(path('test', sample));
      return;
    }
    main.innerHTML = view === 'report' ? reportView(sample, completion) : shareView(sample, completion);
  } else {
    main.innerHTML = view === 'home' || view === 'library' ? home() :
      `<article class="privacy"><h1>此页面暂不可用</h1><p class="lead">从现有体验中选择一项测试。</p>
        ${link('返回探索测试', '#home', 'button primary')}</article>`;
  }
  document.title = sample ? details[sample.id].title + ' · MindQuiz 心测' : 'MindQuiz 心测';
  if (focus) focusHeading();
  if (view === 'library') main.querySelector('#library')?.scrollIntoView();
}

function syncDraft(sample, session) {
  if (!session.persist) return true;
  if (writeDraft(sample, session)) return true;
  session.persist = false;
  session.notice = '当前浏览器无法保存进度，你仍可完成本次测试。';
  clearDraft(sample);
  return false;
}

function startSession(sample, draft = null) {
  let noticeText = '';
  if (!draft) {
    if (!clearDraft(sample)) noticeText = '浏览器未允许清除本机旧草稿，你仍可完成本次测试。';
    completed.delete(sample.id);
  }
  sessions.set(sample.id, draft ?? { index: 0, picks: {}, persist: false, notice: noticeText });
  go('quiz', sample);
}

function leave(sample, session) {
  sessions.delete(sample.id);
  if (!session.persist) clearDraft(sample);
  go('test', sample);
}

function moveQuestion(sample, session, change) {
  if (!session) return;
  const question = sample.questions[session.index];
  if (change === 1 && !question.options.some(option => option.id === session.picks[question.id])) return;
  if (change === 1 && session.index === sample.questions.length - 1) {
    const outcome = score(sample, session.picks);
    if (outcome) {
      const cleared = clearDraft(sample);
      completed.set(sample.id, {
        winners: outcome.winners,
        picks: { ...session.picks },
        notice: !cleared && session.persist ? '浏览器拒绝了本机进度清除，请在方法与隐私页重试。' : '',
      });
      sessions.delete(sample.id);
      go('report', sample);
      return;
    }
    session.index = findIncomplete(sample, session.picks);
  } else {
    session.index = Math.max(0, session.index + change);
  }
  syncDraft(sample, session);
  render();
}

async function copyLink(sample) {
  const href = publicLink(sample);
  const status = main.querySelector('#share-status');
  try {
    await navigator.clipboard.writeText(href);
    status.textContent = '已复制测试链接。';
  } catch {
    const wrapper = main.querySelector('.manual-link');
    if (!wrapper) return;
    wrapper.hidden = false;
    const input = wrapper.querySelector('input');
    input.focus();
    input.select();
    status.textContent = '自动复制不可用，已选中链接供你复制。';
  }
}

function writeWrapped(context, text, x, y, maxWidth, lineHeight) {
  let line = '';
  for (const char of text) {
    if (line && context.measureText(line + char).width > maxWidth) {
      context.fillText(line, x, y);
      y += lineHeight;
      line = char;
    } else line += char;
  }
  if (line) context.fillText(line, x, y);
}

async function downloadCard(sample) {
  const status = main.querySelector('#share-status');
  const completion = completed.get(sample.id);
  const selectedPalette = palettes[direction];
  const title = shareText(sample, completion);
  const picture = main.querySelector('.share-card img');
  const canvas = document.createElement('canvas');
  canvas.width = direction === 'c' ? 900 : 1080;
  canvas.height = direction === 'c' ? 1125 : 900;

  try {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    context.fillStyle = selectedPalette.paper;
    context.fillRect(0, 0, canvas.width, canvas.height);
    try {
      await picture.decode();
      const idealRatio = (canvas.width - 100) / 475;
      const cropHeight = Math.min(picture.naturalHeight, picture.naturalWidth / idealRatio);
      const cropWidth = cropHeight * idealRatio;
      context.drawImage(
        picture, (picture.naturalWidth - cropWidth) / 2, (picture.naturalHeight - cropHeight) / 2,
        cropWidth, cropHeight, 50, 50, canvas.width - 100, 475,
      );
    } catch {
      context.fillStyle = selectedPalette.mist;
      context.fillRect(50, 50, canvas.width - 100, 475);
    }
    const chinese = '"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
    context.fillStyle = selectedPalette.accent;
    context.font = '500 27px ' + chinese;
    context.fillText('MindQuiz 心测 · ' + details[sample.id].kind, 62, 601);
    context.fillStyle = selectedPalette.ink;
    context.font = (title.length > 20 ? '700 41px ' : '700 58px ') + chinese;
    writeWrapped(context, title, 62, 704, canvas.width - 124, 64);
    context.font = '500 25px ' + chinese;
    context.fillText(details[sample.id].label, 62, canvas.height - 62);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('PNG unavailable');
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = 'mindquiz-' + sample.id + '.png';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
    status.textContent = '已发起下载。你也可以复制测试链接。';
  } catch {
    status.textContent = '本次卡片生成失败，可以重试或复制测试链接。';
  }
}

document.addEventListener('click', event => {
  const directionButton = event.target.closest('button[data-direction]');
  if (directionButton) {
    const url = new URL(location.href);
    url.searchParams.set('direction', directionButton.dataset.direction);
    history.replaceState(null, '', url);
    render();
    document.querySelector(`button[data-direction="${direction}"]`).focus({ preventScroll: true });
    return;
  }

  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { sample } = getRoute();
  const session = sample && sessions.get(sample.id);
  switch (button.dataset.action) {
    case 'start':
      startSession(sample);
      break;
    case 'resume': {
      const { draft, notice: draftNotice } = readDraft(sample);
      if (draft) startSession(sample, draft);
      else {
        routeNotices.set(sample.id, draftNotice || '没有可继续的进度，请重新开始。');
        render();
      }
      break;
    }
    case 'forget':
      routeNotices.set(sample.id, clearDraft(sample) ? '已清除本机进度。' : '浏览器未允许清除。');
      sessions.delete(sample.id);
      render();
      break;
    case 'showExit':
      main.querySelector('#leave-dialog').showModal();
      break;
    case 'exit':
      leave(sample, session);
      break;
    case 'previous':
      moveQuestion(sample, session, -1);
      break;
    case 'next':
      if (event.detail <= 1) moveQuestion(sample, session, 1);
      break;
    case 'copy':
      void copyLink(sample);
      break;
    case 'download':
      void downloadCard(sample);
      break;
    case 'clearAll': {
      const cleared = samples.map(clearDraft).every(Boolean);
      sessions.clear();
      completed.clear();
      main.querySelector('#privacy-status').textContent = cleared
        ? '已清除样板进度及本次结果。' : '浏览器未允许清除所有本机进度。';
      break;
    }
  }
});

main.addEventListener('change', event => {
  const { sample } = getRoute();
  const session = sample && sessions.get(sample.id);
  const input = event.target;
  if (input.id === 'share-result') {
    cardPersonalized = input.checked;
    main.querySelector('#share-title').textContent = shareText(sample, completed.get(sample.id));
    return;
  }
  if (!session) return;

  if (input.name === 'response') {
    const question = sample.questions[session.index];
    if (!question.options.some(option => option.id === input.value)) return;
    session.picks[question.id] = input.value;
    main.querySelector('[data-action="next"]').disabled = false;
    if (!syncDraft(sample, session)) {
      main.querySelector('#save-progress').checked = false;
      main.querySelector('#storage-status').textContent = session.notice;
    }
  }

  if (input.id === 'save-progress') {
    session.persist = input.checked;
    const status = main.querySelector('#storage-status');
    if (session.persist) {
      input.checked = syncDraft(sample, session);
      status.textContent = input.checked ? '本机进度已保存。' : session.notice;
    } else {
      status.textContent = clearDraft(sample) ? '已移除本机进度。' : '浏览器未允许删除本机进度。';
    }
  }
});

document.addEventListener('click', event => {
  if (!event.target.closest('.skip-link')) return;
  event.preventDefault();
  main.focus();
});

window.addEventListener('hashchange', render);
render({ focus: location.hash !== '' && location.hash !== '#home' });
