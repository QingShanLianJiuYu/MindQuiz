import { copyFile, lstat, mkdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { verifyCandidateArtifact } from './build-candidate.mjs';

function directivePath(path) {
  // Nginx configuration strings expand variables even inside quoted paths.
  if (!isAbsolute(path) || /["\\$\x00-\x1f]/u.test(path)) throw new Error('Use an absolute TLS file path without Nginx special characters.');
  return `"${path}"`;
}

async function regularFile(path) {
  const full = await realpath(path);
  if (!(await lstat(full)).isFile()) throw new Error('Expected a regular TLS file.');
  return directivePath(full);
}

function nginxRoutes(manifest) {
  const routes = new Map(manifest.files.map(({ path }) => [`/${path}`, `/${path}`]));
  for (const [route, path] of Object.entries(manifest.routes)) routes.set(route, `/${path}`);
  for (const id of manifest.testIds) {
    const path = `/candidate/tests/${id}`;
    routes.set(path, routes.get(`${path}/`));
  }
  const lines = [...routes].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([path, file]) => {
    if (!/^\/[a-zA-Z0-9./-]*$/u.test(path) || !/^\/[a-zA-Z0-9./-]+$/u.test(file)) {
      throw new Error('Unexpected route in the verified candidate manifest.');
    }
    return `    ~^${path.replaceAll('.', '[.]')}$ ${file};`;
  });
  // Use the raw URI without its query so alternate spellings and directory
  // indexes cannot add to the manifest's explicit serving surface.
  return [
    'map $request_uri $candidate_request_path {',
    '    default "";',
    '    ~^(?<candidate_path>[^?]+) $candidate_path;',
    '}',
    'map $candidate_request_path $candidate_file {',
    '    default "";',
    ...lines,
    '}',
    '',
  ].join('\n');
}

export async function prepareCandidateNginx({ artifact, destination, port, publicOrigin, cert, key } = {}) {
  if (!artifact || !destination || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('An artifact, new runtime directory and loopback port are required.');
  }
  const release = await realpath(artifact);
  const target = resolve(destination);
  const parent = await realpath(dirname(target));
  const checkout = await realpath(new URL('../', import.meta.url));
  if (parent !== dirname(target) || [release, checkout].some(path => target === path || target.startsWith(path + sep))) {
    throw new Error('Use a new runtime directory outside the artifact and checkout.');
  }
  const manifest = await verifyCandidateArtifact(release, { publicOrigin });
  const configuredOrigin = manifest.publicOrigin ?? null;
  if ((publicOrigin ?? null) !== configuredOrigin) throw new Error('Provide the exact configured public origin explicitly.');
  if (Boolean(cert) !== Boolean(key) || Boolean(configuredOrigin) !== Boolean(cert)) {
    throw new Error('A configured HTTPS artifact requires both certificate and key; use plain loopback for the default artifact.');
  }
  const hostname = configuredOrigin ? new URL(configuredOrigin).hostname : '127.0.0.1';
  if (!/^[a-z0-9.-]+$/u.test(hostname)) throw new Error('Unsupported candidate hostname.');
  const tls = configuredOrigin ? [
    `ssl_certificate ${await regularFile(cert)};`,
    `ssl_certificate_key ${await regularFile(key)};`,
    'ssl_protocols TLSv1.2 TLSv1.3;',
    'ssl_session_tickets off;',
  ] : [];
  const listener = [
    `listen 127.0.0.1:${port}${configuredOrigin ? ' ssl' : ''};`,
    `server_name ${hostname};`,
    `if ($host != "${hostname}") { return 404; }`,
    ...tls,
    '',
  ].join('\n');
  const routes = nginxRoutes(manifest);
  await mkdir(target, { mode: 0o700 });
  try {
    await copyFile(new URL('../deploy/candidate-nginx.conf', import.meta.url), join(target, 'nginx.conf'));
    await writeFile(join(target, 'candidate-listener.conf'), listener, { flag: 'wx' });
    await writeFile(join(target, 'candidate-routes.conf'), routes, { flag: 'wx' });
    await symlink(release, join(target, 'release'), 'dir');
  } catch (error) {
    await rm(target, { recursive: true, force: true });
    throw error;
  }
  return { release, target, port, hostname, publicOrigin: configuredOrigin };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const [artifact, destination, port, publicOrigin, cert, key, ...extra] = process.argv.slice(2);
    if (!/^\d+$/.test(port ?? '') || extra.length) {
      throw new Error('Usage: node scripts/prepare-candidate-nginx.mjs <artifact> <new-runtime-directory> <port> [public-origin tls-cert tls-key]');
    }
    console.log(JSON.stringify(await prepareCandidateNginx({ artifact, destination, port: Number(port), publicOrigin, cert, key }), null, 2));
  } catch (error) {
    console.error(`Candidate Nginx: ${error.message}`);
    process.exitCode = 1;
  }
}
