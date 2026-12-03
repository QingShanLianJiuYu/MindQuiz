import { tideLetterStory as story } from './productTideStoryContent.js';

export function readTideStory(path) {
  if (path === null) return { phase: 'intro', id: null, steps: [] };
  if (!Array.isArray(path)) return null;

  const steps = [];
  let id = story.start;
  for (const optionId of path) {
    const scene = story.scenes[id];
    const option = scene?.options.find(option => option.id === optionId);
    if (!option) return null;
    steps.push({ sceneId: id, option });
    id = option.next;
  }
  if (Object.hasOwn(story.scenes, id)) return { phase: 'scene', id, steps, node: story.scenes[id] };
  if (Object.hasOwn(story.endings, id)) return { phase: 'ending', id, steps, node: story.endings[id] };
  return null;
}

export function transitionTideStory(path, action) {
  switch (action.type) {
    case 'start':
      return path === null ? [] : path;
    case 'restart':
      return [];
    case 'reset':
      return null;
    case 'back':
      return path?.length ? path.slice(0, -1) : null;
    case 'choose': {
      const current = readTideStory(path);
      if (current?.phase !== 'scene' || current.id !== action.sceneId ||
          !current.node.options.some(option => option.id === action.optionId)) return path;
      return [...path, action.optionId];
    }
    default:
      return path;
  }
}
