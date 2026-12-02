import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { startInternalCandidate } from '../../../../scripts/serve-internal-candidate.mjs';

const { chromium } = createRequire(process.env.QA_BROWSER_DIR + '/package.json')('playwright');
const [artifact, destination] = process.argv.slice(2);
assert.ok(artifact && destination, 'Supply the verified nine-topic artifact and screenshot directory.');
const site = await startInternalCandidate(resolve(artifact), { profile: 'extension' });
const output = resolve(destination);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.MQ_CHROMIUM_EXECUTABLE });
const groups = [
  ['daily', '日常与自我', ['spirit-animal', 'happiness-source', 'ei-person']],
  ['people', '关系与协作', ['communication-style', 'meeting-role', 'relationship-plans']],
  ['learning', '认知与学习', ['logic-challenge', 'sequence-memory', 'study-recall-practice']],
];
const tasks = [
  { id: 'logic-challenge', label: '练习推理并核对解法', keyword: '推理' },
  { id: 'relationship-plans', label: '反思如何约定相处安排', keyword: '关系' },
  { id: 'study-recall-practice', label: '学会回想刚读过的内容', keyword: '学习' },
  { id: 'meeting-role', label: '找到下次团队合作的一步', keyword: '团队' },
  { id: 'logic-challenge', label: '完成团队报告后做另一类练习', keyword: '推理', report: true },
];

async function openTrial(page, mode) {
  if (mode === 'A') return;
  return page.evaluate(({ mode, groups }) => {
    const grid = document.querySelector('#test-cards-grid');
    const cards = [...grid.children];
    const cardID = card => card.dataset.testId ?? card.dataset.internalPractice;
    const rail = document.createElement('div');
    rail.dataset.trialControls = mode;
    rail.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:0 0 15px';
    grid.before(rail);
    const control = (event, label, id) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'mq-button';
      button.textContent = label;
      button.dataset.trialGroup = id;
      button.addEventListener('click', event);
      return button;
    };
    if (mode === 'B') {
      grid.style.display = 'block';
      for (const [id,label,ids] of groups) {
        const section = document.createElement('section');
        section.style.marginBlockEnd = '18px';
        const heading = document.createElement('h3');
        heading.textContent = label;
        heading.tabIndex = -1;
        heading.style.marginBlockEnd = '8px';
        const rows = document.createElement('div');
        rows.className = 'mq-directory';
        rows.append(...cards.filter(card=>ids.includes(cardID(card))));
        section.append(heading, rows);
        grid.append(section);
        rail.append(control(() => {
          heading.focus({preventScroll:true});
          heading.scrollIntoView({block:'start',behavior:'instant'});
        }, label, id));
      }
    } else if (mode === 'C') {
      const filter = ids => cards.forEach(card => { card.hidden = !ids.includes(cardID(card)); });
      rail.append(control(() => filter(cards.map(cardID)), '全部', 'all'));
      for (const [id,label,ids] of groups) rail.append(control(() => filter(ids),label,id));
    } else {
      const label = document.createElement('label');
      label.textContent = '搜索测试';
      const input = document.createElement('input');
      input.type = 'search';
      input.dataset.trialSearch = '';
      input.style.cssText = 'margin-inline-start:8px;min-height:44px;max-width:180px';
      input.addEventListener('input', () => cards.forEach(card => {
        card.hidden = !card.innerText.includes(input.value.trim());
      }));
      label.append(input);
      rail.append(label);
    }
  }, {mode, groups});
}

async function keyboardReach(page, locator) {
  for (let i = 0; i < 30; i++) {
    if (await locator.evaluate(node => document.activeElement === node)) return i;
    await page.keyboard.press('Tab');
  }
  assert.fail('Cannot reach target by Tab');
}

async function touchReach(page, locator) {
  for (let i = 0; i < 18; i++) {
    const pos = await locator.boundingBox();
    if (pos && pos.y >= 0 && pos.y + pos.height <= page.viewportSize().height + 1) return i;
    await page.evaluate(direction => window.scrollBy({top:direction*Math.floor(innerHeight * .72),behavior:'instant'}), pos?.y < 0 ? -1 : 1);
  }
  assert.fail('Cannot reach target by viewport scrolling');
}

