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
  weighted('twilight-station-story', 'assets/internal-candidate/twilight-station-story.webp', 'docs/evidence/rc13/twilight-story/independent-story-review.md', ['docs/evidence/rc13/twilight-story/spec.md', 'docs/V3.0-product.md'], sessionOnly),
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
    linksByProfile: { v32: [['js/productStudyRecall.js', 'sequence-memory']] },
  },
  {
    id: 'tide-letter-story', mode: 'branching', profiles: ['v31', 'v32'], cover: 'assets/internal-candidate/tide-letter-story.webp',
    bank: ['js/productTideStoryContent.js', 'tideLetterStory'], content: 'docs/evidence/rc18/tide-letter-story/README.md',
    presentationByProfile: { v32: ['js/productTideStoryExperience.js', 'tideStoryPresentationVersion'] },
    artwork: 'docs/evidence/rc18/tide-letter-story/asset.json', links: [['js/productTideStory.js', 'twilight-station-story']],
  },
  {
    id: 'observation-challenge', mode: 'observation', profiles: ['v31', 'v32'], cover: 'assets/internal-candidate/observation-challenge.webp',
    bank: ['js/productObservationContent.js', 'observationTest'], content: 'docs/evidence/rc20/observation/content-review.md',
    artwork: 'docs/evidence/rc20/observation/asset.json',
    linksByProfile: { v32: [['js/productObservationView.js', 'logic-challenge']] },
  },
  {
    id: 'daily-reset-reflection', mode: 'unscored', placement: 'related',
    bank: ['js/productDailyResetContent.js', 'dailyResetReflection'], content: 'docs/RC05.md',
    origin: ['ei-person', 'js/productView.js'],
  },
];

const inherited = new Set(['spirit-animal', 'communication-style', 'happiness-source']);
const originalProviders = {
  'ei-person': 'js/productSocialContent.js', 'meeting-role': 'js/productTeamContent.js',
  'relationship-plans': 'js/productRelationshipContent.js', 'twilight-station-story': 'js/productTwilightStoryContent.js',
};
const reportSources = {
  weighted: ['js/tests.js', 'js/productView.js'],
  correctness: ['js/productCorrectness.js', 'js/productLogicView.js'],
  memory: ['js/productMemory.js', 'js/productMemoryView.js'],
  observation: ['js/productCorrectness.js', 'js/productObservationView.js'],
  recall: ['js/productStudyRecall.js'], unscored: ['js/productDailyReset.js'],
  branching: ['js/productTideStoryState.js', 'js/productTideStory.js'],
};
// Earlier art reports use prose, so their exact emitted checksums are carried
// alongside the original evidence paths rather than changing historic records.
const coverDigests = {
  'relationship-plans': '7a47fbcebf49d93b76d40843767452a751de5dfbf182b2d7df61f7b4fd9340be',
  'twilight-station-story': '7048dc42771e219576b6333617353a43930f77d11ea006204509d728370fca2e',
};

export const registry = sources.map(({ content, artwork, ...record }) => ({
  placement: 'catalog', privacy: sessionOnly, profiles: ['v3', 'v31', 'v32'], ...record,
  sourceOrigin: inherited.has(record.id) ? 'inherited-and-reviewed-candidate' : 'mindquiz-original',
  contentSources: record.mode === 'weighted'
    ? ['js/productContent.js', ...(originalProviders[record.id] ? [originalProviders[record.id]] : [])] : [record.bank[0]],
  reportSources: reportSources[record.mode],
  ...(coverDigests[record.id] ? { assetDigests: { [record.cover]: coverDigests[record.id] } } : {}),
  approvals: { rights: 'pending', professional: 'pending', privacy: 'pending', release: 'pending' },
  rights: { content: { status: recorded, evidence: content }, ...(artwork ? { assets: { status: recorded, evidence: artwork } } : {}) },
  status: 'candidate-reviewed', publication: 'pending',
}));
