function isIdentifier(value) {
  return typeof value === 'string' && value.length > 0 && value === value.trim();
}

/** Score by stable IDs, returning null for an invalid test or incomplete or invalid attempt. */
export function scoreCorrectness(test, responses) {
  const versions = test?.versions;
  if (test?.mode !== 'correctness' || !isIdentifier(test.id) ||
      !['content', 'scoring', 'report'].every(key => isIdentifier(versions?.[key])) ||
      !Array.isArray(test.categories) || !test.categories.length ||
      !Array.isArray(test.questions) || !test.questions.length ||
      !Array.isArray(responses) || responses.length !== test.questions.length) {
    return null;
  }

  const categories = new Map();
  for (const category of test.categories) {
    const id = category?.id;
    if (!isIdentifier(id) || categories.has(id)) return null;
    categories.set(id, { id, correctCount: 0, total: 0 });
  }

  const selections = new Map();
  for (const response of responses) {
    const { questionId, optionId } = response ?? {};
    if (!isIdentifier(questionId) || !isIdentifier(optionId) || selections.has(questionId)) return null;
    selections.set(questionId, optionId);
  }

  const questionIds = new Set();
  const optionOwners = new Map();
  const questions = [];
  let correctCount = 0;
  for (const question of test.questions) {
    const { id, options, correctOptionId } = question ?? {};
    const category = categories.get(question?.category);
    if (!isIdentifier(id) || questionIds.has(id) || !category ||
        !Array.isArray(options) || options.length < 2) {
      return null;
    }
    questionIds.add(id);

    for (const option of options) {
      const optionId = option?.id;
      if (!isIdentifier(optionId) || optionOwners.has(optionId)) return null;
      optionOwners.set(optionId, id);
    }

    const selectedOptionId = selections.get(id);
    if (optionOwners.get(correctOptionId) !== id || optionOwners.get(selectedOptionId) !== id) return null;

    const isCorrect = selectedOptionId === correctOptionId;
    category.total += 1;
    if (isCorrect) {
      correctCount += 1;
      category.correctCount += 1;
    }
    questions.push({ questionId: id, selectedOptionId, correctOptionId, isCorrect });
  }

  const categoryTotals = [...categories.values()];
  if (categoryTotals.some(category => category.total === 0)) return null;

  const total = questions.length;
  return {
    kind: 'correctness',
    testId: test.id,
    version: { content: versions.content, scoring: versions.scoring, report: versions.report },
    correctCount,
    total,
    accuracyPercent: Math.round(correctCount * 100 / total),
    categories: categoryTotals,
    questions,
  };
}
