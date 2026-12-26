import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const [dir,out,engine='chromium',phase='after']=process.argv.slice(2);
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const rev=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const {startContentInspector}=await import(pathToFileURL(resolve('scripts/serve-content-inspector.mjs')));
const pw=createRequire(join(resolve(process.env.QA_BROWSER_DIR),'package.json'))('playwright');
const site=await startContentInspector({profile:'v32',directory:resolve(dir)});
const log=row=>console.log(JSON.stringify(row));
mkdirSync(out,{recursive:true});
let browser;
try {
  browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
  log({engine,version:browser.version(),phase,rev,manifest:hash(join(dir,'internal-manifest.json')),
    editor:['editor.js','editor.css'].map(file=>hash(join('scripts/content-workbench',file)))});
  const page=await browser.newPage({viewport:{width:320,height:568},locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(13000);
  let consent=true;
  const errors=[],bad=[];
  await page.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort());
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.type()==='confirm'&&consent?d.accept():d.dismiss());
  const tick=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(0)))));
  const key=async s=>{await page.locator(s).press('Enter');await tick()};
  const shot=name=>page.screenshot({path:join(out,engine+'-'+name+'.png'),animations:'disabled'});
  async function inspect(stage,expected=''){
    const state=await page.evaluate(expected=>{
      const a=document.activeElement,b=a.getBoundingClientRect();
      const doc=document.documentElement;
      const x=doc.scrollWidth-innerWidth;
      return {focus:a.id || a.dataset.path || a.getAttribute('aria-label') || a.innerText.slice(0,12),
        ok:!expected || a.matches(expected), visible:b.top>=-1 && b.bottom<=innerHeight+1, box:[Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)],
        width:innerWidth,x,active:document.querySelector('#fields [aria-pressed=true]')?.innerText,
        ...(x?{wide:[...document.querySelectorAll('#editor *')].filter(n=>n.clientWidth&&n.getBoundingClientRect().right>innerWidth+1)
          .slice(0,4).map(n=>[n.tagName,n.id,n.className,Math.ceil(n.getBoundingClientRect().right)])}:{})};
    },expected);
    log({stage,...state});
    if (!state.ok || state.x>1 || (expected&&!state.visible)) bad.push(stage);
  }
  async function open(id) {
    await page.goto(site.origin+'/content-workbench/');
    await page.locator('#revise').waitFor();
    await page.evaluate(()=>document.documentElement.style.fontSize='200%');
    await inspect('welcome');
    await page.locator('#source').selectOption(id);
    await key('#revise');
    await page.locator('#questions').waitFor();
    await inspect('basics');
    await key('#questions');
  }
  const field=path=>'[data-path="'+path+'"]';
  const q=i=>field('questions.'+i+'.question');
  const item=(i,j)=>field('questions.'+i+'.options.'+j+'.text');
  const option=(op,i)=>'[data-option-'+op+'="'+i+'"]';
  const value=s=>page.locator(s).inputValue();
  await open('spirit-animal');
  await key('[data-q="6"]');
  const old=await value(q(6));
  await key('#question-up');
  await inspect('q7→6','#question-up'); await shot('question');
  assert.equal(await value(q(5)),old);
  const opts=await value(item(5,2));
  await key(option('up',2));
  await inspect('o3→2',option('up',1)); await shot('option');
  assert.equal(await value(item(5,1)),opts);
  let tabs=0;
  while(!await page.locator(option('up',1)).evaluate(el=>document.activeElement===el)&&tabs<80) {
    await page.keyboard.press('Tab');tabs++;
  }
  log({returnTabs:tabs});
  assert.ok(tabs<80);
  await page.keyboard.press('Enter');await tick();
  await inspect('o2→1',item(5,0));
  await key(option('down',0));await inspect('o1→2',option('down',1));
  await key(option('down',1));await inspect('o2→3',option('down',2));
  await key(option('down',2));await inspect('o3→4',item(5,3));
  assert.equal(await value(item(5,3)),opts);
  consent=false;await key(option('delete',3));await inspect('cancel',option('delete',3));consent=true;
  assert.equal(await value(item(5,3)),opts);
  await key(option('delete',3));await inspect('deleteLastOption',item(5,2));
  await key(option('delete',0));await inspect('deleteFirstOption',item(5,0));
  assert(await page.locator(option('delete',1)).isDisabled());
  await key('#add-option');await inspect('addOption',item(5,2));
  await key('#delete-question');await inspect('deleteMiddleQ',q(5));
  await key('[data-q="1"]');await key('#question-up');await inspect('q2→1',q(0));
  await key('#question-down');await inspect('q1→2','#question-down');
  await key('#add-question');await inspect('addQuestion',q(9));
  await key('#delete-question');await inspect('deleteLastQ',q(8));
  await key('#results');await key('[data-r="bear"]');
  await key('#delete-result');await inspect('deleteResult','[data-r="fox"]');
  await key('#add-result');await inspect('addResult','[data-path^="results."][data-path$=".name"]');
  await key('#delete-result');await inspect('deleteLastResult','[data-r="snake"]');
  await key('#questions');
  const score=field('questions.8.options.0.scores.lion');
  await page.locator(score).fill('10');
  await key('#validate');
  await page.locator('#feedback.error').waitFor();
  await inspect('invalid');
  const issue=page.locator('#feedback button').filter({hasText:/第 9 题.*狮子/}).first();
  await issue.press('Enter');await tick();
  await inspect('weight',score);await shot('weight');
  log({weight:await page.locator(score).evaluate(el=>[el.clientWidth,el.scrollWidth,getComputedStyle(el).padding,getComputedStyle(el).fontSize])});
  for (const pane of ['basics','questions','results']) {
    await key('#'+pane);
    for(const [width,height] of [[390,844],[568,320],[780,840],[1024,768],[1280,800],[320,568]]){
      await page.setViewportSize({width,height});await tick();await inspect(pane+'-'+width);
    }
  }
  await page.close();
  log({bad,errors});
  assert.deepEqual(errors,[]);
  assert.deepEqual(bad,[]);
} finally { await browser?.close(); await site.close() }
