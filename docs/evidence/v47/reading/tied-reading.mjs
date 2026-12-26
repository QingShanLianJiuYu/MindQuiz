// Run from the source checkout. Uses only the application to edit answers, details and storage.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [artifact, output] = process.argv.slice(2);
assert.ok(artifact, 'Provide a five or v32 artifact directory.');
const root = resolve(artifact);
const internal = existsSync(resolve(root, 'internal-manifest.json'));
const script = file => import(pathToFileURL(resolve('scripts', file)));
const site = internal
  ? await (await script('serve-internal-candidate.mjs')).startInternalCandidate(root,{profile:'v32'})
  : await (await script('serve-candidate-artifact.mjs')).startCandidateArtifact({root});
const manifest = createHash('sha256').update(await readFile(resolve(root,internal?'internal-manifest.json':'artifact-manifest.json'))).digest('hex');
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR ? resolve(process.env.QA_BROWSER_DIR,'package.json') : import.meta.url);
const {chromium,webkit} = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const issues = [];
const catalog = site.origin + '/candidate/';
const animal = 'spirit-animal';
const next = 'happiness-source';
const cases = [
  ['1111111132',['owl','dolphin','lion']],
  ['3443422143',['wolf','eagle','bear','fox','owl','leopard','butterfly','turtle','snake']],
];
let browser;

