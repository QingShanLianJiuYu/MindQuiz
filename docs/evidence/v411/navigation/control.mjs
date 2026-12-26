import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const pw=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const browser=await pw.webkit.launch({executablePath:process.env.MQ_WEBKIT_EXECUTABLE});
for(const type of ['context','singleton','context']){
 const ctx=type==='context'?await browser.newContext({viewport:{width:320,height:568},locale:'zh-CN',reducedMotion:'reduce'}):null;
 const page=await(ctx||browser).newPage();
 let seen=false;
 page.once('close',()=>seen=true);
 const url=page.url();
 await page.close({runBeforeUnload:true});
 await new Promise(done=>setTimeout(done,2200));
 console.log(JSON.stringify({type,url,seen,closed:page.isClosed()}));
 if(ctx)await ctx.close();
}
await browser.close();
