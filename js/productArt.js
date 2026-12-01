const covers = {
  'spirit-animal': { label: '趣味故事', file: 'woodland' },
  'communication-style': { label: '沟通反思', file: 'conversation' },
  'happiness-source': { label: '生活反思', file: 'everyday' },
};

const existingPortraits = new Set(['lion', 'fox', 'owl']);
const addedPortraits = new Set([
  'wolf', 'eagle', 'bear', 'dolphin', 'deer', 'leopard', 'butterfly', 'turtle', 'snake',
]);

function artUrl(file, series = 'p02-r02') {
  return new URL(`../assets/${series}/${file}.webp`, import.meta.url).href;
}

export function candidateTopic(testId) {
  if (!Object.hasOwn(covers, testId)) return null;
  const { label, file } = covers[testId];
  return { label, cover: artUrl(file) };
}

export function candidateCharacterArt(key) {
  if (existingPortraits.has(key)) return artUrl(key);
  return addedPortraits.has(key) ? artUrl(key, 'p02-r03') : null;
}
