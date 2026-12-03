import { verifyInternalCandidate } from '../build-internal-candidate.mjs';
import { validateArtifactRegistry } from './validate.mjs';

export async function readVerifiedRegistry(profile, directory) {
  const { manifest, files } = await verifyInternalCandidate(directory, { profile });
  return { report: await validateArtifactRegistry(manifest, files), files };
}

export function compareRegistryVersions(baseline, candidate) {
  const earlier = new Map(baseline.entries.map(entry => [entry.id, entry]));
  const current = new Map(candidate.entries.map(entry => [entry.id, entry]));
  const version = ({ versions, variants, generation, recommendations }) => ({ versions, variants, generation, recommendations });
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
