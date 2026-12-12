import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { studyRecallPractice } from '../js/productStudyRecallContent.js';
import { dailyResetReflection } from '../js/productDailyResetContent.js';

const bindHost = '127.0.0.1';
const profiles = new Map([
  ['pair-turn', {
    title: '你猜我会怎么选？',
    module: '/js/productPairTurn.js',
    start: 'mountPairTurn',
    style: '/css/product-pair-turn.css',
  }],
  ['study-recall-practice', {
    title: studyRecallPractice.name,
    module: '/js/productStudyRecall.js',
    content: '/js/productStudyRecallContent.js',
    start: 'mountStudyRecall',
    style: '/css/product-study-recall.css',
  }],
  ['daily-reset-reflection', {
    title: dailyResetReflection.name,
    module: '/js/productDailyReset.js',
    content: '/js/productDailyResetContent.js',
    start: 'mountDailyReset',
    style: '/css/product-daily-reset.css',
  }],
]);
const sharedFiles = [
  '/assets/p02-r03/brand-favicon.svg',
  '/css/style.css',
  '/css/product-candidate.css',
  '/css/product-brand.css',
  '/js/productBrand.js',
];
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};
const headers = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'; worker-src 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&#34;', "'": '&#39;' };
const escape = value => value.replace(/[&<>"']/g, character => entities[character]);

export async function startContentPractice({ profile, port = 0 } = {}) {
  if (process.env.NODE_ENV === 'production') throw new Error('The content practice preview is for loopback research.');
  const entry = profiles.get(profile);
  if (!entry) throw new Error('Choose study-recall-practice, daily-reset-reflection or pair-turn.');
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid loopback port.');

  const route = `/candidate/research/${profile}/`;
  const html = await readFile(new URL('./content-practice/shell.html', import.meta.url), 'utf8');
  const files = new Map([
    [route, { type: types['.html'], body: Buffer.from(
      html.replaceAll('{{TITLE}}', escape(entry.title)).replace('{{STYLE}}', entry.style),
    ) }],
    ['/js/content-practice-entry.js', { type: types['.js'], body: Buffer.from(
      `import { ${entry.start} } from '${entry.module}';\n${entry.start}();\n`,
    ) }],
  ]);
  // Only the chosen exercise and the candidate's shared presentation assets are served.
  const resources = [...sharedFiles, entry.module, entry.style];
  if (profile === 'pair-turn') {
    const { listCandidateTests } = await import('../js/productContent.js');
    const { candidateTopic } = await import('../js/productArt.js');
    const cards = listCandidateTests().map(test => {
      const art = candidateTopic(test.id);
      const question = test.questions[0];
      const cover = '/assets/' + art.cover.split('/assets/').at(-1);
      if (!/^\/assets\/p0[23]-r0[12]\/[a-z-]+\.webp$/.test(cover)) throw new Error('Unexpected topic art');
      resources.push(cover);
      return { id: test.id, cover, question: question.question, options: question.options.map(option => option.text) };
    });
    // No answer key, weighting, account module or application state crosses into this practice.
    files.set('/js/pairPrompts.js', { type: types['.js'], body: Buffer.from('export default ' + JSON.stringify(cards) + ';') });
  } else resources.push(entry.content);
  await Promise.all(resources.map(async path => {
    files.set(path, { type: types[extname(path)], body: await readFile(new URL('..' + path, import.meta.url)) });
  }));

  const server = createServer((request, response) => {
    function send(status, type, body, extra = {}) {
      response.writeHead(status, { ...headers, 'Content-Type': type, 'Content-Length': body.length, ...extra });
      response.end(request.method === 'HEAD' ? undefined : body);
    }
    const plain = (status, text, extra) => send(status, 'text/plain; charset=utf-8', Buffer.from(text), extra);

    if (request.headers.host !== `${bindHost}:${server.address().port}`) return plain(403, 'Loopback host required');
    if (request.method !== 'GET' && request.method !== 'HEAD') return plain(405, 'Method not allowed', { Allow: 'GET, HEAD' });
    const file = files.get((request.url ?? '').split('?', 1)[0]);
    if (!file) return plain(404, 'Not found');
    return send(200, file.type, file.body);
  });
  server.listen(port, bindHost);
  await once(server, 'listening');
  const origin = `http://${bindHost}:${server.address().port}`;
  return {
    origin, url: origin + route,
    close: () => new Promise((done, fail) => server.close(error => error ? fail(error) : done())),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [profile, port = '0', ...extra] = process.argv.slice(2);
  if (!profile || !/^\d+$/.test(port) || extra.length) {
    throw new Error('Usage: node scripts/serve-content-practice.mjs <study-recall-practice|daily-reset-reflection|pair-turn> [port]');
  }
  const preview = await startContentPractice({ profile, port: Number(port) });
  console.log(preview.url);
  const stop = () => preview.close().catch(() => { process.exitCode = 1; });
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}
