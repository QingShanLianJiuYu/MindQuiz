import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {startCandidateArtifact}=await import(pathToFileURL(resolve('scripts/serve-candidate-artifact.mjs')));
const site=await startCandidateArtifact({root:resolve(process.argv[2])});
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await pw.webkit.launch({executablePath:process.env.MQ_WEBKIT_EXECUTABLE});
try {
  const page=await browser.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  for(const wait of [0,0,0,120,360,0]){
    await page.goto(site.url+'tests/spirit-animal/');
    const start=page.locator('[data-action=start-test]');
    await start.scrollIntoViewIfNeeded();
    const box=await start.boundingBox();
    const point=[Math.floor(box.x+box.width/2),Math.floor(box.y+box.height/2)];
    await page.evaluate(()=>{
      window.presses=[];
      for(const type of ['click','pointerdown'])document.addEventListener(type,e=>window.presses.push([type,e.timeStamp,e.clientX,e.clientY,e.target.closest('[data-action]')?.dataset.action,e.isTrusted]),true);
    });
    await page.touchscreen.tap(...point);
    const underFinger=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('[data-option-index]')?.dataset.optionIndex,point);
    if(wait)await new Promise(r=>setTimeout(r,wait));
    await page.touchscreen.tap(...point);
    const events=await page.evaluate(()=>window.presses);
    const gap=type=>{const [a,b]=events.filter(e=>e[0]===type);return Math.round(b[1]-a[1])};
    console.log(JSON.stringify({wait,underFinger,downGap:gap('pointerdown'),clickGap:gap('click'),answered:await page.locator('[data-quiz-answered]').innerText(),events}));
  }
} finally{await browser.close();await site.close()}
