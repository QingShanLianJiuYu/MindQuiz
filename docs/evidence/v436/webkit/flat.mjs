import {createServer} from 'node:http';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const {webkit,chromium}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const server=createServer((req,res)=>{
  res.setHeader('content-type','text/html');
  res.end(`<!doctype html><button id="open">Open</button><button id="preview">Preview</button><button id="back">Back</button><script>
  const push=()=>history.pushState({distance:1},'','/detail');
  document.getElementById('open').onclick=push;
  document.getElementById('preview').onclick=()=>window.pending=true;
  document.getElementById('back').onclick=()=>history.back();
  window.pops=0; onpopstate=()=>{
    if(window.pending&&location.pathname==='/'){
      window.pending=false;
      push();
    }
    ++window.pops;
  };
  </script>`);
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
try {
 for(const engine of [webkit,chromium]){
 const b=await engine.launch({executablePath:engine===webkit?process.env.MQ_WEBKIT_EXECUTABLE:process.env.MQ_CHROMIUM_EXECUTABLE});
 try{
 for(const mode of ['one','two','back','exit','twice-exit']){
  const p=await b.newPage();p.setDefaultTimeout(5000);
  let crash=false,stage='setup';p.on('crash',()=>crash=true);
  try {
   await p.goto('http://127.0.0.1:'+server.address().port+'/');
   const click=id=>p.locator('#'+id).click();
   let pops=0;
   const back=async()=>{if(mode==='back')await p.goBack();else await click('back');await p.waitForFunction(n=>window.pops===n,++pops);};
   await click('open');
   if(mode==='two'||mode==='twice-exit'){await back();await click('open');}
   const count=mode==='one'?1:2;
   for(let i=0;i<count;++i){await click('preview');await back();}
   if(mode.endsWith('exit'))await back();
   stage='reload';
   await p.reload();
   console.log(JSON.stringify({mode,crash,pops,engine:b.version(),path:new URL(p.url()).pathname,navigation:await p.evaluate(()=>performance.getEntriesByType('navigation')[0].type)}));
  }catch(e){console.log(JSON.stringify({mode,stage,crash,error:e.message.split('\n')[0]}));}
  finally{await p.close().catch(()=>{});}
 }
 }finally{await b.close();}
 }
}finally{server.close();}
