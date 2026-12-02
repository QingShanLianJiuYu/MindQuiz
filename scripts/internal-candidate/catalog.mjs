const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeHtml = value => String(value).replace(/[&<>"]/g, character => entities[character]);

export function renderCatalogLink({ id, route, name, summary, kind, facts, cover }) {
  const art = cover ? `<span class="mq-card-art" aria-hidden="true"><img class="mq-cover" src="${escapeHtml(cover)}" alt="" width="780" height="520" decoding="async"></span>` : '';
  const cardStyle = cover ? '' : ' mq-test-no-cover';
  return `<a href="${escapeHtml(route)}" class="mq-test${cardStyle}" id="mq-practice-${escapeHtml(id)}" data-topic="${escapeHtml(id)}" data-internal-practice="${escapeHtml(id)}">
  ${art}
  <span class="mq-test-text"><span class="mq-category">${escapeHtml(kind)}</span><strong>${escapeHtml(name)}</strong><span>${escapeHtml(summary)}</span></span>
  <span class="mq-metadata">${escapeHtml(facts)}</span>
  <span class="mq-arrow" aria-hidden="true">→</span>
</a>`;
}
