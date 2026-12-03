import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { startInternalCandidate } from '../../scripts/serve-internal-candidate.mjs';

const [artifact] = process.argv.slice(2);
assert.ok(artifact, 'Supply the verified V3 artifact.');
const root = resolve(artifact);
const { testIds } = JSON.parse(await readFile(join(root, 'internal-manifest.json')));
const requireBrowser = createRequire(process.env.QA_BROWSER_DIR
  ? join(resolve(process.env.QA_BROWSER_DIR), 'package.json') : import.meta.url);
const { chromium, webkit } = requireBrowser('playwright');
const engine = process.env.MQ_INTERNAL_WEBKIT === '1' ? webkit : chromium;
const executablePath = engine === webkit ? process.env.MQ_WEBKIT_EXECUTABLE : process.env.MQ_CHROMIUM_EXECUTABLE;
const evidence = process.env.MQ_V3_EVIDENCE_DIR;
const browser = await engine.launch({ executablePath });
const site = await startInternalCandidate(root, { profile: 'v3' });
const catalog = site.origin + '/candidate/';
const report = (name, fields = {}) => console.log(JSON.stringify({ name, engine:engine.name(), ...fields, result:'pass' }));
const groupNames = ['日常与自我', '关系与协作', '认知与学习'];

function tile(page,id) {
  return page.locator(`#test-cards-grid :is([data-test-id="${id}"],[data-internal-practice="${id}"])`);
}
const focus = (page,id) => page.waitForFunction(id => document.activeElement.id === id,id);
const action = (page,id) => page.locator(`#modal-content [data-action="${id}"]`).first();
const rail = page => page.getByRole('navigation', { name:'按主题浏览', exact:true });

async function reach(page,control) {
  for (let i = 0; i < 18; i++) {
    if (await control.evaluate(node => document.activeElement === node)) return i;
    await page.keyboard.press('Tab');
  }
  assert.fail('Cannot reach control by native Tab');
}

