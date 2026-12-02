import { once } from 'node:events';
import { createServer } from 'node:http';
import { extname } from 'node:path';

const host = '127.0.0.1';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};
const headers = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'; worker-src 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

export async function startCandidateLoopback(manifest, files) {
  const routes = new Map(Object.entries(manifest.routes));
  for (const [path, file] of routes) {
    if (path === '/') continue;
    const plain = path.replace(/\/$/, '');
    routes.set(plain, file);
    routes.set(plain + '/', file);
  }

  const server = createServer((request, response) => {
    function reply(status, text, extra = {}) {
      const body = Buffer.from(text);
      response.writeHead(status, {
        ...headers, 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': body.length, ...extra,
      });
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
    const file = routes.get(path) ?? path.slice(1);
    const contents = files.get(file);
    if (!contents) return reply(404, 'Not found');
    response.writeHead(200, { ...headers, 'Content-Type': types[extname(file)], 'Content-Length': contents.length });
    response.end(request.method === 'HEAD' ? undefined : contents);
  });
  server.listen(0, host);
  await once(server, 'listening');
  return {
    origin: `http://${host}:${server.address().port}`,
    close: () => new Promise((done, fail) => server.close(error => error ? fail(error) : done())),
  };
}
