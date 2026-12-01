import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { candidateWordmark } from './source/js/productBrand.js';
import { scene } from './scene.mjs';

const assets = new Map([
  ['/css/style.css', ['text/css', './source/css/style.css']],
  ['/css/product-candidate.css', ['text/css', './source/css/product-candidate.css']],
  ['/css/product-brand.css', ['text/css', './source/css/product-brand.css']],
  ['/brand.svg', ['image/svg+xml', './source/assets/p02-r03/brand-favicon.svg']],
  ['/writing.css', ['text/css', './writing.css']],
  ['/switch.mjs', ['text/javascript', './switch.mjs']],
]);
const escaped = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&#34;', "'": '&#39;' };
const text = value => value.replace(/[&<>"']/g, ch => escaped[ch]);

function page(interactive) {
  const choices = scene.perspectives.map(item => `
    <button type="button" class="mq-button" aria-controls="perspective-${text(item.id)}"
      aria-pressed="false" data-select-perspective="${text(item.id)}">${text(item.name)}</button>`).join('');
  const prompts = scene.perspectives.map(item => `
    <article id="perspective-${text(item.id)}" data-perspective="${text(item.id)}" aria-labelledby="heading-${text(item.id)}">
      <h3 id="heading-${text(item.id)}">${text(item.name)}</h3>
      <dl><div><dt>眼前</dt><dd>${text(item.knows)}</dd></div><div><dt>没看见</dt><dd>${text(item.unknown)}</dd></div></dl>
      <p class="writing-lead"><span>可以从这句写起</span><q>${text(item.opener)}</q></p>
    </article>`).join('');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
    <title>${text(scene.title)} · MindQuiz 心测</title><link rel="icon" href="/brand.svg" type="image/svg+xml">
    <link rel="stylesheet" href="/css/style.css"><link rel="stylesheet" href="/css/product-brand.css">
    <link rel="stylesheet" href="/css/product-candidate.css"><link rel="stylesheet" href="/writing.css">
    ${interactive ? '<script type="module" src="/switch.mjs"></script>' : ''}</head>
    <body class="mq-product">
      <header class="mq-stage-bar"><div class="mq-shell mq-sitebar"><span class="mq-brand">${candidateWordmark()}</span></div></header>
      <main class="mq-shell writing-sheet" data-writing${interactive ? ' data-interactive' : ''}>
        <header><h1>${text(scene.title)}</h1><p data-common-scene>${text(scene.scene)}</p></header>
        <section class="writing-task" aria-labelledby="writing-task">
          <h2 id="writing-task">试写三句</h2><p>${text(scene.instruction)} ${text(scene.writingPlace)}</p>
        </section>
        <section aria-labelledby="writing-perspectives">
          <h2 id="writing-perspectives">从谁的眼里写</h2>
          ${interactive ? `<div class="writing-controls" role="group" aria-labelledby="writing-perspectives" hidden>${choices}</div>
            <p class="writing-sr-only" role="status" data-writing-status></p>` : ''}
          <div class="writing-perspectives">${prompts}</div>
        </section>
      </main>
    </body></html>`;
}

export async function startWritingPreview(port = 0) {
  const loaded = new Map();
  for (const [path, [type, file]] of assets) {
    loaded.set(path, [type, await readFile(new URL(file, import.meta.url))]);
  }
  const server = createServer((request,response) => {
    if (!['GET','HEAD'].includes(request.method)) {response.writeHead(405);return response.end();}
    const path = new URL(request.url,'http://127.0.0.1').pathname;
    const headers = {
      'Cache-Control':'no-store',
      'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; form-action 'none'",
    };
    const chosen = path === '/' || path === '/static/' ? ['text/html', page(false)]
      : path === '/switch/' ? ['text/html', page(true)] : loaded.get(path);
    if (!chosen) {response.writeHead(404,headers);return response.end();}
    const [type,body] = chosen;
    response.writeHead(200,{...headers, 'Content-Type': type + (type.startsWith('text/') ? '; charset=utf-8' : '')});
    return response.end(request.method === 'HEAD' ? undefined : body);
  });
  server.listen(port,'127.0.0.1');
  await once(server,'listening');
  const origin = 'http://127.0.0.1:'+server.address().port;
  return { origin, close: () => new Promise(run=>server.close(run)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const site = await startWritingPreview(Number(process.argv[2] ?? 0));
  console.log(site.origin + '/static/');
  console.log(site.origin + '/switch/');
}
