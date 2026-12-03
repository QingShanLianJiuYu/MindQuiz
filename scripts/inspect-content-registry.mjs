import assert from 'node:assert/strict';
import { verifyInternalCandidate } from './build-internal-candidate.mjs';
import { validateArtifactRegistry } from './content-registry/validate.mjs';

const usage = 'Usage: node scripts/inspect-content-registry.mjs <v3|v31> <verified artifact directory> [--id <test ID>] [--compare-v3 <verified v3 artifact directory>]';

async function inspect(profile, directory) {
  const { manifest, files } = await verifyInternalCandidate(directory, { profile });
  return validateArtifactRegistry(manifest, files);
}

function compare(baseline, candidate) {
  const earlier = new Map(baseline.entries.map(entry => [entry.id, entry]));
  const current = new Map(candidate.entries.map(entry => [entry.id, entry]));
  const version = ({ versions, variants, generation }) => ({ versions, variants, generation });
  return {
    from: baseline.profile,
    added: [...current.keys()].filter(id => !earlier.has(id)),
    removed: [...earlier.keys()].filter(id => !current.has(id)),
    changed: candidate.entries.flatMap(entry => {
      if (!earlier.has(entry.id)) return [];
      const before = version(earlier.get(entry.id));
      const after = version(entry);
      return JSON.stringify(before) === JSON.stringify(after) ? [] : [{ id: entry.id, before, after }];
    }),
  };
}

try {
  const [profile, directory, ...options] = process.argv.slice(2);
  assert.ok(['v3', 'v31'].includes(profile) && directory && options.length % 2 === 0, usage);
  const parameters = new Map();
  for (let i = 0; i < options.length; i += 2) {
    const [flag, value] = options.slice(i, i + 2);
    assert.ok(['--id', '--compare-v3'].includes(flag) && value && !parameters.has(flag), usage);
    parameters.set(flag, value);
  }
  const candidate = await inspect(profile, directory);
  const baselinePath = parameters.get('--compare-v3');
  const comparison = baselinePath ? compare(await inspect('v3', baselinePath), candidate) : null;
  const id = parameters.get('--id');
  const entries = id ? candidate.entries.filter(entry => entry.id === id) : candidate.entries;
  if (id) assert.equal(entries.length, 1, `Unknown registered ID: ${id}`);
  console.log(JSON.stringify({ ...candidate, entries, ...(comparison ? { comparison } : {}) }, null, 2));
} catch (error) {
  console.error(`Content registry: ${error.message}`);
  process.exitCode = 1;
}
