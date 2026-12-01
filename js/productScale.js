/** Score a versioned 1–5 response scale by stable item and option IDs. */
export function scoreScale(test, responses) {
  if (test?.mode !== 'scale' || typeof test.id !== 'string' || !test.id ||
      !Array.isArray(test.dimensions) || !test.dimensions.length ||
      !Array.isArray(test.questions) || !test.questions.length ||
      !Array.isArray(responses) || responses.length !== test.questions.length ||
      !['content', 'scoring', 'report'].every(key => typeof test.versions?.[key] === 'string' && test.versions[key])) {
    return null;
  }

  const totals = new Map();
  for (const dimension of test.dimensions) {
    const { id, itemCount } = dimension ?? {};
    if (typeof id !== 'string' || !id || totals.has(id) || !Number.isInteger(itemCount) || itemCount < 1) {
      return null;
    }
    totals.set(id, { id, score: 0, min: itemCount, max: itemCount * 5, itemCount });
  }

  const items = new Map();
  const counts = new Map();
  for (const item of test.questions) {
    const { id, dimension, direction, options } = item ?? {};
    if (typeof id !== 'string' || !id || items.has(id) || !totals.has(dimension) ||
        !['positive', 'reverse'].includes(direction) || !Array.isArray(options) || options.length !== 5) {
      return null;
    }
    const values = new Map();
    for (const option of options) {
      const { id: optionId, value } = option ?? {};
      if (!Number.isInteger(value) || value < 1 || value > 5 || optionId !== `${id}-${value}` || values.has(optionId)) {
        return null;
      }
      values.set(optionId, value);
    }
    items.set(id, { dimension, direction, values });
    counts.set(dimension, (counts.get(dimension) ?? 0) + 1);
  }
  for (const dimension of totals.values()) {
    if (counts.get(dimension.id) !== dimension.itemCount) return null;
  }

  const seen = new Set();
  for (const response of responses) {
    const { questionId, optionId } = response ?? {};
    const item = items.get(questionId);
    const value = item?.values.get(optionId);
    if (value === undefined || seen.has(questionId)) return null;
    seen.add(questionId);
    totals.get(item.dimension).score += item.direction === 'positive' ? value : 6 - value;
  }

  return {
    kind: 'scale',
    testId: test.id,
    version: { content: test.versions.content, scoring: test.versions.scoring, report: test.versions.report },
    dimensions: [...totals.values()],
  };
}
