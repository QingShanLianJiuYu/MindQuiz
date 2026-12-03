export const tideStoryPresentationVersion = 'tide-letter-rc24-presentation-v1';

const arrival = {
  'TL-S02': '信到了石阶边。你可以画透明片，也可以把问句抄上白板。',
  'TL-S03': '信到了广播室。你可以当场念给听众，也可以录到明早播出。',
};

export function renderTideDecisionTrail({ node, steps }, { button, text }) {
  const [locationStep, deliveryStep] = steps;
  return `<section class="tide-decision tide-editable-trail" aria-labelledby="tide-route-label">
    <h2 id="tide-route-label">这一路发生了什么</h2>
    <ol data-tide-choices>
      <li>
        <h3>送信地点</h3>
        <p data-tide-choice>${text(locationStep.option.label)}</p>
        <p class="tide-trail-effect" data-tide-effect>${text(arrival[locationStep.option.next])}</p>
        ${button('restart', '改送信地点')}
        <p class="tide-trail-note">换地点后，要再选一次送法。</p>
      </li>
      <li>
        <h3>送信方式</h3>
        <p data-tide-choice>${text(deliveryStep.option.label)}</p>
        <p class="tide-trail-effect" data-tide-effect>${text(node.consequence)}</p>
        ${button('back', '改送信方式', true)}
        <p class="tide-trail-note">地点会保留，可以换一种送法。</p>
      </li>
    </ol>
  </section>`;
}
