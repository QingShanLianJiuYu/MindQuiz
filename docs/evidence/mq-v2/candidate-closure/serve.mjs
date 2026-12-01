import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';

const home = dirname(fileURLToPath(import.meta.url));
const artifact = join(home, 'artifact');
const { files } = JSON.parse(await readFile(join(home, 'artifact-manifest.json'), 'utf8'));
export const candidateIds = ['spirit-animal', 'communication-style', 'happiness-source', 'ei-person', 'meeting-role'];
const faviconSvg = await readFile(join(artifact, 'assets/p02-r03/brand-favicon.svg'), 'utf8');
const faviconStyleHash = createHash('sha256').update(faviconSvg.match(/<style>([\s\S]*?)<\/style>/)[1]).digest('base64');
const policy = `default-src 'none'; script-src 'self'; style-src 'self' 'sha256-${faviconStyleHash}'; img-src 'self' data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
const routes = new Set(['/candidate/', ...candidateIds.map(id => '/candidate/tests/' + id)]);
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};
export async function startProductCandidate() {
  const requests = [];
  let port;
  const server = createServer(async (req, res) => {
    const path = (req.url ?? '').split('?')[0];
    const finish = (code, content, body, more = {}) => {
      requests.push({ method: req.method, path, code });
      res.writeHead(code, {
        'content-type': content,
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
        'x-robots-tag': 'noindex, nofollow',
        'referrer-policy': 'no-referrer',
        'content-security-policy': policy,
        ...more,
      });
      res.end(req.method === 'HEAD' ? '' : body);
    };
    if (req.headers.host !== '127.0.0.1:' + port) return finish(403, 'text/plain', 'Forbidden');
    if (!['GET', 'HEAD'].includes(req.method)) return finish(405, 'text/plain', 'Method Not Allowed', { allow: 'GET, HEAD' });
    if (path === '/' || path === '/candidate') return finish(302, 'text/plain', '', { location: '/candidate/' });
    const file = routes.has(path) ? 'index.html' : path.slice(1);
    if (!Object.hasOwn(files, file) || file === 'index.html' && !routes.has(path)) {
      return finish(404, 'text/plain', 'Not Found');
    }
    try {
      const bytes = await readFile(join(artifact, file));
      return finish(200, types[file.split('.').at(-1)], bytes, { 'content-length': bytes.length });
    } catch (error) {
      console.error(error);
      return finish(500, 'text/plain', 'Unavailable');
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  port = server.address().port;
  const origin = 'http://127.0.0.1:' + port;
  return { origin, url: origin + '/candidate/', requests, close: () => new Promise(resolve => server.close(resolve)) };
}
