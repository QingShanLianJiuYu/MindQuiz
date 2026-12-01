export const fixtureVersion = 'p01-r02-review-1';

export function findIncomplete(sample, picks) {
  return sample.questions.findIndex(question =>
    !question.options.some(option => option.id === picks[question.id]),
  );
}

export function score(sample, picks) {
  if (findIncomplete(sample, picks) !== -1) return null;

  const scores = Object.fromEntries(Object.keys(sample.results).map(key => [key, 0]));
  for (const question of sample.questions) {
    const selected = question.options.find(option => option.id === picks[question.id]);
    for (const [key, points] of Object.entries(selected.scores)) {
      scores[key] += points;
    }
  }

  const highest = Math.max(...Object.values(scores));
  const winners = Object.keys(scores).filter(key => scores[key] === highest);
  return { winners };
}

export function resultExamples(sample, picks, resultKey) {
  return sample.questions.map(question => question.options.find(option =>
    option.id === picks[question.id],
  ))
    .filter(option => (option?.scores[resultKey] ?? 0) > 0)
    .sort((first, second) => second.scores[resultKey] - first.scores[resultKey])
    .slice(0, 2);
}
