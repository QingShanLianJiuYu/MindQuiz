const topics = {
  'spirit-animal': {
    scene: '森林里天色渐暗，看不清来时的路了，你会怎么走？',
    label: '趣味故事', file: 'woodland', theme: 'animal',
    accent: '#873c29', tone: '#f2e1d6', invitation: '如果我们在森林里迷了路，你会先做什么？',
  },
  'communication-style': {
    scene: '讨论到一半，发现大家手里的数字对不上，你会怎么开口？',
    label: '沟通反思', file: 'conversation', theme: 'communication',
    accent: '#275c67', tone: '#e1ece7', invitation: '想一想，下次可以怎样开启一段对话。',
  },
  'happiness-source': {
    scene: '回想过去两周，哪个瞬间让你想再过一遍？',
    label: '生活反思', file: 'everyday', theme: 'reflection',
    accent: '#516227', tone: '#ede8cf', invitation: '回看最近让自己觉得满足的一小段。',
  },
  'ei-person': {
    scene: '聚会刚散，接下来的十分钟你想怎么歇一歇？',
    label: '社交恢复', file: 'social-recovery', series: 'p03-r01', theme: 'social-recovery',
    accent: '#5d4670', tone: '#eee5f2', invitation: '回想最近的相处，选一种今天能试的休息安排。',
  },
  'meeting-role': {
    scene: '明天要碰头筹备旧书交换，你愿意先帮忙做点什么？',
    label: '团队协作', file: 'team-contribution', series: 'p03-r01', theme: 'team-contribution',
    accent: '#324f70', tone: '#e3edf5', invitation: '从五个协作情境里，挑一个下次能试的小动作。',
  },
};

const existingPortraits = new Set(['lion', 'fox', 'owl']);
const addedPortraits = new Set([
  'wolf', 'eagle', 'bear', 'dolphin', 'deer', 'leopard', 'butterfly', 'turtle', 'snake',
]);

function artUrl(file, series = 'p02-r02') {
  return new URL(`../assets/${series}/${file}.webp`, import.meta.url).href;
}

export function candidateTopic(testId) {
  if (!Object.hasOwn(topics, testId)) return null;
  const { file, series, ...topic } = topics[testId];
  return { ...topic, cover: artUrl(file, series) };
}

export function candidateCharacterArt(key) {
  if (existingPortraits.has(key)) return artUrl(key);
  return addedPortraits.has(key) ? artUrl(key, 'p02-r03') : null;
}
