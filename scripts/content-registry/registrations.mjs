// Local review metadata. Runtime modules and the emitted manifest supply actual
// names, routes, question counts, versions, themes and catalog recommendations.
const recorded = 'internal-review-recorded';
const summaryOnly = 'opt-in-draft-and-summary';
const sessionOnly = 'session-only';

function weighted(id, cover, content, artwork, privacy = summaryOnly) {
  return { id, mode: 'weighted', cover, content, artwork, privacy };
}

const sources = [
  weighted('spirit-animal', 'assets/p02-r02/woodland.webp', 'docs/CONTENT.md', [
    'docs/evidence/p02-r02/assets.json', 'docs/evidence/p02-r03/assets.json',
  ]),
  weighted('communication-style', 'assets/p02-r02/conversation.webp', 'docs/CONTENT.md', 'docs/evidence/p02-r02/assets.json'),
  weighted('happiness-source', 'assets/p02-r02/everyday.webp', 'docs/CONTENT.md', 'docs/evidence/p02-r02/assets.json'),
  weighted('ei-person', 'assets/p03-r01/social-recovery.webp', 'docs/CONTENT.md', 'docs/evidence/p03-r01/assets.json'),
  weighted('meeting-role', 'assets/p03-r01/team-contribution.webp', 'docs/CONTENT.md', 'docs/evidence/p03-r01/assets.json'),
  weighted('relationship-plans', 'assets/internal-candidate/relationship-plans.webp', 'docs/evidence/rc08/relationship/spec.md', 'docs/evidence/rc08/relationship/README.md', sessionOnly),
  weighted('twilight-station-story', 'assets/internal-candidate/twilight-station-story.webp', 'docs/evidence/rc13/twilight-story/independent-story-review.md', 'docs/evidence/rc13/twilight-story/spec.md', sessionOnly),
  {
    id: 'logic-challenge', mode: 'correctness', cover: 'assets/internal-candidate/logic-challenge.webp',
    bank: ['js/productLogic.js', 'logicTest'], variants: ['js/productLogicSecondSet.js', 'secondLogicTest'], variantRoute: 'logic-challenge-set-2',
    content: 'docs/evidence/rc12/logic-sets/independent-review.md', artwork: 'docs/evidence/rc07/catalog/artwork.json',
  },
  {
    id: 'sequence-memory', mode: 'memory', cover: 'assets/internal-candidate/sequence-memory.webp',
    bank: ['js/productMemoryContent.js', 'memoryTest'], variants: ['js/productMemoryMaterials.js', 'memoryPracticeMaterials'],
    generatedFrom: 'js/productMemoryContinuation.js',
    content: 'docs/evidence/rc12/memory-materials/answer-key.json', artwork: 'docs/evidence/rc07/catalog/artwork.json',
    links: [['js/productMemoryView.js', 'study-recall-practice']],
  },
  {
    id: 'study-recall-practice', mode: 'recall', cover: 'assets/internal-candidate/study-recall-practice.webp',
    bank: ['js/productStudyRecallContent.js', 'studyRecallPractice'], content: 'docs/RC05.md',
    artwork: 'docs/evidence/rc08/original-practices/artwork.json',
  },
  {
    id: 'tide-letter-story', mode: 'branching', profiles: ['v31'], cover: 'assets/internal-candidate/tide-letter-story.webp',
    bank: ['js/productTideStoryContent.js', 'tideLetterStory'], content: 'docs/evidence/rc18/tide-letter-story/README.md',
    artwork: 'docs/evidence/rc18/tide-letter-story/asset.json', links: [['js/productTideStory.js', 'twilight-station-story']],
  },
  {
    id: 'observation-challenge', mode: 'observation', profiles: ['v31'], cover: 'assets/internal-candidate/observation-challenge.webp',
    bank: ['js/productObservationContent.js', 'observationTest'], content: 'docs/evidence/rc20/observation/content-review.md',
    artwork: 'docs/evidence/rc20/observation/asset.json',
  },
  {
    id: 'daily-reset-reflection', mode: 'unscored', placement: 'related',
    bank: ['js/productDailyResetContent.js', 'dailyResetReflection'], content: 'docs/RC05.md',
    origin: ['ei-person', 'js/productView.js'],
  },
];

export const registry = sources.map(({ content, artwork, ...record }) => ({
  placement: 'catalog', privacy: sessionOnly, profiles: ['v3', 'v31'], ...record,
  rights: { content: { status: recorded, evidence: content }, ...(artwork ? { assets: { status: recorded, evidence: artwork } } : {}) },
  status: 'candidate-reviewed', publication: 'pending',
}));