try {
  if (evidence) await mkdir(evidence,{recursive:true});
  for (const touch of [false,true]) {
    const viewport = touch ? {width:375,height:812} : {width:1280,height:800};
    const context = await browser.newContext({viewport,isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    const unexpected = [];
    await context.route('**/*',route => {
      const req=route.request();
      const url=new URL(req.url());
      if(url.origin!==site.origin || url.pathname.startsWith('/api/') || req.method()!=='GET') {
        unexpected.push([req.method(),req.url()]);
        return route.abort();
      }
      return route.continue();
    });
    page.on('pageerror',error=>unexpected.push(error.message));
    const activate = control => touch ? control.tap() : control.click();
    try {
      await page.goto(catalog);
      await rail(page).waitFor();
      assert.deepEqual(await rail(page).getByRole('link').allTextContents(),groupNames);
      const cards=await page.locator('#test-cards-grid .mq-test').evaluateAll(nodes=>
        nodes.map(node=>node.dataset.testId??node.dataset.internalPractice));
      assert.deepEqual([...cards].sort(),[...testIds].sort());
      assert.equal(await page.evaluate(width=>document.documentElement.scrollWidth===width,viewport.width),true);
      if (touch && engine === chromium) {
        assert.equal(await tile(page,'spirit-animal').evaluate(node => getComputedStyle(node).webkitTapHighlightColor), 'rgba(0, 0, 0, 0)');
      }
      for (const name of groupNames) {
        const region=page.getByRole('region',{name,exact:true});
        assert.ok(await region.locator('.mq-test').count(), 'A topic must contain at least one card');
      }
      if (evidence) await page.screenshot({path:join(evidence,`${engine.name()}-${viewport.width}-catalog.png`),fullPage:true});
      const learning=rail(page).getByRole('link',{name:'认知与学习'});
      // Frozen V3 can focus the native fragment before its app hashchange listener runs.
      // This journey verifies one Tab after navigation has completed.
      await page.evaluate(() => {
        window.addEventListener('hashchange', () => {
          document.documentElement.dataset.qaLearningHashHandled = location.hash;
        }, { once: true });
      });
      if (touch) await learning.tap();
      else {await reach(page,learning);await page.keyboard.press('Enter');}
      await page.waitForURL(catalog+'#mq-topic-learning');
      await page.waitForFunction(() => document.documentElement.dataset.qaLearningHashHandled === '#mq-topic-learning');
      await focus(page,'mq-topic-learning');
      const logic=tile(page,'logic-challenge');
      if (touch) await logic.tap();
      else {
        await page.keyboard.press('Tab');
        assert.equal(await logic.evaluate(node=>node===document.activeElement),true);
        await page.keyboard.press('Enter');
      }
      await page.waitForURL(site.origin+'/candidate/research/logic-challenge/');
      await action(page,'start-test').waitFor();
      await activate(action(page,'close-modal'));
      await page.waitForURL(catalog+'#mq-practice-logic-challenge');
      await focus(page,'mq-practice-logic-challenge');
      report('topic navigation and exercise return',{viewport,cards:cards.length,touch});

      await page.goto(catalog+'#mq-topic-people');
      await focus(page,'mq-topic-people');
      await activate(rail(page).getByRole('link',{name:'日常与自我'}));
      await focus(page,'mq-topic-daily');
      await page.goBack();
      await focus(page,'mq-topic-people');
      await page.goForward();
      await focus(page,'mq-topic-daily');
      await page.goto(catalog+'#mq-topic-absent');
      await rail(page).waitFor();
      assert.equal(await page.locator('#test-cards-grid .mq-test').count(), testIds.length);
      await page.goto(catalog+'tests/meeting-role/');
      await activate(action(page,'start-test'));
      for(let n=0;n<5;n++) {
        await activate(action(page,'select-option'));
        await activate(action(page,'next-question'));
      }
      const suggestions = page.locator('#modal-content [data-action="open-recommend"]');
      assert.deepEqual(await suggestions.evaluateAll(nodes=>nodes.map(node=>node.dataset.testId)),
        ['communication-style','relationship-plans']);
      await activate(suggestions.last());
      await page.waitForURL(catalog+'tests/relationship-plans');
      await action(page,'start-test').waitFor();
      assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),[]);
      assert.deepEqual(unexpected,[]);
      report('native history and editorial related links',{viewport,touch,unknownTopicKeepsAllCards:true});
    } finally {await context.close();}
  }
  const context = await browser.newContext({
    viewport:{width:320,height:600}, isMobile:true, hasTouch:true, reducedMotion:'reduce',
  });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    await page.goto(catalog);
    await rail(page).getByRole('link',{name:'关系与协作',exact:true}).tap();
    await focus(page,'mq-topic-people');
    const story = tile(page,'twilight-station-story');
    await story.tap();
    await action(page,'start-test').tap();
    for (const option of ['TS-01-A','TS-02-A','TS-03-A','TS-04-B','TS-05-C','TS-06-C','TS-07-D','TS-08-D']) {
      await page.locator(`[data-option-id="${option}"]`).tap();
      await action(page,'next-question').tap();
    }
    await page.getByRole('heading',{name:'留声盒里的雨',exact:true}).waitFor();
    await page.goBack();
    await page.waitForURL(catalog+'#mq-topic-people');
    await page.locator('#test-modal').waitFor({state:'hidden'});
    assert.equal(await story.evaluate(node=>node===document.activeElement),true);
    const rectangle = await story.boundingBox();
    if (evidence) await page.screenshot({path:join(evidence,`${engine.name()}-320-story-report-back.png`)});
    assert.ok(rectangle.y >= 0 && rectangle.y + rectangle.height <= 600,
      `Focused story card must be visible after Back: ${JSON.stringify(rectangle)}`);
    await page.goForward();
    await page.waitForURL(catalog+'tests/twilight-station-story');
    await action(page,'start-test').waitFor();
    await focus(page,'test-modal-title');
    assert.equal(await action(page,'resume-test').count(),0);
    assert.equal(await page.locator('[data-result-key]').count(),0);
    report('short story report Back and Forward',{viewport:{width:320,height:600},rectangle});
  } finally {await context.close();}
} finally {await browser.close();await site.close();}
