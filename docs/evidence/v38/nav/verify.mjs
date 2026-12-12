import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const [base, engine, out]=process.argv.slice(2);
const {startCandidateArtifact}=await import(resolve(base,'source/scripts/serve-candidate-artifact.mjs'));
const require=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const site=await startCandidateArtifact({root:resolve(base,'a')});
const browser=await require('playwright')[engine].launch();
const print=value=>console.log(JSON.stringify(value));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const viewport={width:320,height:568};
const id='spirit-animal';
const letters='AAAAAAAACB';
await mkdir(out,{recursive:true});
try {
  print({engine,version:browser.version(),manifest:sha(await readFile(resolve(base,'a/artifact-manifest.json'))),viewport,id,letters});
  for (const percent of [100,200]) {
    const page=await browser.newPage({viewport,reducedMotion:'reduce',locale:'zh-CN',acceptDownloads:true});
    page.setDefaultTimeout(8000);
    const errors=[],failures=[];
    const verify=(condition,text)=>{if(!condition)failures.push(text);};
    const scope=text=>/将加入全部\s*3\s*个并列角色/u.test(text)&&['猫头鹰','海豚','狮子'].every(role=>text.includes(role));
    const privateText=text=>/猫头鹰|海豚|狮子|并列|(?:3|三)\s*(?:种|位|个|名|项|张)\s*(?:故事)?角色/u.test(text);
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',route=>{
      const r=route.request();
      if(r.method()==='GET'&&new URL(r.url()).origin===site.origin)return route.continue();
      errors.push('external or write');return route.abort();
    });
    const action=name=>page.locator('#modal-content [data-action="'+name+'"]').first();
    const press=name=>action(name).press('Enter');
    const modal=page.locator('#modal-content');
    const shot=name=>page.screenshot({path:resolve(out,percent+'-'+name+'.png')});
    await page.goto(site.origin+'/candidate/tests/'+id);
    await page.evaluate(percent=>document.documentElement.style.fontSize=percent+'%',percent);
    // Exercise the default renderer against a detached DOM only. Main flow below uses the real report.
    const accessed=await page.evaluate(async id=>{
      const {renderCandidateShare}=await import('/js/productView.js');
      const {getCandidateTest}=await import('/js/productContent.js');
      const reads=[];
      const guard=new Proxy({},{
        get(_,key){reads.push(String(key));return undefined;},
        has(_,key){reads.push(String(key));return false;},
        ownKeys(){reads.push('*');return [];},
      });
      renderCandidateShare(getCandidateTest(id),guard,document.createElement('div'),{includeResult:false});
      return reads;
    },id);
    print({percent,event:'defaultRenderer',accessed});
    verify(accessed.length===0,'default render read report properties');
    await press('start-test');
    for(const letter of letters){
      await page.locator('[data-option-id$="-'+letter+'"]').press('Enter');
      await press('next-question');
    }
    const results=modal.locator('[data-result-key]');
    await results.first().waitFor();
    const winners=await results.evaluateAll(r=>r.map(n=>n.dataset.resultKey));
    assert.deepEqual(winners,['owl','dolphin','lion']);
    const jump=modal.locator('[data-action="candidate-report-jump"][data-winner-key="dolphin"]');
    await jump.press('Enter');
    const inspected=await modal.evaluate(m=>document.activeElement.innerText.slice(0,30));
    assert.equal(inspected,'海豚');
    print({percent,inspected});
    const button=action('candidate-share');
    print({percent,winners,entry:await button.ariaSnapshot()});
    await button.press('Enter');
    const toggle=action('candidate-share-toggle');
    const download=action('candidate-download');
    async function read(name,variant) {
      const canvas=modal.locator('canvas[data-card-variant='+variant+']');
      await canvas.waitFor();
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const png=Buffer.from(await canvas.evaluate(c=>c.toDataURL().split(',')[1]),'base64');
      if(engine==='chromium'){
        const client=await page.context().newCDPSession(page);
        const {nodes}=await client.send('Accessibility.getFullAXTree');
        const controls=nodes.filter(n=>['checkbox','button'].includes(n.role.value)&&/角色|邀请卡|加入/.test(n.name?.value))
            .map(n=>({role:n.role.value,name:n.name.value,description:n.description?.value??null,focused:n.properties.some(p=>p.name==='focused'&&p.value.value)}));
        print({percent,name,controls});
        verify(controls.length===2 && controls.every(c=>variant==='tie' ? scope(c.description??'') :
          !privateText(c.name+' '+(c.description??''))),name+': Chromium AX fields');
        await client.detach();
      }
      const fields=await modal.evaluate(m=>{
        const rect=s=>{const n=m.querySelector(s);if(!n)return null;
          const b=n.getBoundingClientRect();return {text:n.innerText,top:b.top,bottom:b.bottom};};
        const canvas=m.querySelector('canvas');
        return {cssWidth:canvas.getBoundingClientRect().width,pixelWidth:canvas.width,roles:rect('figcaption strong + p'),lead:rect('.mq-lead'),toggle:rect('.mq-share-select'),download:rect('[data-action=candidate-download]'),preview:rect('canvas'),caption:rect('figcaption'),focus:document.activeElement.dataset.action||document.activeElement.textContent};
      });
      const aria=await modal.ariaSnapshot();
      const state=await modal.evaluate(m=>{
        const check=m.querySelector('[data-action=candidate-share-toggle]');
        const button=m.querySelector('[data-action=candidate-download]');
        const refs=target=>(target.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean).map(id=>{
          const nodes=document.querySelectorAll('#'+CSS.escape(id));
          if(nodes.length!==1)return {id,unique:false};
          const n=nodes[0],b=n.getBoundingClientRect();
          const style=getComputedStyle(n);
          return {id,unique:true,text:n.innerText,top:b.top,bottom:b.bottom,rendered:b.width>0&&b.height>0&&style.visibility==='visible'&&style.opacity!=='0',
            before:!!(n.compareDocumentPosition(button)&Node.DOCUMENT_POSITION_FOLLOWING)&&b.bottom<=button.getBoundingClientRect().top+1};
        });
        return {checked:check.checked,checkbox:refs(check),download:refs(button),content:m.innerText,overflow:m.scrollWidth-m.clientWidth};
      });
      print({percent,name,variant,fields,state,aria,sha:sha(png)});
      verify(state.overflow<=1,name+': horizontal overflow');
      verify(state.checked===(variant==='tie'),name+': opt-in state');
      for(const item of ['checkbox','download']){
        const refs=state[item];
        verify(refs.every(r=>r.unique),name+': '+item+' descriptions must resolve');
        if(variant==='tie'){
          verify(scope(refs.filter(r=>r.rendered&&r.before).map(r=>r.text).join(' ')),
            name+': '+item+' must describe all 3 names and count before download');
        } else verify(!privateText(JSON.stringify(refs)),name+': '+item+' leaked an opt-in description');
      }
      if(variant==='invite')verify(!privateText(aria+' '+state.content),name+': result details before opt-in');
      else verify(scope(state.content)&&['猫头鹰','海豚','狮子'].every(n=>fields.caption.text.includes(n)),
        name+': incomplete visible scope or caption');
      await shot(name);
      return png;
    }
    async function actual(name,expected){
      const pending=page.waitForEvent('download');
      await page.keyboard.press('Enter');
      const d=await pending;
      assert.equal(d.suggestedFilename(),name==='tie-export'?'心测-角色卡-灵魂动物.png':'心测-邀请卡-灵魂动物.png');
      const png=await readFile(await d.path());
      assert.ok(png.equals(expected));
      if(percent===100)await writeFile(resolve(out,name+'.png'),png);
      print({percent,name,filename:d.suggestedFilename(),sha:sha(png)});
      await modal.locator('[data-candidate-download-feedback]').filter({hasText:'已交给浏览器下载'}).waitFor();
    }
    const original=await read('default','invite');
    await page.keyboard.press('Tab');
    assert.ok(await toggle.evaluate(t=>t===document.activeElement));
    await page.keyboard.press('Space');
    await modal.locator('canvas[data-card-variant=tie]').waitFor();
    await page.keyboard.press('Tab');
    assert.ok(await download.evaluate(t=>t===document.activeElement));
    const tie=await read('tie','tie');
    await page.keyboard.press('Shift+Tab');
    assert.ok(await toggle.evaluate(t=>t===document.activeElement));
    await page.keyboard.press('Space');
    const withdrawn=await read('withdrawn','invite');
    assert.ok(original.equals(withdrawn));
    assert.ok(await toggle.evaluate(t=>t===document.activeElement));
    await page.keyboard.press('Space');
    await modal.locator('canvas[data-card-variant=tie]').waitFor();
    await page.keyboard.press('Tab');
    assert.ok(await download.evaluate(t=>t===document.activeElement));
    const repeat=await read('rechecked','tie');
    assert.ok(tie.equals(repeat));
    await actual('tie-export',tie);
    await press('candidate-share-back');
    await button.waitFor();
    assert.ok(await button.evaluate(t=>t===document.activeElement));
    await button.press('Enter');
    const restored=await read('reopened','invite');
    assert.ok(original.equals(restored));
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    assert.ok(await download.evaluate(t=>t===document.activeElement));
    await actual('reopen-export',restored);
    assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
    assert.deepEqual(errors,[]);
    print({event:'summary',engine,percent,errors,failures});
    if(failures.length)process.exitCode=1;
    await page.close();
  }
} finally {await browser.close();await site.close();}