async function teamReport(page, touch) {
  const act = locator => touch ? locator.tap() : locator.click();
  const action = name => page.locator('#modal-content [data-action="' + name + '"]').first();
  await act(page.locator('#test-cards-grid [data-test-id="meeting-role"]'));
  await act(action('start-test'));
  for (let n=0;n<5;n++) {
    await act(action('select-option'));
    await act(action('next-question'));
  }
  await page.locator('[data-report-block="action"]').first().waitFor();
  await act(page.getByRole('button',{name:'返回测试目录',exact:true}).first());
  await page.locator('#test-modal').waitFor({state:'hidden'});
  await page.waitForURL(site.origin+'/candidate/');
}

try {
  for (const touch of [true,false]) {
    const [width,height] = touch ? [375,812] : [1280,800];
    const context = await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    for (const mode of ['A','B','C','D']) {
      for (const [index,task] of tasks.entries()) {
        await page.goto(site.origin+'/candidate/');
        await page.locator('#test-cards-grid [data-internal-practice="study-recall-practice"]').waitFor();
        await openTrial(page, mode);
        if (task.report) await teamReport(page, touch);
        const entry = page.locator('#test-cards-grid :is([data-test-id="'+task.id+'"],[data-internal-practice="'+task.id+'"])');
        const start = await page.evaluate(() => ({top:scrollY, scrollWidth:document.documentElement.scrollWidth}));
        const initialY=await entry.evaluate(node=>Math.round(scrollY+node.getBoundingClientRect().top));
        let presses = 0, scrolls = 0, auxiliary = 0, queryChars=0;
        if (!task.report) {
          if (touch) {
            const catalogNav=page.getByRole('link',{name:'探索测试',exact:true});
            await catalogNav.tap(); auxiliary++;
            await page.waitForTimeout(35);
          } else {
            const section=page.getByRole('link',{name:'跳到测试',exact:true});
            presses+=await keyboardReach(page, section);
            await page.keyboard.press('Enter');
            presses++;
          }
        }
        if (mode === 'B' || mode === 'C') {
          const target=groups.find(([, , ids])=>ids.includes(task.id))[0];
          const button=page.locator('[data-trial-group="'+target+'"]');
          if (task.report && touch) scrolls+=await touchReach(page,button);
          if (touch) await button.tap();
          else {presses+=await keyboardReach(page,button);await page.keyboard.press('Enter');presses++;}
          auxiliary++;
        } else if (mode === 'D') {
          const input=page.locator('[data-trial-search]');
          if (task.report && touch) scrolls+=await touchReach(page,input);
          if (touch) await input.tap();
          else presses+=await keyboardReach(page,input);
          await page.keyboard.insertText(task.keyword);
          queryChars=task.keyword.length;
          auxiliary++;
        }
        assert.ok(await entry.isVisible(),task.id);
        if (touch) scrolls+=await touchReach(page,entry);
        else presses+=await keyboardReach(page,entry);
        const position=await entry.evaluate(node=>({y:Math.round(node.getBoundingClientRect().top),scroll:Math.round(scrollY),focus:document.activeElement===node}));
        if (touch && index===0) await page.screenshot({path:output+'/'+mode+'-logic-375.png',animations:'disabled'});
        if (touch) await entry.tap(); else {await page.keyboard.press('Enter');presses++;}
        await page.waitForURL(url=>url.pathname.includes(task.id), {timeout:3500});
        assert.equal(start.scrollWidth,width);
        console.log(JSON.stringify({mode,input:touch?'touch':'keyboard',width,height,task:task.label,id:task.id,
          fromReport:!!task.report,initialCardY:initialY,startScroll:start.top,viewportSteps:scrolls,
          inputActions:auxiliary+1,keyActions:presses,queryChars,preActivate:position,detail:new URL(page.url()).pathname,wrongRoutes:0,result:'pass'}));
      }
    }
    await context.close();
  }
} finally {await browser.close();await site.close();}