async function journey(answers,keys,reload=false) {
  const page = await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce',locale:'zh-CN'});
  page.setDefaultTimeout(18000);
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  const modal = page.locator('#modal-content');
  const action = name => modal.locator('[data-action="'+name+'"]');
  const related = modal.locator('.mq-related [data-test-id="'+next+'"]');
  const toggle = action('candidate-share-toggle');
  const winners = modal.locator('[data-result-key]');
  const readWinners = () => winners.evaluateAll(ns=>ns.map(n=>n.dataset.resultKey));
  const getOpen = () => modal.locator('details[open]').evaluateAll(ns=>ns.map(n=>{
    const role = n.closest('[data-result-key]')?.dataset.resultKey;
    if (!role) return n.matches('.mq-versions')?'version':'unknown';
    return role + ':' + (n.matches('.mq-context')?'context':'breakdown');
  }).sort());
  const first = keys[0], middle = keys[Math.floor(keys.length/2)], last = keys.at(-1);
  const initial = [first+':context',middle+':breakdown',last+':context',last+':breakdown','version'];
  const folded = [first+':breakdown',last+':context',last+':breakdown'];
  const reopened = [...folded,middle+':breakdown','version'];
  const focused = async node => assert.ok(await node.evaluate(n=>document.activeElement===n));
  let defaultCard;
  async function privacy(id=animal,afterReload=false) {
    const url = catalog + 'tests/' + id;
    assert.equal(page.url(),url);
    const expected = {mindquizCandidateRoute:{path:new URL(url).pathname,distance:id===animal?1:2}};
    const snapshot = await page.evaluate(()=>({
      state:history.state,local:localStorage.length,session:sessionStorage.length,windowName:window.name,
    }));
    // A browser may reset its own route marker on reload. No answer data is permitted.
    if (!afterReload || snapshot.state !== null) assert.deepEqual(snapshot.state,expected);
    assert.deepEqual([snapshot.local,snapshot.session,snapshot.windowName],[0,0,'']);
  }
  async function answer(digits,expected) {
    for (const key of digits) {
      await page.keyboard.press(key);
      await action('next-question').press('Enter');
    }
    await winners.first().waitFor();
    assert.deepEqual(await readWinners(),expected);
    assert.deepEqual(await getOpen(),[]);
  }
  async function setOpen(expected) {
    // After a failed return, restore the intended controls by keyboard so the next case is independent.
    const actual = await getOpen();
    for (const key of [...new Set([...expected,...actual])]) {
      if (actual.includes(key) === expected.includes(key)) continue;
      const [role,type] = key.split(':');
      const selector = key==='version'?'.mq-versions':'[data-result-key="'+role+'"] .mq-'+type;
      await modal.locator(selector+' > summary').press('Enter');
    }
    assert.deepEqual(await getOpen(),[...expected].sort());
  }
  async function compare(step,expected,focus) {
    await winners.first().waitFor();
    assert.deepEqual(await readWinners(),keys);
    await focused(focus);
    await privacy();
    const actual = await getOpen();
    const pass = actual.join() === [...expected].sort().join();
    console.log(JSON.stringify({answers,step,expected:[...expected].sort(),actual,pass}));
    if (!pass) issues.push([answers,step]);
    if (output && keys.length===3 && step==='share-included') {
      await modal.locator('[data-result-key="'+last+'"] .mq-context > summary').evaluate(n=>n.scrollIntoView({block:'start'}));
      await page.screenshot({path:resolve(output,engine.name()+'-'+step+'.png')});
    }
  }
  async function preview(included) {
    const card = modal.locator('canvas[data-card-variant="'+(included?'tie':'invite')+'"]');
    await card.waitFor();
    assert.equal(await toggle.isChecked(),included);
    assert.equal(await modal.locator('#mq-share-scope').count(),included?1:0);
    assert.equal(await winners.count(),0);
    if (!included) {
      const png = await card.evaluate(c=>c.toDataURL());
      if (defaultCard) assert.ok(png===defaultCard,'reopened invitation differs');
      defaultCard = png;
    } else {
      assert.match(await modal.locator('#mq-share-scope').innerText(),new RegExp('全部 '+keys.length+' 个'));
    }
    await privacy();
  }
  async function share(mode,expected) {
    await action('candidate-report-actions').press('Enter');
    await focused(action('candidate-share'));
    await page.keyboard.press('Enter');
    await preview(false);
    if (mode!=='default') {
      await toggle.press('Space');
      await preview(true);
      if (mode==='revoked') {
        await toggle.press('Space');
        await preview(false);
      }
    }
    await action('candidate-share-back').press('Enter');
    await compare('share-'+mode,expected,action('candidate-share'));
  }
  async function relatedIntro() {
    await related.press('Enter');
    await modal.locator('[data-report-return]').waitFor();
    assert.equal(await winners.count(),0);
    await privacy(next);
  }
  async function plainIntro(id=animal) {
    await action('start-test').waitFor();
    assert.equal(await modal.locator('[data-report-return], [data-result-key], canvas, details[open], #mq-share-scope').count(),0);
    await privacy(id,true);
  }
  try {
    await page.goto(catalog);
    await page.locator('.mq-test[data-test-id="'+animal+'"]').press('Enter');
    await action('start-test').press('Enter');
    await answer(answers,keys);
    await privacy();
    await setOpen(initial);
    // Run reload in a fresh page, as in product-report-return-browser.mjs.
    // Linux WebKit can crash on reload after traversing same-document history.
    if (reload) {
      await action('candidate-share').press('Enter');
      await preview(false);
      await toggle.press('Space');
      await preview(true);
      await page.reload();
      await plainIntro();
      assert.deepEqual(errors,[]);
      console.log(JSON.stringify({answers,step:'reload-opted-in',emptyStorage:true,pass:true}));
      return;
    }
    await share('included',initial);
    await setOpen(initial);
    await setOpen(folded);
    await share('revoked',folded);
    await setOpen(folded);
    await setOpen(reopened);
    await relatedIntro();
    await page.goBack();
    await compare('browser-back',reopened,related);
    await setOpen(reopened);
    await setOpen([]);
    await share('default',[]);
    await setOpen(initial);
    if (keys.length===3) {
      await action('restart-test').press('Enter');
      await modal.locator('[data-quiz-current]').waitFor();
      await answer(answers,keys);
      await privacy();
      await setOpen(initial);
      await relatedIntro();
      await action('start-test').press('Enter');
      await answer('214323',['relational','freedom']);
      await privacy(next);
      await page.goBack();
      await plainIntro();
    } else {
      await page.goForward();
      await plainIntro(next);
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({answers,step:keys.length===3?'restart-and-new-quiz':'plain-forward',emptyStorage:true,pass:true}));
  } finally {await page.close();}
}
try {
  if (output) await mkdir(output,{recursive:true});
  browser=await engine.launch({executablePath});
  console.log(JSON.stringify({engine:engine.name(),version:browser.version(),manifest,scope:internal?'v32':'five'}));
  for (const row of cases) await journey(...row);
  await journey(...cases[1],true);
  assert.deepEqual(issues,[]);
} finally {await browser?.close();await site.close();}
