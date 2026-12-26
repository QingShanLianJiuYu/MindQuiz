// Run in an empty output directory. Positional arguments: checkout, five, engine.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [source,root,engine,stamp]=process.argv.slice(2);
const expected=JSON.parse(readFileSync(resolve(stamp),'utf8'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const load=(dir,file)=>import(pathToFileURL(resolve(dir,file)));
const {startCandidateArtifact}=await load(source,'scripts/serve-candidate-artifact.mjs');
const {getCandidateTest}=await load(root,'js/productContent.js');
const h=getCandidateTest('happiness-source');
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await pw[engine].launch({executablePath:process.env['MQ_'+engine.toUpperCase()+'_EXECUTABLE']});
const server=await startCandidateArtifact({root:resolve(root)});
const log=o=>console.log(JSON.stringify(o));
const base=expected.base;
const manifest=digest(readFileSync(resolve(root,'artifact-manifest.json')));
const errors=[];
try{
  assert.equal(manifest,expected.manifest);
  for(const [file,hash] of Object.entries(expected.five)){
    assert.equal(digest(readFileSync(resolve(root,file.endsWith('.css')?'css':'js',file))),hash);
  }
  log({base,dirtyTestedFiles:expected.dirtyTestedFiles,manifest,engine,version:browser.version(),edition:h.versions.report});
  const page=await browser.newPage({locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(45000);
  page.on('pageerror',e=>errors.push(e.message));
  const press=l=>l.press('Enter');
  const action=id=>page.locator('[data-action="'+id+'"]');
  const modern=h.versions.report.endsWith('v4');
  for(const [screen,letters,width,height] of [
    ['344134','DCAABD',390,844],['324123','DBAACC',390,844],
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
      const recall=items.filter(o=>[1,5,6].includes(o.n));
      const preference=items.filter(o=>[2,3,4].includes(o.n));
      const type=a=>!a.length?'none':a.some(o=>o.primary)?'main':'secondary';
      const expectedNote=type(recall)==='none'?'preferenceOnly':modern&&type(recall)==='secondary'?'secondaryRecall':'';
      const note=article.locator('.mq-preference-note');
      assert.equal(await note.count(),Number(Boolean(expectedNote)));
      assert.equal(title,expectedNote?'想象一个你期待的片段':'回看一个近期片段');
      const notice=expectedNote?await note.innerText():'';
      if(expectedNote==='preferenceOnly')assert.match(notice,/分数都来自/);
      if(expectedNote==='secondaryRecall'){
        assert.ok(!notice.includes('分数都来自'));
        assert.match(notice,/主分/);assert.match(notice,/辅分/);
        assert.equal(type(preference),'main');
      }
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
      await take(article.locator('[data-report-block="example"]'),'example');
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
      if(['332121','334121','314121','121312','344134','324123'].includes(screen))await take(article.locator('.mq-breakdown li').nth(items.findIndex(o=>!o.primary)),'points');
      const overflow=await page.locator('#modal-content').evaluate(el=>el.scrollWidth-el.clientWidth);
      assert.ok(overflow<=1);
      const sizes=[];
      await press(article.locator('.mq-breakdown summary'));
      for(const [w,hh,percent] of [[width,height,100],[320,568,200]]){
        if(percent!==100){
          await page.setViewportSize({width:w,height:hh});
          await page.evaluate(p=>document.documentElement.style.fontSize=p+'%',percent);
        }
        if(leaders.length>1)await press(page.locator('[data-winner-key="'+k+'"]'));
        const metrics=await article.evaluate(async article=>{
          await document.fonts.ready;
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
          const modal=document.querySelector('#modal-content');
          const bounds=el=>{
            if(!el)return null;
            const rect=el.getBoundingClientRect(),line=parseFloat(getComputedStyle(el).lineHeight);
            return {x:rect.x,y:rect.y,width:rect.width,height:rect.height,line,lines:Math.round(rect.height/line),overflow:el.scrollWidth-el.clientWidth};
          };
          const head=article.querySelector('[data-result-heading]');
          return {viewport:[innerWidth,innerHeight],font:getComputedStyle(document.documentElement).fontSize,horizontal:modal.scrollWidth-modal.clientWidth,
            headingFocused:document.activeElement===head,heading:bounds(head),note:bounds(article.querySelector('.mq-preference-note')),evidence:bounds(article.querySelector('[data-report-block="evidence"] h4')),example:bounds(article.querySelector('[data-report-block="example"] h4')),action:bounds(article.querySelector('[data-report-block="action"] h4'))};
        });
        assert.ok(metrics.horizontal<=1);
        if(leaders.length>1)assert.ok(metrics.headingFocused&&metrics.heading.y>=-1&&metrics.heading.y+metrics.heading.height<=hh+1);
        if(metrics.note)assert.ok(metrics.note.overflow<=1&&metrics.note.x>=0&&metrics.note.x+metrics.note.width<=w+1);
        sizes.push(metrics);
        if(percent===200&&['332121','344134','134121','234121'].includes(screen)){
          const target=expectedNote?note:article.locator('.mq-score-note');
          for(const side of [metrics.note?.height>hh?'start':'center',...(metrics.note?.height>hh?['end']:[])]){
            await target.evaluate(async(el,block)=>{el.scrollIntoView({block,behavior:'instant'});await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));},side);
            const rect=await target.boundingBox();
            if(side!=='end')assert.ok(rect.y>=-1);
            if(side!=='start')assert.ok(rect.y+rect.height<=hh+1);
            const file=[engine,screen,k,'large',side].join('-')+'.png';
            await page.screenshot({path:file,animations:'disabled'});files.push(file);
          }
        }
        if(percent!==100){
          await page.evaluate(()=>document.documentElement.style.removeProperty('font-size'));
          await page.setViewportSize({width,height});
        }
      }
      details.push({k,lead,title,signals,example,notice,expectedNote,recall:type(recall),preference:type(preference),action:actionText,rows,files,overflow,sizes});
    }
    log({screen,letters,choices:choices.map(o=>o.id),width,height,totals,leaders,details});
  }
  log({errors});assert.deepEqual(errors,[]);
}finally{await browser.close();await server.close();}
