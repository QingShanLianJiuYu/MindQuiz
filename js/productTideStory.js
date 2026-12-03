import { candidateBrand, candidateWordmark } from './productBrand.js';
import { tideLetterStory as story } from './productTideStoryContent.js';
import { readTideStory, transitionTideStory } from './productTideStoryState.js';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const text = value => value.replace(/[&<>"']/g, character => entities[character]);
const heading = value => `<h1 id="tide-heading" tabindex="-1">${text(value)}</h1>`;
const paragraphs = values => values.map(value => `<p>${text(value)}</p>`).join('');
const button = (action, label, primary = false) =>
  `<button type="button" class="mq-button${primary ? ' mq-primary' : ''}" data-tide-action="${action}">${text(label)}</button>`;
const catalog = '/candidate/#mq-practice-' + story.id;
const invitation = {
  theme: story.id,
  variant: 'invite',
  label: `${candidateBrand.name} ${candidateBrand.zhName} · 互动故事`,
  title: story.name,
  footer: '来海边接过一封信，选一条路把它送出去。',
  accent: '#285659',
  tone: '#e0ece7',
  imageUrl: story.cover,
  items: [],
};

function renderIntro() {
  return `<div class="tide-intro">
    <div>
      <p class="mq-category">原创互动故事</p>
      ${heading(story.name)}
      <p class="mq-lead">${text(story.summary)}</p>
      <p>两次选择 · 四种结局 · 不限时</p>
      <div class="mq-actions">${button('start', '走进邮亭', true)}</div>
      <p class="tide-note">这是虚构短篇。选择只改变故事，离开页面后会清除本次路线。</p>
    </div>
    <figure class="tide-cover"><img src="${story.cover}" alt="退潮时的木邮亭，窗台上压着一个米色信封" width="900" height="600" decoding="async"></figure>
  </div>`;
}

function renderScene({ id, steps, node }) {
  const choices = node.options.map(({ label, id: optionId }) => `<button class="mq-button tide-option"
    type="button" data-tide-action="choose" data-tide-scene="${id}" data-tide-option="${optionId}">
    <span>${text(label)}</span><span aria-hidden="true">→</span>
  </button>`).join('');
  return `<p class="mq-category">第 ${steps.length + 1} 幕 / 共两幕</p>
    ${heading(node.title)}
    <div class="tide-prose">${paragraphs(node.paragraphs)}</div>
    <section class="tide-decision" aria-labelledby="tide-decision-label">
      <h2 id="tide-decision-label">${text(node.prompt)}</h2>
      <div class="tide-options">${choices}</div>
    </section>
    <div class="mq-actions tide-controls">
      ${button('back', steps.length ? '返回上一幕' : '返回故事介绍')}
      ${steps.length ? button('restart', '从头再读') : ''}
    </div>`;
}

function renderEnding({ node, steps }) {
  const choices = steps.map(({ option }) => `<li>${text(option.label)}</li>`).join('');
  const versions = [
    ['故事', story.versions.content],
    ['分支', story.versions.routing],
    ['结局', story.versions.ending],
  ].map(([label, version]) => `<li>${label} · ${text(version)}</li>`).join('');
  return `<p class="mq-category">故事结局</p>
    ${heading(node.title)}
    <div class="tide-prose tide-ending-prose">${paragraphs(node.paragraphs)}</div>
    <section class="tide-decision" aria-labelledby="tide-route-label">
      <h2 id="tide-route-label">这一路发生了什么</h2>
      <ol data-tide-choices>${choices}</ol>
      <p>${text(node.consequence)}</p>
    </section>
    <div class="mq-actions tide-controls">
      ${button('back', '改上一幕的选择', true)}
      ${button('restart', '从头再读')}
      ${button('invite', '预览故事邀请')}
    </div>
    <section class="tide-invite" data-tide-invite aria-labelledby="tide-invite-label" hidden>
      <h2 id="tide-invite-label">故事邀请</h2>
      <p>图片里只有故事名称、插画和邀请语。</p>
      <div data-tide-preview></div>
      <p role="status" data-tide-share-status></p>
      ${button('download', '下载邀请图片')}
    </section>
    <p class="tide-note">还想读一个虚构故事？<a href="/candidate/tests/twilight-station-story/">去黄昏车站挑一段尾声</a>。</p>
    <details class="tide-version"><summary>故事版本</summary><ul>${versions}</ul></details>`;
}

export function mountTideStory() {
  const root = document.createElement('div');
  root.dataset.topic = story.id;
  root.dataset.tideStory = '';
  document.title = story.name + ' · MindQuiz 心测';
  document.body.classList.add('mq-product');
  root.innerHTML = `<header class="mq-stage-bar"><div class="mq-shell mq-sitebar">
    <span class="mq-brand">${candidateWordmark()}</span>
    <a class="mq-button" data-tide-catalog href="${catalog}">返回目录</a>
    ${button('exit', '退出故事')}
  </div></header>
  <main class="mq-shell tide-sheet" aria-labelledby="tide-heading"></main>
  <dialog class="tide-exit" aria-labelledby="tide-exit-title">
    <form method="dialog">
      <h2 id="tide-exit-title">退出这段故事？</h2>
      <p>返回目录会清除这次选择。</p>
      <div class="mq-actions">
        <button class="mq-button" value="continue" autofocus>继续阅读</button>
        ${button('leave', '清除并返回目录', true)}
      </div>
    </form>
  </dialog>`;
  document.body.replaceChildren(root);

  const main = root.querySelector('main');
  const exit = root.querySelector('dialog');
  const exitButton = root.querySelector('[data-tide-action="exit"]');
  const catalogLink = root.querySelector('[data-tide-catalog]');
  let path = null;
  let touch = null;
  let previousChoice = null;

  function render(moveFocus = true) {
    const view = readTideStory(path);
    main.dataset.tidePhase = view.phase;
    main.dataset.tideNode = view.id ?? '';
    catalogLink.hidden = view.phase !== 'intro';
    exitButton.hidden = view.phase === 'intro';
    main.innerHTML = view.phase === 'intro' ? renderIntro()
      : view.phase === 'scene' ? renderScene(view) : renderEnding(view);

    const cover = main.querySelector('.tide-cover img');
    function removeUnavailableCover() { cover.parentElement.hidden = true; }
    if (cover?.complete && !cover.naturalWidth) removeUnavailableCover();
    else cover?.addEventListener('error', removeUnavailableCover, { once: true });

    if (moveFocus && !document.hidden) {
      window.scrollTo(0, 0);
      main.querySelector('#tide-heading').focus({ preventScroll: true });
    }
  }

  async function previewInvitation(control) {
    if (control.disabled) return;
    control.disabled = true;
    const panel = main.querySelector('[data-tide-invite]');
    const status = panel.querySelector('[data-tide-share-status]');
    const download = panel.querySelector('[data-tide-action="download"]');
    panel.hidden = false;
    if (panel.querySelector('canvas')) {
      control.disabled = false;
      download.focus();
      return;
    }
    download.hidden = true;
    status.textContent = '正在生成邀请图片。';
    try {
      const { renderCandidateCardPreview } = await import('./productShare.js');
      const canvas = await renderCandidateCardPreview(invitation);
      if (!panel.isConnected) return;
      panel.querySelector('[data-tide-preview]').replaceChildren(canvas);
      status.textContent = '';
      download.hidden = false;
      if (document.activeElement === document.body || document.activeElement === control) download.focus();
    } catch {
      if (panel.isConnected) status.textContent = '图片暂时无法打开，可以再试一次。';
    } finally {
      if (control.isConnected) control.disabled = false;
    }
  }

  async function downloadInvitation(control) {
    if (control.disabled) return;
    const panel = control.closest('[data-tide-invite]');
    const canvas = panel.querySelector('canvas');
    if (!canvas) return;

    control.disabled = true;
    let downloaded = false;
    try {
      const { downloadCandidateCard } = await import('./productShare.js');
      downloaded = await downloadCandidateCard(story, null, {
        previewCanvas: canvas, shouldDownload: () => panel.isConnected,
      });
    } catch {
      // Keep the completed story and allow a new download attempt.
    }
    if (panel.isConnected) {
      control.disabled = false;
      panel.querySelector('[data-tide-share-status]').textContent = downloaded
        ? '已交给浏览器下载。' : '这次未能下载图片，请再试一次。';
      if (document.activeElement === document.body) control.focus();
    }
  }

  function samePoint(first, second) {
    return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY) <= 6;
  }

  root.addEventListener('pointerdown', event => {
    touch = event.isTrusted && event.pointerType === 'touch' ? event : null;
  }, { capture: true });
  root.addEventListener('pointercancel', () => { touch = null; }, { capture: true });
  root.addEventListener('keydown', event => {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  });
  root.addEventListener('click', event => {
    const control = event.target.closest('button[data-tide-action]');
    const trustedTouch = touch && event.isTrusted && samePoint(touch, event);
    touch = null;
    if (!control || document.hidden) {
      previousChoice = null;
      return;
    }
    const { tideAction: type, tideScene: sceneId, tideOption: optionId } = control.dataset;
    if (type === 'choose' && previousChoice && sceneId !== previousChoice.sceneId &&
        samePoint(previousChoice.event, event) &&
        ((trustedTouch && event.timeStamp - previousChoice.event.timeStamp <= 350) || event.detail > 1)) return;

    previousChoice = event.isTrusted && (trustedTouch || event.detail > 0) && type === 'choose'
      ? { event, sceneId } : null;
    if (type === 'exit') {
      exit.showModal();
    } else if (type === 'leave') {
      clear(false);
      location.replace(catalog);
    } else if (type === 'invite') {
      void previewInvitation(control);
    } else if (type === 'download') {
      void downloadInvitation(control);
    } else {
      const next = transitionTideStory(path, { type, sceneId, optionId });
      if (next !== path) {
        path = next;
        render();
      }
    }
  });

  function clear(moveFocus) {
    if (exit.open) exit.close();
    path = transitionTideStory(path, { type: 'reset' });
    touch = null;
    previousChoice = null;
    render(moveFocus);
  }
  window.addEventListener('pagehide', () => clear(false));
  window.addEventListener('pageshow', event => { if (event.persisted) clear(true); });
  render();
}
