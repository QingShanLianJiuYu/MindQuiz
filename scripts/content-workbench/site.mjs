import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { allTests } from '../../js/data.js';
import { listCandidateTests } from '../../js/productContent.js';
import { candidateTopic } from '../../js/productArt.js';
import { registry } from '../content-registry/registrations.mjs';
import { sourceReadiness } from '../content-registry/readiness.mjs';
import { projectContent, projectView } from './project-view.mjs';
import { THEMES } from './contract.js';

const root = new URL('../../', import.meta.url);
const here = new URL('./', import.meta.url);
const read = name => readFile(new URL(name, here));
export const route = '/content-workbench/';
const path = name => route.slice(1) + name;

// Embed inert UTF-8 JSON as text. No inline JS, no network read of a draft,
// no filenames, URLs or modules selected by the file.
export function embed(html, data) {
  const json = JSON.stringify(data).replaceAll('&', '\\u0026').replaceAll('<', '\\u003c');
  return Buffer.from(html.toString().replace('<!--data-->', () => json));
}

export async function runtimeFiles(themes) {
  const files = new Map();
  for (const name of ['tests', 'quizAttemptLifecycle', 'quizModal', 'productView', 'productArt',
    'productBrand', 'productContent', 'productReportPresentation']) {
    const key = 'js/' + name + '.js';
    const source = await readFile(new URL(key, root));
    const project = { productView: projectView, productContent: projectContent }[name];
    files.set(key, project ? Buffer.from(project(source.toString())) : source);
  }
  for (const key of ['css/product-brand.css', 'css/product-candidate.css', 'assets/p02-r03/brand-favicon.svg']) {
    const source = await readFile(new URL(key, root));
    files.set(key, key.endsWith('.css') ? Buffer.from(source.toString().replaceAll('body.mq-product', '.mq-product')) : source);
  }
  for (const name of ['contract.js', 'runtime.js', 'runtime.css']) files.set(path(name), await read(name));
  for (const id of new Set(themes)) {
    assert.ok(THEMES.includes(id));
    const record = registry.find(item => item.id === id);
    assert.equal(new URL(record.cover, root).href, candidateTopic(id).cover);
    files.set(record.cover, await readFile(new URL(record.cover, root)));
    await sourceReadiness(record, [record.cover], files, fileURLToPath(root));
  }
  return files;
}

export const reserved = [...new Set([
  ...allTests.map(item => item.id), ...registry.flatMap(row => [row.id, row.variantRoute]).filter(Boolean),
  'career-interests', 'big-five', 'decision-checklist', 'pair-planning',
])];

export async function addWorkbench(files, report) {
  const tests = listCandidateTests();
  for (const test of tests) {
    const entry = report.entries.find(row => row.id === test.id);
    assert.equal(entry?.mode, 'weighted');
    assert.deepEqual(entry.versions, test.versions, '工作台来源与受测版本不一致。');
  }
  for (const [key, bytes] of await runtimeFiles(THEMES)) files.set(key, bytes);
  for (const name of ['editor.js', 'editor.css']) files.set(path(name), await read(name));
  files.set(path('index.html'), embed(await read('index.html'), {
    tests, reserved, digest: report.artifact.manifestSha256,
  }));
  const index = 'content-inspector/index.html';
  files.set(index, Buffer.from(files.get(index).toString().replace('<span>本机只读</span>',
    '<a id="open-workbench" href="/content-workbench/">打开草稿工作台</a><span>本机只读</span>')));
  return { [route]: path('index.html') };
}
