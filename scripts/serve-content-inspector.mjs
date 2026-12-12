import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startCandidateLoopback } from './candidate-delivery/loopback.mjs';
import { compareRegistryVersions, readVerifiedRegistry } from './content-registry/inspect.mjs';

const profiles = new Set(['v3', 'v31', 'v32']);
const folder = new URL('./content-inspector/', import.meta.url);
const route = '/content-inspector/';
const filesForUi = {
  'content-inspector/index.html': 'index.html',
  'content-inspector/inspector.js': 'inspector.js',
  'content-inspector/inspector.css': 'inspector.css',
};

function safeFiles(records) {
  return records?.filter(({ path, bytes, sha256 }) =>
    /^(?:assets|candidate|css|docs|js)\/(?:[\w-]+\/)*[\w.-]+$/u.test(path) &&
    Number.isSafeInteger(bytes) && /^[a-f0-9]{64}$/u.test(sha256))
    .map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 }));
}

function readUiReadiness(value) {
  if (!value) return undefined;
  const sections = ['implementation', 'engineering', 'experience', 'source', 'rights', 'professional', 'privacy', 'release'];
  return Object.fromEntries(sections.map(section => {
    const { status, behavior, files, evidence, contentEvidence, assetEvidence, emittedAssets } = value[section] ?? {};
    return [section, { status, behavior, files: safeFiles(files), evidence: safeFiles(evidence),
      contentEvidence: safeFiles(contentEvidence), assetEvidence: safeFiles(assetEvidence), emittedAssets: safeFiles(emittedAssets) }];
  }));
}

function readUiEntry(entry, files, preview) {
  const [cover] = entry.assets;
  const asset = cover ? files.get(cover) : null;
  let previewUrl = null;
  if (asset && /\.(webp|png)$/u.test(cover)) {
    const approved = `covers/${entry.id}${cover.slice(cover.lastIndexOf('.'))}`;
    previewUrl = route + approved;
    preview.set(`content-inspector/${approved}`, asset);
  }
  // Browser receives only verified review fields, never source text or absolute paths.
  return {
    id: entry.id, name: entry.name, summary: entry.summary, mode: entry.mode, scoring: entry.scoring,
    topic: entry.topic?.title ?? null, placement: entry.placement, items: entry.items,
    versions: entry.versions, variants: entry.variants, generation: entry.generation,
    assets: entry.assets, rights: entry.rights, admission: entry.admission, publication: entry.publication,
    storage: entry.storage, recommendations: entry.recommendations, cover: previewUrl, readiness: readUiReadiness(entry.readiness),
  };
}

export async function startContentInspector({ profile, directory, baseline } = {}) {
  assert.notEqual(process.env.NODE_ENV, 'production', '内容检查仅供本机使用。');
  assert.ok(profiles.has(profile) && typeof directory === 'string' && directory.trim(), '请提供候选制品范围及目录。');
  if (baseline) assert.ok(profiles.has(baseline.profile) && typeof baseline.directory === 'string' && baseline.directory.trim(),
    '请提供对照制品范围及目录。');

  const { report, files } = await readVerifiedRegistry(profile, directory);
  const ui = new Map(await Promise.all(Object.entries(filesForUi).map(async ([name, file]) =>
    [name, await readFile(new URL(file, folder))])));
  const entries = report.entries.map(entry => readUiEntry(entry, files, ui));
  let comparison;
  if (baseline) {
    const previous = await readVerifiedRegistry(baseline.profile, baseline.directory);
    comparison = compareRegistryVersions(previous.report, report);
  }
  const { manifestSha256 } = report.artifact ?? {};
  ui.set('content-inspector/snapshot.js', Buffer.from(`export const snapshot = ${JSON.stringify({ profile, entries, comparison, manifestSha256 })};\n`));
  const routes = { [route]: 'content-inspector/index.html' };
  if (profile === 'v32') {
    const { addWorkbench } = await import('./content-workbench/site.mjs');
    Object.assign(routes, await addWorkbench(ui, report));
  }
  const site = await startCandidateLoopback({ routes }, ui);
  return { ...site, url: site.origin + route };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [profile, directory, flag, baselineProfile, baselineDirectory, ...extra] = process.argv.slice(2);
    if ((flag && (flag !== '--compare' || !baselineProfile || !baselineDirectory)) || extra.length) {
      throw new Error('用法 node scripts/serve-content-inspector.mjs <v3|v31|v32> <制品目录> [--compare <范围> <制品目录>]');
    }
    const baseline = flag ? { profile: baselineProfile, directory: baselineDirectory } : undefined;
    const site = await startContentInspector({ profile, directory, baseline });
    console.log(site.url);
    const stop = () => site.close().catch(() => { process.exitCode = 1; });
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
  } catch (error) {
    console.error('MindQuiz 内容检查', error.message);
    process.exitCode = 1;
  }
}
