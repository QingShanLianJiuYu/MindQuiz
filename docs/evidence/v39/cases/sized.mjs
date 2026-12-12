import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Fixed scoring expectations independent of the browser. Negative signs denote secondary contributions.
const fixtures = [
  ['ABBBBBCBDA', {wolf: [8, [5,8], {1:-2,5:3,8:3}]}],
  ['ABBBBBCADA', {owl: [10, [1,8], {1:3,2:-2,8:3,10:2}]}],
  ['CDBADBBCAC', {fox: [7, [6,7], {4:-1,5:-1,6:-2,7:-2,10:-1}]}],
  ['AAAAAAAACB', {
    owl:[8, [1,8], {1:3,4:-2,8:3}],
    dolphin:[8, [2,10], {2:-2,3:-2,9:-2,10:2}],
    lion:[8, [7,5], {3:-1,5:-2,7:3,10:2}],
  }],
];

const [directory, engine, output, rawZoom] = process.argv.slice(2);
const zoom = Number(rawZoom);
assert.ok([100,200].includes(zoom));
const root = resolve(directory,'a');
const {startCandidateArtifact} = await import(pathToFileURL(resolve(directory,'source/scripts/serve-candidate-artifact.mjs')));
const playwright = createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const digest = createHash('sha256').update(await readFile(resolve(root, 'artifact-manifest.json'))).digest('hex');
const viewport = {width:320,height:568};
const failures = [];
const site = await startCandidateArtifact({root});
const browser = await playwright[engine].launch();
const log = row=>console.log(JSON.stringify(row));
log({digest,engine,version:browser.version(),viewport,rootFontPercent:zoom});
const flat = text=>text.replace(/\s/g,'');

