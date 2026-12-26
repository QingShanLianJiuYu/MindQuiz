// Local Playwright 1.56 forces all tabs to stay focused. Request Chromium's normal tab behavior instead.
// This change is limited to the Playwright client process. No page, events or storage data are modified.
import { createRequire } from 'node:module';
import { resolve,dirname,join } from 'node:path';
const req=createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'));
const lib=dirname(req.resolve('playwright-core/package.json'));
const {CRSession}=req(join(lib,'lib/server/chromium/crConnection.js'));
const send=CRSession.prototype.send;
CRSession.prototype.send=function(method,params){
  if(method==='Emulation.setFocusEmulationEnabled')return send.call(this,method,{enabled:false});
  return send.call(this,method,params);
};
