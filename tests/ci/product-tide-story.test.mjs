import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { tideLetterStory as story } from '../../js/productTideStoryContent.js';
import { readTideStory, transitionTideStory } from '../../js/productTideStoryState.js';

const fixture = JSON.parse(await readFile(
  new URL('../../docs/evidence/rc18/tide-letter-story/route-key.json', import.meta.url), 'utf8',
));

test('authored branching story has four distinct finite routes and no unreachable content', () => {
  assert.equal(story.id, fixture.test_id);
  assert.deepEqual(story.versions, {
    content: fixture.content_version, routing: fixture.routing_version, ending: fixture.ending_version,
  });
  assert.equal(story.start, fixture.start);
  const visitedScenes = new Set();
  const visitedEndings = new Set();
  const allOptions = [];
  const paths = [];

  function walk(id, scenes, choices) {
    if (Object.hasOwn(story.endings, id)) {
      visitedEndings.add(id);
      paths.push({ scenes, choices, ending: id });
      return;
    }
    assert.ok(Object.hasOwn(story.scenes, id), 'Every option points to an authored node');
    assert.ok(!scenes.includes(id), 'A route cannot loop');
    const scene = story.scenes[id];
    if (!visitedScenes.has(id)) allOptions.push(...scene.options.map(option => option.id));
    visitedScenes.add(id);
    assert.equal(new Set(scene.options.map(option => option.next)).size, 2);
    for (const option of scene.options) walk(option.next, [...scenes, id], [...choices, option.id]);
  }

  walk(story.start, [], []);
  assert.deepEqual([...visitedScenes].sort(), Object.keys(story.scenes).sort());
  assert.deepEqual([...visitedEndings].sort(), Object.keys(story.endings).sort());
  assert.equal(allOptions.length, 6);
  assert.equal(new Set(allOptions).size, allOptions.length);
  assert.deepEqual(paths, fixture.paths.map(({ scenes, choices, ending }) => ({ scenes, choices, ending })));
});

for (const route of fixture.paths) {
  test(`plays ${route.choices.join(' → ')} and explains ${route.ending}`, () => {
    let path = transitionTideStory(null, { type: 'start' });
    for (const [index, optionId] of route.choices.entries()) {
      const view = readTideStory(path);
      assert.equal(view.phase, 'scene');
      assert.equal(view.id, route.scenes[index]);
      const action = { type: 'choose', sceneId: view.id, optionId };
      const next = transitionTideStory(Object.freeze(path), action);
      assert.equal(transitionTideStory(next, action), next, 'A repeated stale scene click has no effect');
      path = next;
    }

    const view = readTideStory(path);
    assert.equal(view.phase, 'ending');
    assert.equal(view.id, route.ending);
    assert.equal(view.node.title, route.title);
    assert.equal(view.node.consequence, route.visible_consequence);
    assert.deepEqual(view.steps.map(step => step.option.id), route.choices);
    assert.deepEqual(view.steps.map(step => step.sceneId), route.scenes);
  });
}

test('invalid scene, foreign option, early ending, duplicate, and forged histories fail closed', () => {
  const opened = transitionTideStory(null, { type: 'start' });
  assert.deepEqual(opened, []);
  const choose = (sceneId, optionId) => ({ type: 'choose', sceneId, optionId });
  assert.equal(transitionTideStory(null, choose('TL-S01', 'TL-C01-BOARD')), null);
  assert.equal(transitionTideStory(opened, choose('TL-S03', 'TL-C03-LIVE')), opened);
  assert.equal(transitionTideStory(opened, choose('TL-S01', 'TL-C03-LIVE')), opened);
  assert.equal(transitionTideStory(opened, choose('TL-S01', 'TL-E01')), opened);
  const toBoard = transitionTideStory(opened, choose('TL-S01', 'TL-C01-BOARD'));
  assert.equal(transitionTideStory(toBoard, choose('TL-S02', 'TL-C03-LIVE')), toBoard);
  assert.equal(transitionTideStory(toBoard, choose('TL-S01', 'TL-C01-BOARD')), toBoard);
  assert.equal(readTideStory(['TL-C01-BOARD', 'TL-C03-LIVE']), null);
  assert.equal(readTideStory(['TL-C01-BOARD', 'TL-C02-DRAW', 'TL-C03-LIVE']), null);
  assert.equal(readTideStory(['TL-E01']), null);
  assert.equal(readTideStory('TL-E01'), null);
  assert.equal(readTideStory(undefined), null);
});

test('back can revise either decision; restart and leave clear all previous choices', () => {
  const old = Object.freeze(['TL-C01-BOARD', 'TL-C02-DRAW']);
  const board = transitionTideStory(old, { type: 'back' });
  const rewrite = transitionTideStory(board, { type: 'choose', sceneId: 'TL-S02', optionId: 'TL-C02-WRITE' });
  assert.equal(readTideStory(rewrite).id, 'TL-E02');
  const start = transitionTideStory(board, { type: 'back' });
  assert.deepEqual(start, []);
  assert.equal(transitionTideStory(start, { type: 'back' }), null);
  const radio = transitionTideStory(start, { type: 'choose', sceneId: 'TL-S01', optionId: 'TL-C01-RADIO' });
  assert.deepEqual(readTideStory(radio).steps.map(({ option }) => option.id), ['TL-C01-RADIO']);
  assert.equal(transitionTideStory(radio, { type: 'choose', sceneId: 'TL-S02', optionId: 'TL-C02-DRAW' }), radio);
  const record = transitionTideStory(radio, { type: 'choose', sceneId: 'TL-S03', optionId: 'TL-C03-RECORD' });
  assert.equal(readTideStory(record).id, 'TL-E04');
  assert.deepEqual(transitionTideStory(record, { type: 'restart' }), []);
  assert.deepEqual(readTideStory(transitionTideStory(record, { type: 'reset' })),
    { phase: 'intro', id: null, steps: [] });
  assert.deepEqual(old, ['TL-C01-BOARD', 'TL-C02-DRAW']);
});
