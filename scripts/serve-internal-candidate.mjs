import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { verifyInternalCandidate } from './build-internal-candidate.mjs';
import { startCandidateLoopback } from './candidate-delivery/loopback.mjs';

export async function startInternalCandidate(root, { profile = 'seven' } = {}) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The internal candidate is only for loopback validation.');
  }
  const { manifest, files } = await verifyInternalCandidate(root, { profile });
  return startCandidateLoopback(manifest, files);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [root, flag, ...extra] = process.argv.slice(2);
  const match = /^--internal-(six|seven|extension|v3|v31|v32)$/.exec(flag ?? '');
  if (!root || !match || extra.length) {
    throw new Error('Usage: node scripts/serve-internal-candidate.mjs <internal-output> --internal-{six|seven|extension|v3|v31|v32}');
  }
  const site = await startInternalCandidate(root, { profile: match[1] });
  console.log(site.origin + '/candidate/');
  const stop = () => site.close().catch(() => { process.exitCode = 1; });
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}
