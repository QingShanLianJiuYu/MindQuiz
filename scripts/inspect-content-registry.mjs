import assert from 'node:assert/strict';
import { compareRegistryVersions, readVerifiedRegistry } from './content-registry/inspect.mjs';

const usage = 'Usage: node scripts/inspect-content-registry.mjs <v3|v31|v32> <verified artifact directory> [--id <test ID>] [--compare-v3 <artifact> | --compare-v31 <artifact>]';

try {
  const [profile, directory, ...options] = process.argv.slice(2);
  assert.ok(['v3', 'v31', 'v32'].includes(profile) && directory && options.length % 2 === 0, usage);
  const parameters = new Map();
  for (let i = 0; i < options.length; i += 2) {
    const [flag, value] = options.slice(i, i + 2);
    assert.ok(['--id', '--compare-v3', '--compare-v31'].includes(flag) && value && !parameters.has(flag), usage);
    parameters.set(flag, value);
  }
  const comparisons = ['v3', 'v31'].filter(earlier => parameters.has(`--compare-${earlier}`));
  assert.ok(comparisons.length <= 1, usage);
  const { report: candidate } = await readVerifiedRegistry(profile, directory);
  const [earlier] = comparisons;
  const comparison = earlier
    ? compareRegistryVersions((await readVerifiedRegistry(earlier, parameters.get(`--compare-${earlier}`))).report, candidate) : null;
  const id = parameters.get('--id');
  const entries = id ? candidate.entries.filter(entry => entry.id === id) : candidate.entries;
  if (id) assert.equal(entries.length, 1, `Unknown registered ID: ${id}`);
  console.log(JSON.stringify({ ...candidate, entries, ...(comparison ? { comparison } : {}) }, null, 2));
} catch (error) {
  console.error(`Content registry: ${error.message}`);
  process.exitCode = 1;
}
