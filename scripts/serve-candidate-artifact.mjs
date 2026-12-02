import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFile, realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { verifyCandidateArtifact } from './build-candidate.mjs';

const host = '127.0.0.1';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};
const headers = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

export async function startCandidateArtifact({ root, port = 0, publicOrigin } = {}) {
  if (!root || !Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error('An artifact directory and a valid loopback port are required.');
  }

  const directory = await realpath(root);
  const manifest = await verifyCandidateArtifact(directory, { publicOrigin });
  const files = new Map();
  // Keep the verified release immutable for this listener, including during a local cutover.
  for (const { path, bytes, sha256 } of manifest.files) {
    const contents = await readFile(join(directory, path));
    const type = types[extname(path)];
    if (contents.length !== bytes || createHash('sha256').update(contents).digest('hex') !== sha256 || !type) {
      throw new Error(`Artifact changed during startup or has an unsupported file type: ${path}`);
    }
    files.set('/' + path, { contents, type });
  }
  const routes = new Map(Object.entries(manifest.routes).map(([path, file]) => [path, '/' + file]));
  for (const id of manifest.testIds) {
    const detail = `/candidate/tests/${id}`;
    const file = routes.get(detail) ?? routes.get(detail + '/');
    routes.set(detail, file);
    routes.set(detail + '/', file);
  }

  const server = createServer((request, response) => {
    function reply(status, text, extra = {}) {
      const body = Buffer.from(text);
      response.writeHead(status, { ...headers, 'Content-Type': 'text/plain; charset=utf-8',
        'Content-Length': body.length, ...extra });
      response.end(request.method === 'HEAD' ? undefined : body);
    }

    if (request.headers.host !== `${host}:${server.address().port}`) {
      return reply(403, 'Loopback host required');
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return reply(405, 'Method not allowed', { Allow: 'GET, HEAD' });
    }
    const path = (request.url ?? '').split('?', 1)[0];
    if (path === '/candidate') return reply(302, '', { Location: '/candidate/' });
    const file = files.get(routes.get(path) ?? path);
    if (!file) return reply(404, 'Not found');
    response.writeHead(200, { ...headers, 'Content-Type': file.type, 'Content-Length': file.contents.length });
    response.end(request.method === 'HEAD' ? undefined : file.contents);
  });

  server.listen(port, host);
  await once(server, 'listening');
  const origin = `http://${host}:${server.address().port}`;
  return {
    origin,
    url: origin + '/candidate/',
    manifest,
    close: () => new Promise((done, fail) => server.close(error => error ? fail(error) : done())),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [root, port = '0', ...extra] = process.argv.slice(2);
  if (!root || !/^\d+$/.test(port) || extra.length) {
    throw new Error('Usage: node scripts/serve-candidate-artifact.mjs <artifact-directory> [port]');
  }
  const site = await startCandidateArtifact({ root, port: Number(port), publicOrigin: process.env.MQ_CANDIDATE_PUBLIC_ORIGIN });
  console.log(`MindQuiz isolated artifact: ${site.url}`);
  const stop = () => site.close().catch(() => { process.exitCode = 1; });
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}
