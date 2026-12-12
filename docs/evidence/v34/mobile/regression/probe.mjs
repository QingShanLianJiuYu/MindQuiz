import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const [variant] = process.argv.slice(2)
const {startCandidateArtifact}=await import(pathToFileURL(resolve(variant,'source/scripts/serve-candidate-artifact.mjs')))
const {chromium,webkit}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright')
const engine=process.env.MQ_INTERNAL_WEBKIT==='1'?webkit:chromium
const browser=await engine.launch()
const site=await startCandidateArtifact({root:resolve(variant,'a')})
try {
 for(const [width,height] of JSON.parse(process.argv[3]||'[[320,600],[320,568],[375,667],[390,844]]')) {
 const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(5500)
 await page.goto(site.url+'tests/communication-style/')
 const click=name=>page.locator('[data-action="'+name+'"]').first().tap()
 await click('start-test')
 const gather = point=>page.evaluate(point=>{
  const action=n=>document.querySelector('[data-action="'+n+'"]')
  const geometry=el=>{let r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}
  return {q:geometry(document.querySelector('[data-quiz-heading]')),rows:[...document.querySelectorAll('.mq-option')].map(el=>geometry(el)[3]),next:geometry(action('next-question')),last:geometry([...document.querySelectorAll('.mq-option')].at(-1)),target:point?document.elementFromPoint(...point)?.closest('button')?.dataset?.action:null}
 },point)
 await click('select-option')
 await page.evaluate(()=>{window.tr=[];for(const name of ['pointerdown','pointerup','pointercancel','click'])addEventListener(name,e=>window.tr.push({name,type:e.pointerType,id:e.pointerId,detail:e.detail,trust:e.isTrusted,t:e.timeStamp,x:e.clientX,y:e.clientY,hit:e.target.closest('button')?.dataset.action,option:e.target.closest('button')?.dataset.optionId}),{capture:true})})
 const next=page.locator('[data-action=next-question]')
 await next.scrollIntoViewIfNeeded()
 const before=await gather()
 const box=await next.boundingBox()
 const point=[box.x+box.width/2,box.y+box.height/2]
 await page.touchscreen.tap(...point)
 const after=await gather(point)
 await page.touchscreen.tap(...point)
 const state=await page.evaluate(()=>({events:window.tr,q:document.querySelector('[data-quiz-current]').textContent,answered:document.querySelector('[data-quiz-answered]').textContent,selected:document.querySelectorAll('.mq-option[aria-pressed=true]').length,alert:document.querySelector('#candidate-question-error')?.innerText}))
 console.log(JSON.stringify({variant,engine:engine.name(),width,height,before,after,point,state}))

 await page.close()
 }
} finally {await browser.close(); await site.close()}
