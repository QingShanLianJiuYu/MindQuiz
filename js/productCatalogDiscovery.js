const topics = [
  { id: 'daily', title: '日常与自我', tests: ['spirit-animal', 'happiness-source', 'ei-person'] },
  { id: 'people', title: '关系与协作', tests: ['communication-style', 'meeting-role', 'relationship-plans', 'twilight-station-story'] },
  { id: 'learning', title: '认知与学习', tests: ['logic-challenge', 'sequence-memory', 'study-recall-practice'] },
];

const related = {
  'spirit-animal': ['happiness-source', 'twilight-station-story'],
  'happiness-source': ['ei-person', 'spirit-animal'],
  'ei-person': ['happiness-source', 'communication-style'],
  'communication-style': ['meeting-role', 'relationship-plans'],
  'meeting-role': ['communication-style', 'relationship-plans'],
  'relationship-plans': ['communication-style', 'twilight-station-story'],
  'twilight-station-story': ['relationship-plans', 'spirit-animal'],
};

export function selectCatalogRelated(testId, candidates) {
  return (related[testId] ?? []).map(id => candidates.find(test => test.id === id)).filter(Boolean);
}

export function mountCatalogDiscovery() {
  const catalog = document.getElementById('test-cards-grid');
  const byId = new Map([...catalog.children].filter(card => card.matches('.mq-test'))
    .map(card => [card.dataset.testId ?? card.dataset.internalPractice, card]));
  if (!byId.size) return;

  const navigation = document.createElement('nav');
  navigation.className = 'mq-catalog-topics';
  navigation.setAttribute('aria-label', '按主题浏览');
  const headings = new Map();
  catalog.className = 'mq-catalog-sections';

  function addTopic({ id, title, tests }) {
    const cards = tests.map(testId => byId.get(testId)).filter(Boolean);
    if (!cards.length) return;
    for (const testId of tests) byId.delete(testId);

    const heading = document.createElement('h3');
    heading.id = `mq-topic-${id}`;
    heading.tabIndex = -1;
    heading.textContent = title;
    headings.set(`#${heading.id}`, heading);

    const jump = document.createElement('a');
    jump.href = `#${heading.id}`;
    jump.textContent = title;
    navigation.append(jump);

    const group = document.createElement('section');
    group.className = 'mq-catalog-topic';
    group.setAttribute('aria-labelledby', heading.id);
    const grid = document.createElement('div');
    grid.className = 'mq-directory';
    grid.append(...cards);
    group.append(heading, grid);
    catalog.append(group);
  }

  topics.forEach(addTopic);
  if (byId.size) addTopic({ id: 'others', title: '更多内容', tests: [...byId.keys()] });
  catalog.before(navigation);

  function focusTopic() {
    if (location.pathname !== '/candidate/' && location.pathname !== '/') return;
    const heading = headings.get(location.hash);
    if (!heading) return;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  window.addEventListener('hashchange', focusTopic);
  focusTopic();
}
