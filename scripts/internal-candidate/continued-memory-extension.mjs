import assert from 'node:assert/strict';

function replaceOnce(source, previous, next) {
  assert.equal(source.split(previous).length, 2, 'Unexpected continuation composition marker.');
  return source.replace(previous, () => next);
}

function extendBoot(source) {
  source = replaceOnce(source,
    '    const [{ mountMemoryPractice }, { stageBar }, { memoryPracticeMaterials }] = await Promise.all([',
    '    const [{ mountMemoryPractice }, { stageBar }, { memoryPracticeMaterials }, { createMemoryContinuation }] = await Promise.all([');
  source = replaceOnce(source,
    "      import('./productMemoryMaterials.js'),",
    "      import('./productMemoryMaterials.js'),\n      import('./productMemoryContinuation.js'),");
  return replaceOnce(source,
    "      stageBar, returnToCatalog: () => returnFromPractice('sequence-memory', false), materials: memoryPracticeMaterials,",
    "      stageBar, returnToCatalog: () => returnFromPractice('sequence-memory', false), materials: memoryPracticeMaterials,\n      createContinuation: createMemoryContinuation,");
}

function extendController(source) {
  source = replaceOnce(source,
    'returnToCatalog = () => location.assign(catalog), materials = []',
    'returnToCatalog = () => location.assign(catalog), materials = [], createContinuation');
  source = replaceOnce(source, '  let nextMaterialIndex = 0;', '  let nextMaterialIndex = 0;\n  let continuation;');
  source = replaceOnce(source,
    '      remaining: materials.length - nextMaterialIndex,',
    '      remaining: materials.length - nextMaterialIndex,\n      canGenerate: Boolean(createContinuation) && (!continuation || continuation.remaining > 0),');
  source = replaceOnce(source, '    nextMaterialIndex = 0;\n    render();', '    nextMaterialIndex = 0;\n    continuation = undefined;\n    render();');
  return replaceOnce(source, "    if (name === 'exit') {", `    if (name === 'generate' && (!state || completed) && createContinuation) {
      continuation ??= createContinuation(crypto.getRandomValues(new Uint32Array(1))[0]);
      const material = continuation.next();
      if (material) start(material, 'generated');
      return;
    }
    if (name === 'exit') {`);
}

function extendView(source) {
  source = replaceOnce(source,
    "  const modes = { original: '原材料复练', new: '新材料练习', repeat: '本组复练' };",
    "  const modes = { original: '原材料复练', new: '新材料练习', repeat: '本组复练', generated: '生成新组' };");
  source = replaceOnce(source,
    "function materialLabel(material) {",
    `function generatedMaterialButton(material) {
  return material.canGenerate ? button('memory-generate', '生成一组新数字') : '';
}

function materialLabel(material) {`);
  source = replaceOnce(source,
    "      <div class=\"mq-actions\">${button('memory-begin', '用原材料复练', true)}${newMaterialButton(material)}</div>",
    "      <div class=\"mq-actions\">${button('memory-begin', '用原材料复练', true)}${newMaterialButton(material)}${generatedMaterialButton(material)}</div>");
  source = replaceOnce(source,
    "<p>这个页面有 ${material.remaining} 组新材料，按顺序选择。退出或刷新后重新从第一组开始。</p>",
    `<p>本页有 \${material.remaining} 组固定新材料，也可生成一组本页未用过的数字。</p>`);
  source = replaceOnce(source,
    "      ${material?.remaining === 0 ? '<p>这个页面的新材料都已使用，可以复练当前组或原材料。</p>' : ''}",
    `      \${material?.remaining === 0 ? '<p>本页的固定新材料均已用过。</p>' : ''}
      \${material?.canGenerate === false ? '<p>本页生成组已用完，可以复练当前组或原材料。</p>' : ''}`);
  source = replaceOnce(source,
    '每组分数只描述当次作答。想比较记法时，可以留意自己用了哪些步骤。',
    '每组分数只描述当次作答。即使题长相同，各组的难度也可能不同。想比较记法时，可以留意自己用了哪些步骤。');
  return replaceOnce(source, "        ${material ? newMaterialButton(material) : ''}",
    "        ${material ? newMaterialButton(material) + generatedMaterialButton(material) : ''}");
}

export const continuedMemoryExtension = Object.freeze({
  catalogIds: Object.freeze([]),
  routes: Object.freeze({}),
  sourceFiles: Object.freeze(['js/productMemoryContinuation.js']),
  adaptFiles(files) {
    for (const [path, extend] of [
      ['js/candidate-boot.js', extendBoot],
      ['js/productMemoryController.js', extendController],
      ['js/productMemoryView.js', extendView],
    ]) {
      files.set(path, Buffer.from(extend(files.get(path).toString('utf8'))));
    }
  },
});
