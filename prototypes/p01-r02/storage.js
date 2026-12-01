import { findIncomplete, fixtureVersion } from './scoring.js';

const draftPrefix = 'mindquiz.p01r02.draft.';
const draftDuration = 24 * 60 * 60 * 1000;

export function readDraft(sample) {
  const storageKey = draftPrefix + sample.id;
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { draft: null, notice: '' };

    let stored;
    try {
      stored = JSON.parse(raw);
    } catch {
      stored = null;
    }
    if (!stored || stored.version !== fixtureVersion || !Number.isFinite(stored.expiresAt) ||
        stored.expiresAt <= Date.now() || !Number.isInteger(stored.index) ||
        stored.index < 0 || stored.index >= sample.questions.length ||
        !stored.picks || typeof stored.picks !== 'object' || Array.isArray(stored.picks)) {
      localStorage.removeItem(storageKey);
      return { draft: null, notice: '之前的进度已过期或不再适用，你可以重新开始。' };
    }

    const picks = {};
    for (const question of sample.questions) {
      const pick = stored.picks[question.id];
      if (question.options.some(option => option.id === pick)) picks[question.id] = pick;
    }
    const firstIncomplete = findIncomplete(sample, picks);
    const index = firstIncomplete === -1 ? stored.index : Math.min(stored.index, firstIncomplete);
    return { draft: { index, picks, persist: true }, notice: '' };
  } catch {
    return { draft: null, notice: '此设备的已有进度无法读取，你仍可完成本次测试。' };
  }
}

export function writeDraft(sample, draft) {
  try {
    localStorage.setItem(draftPrefix + sample.id, JSON.stringify({
      version: fixtureVersion,
      expiresAt: Date.now() + draftDuration,
      index: draft.index,
      picks: draft.picks,
    }));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(sample) {
  try {
    localStorage.removeItem(draftPrefix + sample.id);
    return true;
  } catch {
    return false;
  }
}
