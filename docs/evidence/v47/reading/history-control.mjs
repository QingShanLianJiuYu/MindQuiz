import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const {webkit}=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright');
const server=createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><html><p>test</p></html>')});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
let browser;
try{
 browser=await webkit.launch({executablePath:process.env.MQ_WEBKIT_EXECUTABLE});
 for(const historyDepth of [1,2]){
   const p=await browser.newPage({viewport:{width:320,height:568},locale:'zh-CN'});
   await p.goto('http://127.0.0.1:'+server.address().port+'/');
   for(let i=1;i<=historyDepth;i++)await p.evaluate(x=>history.pushState({next:x},'', '/'+x),i);
   if (historyDepth===2)await p.goBack();
   let crashed=false;
   p.on('crash',()=>crashed=true);
   await p.reload().catch(()=>{});
   console.log(JSON.stringify({html:'static',engine:'webkit',version:browser.version(),historyDepth,crashed}));
   await p.close();
 }
}finally{await browser?.close();server.close()}
