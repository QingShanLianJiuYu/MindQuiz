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
let browser;
try {
  browser=await engine.launch({executablePath});
  const page=await browser.newPage({viewport:{width:568,height:320},locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(18000);
  const modal=page.locator('#modal-content');
  const action=n=>modal.locator('[data-action="'+n+'"]').first();
  const related=modal.locator('.mq-related [data-test-id="'+next+'"]');
  const focused=async (step,target)=>{
    await target.waitFor();
    const data=await target.evaluate(async el=>{
      await document.fonts.ready;
      await Promise.all([...el.closest('#modal-content').querySelectorAll('img')].filter(img=>img.complete).map(img=>img.decode()));
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const {top,bottom,left,right,height}=el.getBoundingClientRect();
      const visible=Math.min(bottom,innerHeight)-Math.max(top,0);
      const x=(Math.max(left,0)+Math.min(right,innerWidth))/2;
      const y=(Math.max(top,0)+Math.min(bottom,innerHeight))/2;
      return {focus:el===document.activeElement,top:Math.round(top),height:Math.round(height),
        visible:Math.round(visible),hit:el.contains(document.elementFromPoint(x,y)),
        details:el.closest('#modal-content').querySelectorAll('details[open]').length};
    });
    const pass=data.focus&&data.hit&&data.visible>=Math.min(data.height,40);
    if(!pass)issues.push(step);
    console.log(JSON.stringify({step,...data,pass}));
    if(output)await page.screenshot({path:resolve(output,engine.name()+'-'+step+'.png')});
  };
  if(output)await mkdir(output,{recursive:true});
  console.log(JSON.stringify({engine:engine.name(),version:browser.version(),manifest,scope:internal?'v32':'five'}));
  await page.goto(catalog);
  await page.locator('.mq-test[data-test-id="'+animal+'"]').press('Enter');
  await action('start-test').press('Enter');
  for (const digit of '3443422143'){
    await page.keyboard.press(digit);
    await action('next-question').press('Enter');
  }
  await action('candidate-report-actions').waitFor();
  await page.evaluate(()=>{document.documentElement.style.fontSize='200%';});
  async function expand(){
    for(const selector of ['[data-result-key=wolf] .mq-context','[data-result-key=owl] .mq-breakdown','[data-result-key=snake] .mq-breakdown','.mq-versions']) {
      const detail=modal.locator(selector);
      if(!await detail.evaluate(n=>n.open))await detail.locator('summary').press('Enter');
    }
  }
  await expand();
  await action('candidate-report-actions').press('Enter');
  await focused('jump-share',action('candidate-share'));
  await page.keyboard.press('Enter');
  await action('candidate-share-back').press('Enter');
  await focused('return-share',action('candidate-share'));
  await expand();
  await related.press('Enter');
  await modal.locator('[data-report-return]').waitFor();
  await page.goBack();
  await focused('return-back',related);
  await expand();
  await action('candidate-save').press('Enter');
  await focused('save',modal.locator('.mq-report-tools [role=status]'));
  await modal.locator('[data-winner-key=snake]').press('Enter');
  await focused('last-role',modal.locator('[data-result-key=snake] [data-result-heading]'));
  await modal.locator('[data-result-key=snake] [data-action=candidate-report-top]').press('Enter');
  await focused('top',modal.locator('[data-quiz-heading]'));
  assert.deepEqual(issues,[]);
} finally{await browser?.close();await site.close();}
