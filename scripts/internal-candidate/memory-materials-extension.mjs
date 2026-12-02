import assert from 'node:assert/strict';

const boot = 'js/candidate-boot.js';
const materialsPath = 'js/productMemoryMaterials.js';

function adaptFiles(files) {
  const previous = `    const [{ mountMemoryPractice }, { stageBar }] = await Promise.all([
      import('./productMemoryController.js'),
      import('./productView.js'),
    ]);
    mountMemoryPractice({ stageBar, returnToCatalog: () => returnFromPractice('sequence-memory', false) });`;
  const next = `    const [{ mountMemoryPractice }, { stageBar }, { memoryPracticeMaterials }] = await Promise.all([
      import('./productMemoryController.js'),
      import('./productView.js'),
      import('./productMemoryMaterials.js'),
    ]);
    mountMemoryPractice({
      stageBar, returnToCatalog: () => returnFromPractice('sequence-memory', false), materials: memoryPracticeMaterials,
    });`;
  const source = files.get(boot)?.toString('utf8');
  assert.equal(source?.split(previous).length, 2, 'Unexpected V3 memory practice entry');
  files.set(boot, Buffer.from(source.replace(previous, () => next)));
}

export const memoryMaterialsExtension = Object.freeze({
  catalogIds: Object.freeze([]),
  routes: Object.freeze({}),
  sourceFiles: Object.freeze([materialsPath]),
  adaptFiles,
});
