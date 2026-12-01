import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {listCandidateTests} from './source/js/productContent.js';
import {startProductCandidate} from './source/scripts/serve-product-candidate.mjs';

const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const {chromium}=requireBrowser('playwright');
const site=await startProductCandidate({enableResearch:true,enableLogic:true,enableMemory:true,enableCareer:true,
  enablePairPlan:true,enableDecisionChecklist:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.MQ_CHROMIUM_EXECUTABLE});
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
function print(value){console.log(JSON.stringify(value));}
try {
  await page.goto(site.url);
  for(const test of listCandidateTests()) {
    const card=page.locator('.mq-test[data-test-id="'+test.id+'"]');
    await card.waitFor();
    assert.ok((await card.innerText()).includes(test.name));
    await card.tap();
    const modal=page.locator('#modal-content');
    const heading=modal.locator('[data-quiz-heading]');
    await heading.waitFor();
    assert.equal(await heading.innerText(),test.name);
    print({kind:'catalog-intro',id:test.id,title:await heading.innerText(),summary:test.summary,
      purpose:test.purpose,questionCount:test.questionCount});
    await modal.locator('button[data-action="close-modal"]').first().tap();
    await page.locator('#test-modal').waitFor({state:'hidden'});
  }
  const research=[
    ['big-five',site.researchUrl,'IPIP 大五人格 · 50 题研究版','start-test'],
    ['logic',site.logicUrl,'逻辑推理挑战','start-test'],
    ['memory',site.memoryUrl,'数字顺序练习','memory-begin'],
    ['career',site.careerUrl,'活动兴趣探索','start-test'],
    ['pair',site.pairPlanUrl,'一起安排一件小事','pair-begin'],
    ['decision',site.decisionChecklistUrl,'借阅桌怎么摆','decision-select'],
  ];
  for(const [id,url,title,action] of research) {
    await page.goto(url);
    await page.getByRole('heading',{name:title,exact:true}).waitFor();
    const starter=page.locator('[data-action="'+action+'"]').first();
    await starter.waitFor();
    const copy=await starter.evaluate(node=>(node.closest('#modal-content') ?? node.closest('main')).innerText);
    const text=copy.split('\n').map(line=>line.trim()).filter(Boolean);
    print({kind:'research-intro',id,path:new URL(url).pathname,title,starter:await starter.innerText(),
      excerpt:text.filter(line=>line!==title).slice(0,8)});
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await site.close();
}
