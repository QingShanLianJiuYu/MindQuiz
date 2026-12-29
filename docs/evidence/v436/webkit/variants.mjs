import {createServer} from 'node:http';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const {webkit}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const server=createServer((req,res)=>{
  res.setHeader('content-type','text/html');
  res.end(`<!doctype html><button id="open">Open</button><button id="preview">Preview</button><button id="back">Back</button><script>
  const push=(distance)=>{
   if(distance===2&&window.mode==='implicit')return history.pushState({distance},'');
   if(distance===2&&window.mode==='null')return history.pushState(null,'','/detail');
   if(distance===2&&window.mode==='empty')return history.pushState({distance},'','');
   if(distance===2&&window.mode==='fragment')return history.pushState({distance},'','#');
   if(distance===2&&window.mode==='root-step')return history.pushState({distance},'','/other');
   history.pushState({path:'/detail',distance},'','/detail');
  };
  document.getElementById('open').onclick=()=>push(1);
  document.getElementById('preview').onclick=()=>push(2);
  document.getElementById('back').onclick=()=>history.back();
  window.pops=0; onpopstate=()=>++window.pops;
  </script>`);
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const b=await webkit.launch({executablePath:process.env.MQ_WEBKIT_EXECUTABLE});
try {
 for(const mode of ['simple','implicit','replace','replace-pre','replace-both','null','empty','fragment','root-step','push-back']){
  const p=await b.newPage();p.setDefaultTimeout(5000);
  let crash=false;
  p.on('crash',()=>crash=true);
  let stage='setup';
  try{
   await p.goto('http://127.0.0.1:'+server.address().port+(mode==='direct'?'/detail':'/'));
   const click=id=>p.locator('#'+id).click();
   let pops=0;
   const back=async()=>{await click('back');await p.waitForFunction(n=>window.pops===n,++pops);};
   await p.evaluate(m=>window.mode=m,mode);
   await click('open');
   if(mode!=='simple'){await back();await click('open');}
   if(mode==='replace-pre'||mode==='replace-both')await p.evaluate(()=>history.replaceState(history.state,'',location.href));
   const count=mode==='one'?1:mode==='no-preview'?0:2;
   for(let i=0;i<count;++i){await click('preview');await back();}
   if(mode==='replace'||mode==='replace-both')await p.evaluate(()=>history.replaceState(history.state,'',location.href));
   if(mode==='push-back')await p.evaluate(()=>history.pushState(history.state,'',location.href));
   stage='reload';
   if(mode==='dom-reload')await Promise.all([p.waitForEvent('load'),p.evaluate(()=>location.reload())]);
   else if(mode==='assign')await p.goto(p.url());
   else await p.reload();
   console.log(JSON.stringify({mode,crash,pops,engine:b.version(),navigation:await p.evaluate(()=>performance.getEntriesByType('navigation')[0].type)}));
  }catch(e){ console.log(JSON.stringify({mode,stage,crash,error:e.message.split('\n')[0]})); }
  finally{await p.close().catch(()=>{});}
 }
}finally{await b.close();server.close();}
