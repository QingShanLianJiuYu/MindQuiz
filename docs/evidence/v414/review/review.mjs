// Run in an empty output directory. Positional arguments: checkout, five, engine.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [source,root,engine]=process.argv.slice(2);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const load=(dir,file)=>import(pathToFileURL(resolve(dir,file)));
const {startCandidateArtifact}=await load(source,'scripts/serve-candidate-artifact.mjs');
const {getCandidateTest}=await load(root,'js/productContent.js');
const h=getCandidateTest('happiness-source');
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const server=await startCandidateArtifact({root:resolve(root)});
const log=o=>console.log(JSON.stringify(o));
const commit=execFileSync('git',['-C',source,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const manifest=digest(readFileSync(resolve(root,'artifact-manifest.json')));
const errors=[];
try{
  log({commit,manifest,engine,version:browser.version(),edition:h.versions.report});
  const page=await browser.newPage({locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(45000);
  page.on('pageerror',e=>errors.push(e.message));
  const press=l=>l.press('Enter');
  const action=id=>page.locator('[data-action="'+id+'"]');
  const paired=process.argv.includes('--paired');
  for(const [screen,letters,width,height] of paired?[
    ['344134','DCAABD',390,844],['324123','DBAACC',390,844],
  ]:[
    ['332121','DADACB',390,844],['134121','CAAACB',390,844],
    ['334121','DAAACB',390,844],['234121','AAAACB',390,844],
    ['314121','DDAACB',320,568],['121312','CBBBDA',1366,768],
    ['233211','AACCDB',390,844],['112422','CDDDCA',390,844],
    ['211242','ADBCAA',390,844],
  ]){
    await page.setViewportSize({width,height});
    await page.goto(server.origin+'/candidate/tests/happiness-source');
    await press(action('start-test'));
    const choices=[];
    for(const [index,pos] of [...screen].entries()){
      const button=action('select-option').nth(Number(pos)-1),q=h.questions[index],o=q.options[Number(pos)-1];
      assert.equal(o.letter,letters[index]);
      assert.equal(o.id,q.id+'-'+letters[index]);
      assert.equal(await button.getAttribute('data-option-id'),o.id);
      assert.ok((await button.innerText()).includes(o.text));
      choices.push(o);
      await press(button);
      await press(action('next-question'));
    }
    const keys=Object.keys(h.results),totals=Object.fromEntries(keys.map(k=>[k,choices.reduce((a,o)=>a+(o.scores[k]||0),0)]));
    const peak=Math.max(...Object.values(totals)),leaders=keys.filter(k=>totals[k]===peak);
    const cards=page.locator('[data-result-key]');
    await cards.first().waitFor();
    assert.deepEqual(await cards.evaluateAll(els=>els.map(el=>el.dataset.resultKey)),leaders);
    const details=[];
    for(const k of leaders){
      const article=page.locator('[data-result-key="'+k+'"]');
      if(leaders.length>1)await press(page.locator('[data-winner-key="'+k+'"]'));
      const items=choices.map((o,i)=>({n:i+1,id:o.id,p:o.scores[k]||0,primary:o.scores[k]===Math.max(...Object.values(o.scores)),text:o.text})).filter(row=>row.p).sort((a,b)=>b.p-a.p);
      const primary=items.filter(i=>i.primary).length;
      const score=await article.locator('.mq-score-note').innerText();
      assert.ok(score.includes(peak+' 分')&&score.includes(primary+' 次主分'));
      if(primary<items.length)assert.ok(score.includes((items.length-primary)+' 次辅分'));
      const signals=await article.locator('[data-report-block="evidence"] [data-option-id]').evaluateAll(els=>els.map(el=>el.dataset.optionId));
      assert.deepEqual(signals,items.slice(0,2).map(r=>r.id));
      const lead=await article.locator('.mq-result-entry-head').innerText();
      const title=await article.locator('[data-report-block="example"] h4').innerText();
      const example=await article.locator('[data-report-block="example"] p').innerText();
      const actionText=await article.locator('[data-report-block="action"] p').innerText();
      const files=[];
      async function take(target,label){
        await target.evaluate(async el=>{
          await document.fonts.ready;
          el.scrollIntoView({block:'center',behavior:'instant'});
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        });
        const box=await target.boundingBox();
        assert.ok(box.x>=-1&&box.x+box.width<=width+1&&box.y>=-1&&box.y+box.height<=height+1);
        const file=[engine,screen,k,label].join('-')+'.png';
        await page.screenshot({path:file,animations:'disabled'});
        files.push(file);
      }
      if(paired||['332121','134121','334121','234121','314121','121312'].includes(screen))await take(article.locator('[data-report-block="example"]'),'example');
      await press(article.locator('.mq-breakdown summary'));
      const rows=await article.locator('.mq-breakdown li').allInnerTexts();
      assert.equal(rows.length,items.length);
      for(const [i,o] of items.entries()){
        assert.ok(rows[i].includes('第 '+o.n+' 题')&&rows[i].includes(o.text)&&rows[i].includes((o.primary?'主分':'辅分')+' +'+o.p));
        if(!o.primary){
          const vals=choices[o.n-1].scores,full=Math.max(...Object.values(vals)),main=keys.find(key=>vals[key]===full);
          assert.ok(rows[i].includes(h.results[main].name)&&rows[i].includes('主分 +'+full));
        }
      }
      if(paired||['332121','334121','314121','121312'].includes(screen))await take(article.locator('.mq-breakdown li').nth(items.findIndex(o=>!o.primary)),'points');
      const overflow=await page.locator('#modal-content').evaluate(el=>el.scrollWidth-el.clientWidth);
      assert.ok(overflow<=1);
      details.push({k,lead,title,signals,example,action:actionText,rows,files,overflow});
    }
    log({screen,letters,choices:choices.map(o=>o.id),width,height,totals,leaders,details});
  }
  log({errors});assert.deepEqual(errors,[]);
}finally{await browser.close();await server.close();}
