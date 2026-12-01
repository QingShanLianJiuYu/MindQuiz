import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { routeBrowserAsset } from './after/tests/ci/browser-assets.mjs';

const requireBrowser = createRequire(resolve(process.env.QA_BROWSER_DIR || '/workspace/scratch/mindquiz-dev/tools', 'package.json'));
const { webkit } = requireBrowser('playwright');
const cases = [
  ['before','cce38efaca9bd0100a76aab964cd5abd30c93693',false],
  ['after','fbb5324ef8e7eace05c71e7b00b28f74b49c7170',true]
];
const targetId = 'color-personality';
const browser = await webkit.launch({headless:true, executablePath:webkit.executablePath()});
const print = record => console.log(JSON.stringify({engine:'WebKit', version:browser.version(), ...record}));
const type = {html:'text/html', css:'text/css', js:'text/javascript', svg:'image/svg+xml'};

async function staticSite(mode) {
  const root = new URL('./' + mode + '/',import.meta.url);
  const server = createServer(async (request,response) => {
    const path=new URL(request.url,'http://127.0.0.1').pathname;
    const selected=path==='/' ? '/index.html' : path;
    if (request.method!=='GET' || !/^\/(index\.html|favicon\.svg|css\/style\.css|js\/[A-Za-z]+\.js)$/.test(selected)) {
      response.writeHead(404).end(); return;
    }
    try {
      const content=await readFile(new URL('.'+selected,root));
      response.writeHead(200,{'Content-Type':type[selected.split('.').at(-1)]+'; charset=utf-8'}).end(content);
    } catch(error) { response.writeHead(error.code==='ENOENT' ? 404 : 500).end(); }
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  return {origin:'http://127.0.0.1:'+server.address().port, close:()=>new Promise(done=>server.close(done))};
}

const focused = node => node.evaluate(element=>element===document.activeElement);
const active = page => page.evaluate(() => {
  const current = document.activeElement;
  return {tag:current.tagName, id: current.id, className: typeof current.className==='string' ? current.className : '',
    test:current.closest('.test-card')?.dataset.testId, action:current.dataset.action,
    heading:current.hasAttribute('data-quiz-heading'), confirm:current.dataset.confirm,
    connected:current.isConnected, withinDialog:current.closest('#test-modal')!==null};
});
async function tabTo(page,node,count=32) {
  for(let i=0;i<=count;i++) {
    if(await focused(node)) return i;
    await page.keyboard.press('Tab');
  }
  assert.fail('trusted Tab did not reach target '+JSON.stringify(await active(page)));
}
async function replaced(page,old,selector) {
  await page.waitForFunction(element=>!element.isConnected,old);
  return selector.evaluate(element=>element.isConnected);
}

const verdicts=[];
try {
  for(const [mode,sha,expected] of cases) {
    const environment=await staticSite(mode);
    const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    const page=await context.newPage();
    page.setDefaultTimeout(12000);
    const proof={mode,sha,viewport:[1440,900],targetId,steps:[],api:[],pageErrors:[]};
    let unlock;
    let firstRouteReady;
    const waiting = new Promise(done=>{firstRouteReady=done;});
    let releaseAuth;
    const hold=new Promise(done=>{releaseAuth=done;});
    const start=page.locator('.test-card[data-test-id="'+targetId+'"] .start-btn');
    const modal=page.locator('#test-modal');
    const heading=modal.locator('[data-quiz-heading]');
    const now=()=>Math.round(performance.now());
    try {
      page.on('pageerror',error=>proof.pageErrors.push(error.message));
      await page.addInitScript(() => {
        window.__focusProofKeys=[];
        document.addEventListener('keydown',event=>{
          if(!event.isTrusted || !['Tab','Enter','Escape'].includes(event.key)) return;
          const target=event.target;
          window.__focusProofKeys.push({key:event.key,tag:target.tagName,originTest:target.closest('.test-card')?.dataset.testId,
            action:target.dataset.action,heading:target.hasAttribute('data-quiz-heading'),confirm:target.dataset.confirm});
        },true);
      });
      await context.route('**/*', async route => {
        const request=route.request();
        const url=new URL(request.url());
        if(url.pathname.startsWith('/api/')) {
          const event={method:request.method(),path:url.pathname,start:now()};
          proof.api.push(event);
          if(request.method()!=='GET'||url.pathname!=='/api/user/me') return route.abort();
          if(proof.api.length===1) {
            firstRouteReady();
            await hold;
          }
          event.fulfilled=now();
          return route.fulfill({status:401,contentType:'application/json',headers:{
            'Access-Control-Allow-Origin':environment.origin,'Access-Control-Allow-Credentials':'true',
          },body:'{"code":401,"message":"local anonymous fixture"}'});
        }
        return routeBrowserAsset(route,environment.origin);
      });
      assert.equal((await page.goto(environment.origin+'/',{waitUntil:'domcontentloaded'})).status(),200);
      await waiting;
      await start.waitFor();
      proof.fallback={cards:await page.locator('.test-card[data-test-id]').count(),
        occurredWhilePending:proof.api.length===1&&!proof.api[0].fulfilled, elapsedSinceFirstRequestMs:now()-proof.api[0].start};
      assert.equal(proof.fallback.cards,30);
      assert.equal(proof.fallback.occurredWhilePending,true);
      const tabCount=await tabTo(page,start);
      assert.ok(tabCount>0);
      const oldFallback=await start.elementHandle();
      proof.steps.push({name:'fallback-card-voluntary-tab',tabCount,active:await active(page)});
      releaseAuth();
      const replacedFallback=await replaced(page,oldFallback,start);
      const keepsCatalogFocus=await focused(start);
      proof.steps.push({name:'released-401-rerenders-catalog',replaced:replacedFallback,keepsCatalogFocus,active:await active(page)});
      await oldFallback.dispose();

      const recoveredTabs=keepsCatalogFocus ? 0 : await tabTo(page,start);
      await page.keyboard.press('Enter');
      const begin=modal.locator('[data-action="start-test"]');
      await begin.waitFor();
      const beginTabs=await tabTo(page,begin);
      await page.keyboard.press('Enter');
      await page.waitForFunction(()=>document.querySelector('#modal-content .question-number-flip')?.textContent.trim()==='1');
      proof.steps.push({name:'real-enter-to-question-one',recoveredTabs,beginTabs,active:await active(page)});
      assert.equal(await focused(heading),true);
      const opening=await start.elementHandle();
      const response=await page.evaluate(async()=>{
        const {refreshUser}=await import('/js/auth.js');
        return refreshUser();
      });
      assert.equal(response,null);
      const replacedOpen=await replaced(page,opening,start);
      const keepsDialogFocus=await focused(heading);
      proof.steps.push({name:'real-anonymous-refresh-while-answering',openingReplaced:replacedOpen,keepsDialogFocus,active:await active(page)});
      await opening.dispose();

      await page.keyboard.press('Escape');
      const confirm=page.locator('[data-confirm="exit"]');
      await confirm.waitFor();
      const confirmTabs=await tabTo(page,confirm,8);
      await page.keyboard.press('Enter');
      await modal.waitFor({state:'hidden'});
      const restoresEquivalentStart=await focused(start);
      proof.steps.push({name:'escape-confirm-enter',confirmTabs,restoresEquivalentStart,active:await active(page)});
      proof.keys=await page.evaluate(()=>window.__focusProofKeys);
      const openingEnter=proof.keys.some(key=>key.key==='Enter'&&key.originTest===targetId);
      const startingEnter=proof.keys.some(key=>key.key==='Enter'&&key.action==='start-test');
      const exitEscape=proof.keys.some(key=>key.key==='Escape'&&key.heading);
      const confirmingEnter=proof.keys.some(key=>key.key==='Enter'&&key.confirm==='exit');
      assert.ok(openingEnter&&startingEnter&&exitEscape&&confirmingEnter);
      const incomplete=await page.evaluate(async()=>({
        history:(await import('/js/history.js')).getTestHistory().length,
        quota:Number(localStorage.getItem('quiz_free_count')||0),
      }));
      proof.incomplete=incomplete;
      assert.deepEqual(incomplete,{history:0,quota:0});
      assert.ok(proof.api.length>=2);
      assert.deepEqual(proof.pageErrors,[]);
      assert.ok(proof.api.every(request=>request.method==='GET'&&request.path==='/api/user/me'&&request.fulfilled));
      assert.equal(replacedFallback&&replacedOpen&&keepsDialogFocus,true);
      assert.equal(keepsCatalogFocus,expected);
      assert.equal(restoresEquivalentStart,expected);
      proof.result=expected?'pass':'expected-red';
    } catch(error) {
      proof.result='unexpected';
      proof.error=error.message;
      proof.lastActive=await active(page).catch(()=>null);
    } finally {
      if(!unlock) unlock=releaseAuth;
      unlock();
      verdicts.push(proof.result);
      print(proof);
      await context.close();
      await environment.close();
    }
  }
} finally {await browser.close();}
print({phase:'summary',verdicts});
assert.deepEqual(verdicts,['expected-red','pass']);