async function check(answers, expected) {
  const page = await browser.newPage({viewport, isMobile:true, hasTouch:true, reducedMotion:'reduce'});
  page.setDefaultTimeout(8000);
  page.on('pageerror',error=>failures.push([answers,'page',error.message]));
  try {
    const modal=page.locator('#modal-content');
    await page.goto(site.url+'tests/spirit-animal/');
    const computed = await page.evaluate(scale=>{
      if(scale===200) document.documentElement.style.fontSize='200%';
      return {px:getComputedStyle(document.documentElement).fontSize,width:innerWidth,height:innerHeight,
        visual:[visualViewport.width,visualViewport.height],client:[document.documentElement.clientWidth,document.documentElement.clientHeight],
        scrollWidth:document.documentElement.scrollWidth,
        offRight:[...document.querySelectorAll('body *')].filter(n=>n.getBoundingClientRect().right>320.5).slice(0,10).map(n=>[n.className,Math.round(n.getBoundingClientRect().right)])};
    }, zoom);
    assert.equal(computed.px,zoom===200?'32px':'16px');
    assert.deepEqual(page.viewportSize(),viewport);
    log({answers,computed});
    await modal.locator('[data-action="start-test"]').tap();
    const choices = {};
    for(const [i,letter] of [...answers].entries()){
      const id='A-'+String(i+1).padStart(2,'0')+'-'+letter;
      const button=modal.locator('[data-option-id="'+id+'"]');
      await button.tap();
      assert.equal(await button.getAttribute('aria-pressed'),'true',id);
      choices[i+1]={id,text:(await button.innerText()).trim()};
      await modal.locator('[data-action="next-question"]').tap();
    }
    const entries=modal.locator('[data-result-key]');
    await entries.first().waitFor();
    assert.deepEqual(await entries.evaluateAll(nodes=>nodes.map(n=>n.dataset.resultKey)),Object.keys(expected));
    log({answers,choices});
    for(const [animal,[score,pair,parts]] of Object.entries(expected)){
      const issues=[];
      const entry=modal.locator('[data-result-key="'+animal+'"]');
      const shown=await entry.locator('.mq-evidence-list li').evaluateAll(nodes=>nodes.map(n=>n.dataset.optionId));
      assert.deepEqual(shown,pair.map(i=>choices[i].id));
      const why=await entry.locator('.mq-result-rationale').innerText();
      const note=await entry.locator('.mq-score-note').innerText();
      const weights=Object.values(parts);
      assert.equal(weights.reduce((s,n)=>s+Math.abs(n),0),score);
      const primary=weights.filter(n=>n>0).length;
      const secondary=weights.length-primary;
      if(!flat(note).includes(score+'分')||!flat(note).includes(secondary+'次辅分')||
          (primary?!flat(note).includes(primary+'次主分'):flat(note).includes('主分'))) issues.push('score note');
      if(why.includes('都可能为')) issues.push('generic rationale');
      for(const i of pair) if(!why.includes(choices[i].text)) issues.push('missing choice '+i);
      await entry.locator('.mq-breakdown summary').tap();
      await entry.locator('.mq-breakdown[open] li').first().waitFor();
      const credits=(await entry.locator('.mq-breakdown li').allInnerTexts()).map(flat);
      assert.equal(credits.length,weights.length);
      for(const [i,n] of Object.entries(parts)){
        const matches=credits.filter(c=>c.includes(flat(choices[i].text)));
        if(matches.length!==1||!matches[0].includes((n>0?'主':'辅')+'分+'+Math.abs(n))) issues.push('weight '+i);
        if(!matches[0]?.includes('第'+i+'题')) issues.push('question number '+i);
      }
      const overflow=await entry.evaluate(el=>{
        el.scrollIntoView({block:'start',behavior:'instant'});
        const nodes=[el,...el.querySelectorAll('.mq-result-rationale,.mq-score-note,.mq-breakdown li')];
        return nodes.filter(node=>node.scrollWidth>node.clientWidth+1||node.getBoundingClientRect().right>innerWidth+1)
          .map(node=>node.className||node.tagName);
      });
      if(overflow.length) issues.push('horizontal overflow');
      const layout=await entry.evaluate(el=>{
        const d=el.querySelector('.mq-breakdown');
        const targets=[...d.querySelectorAll('li small, li b, li span, li strong')];
        const box=n=>n.getBoundingClientRect();
        const lines=n=>Math.round(box(n).height/parseFloat(getComputedStyle(n).lineHeight));
        const crossed=targets.filter(n=>box(n).left < -1 || box(n).right>innerWidth+1 ||
          n.scrollWidth>n.clientWidth+1 || n.scrollHeight>n.clientHeight+1);
        return {
          clipped:crossed.map(n=>n.innerText),
          visual:[visualViewport.width,visualViewport.height],client:[document.documentElement.clientWidth,document.documentElement.clientHeight],
          maxRight:Math.ceil(Math.max(...targets.map(n=>box(n).right))),
          longest:Math.max(...[...d.querySelectorAll('li')].map(n=>n.offsetHeight)),
          height:d.offsetHeight,summaryHeight:d.querySelector('summary').offsetHeight,
          px:getComputedStyle(d.querySelector('li span')).fontSize,
          main:[...d.querySelectorAll('li b')].map(n=>n.innerText),
          split:[...d.querySelectorAll('li b, li strong')].filter(n=>lines(n)>1).map(n=>n.innerText),
          other:[...d.querySelectorAll('li>small')].map(n=>({lines:lines(n),text:n.innerText})),
        }
      });
      log({animal,layout});
      if(layout.maxRight>320||layout.clipped.length||layout.split.length||layout.summaryHeight<44) issues.push('clipped credit, split score or short tap target');
      if(engine==='chromium' || animal==='fox') {
        if(animal==='fox') {
          await entry.locator('.mq-breakdown li').nth(1).evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
          await page.screenshot({path:resolve(output,engine+'-fox-q7.jpg'),quality:84});
          await entry.locator('.mq-breakdown li').last().evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
          await page.screenshot({path:resolve(output,engine+'-fox-q10.jpg'),quality:84});
        } else if(zoom===200){
          await entry.locator('.mq-breakdown li').first().evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
          await page.screenshot({path:resolve(output,answers+'-'+animal+'-list.jpg'),quality:84});
        }
      }
      log({answers,animal,why,note,shown,credits,overflow,issues});
      if(issues.length) failures.push([answers,animal,issues]);
    }
  } finally {
    await page.close();
  }
}
try {
  for (const args of fixtures) await check(...args);
  log({journeys:fixtures.length,entries:6,failures:failures.length});
  assert.deepEqual(failures,[]);
} finally {
  await browser.close();
  await site.close();
}
