import { constants } from 'node:fs';
import { copyFile, mkdir, realpath, rm, stat } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = fileURLToPath(new URL('../', import.meta.url));

// Explicit files used by the existing homepage, independent of the research runner.
const homeFiles = [
  'index.html', 'favicon.svg', 'css/style.css',
  'js/api.js', 'js/auth.js', 'js/authModal.js', 'js/components.js', 'js/confetti.js',
  'js/data.js', 'js/history.js', 'js/main.js', 'js/payChannel.js', 'js/paywall.js',
  'js/quizAttemptLifecycle.js', 'js/quizModal.js', 'js/share.js', 'js/tests.js', 'js/userCenter.js', 'js/whimsy.js',
];

export async function stagePublicSite(destination, { admin = false, recharge = false, source = repository } = {}) {
  if (typeof destination !== 'string' || !destination || typeof admin !== 'boolean' || typeof recharge !== 'boolean') {
    throw new Error('A new destination directory and boolean inclusion flags are required.');
  }
  const root = await realpath(source);
  const target = resolve(destination);
  const parent = await realpath(dirname(target));
  if (parent !== dirname(target) || parent === root || parent.startsWith(root + sep)) {
    throw new Error('Use a new directory outside the repository under a real, existing parent directory.');
  }
  const files = [...homeFiles];
  if (admin) files.push('admin.html', 'js/admin.js');
  if (recharge) files.push('recharge.html', 'js/recharge.js', 'assets/pay.jpg', 'assets/wechat_pay.jpg');

  for (const file of files) {
    const path = resolve(root, file);
    if (await realpath(path) !== path || !(await stat(path)).isFile()) {
      throw new Error(`Expected a regular checked-in public file: ${file}`);
    }
  }

  await mkdir(target, { mode: 0o700 });
  try {
    for (const file of files) {
      const output = resolve(target, file);
      await mkdir(dirname(output), { recursive: true });
      await copyFile(resolve(root, file), output, constants.COPYFILE_EXCL);
    }
  } catch (error) {
    await rm(target, { recursive: true, force: true });
    throw error;
  }
  return files;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [destination, ...flags] = process.argv.slice(2);
  if (!destination || flags.some(flag => !['--admin', '--recharge'].includes(flag)) || new Set(flags).size !== flags.length) {
    throw new Error('Usage: node scripts/stage-public-site.mjs /path/to/new-output [--admin] [--recharge]');
  }
  const files = await stagePublicSite(destination, { admin: flags.includes('--admin'), recharge: flags.includes('--recharge') });
  console.log(JSON.stringify({ files }, null, 2));
}
