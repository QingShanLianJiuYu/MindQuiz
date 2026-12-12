import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [variant,folder] = process.argv.slice(2)
const {startCandidateArtifact}=await import(pathToFileURL(resolve(variant,'source/scripts/serve-candidate-artifact.mjs')))
const {chromium,webkit}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright')
const engine=process.env.MQ_INTERNAL_WEBKIT==='1'?webkit:chromium
const browser=await engine.launch()
const site=await startCandidateArtifact({root:resolve(variant,'a')})
try {
for(const [width,height,letters,save] of [[320,568,'CDBADBBCAC',false],[320,568,'CDBADBBCAC',true]]) {
 const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,locale:'zh-CN'})
 page.setDefaultTimeout(5000)
 const action=n=>page.locator('[data-action="'+n+'"]')
 const entries=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mindquiz.p02-r01.draft.spirit-animal')))
 const choices=Object.fromEntries([...letters].map((letter,i)=>{const q='A-'+String(i+1).padStart(2,'0');return [q,q+'-'+letter]}))
 const state=async()=>page.evaluate(()=>({q:Number(document.querySelector('[data-quiz-current]')?.textContent),selected:document.querySelector('.mq-option[aria-pressed=true]')?.dataset.optionId,draft:document.querySelector('[data-action=candidate-draft]')?.checked,keys:Object.keys(localStorage),stored:Object.keys(JSON.parse(localStorage.getItem('mindquiz.p02-r01.draft.spirit-animal'))?.choices??{}).length}))
 await page.goto(site.url+'tests/spirit-animal')
 await action('start-test').tap()
 for(const [i,c] of [...letters].entries()){
  const opt=page.locator('[data-option-index="'+ 'ABCD'.indexOf(c)+'"]')
  await opt.tap()
  assert.equal(await opt.getAttribute('aria-pressed'),'true')
  if(i===0&&save)await action('candidate-draft').tap()
  if(i<letters.length-1)await action('next-question').tap()
 }
 const back=await action('go-back').boundingBox()
 const point=[back.x+back.width/2,back.y+back.height/2]
 const shot=name=>page.screenshot({path:resolve(folder,[engine.name(),width,letters.length,save,name].join('-')+'.png')})
 await page.waitForTimeout(400)
 const before=await state()
 const previousEntries=await entries()
 await shot('before')
 await page.touchscreen.tap(...point)
 const first=await state()
 await page.touchscreen.tap(...point)
 await page.waitForTimeout(420)
 const second=await state()
 const finalEntries=await entries()
 await shot('after')
 await page.reload()
 await page.locator('.mq-intro-main').waitFor()
 const resume=await action('resume-test').isVisible()
 let readback=null
 if(resume) {
   await action('resume-test').tap()
   readback=await state()
 }
 const resumedEntries=await entries()
 console.log(JSON.stringify({engine:engine.name(),width,height,letters,save,point,before,first,second,resume,readback,previousEntries,finalEntries,resumedEntries}))
 assert.equal(first.q,9)
 assert.equal(second.q,9)
 assert.equal(resume,save)
 assert.equal(second.draft,save)
 assert.equal(first.selected,'A-09-A')
 assert.equal(second.selected,'A-09-A')
 if(save) {
   assert.equal(readback.q,9)
   assert.equal(readback.selected,'A-09-A')
   assert.deepEqual(previousEntries.choices,choices)
   for(const saved of [finalEntries,resumedEntries]) {
     assert.deepEqual(saved.choices,choices)
     assert.equal(saved.questionId,'A-09')
   }
 } else {
   assert.deepEqual([previousEntries,finalEntries,resumedEntries],[null,null,null])
 }
 await page.close()
}
}finally{await browser.close();await site.close()}
