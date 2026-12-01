const covers = {
  'spirit-animal': { label: '趣味故事', file: 'woodland' },
  'communication-style': { label: '沟通反思', file: 'conversation' },
  'happiness-source': { label: '生活反思', file: 'everyday' },
};

const illustratedCharacters = new Set(['lion', 'fox', 'owl']);

function artUrl(file) {
  return new URL(`../assets/p02-r02/${file}.webp`, import.meta.url).href;
}

export function candidateTopic(testId) {
  if (!Object.hasOwn(covers, testId)) return null;
  const { label, file } = covers[testId];
  return { label, cover: artUrl(file) };
}

export function candidateCharacterArt(key) {
  return illustratedCharacters.has(key) ? artUrl(key) : null;
}
