export function createQuizAttemptLifecycle() {
  let currentAttempt = null;
  let questionRevision = 0;
  let advanceTimer;

  function isCurrent(attempt) {
    return Boolean(attempt) && currentAttempt === attempt;
  }

  // Redrawing a question or replacing its scheduled advance invalidates the old callback.
  function invalidateAdvance() {
    clearTimeout(advanceTimer);
    advanceTimer = undefined;
    questionRevision++;
  }

  return {
    get current() { return currentAttempt; },
    start(attempt) {
      invalidateAdvance();
      currentAttempt = attempt;
      return attempt;
    },
    cancel() {
      invalidateAdvance();
      currentAttempt = null;
    },
    isCurrent,
    invalidateAdvance,
    scheduleAdvance(attempt, delay, advance) {
      if (!isCurrent(attempt)) return;
      invalidateAdvance();
      const revision = questionRevision;
      advanceTimer = setTimeout(() => {
        if (!isCurrent(attempt) || questionRevision !== revision) return;
        invalidateAdvance();
        advance();
      }, delay);
    },
  };
}
