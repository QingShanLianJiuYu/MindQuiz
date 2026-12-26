import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root = resolve(process.argv[2]);
const {startCandidateArtifact} = await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const {chromium,webkit} = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const site = await startCandidateArtifact({root});
let browser;
try {
  browser=await engine.launch({executablePath});
  const p=await browser.newPage({reducedMotion:'reduce',locale:'zh-CN'});
  const btn=n=>p.locator('[data-action="'+n+'"]');
  async function sequence(action,confirm){
    await btn(action).focus();
    await p.evaluate(()=>{
      window.events=[];
      window.addEventListener('keydown',e=>window.events.push({key:e.key,target:e.target.dataset.action||e.target.dataset.confirm,repeat:e.repeat,trusted:e.isTrusted,prevented:e.defaultPrevented}));
    });
    // Explicit focus movement is required. A device may stop repeating after Tab.
    await p.keyboard.down('Enter');
    await p.keyboard.press('Tab');
    assert.ok(await confirm.evaluate(n=>n===document.activeElement));
    await p.keyboard.down('Enter');
    await p.keyboard.up('Enter');
    const events=await p.evaluate(()=>window.events);
    assert.equal(events[2].repeat,true);
    return events;
  }
  await p.goto(site.url+'tests/meeting-role');
  await btn('start-test').press('Enter');
  await p.keyboard.press('1');
  const exited=await sequence('close-modal',p.locator('[data-confirm=exit]'));
  await p.locator('#test-modal.hidden, .confirm-dialog').waitFor({state:'attached'});
  const active=await p.locator('.confirm-dialog').count();
  const exitedQuiz=await p.locator('#test-modal.hidden').count();
  console.log(JSON.stringify({browser:engine.name(),exited,exitPromptOpen:!!active,exitedQuiz:!!exitedQuiz}));
  await p.goto(site.url+'tests/meeting-role');
  await p.reload();
  await btn('start-test').press('Enter');
  for (const key of '14253') {await p.keyboard.press(key);await btn('next-question').press('Enter');}
  await btn('candidate-save').press('Enter');
  await p.locator('[data-action=candidate-save]:disabled').waitFor();
  await p.goto(site.url+'#history-section');
  await btn('candidate-clear-history').waitFor();
  const key='mindquiz.p02-r01.history';
  const initial=await p.evaluate(k=>localStorage.getItem(k),key);
  assert.equal(JSON.parse(initial).length,1);
  const cleared=await sequence('candidate-clear-history',btn('candidate-remove-confirm'));
  const preserved=await p.evaluate(k=>navigator.locks.request(k,()=>localStorage.getItem(k)),key)===initial;
  console.log(JSON.stringify({browser:engine.name(),cleared,preserved}));
  assert.ok(active&&!exitedQuiz&&preserved);
} finally {await browser?.close();await site.close();}
