import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { candidateWordmark } from './source/js/productBrand.js';
import { decisionChecklist } from './source/js/productDecisionChecklistContent.js';

const assets = new Map([
  ...['style','product-brand','product-candidate','product-decision-checklist'].map(name =>
    ['/css/'+name+'.css',['text/css','./source/css/'+name+'.css']]),
  ['/brand.svg',['image/svg+xml','./source/assets/p02-r03/brand-favicon.svg']],
  ['/experiment.css',['text/css','./experiment.css']],
  ['/select.mjs',['text/javascript','./select.mjs']],
]);
const titles = [
  ['why','为什么先查这个'],
  ['check','可以试的一小步'],
  ['stop','什么情况先停下'],
];
const escaped = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&#34;', "'": '&#39;' };
const text = value => value.replace(/[&<>"']/g,ch=>escaped[ch]);

function page(interactive) {
  const {name,scenario,question,options}=decisionChecklist;
  const choices=options.map(item=>`
    <button type="button" class="mq-button" data-choice="${text(item.id)}"
      aria-controls="${text(item.id)}" aria-pressed="false">${text(item.text)}</button>`).join('');
  const articles=options.map(item=>`
    <article id="${text(item.id)}" data-case="${text(item.id)}" aria-labelledby="${text(item.id)}-title">
      <h3 id="${text(item.id)}-title" data-case-label>${text(item.text)}</h3>
      <div class="mq-decision-notes">
        ${titles.map(([key,label])=>`<section><h4>${label}</h4><p data-decision-${key}>${text(item[key])}</p></section>`).join('')}
      </div>
    </article>`).join('');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>${text(scenario.title)} · MindQuiz 心测</title>
    <link rel="icon" href="/brand.svg" type="image/svg+xml">
    ${['style','product-brand','product-candidate','product-decision-checklist'].map(sheet=>`<link rel="stylesheet" href="/css/${sheet}.css">`).join('')}
    <link rel="stylesheet" href="/experiment.css">
    ${interactive?'<script type="module" src="/select.mjs"></script>':''}</head>
    <body class="mq-product">
      <header class="mq-stage-bar"><div class="mq-shell mq-sitebar"><span class="mq-brand">${candidateWordmark()}</span></div></header>
      <main data-decision-checklist data-experiment${interactive?' data-filter':''}>
        <div class="mq-shell mq-stage mq-decision-stage">
          <p class="mq-category">${text(name)}</p>
          <h1 data-decision-heading>${text(scenario.title)}</h1>
          <p class="mq-lead" data-scenario>${text(scenario.text)}</p>
          <ul data-alternatives class="mq-decision-alternatives">
            ${scenario.alternatives.map(item=>`<li>${text(item.text)}</li>`).join('')}
          </ul>
          <section aria-labelledby="experiment-question">
            <h2 id="experiment-question">${text(question)}</h2>
            ${interactive?`<div class="mq-decision-choices" role="group" aria-labelledby="experiment-question" hidden>${choices}</div>
            <p class="experiment-sr-only" role="status"></p>`:''}
            <div class="experiment-list">${articles}</div>
          </section>
        </div>
      </main>
    </body></html>`;
}

export async function startDecisionExperiment(port=0) {
  const loaded = new Map();
  for (const [path,[type,file]] of assets) loaded.set(path,[type,await readFile(new URL(file,import.meta.url))]);
  const server=createServer((request,response)=>{
    const origin='http://127.0.0.1:'+server.address().port;
    if(request.headers.host!==new URL(origin).host) {response.writeHead(403);return response.end();}
    if(!['GET','HEAD'].includes(request.method)) {response.writeHead(405);return response.end();}
    const path=new URL(request.url,origin).pathname;
    const headers={
      'Cache-Control':'no-store',
      'Content-Security-Policy':"default-src 'self'; form-action 'none'; frame-ancestors 'none'",
    };
    const chosen=path==='/'||path==='/static/'?['text/html',page(false)]:
      path==='/filter/'?['text/html',page(true)]:loaded.get(path);
    if(!chosen) {response.writeHead(404,headers);return response.end();}
    const [type,body]=chosen;
    response.writeHead(200,{...headers,'Content-Type':type+(type.startsWith('text/')?'; charset=utf-8':'')});
    return response.end(request.method==='HEAD'?undefined:body);
  });
  server.listen(port,'127.0.0.1');
  await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  return {origin,close:()=>new Promise(done=>server.close(done))};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const site=await startDecisionExperiment(Number(process.argv[2]??0));
  console.log(site.origin+'/static/');
  console.log(site.origin+'/filter/');
}
