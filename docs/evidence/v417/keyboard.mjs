import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await pw.webkit.launch({executablePath:process.env.MQ_WEBKIT_EXECUTABLE});
try{
 for(const touch of [true,false]) {
 const page=await browser.newPage({hasTouch:touch});
 await page.setContent('<p tabindex="-1">测试文字。</p><button>button</button><textarea readonly>测试文字。</textarea>');
 await page.evaluate(()=>{window.events=[]; window.addEventListener('copy',e=>{e.preventDefault();window.events.push('copy:'+e.target.tagName)},true);});
 for(const focus of ['button','p','textarea']) {
  await page.evaluate(focus=>{const obj=document.querySelector(focus);obj.focus();if(focus==='textarea')obj.select();else getSelection().selectAllChildren(document.querySelector('p'));},focus);
  for(const shortcut of ['Control+c','Meta+c','Control+Insert']){
    await page.keyboard.press(shortcut);
    console.log(touch,focus,shortcut,await page.evaluate(()=>window.events.splice(0)));
  }
 }
 await page.close();
 }
}finally{await browser.close()}
