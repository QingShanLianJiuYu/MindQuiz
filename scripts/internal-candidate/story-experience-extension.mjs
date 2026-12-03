import assert from 'node:assert/strict';

const controller = 'js/productTideStory.js';
const renderer = 'js/productTideStoryExperience.js';
const style = 'css/product-tide-story.css';

const styles = `
.mq-product .tide-editable-trail ol { margin: 0; padding-inline-start: 1.4em; list-style: decimal; }
.mq-product .tide-editable-trail li { padding-block: 12px; border-block-start: 1px solid var(--mq-line); }
.mq-product .tide-editable-trail h3 { margin: 0 0 4px; font-size: 1rem; }
.mq-product .tide-editable-trail p { margin: 0 0 8px; }
.mq-product .tide-editable-trail p[data-tide-choice] { color: var(--mq-ink); font-weight: 650; }
.mq-product .tide-editable-trail p.tide-trail-note { margin: 6px 0 0; font-size: .875rem; }
`;

function replaceOnce(source, marker, value) {
  assert.equal(source.split(marker).length, 2, 'Unexpected editable tide story composition marker.');
  return source.replace(marker, () => value);
}

export const storyExperienceExtension = Object.freeze({
  catalogIds: Object.freeze([]),
  routes: Object.freeze({}),
  sourceFiles: Object.freeze([renderer]),
  adaptFiles(files) {
    const source = files.get(controller).toString('utf8');
    const startEnding = `function renderEnding({ node, steps }) {
  const choices = steps.map(({ option }) => \`<li>\${text(option.label)}</li>\`).join('');`;
    const recap = `    <section class="tide-decision" aria-labelledby="tide-route-label">
      <h2 id="tide-route-label">这一路发生了什么</h2>
      <ol data-tide-choices>\${choices}</ol>
      <p>\${text(node.consequence)}</p>
    </section>
    <div class="mq-actions tide-controls">
      \${button('back', '改上一幕的选择', true)}
      \${button('restart', '从头再读')}`;
    let adapted = replaceOnce(source, startEnding, `function renderEnding(view) {
  const { node } = view;`);
    adapted = replaceOnce(adapted, recap, `    \${renderTideDecisionTrail(view, { button, text })}
    <div class="mq-actions tide-controls">`);
    adapted = replaceOnce(adapted, "    ['结局', story.versions.ending],",
      "    ['结局', story.versions.ending],\n    ['呈现', tideStoryPresentationVersion],");
    files.set(controller, Buffer.from(
      "import { renderTideDecisionTrail, tideStoryPresentationVersion } from './productTideStoryExperience.js';\n" + adapted,
    ));
    files.set(style, Buffer.concat([files.get(style), Buffer.from(styles)]));
  },
});
