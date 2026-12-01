import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = new URL('./', import.meta.url);
const variant = process.argv[2] ?? 'before';
assert.ok(['before','labels'].includes(variant));
const adjusted = variant === 'labels';
const publicDirectory = adjusted ? 'public-labels/' : 'public/';
const serverDir = fileURLToPath(new URL('source/server/', here));
const requireApp = createRequire(new URL('source/server/package.json', here));
const requireQa = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'));
const { chromium } = requireQa('playwright');
const root = await mkdtemp(join(tmpdir(),'mindquiz-ops-audit-'));
const staged = JSON.parse(await readFile(new URL('staged.json',here),'utf8')).files;
const publicFiles = new Set(staged);
const localAlias = 'ops-audit.example.test';
const contents = { '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.svg':'image/svg+xml' };
const output = value=>console.log(JSON.stringify(value));
const secret = ()=>randomBytes(32).toString('hex');
const makeAccount = ()=>({email:randomBytes(6).toString('hex')+'@example.test',password:secret()});
const adminCredentials = makeAccount();
let app,prisma,browser;

const http=createServer(async (req,res)=>{
  if(req.url.startsWith('/api/')) return app(req,res);
  const path = new URL(req.url,'http://127.0.0.1').pathname.slice(1);
  if(!publicFiles.has(path)) {res.writeHead(404);return res.end();}
  const body=await readFile(new URL(publicDirectory+path,here));
  res.writeHead(200,{'Content-Type':contents[extname(path)],'Cache-Control':'no-store'});
  return res.end(body);
});
http.listen(0,'127.0.0.1');
await once(http,'listening');
const port=http.address().port;
const headlessOrigin=`http://${localAlias}:${port}`;
const api=`http://127.0.0.1:${port}/api`;

try {
  Object.assign(process.env, {
    TZ:'UTC', NODE_ENV:'test', DATABASE_URL:'file:'+join(root,'ledger.db'),
    CORS_ORIGIN:headlessOrigin, TRUST_PROXY:'', JWT_SECRET:secret(),
    ADMIN_EMAIL:adminCredentials.email, ADMIN_PASSWORD:adminCredentials.password,
    POINTS_REGISTER_BONUS:'100', POINTS_PER_TEST:'20', POINTS_DAILY_SPIKE_THRESHOLD:'1000000',
    DAILY_REGISTER_LIMIT_PER_IP:'10',
  });
  execFileSync(process.execPath,[join(serverDir,'node_modules/prisma/build/index.js'),'migrate','deploy'],
    {cwd:serverDir,env:process.env,stdio:'pipe',timeout:60000});
  execFileSync(process.execPath,[join(serverDir,'db/seed.js')],
    {cwd:root,env:process.env,stdio:'pipe',timeout:30000});
  app=requireApp('./index.js');
  prisma=requireApp('./db/prisma.js');

  async function request(path,{token,body,key}={}) {
    const headers={};
    if(token) headers.Authorization='Bearer '+token;
    if(key) headers['Idempotency-Key']=key;
    if(body!==undefined) headers['Content-Type']='application/json';
    const response=await fetch(api+path,{method:body===undefined?'GET':'POST',headers,
      body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
    return {status:response.status,result:await response.json()};
  }
  function ok(response) {
    assert.equal(response.status,200);
    assert.equal(response.result.code,0);
    return response.result.data;
  }
  const admin=ok(await request('/auth/login',{body:adminCredentials}));
  const a=ok(await request('/auth/register',{body:makeAccount()}));
  const b=ok(await request('/auth/register',{body:makeAccount()}));
  const stats=()=>request('/admin/stats',{token:admin.token}).then(ok);
  const health=await request('/health');
  assert.equal(health.status,200);
  assert.equal(health.result.ok,true);
  assert.equal((await request('/admin/stats')).status,401);
  assert.equal((await request('/admin/stats',{token:a.token})).status,403);

  browser=await chromium.launch({headless:true,executablePath:process.env.MQ_CHROMIUM_EXECUTABLE,args:[
    '--no-sandbox','--no-proxy-server','--host-resolver-rules=MAP '+localAlias+' 127.0.0.1',
  ]});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const uncaught=[];
  page.on('pageerror',error=>uncaught.push(error.message));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin===headlessOrigin) return route.continue();
    if(route.request().resourceType()==='stylesheet') return route.fulfill({contentType:'text/css',body:''});
    if(route.request().resourceType()==='script') return route.fulfill({contentType:'text/javascript',body:''});
    return route.abort();
  });
  await page.goto(headlessOrigin+'/admin.html');
  const form=page.locator('#admin-login-form');
  await form.locator('[name="email"]').fill(adminCredentials.email);
  await form.locator('[name="password"]').fill(adminCredentials.password);
  await form.locator('button[type="submit"]').click();
  const statsPanel=page.locator('#panel-stats');
  const getCards=()=>statsPanel.locator('.stat-card').evaluateAll(cards=>cards.map(card=>({
    label:card.querySelector('.stat-label').textContent.trim(),
    total:card.querySelector('.stat-value').textContent.trim(),
    today:card.querySelector('.stat-sub').textContent.trim(),
  })));
  const awaitValues=async ()=>{
    await statsPanel.locator('.stat-card').first().waitFor();
    const cards=await getCards();
    assert.equal(cards.length,4);
    return cards;
  };
  const initialCards=await awaitValues();
  assert.deepEqual(initialCards.map(row=>row.label),adjusted?
    ['累计用户','累计测试扣积分笔数','累计消耗积分','累计已通过订单金额']:
    ['累计用户','累计测试次数','累计消耗积分','累计充值金额']);
  const timezoneCopy=statsPanel.getByText('今日按服务器本地日期零点起算。',{exact:true});
  assert.equal(await timezoneCopy.count(),adjusted?1:0);
  assert.equal(initialCards[0].total,'3'); // seed admin is included as an account row.
  assert.equal(initialCards[1].total,'0');

  const abstractTest='synthetic-metric-fixture';
  const consume=(user,body,key)=>request('/points/consume',{token:user.token,
    body:{testId:abstractTest,...body},key}).then(ok);
  const first=await consume(a,{maxCharge:0},secret().slice(0,24));
  const firstOther=await consume(b,{maxCharge:0},secret().slice(0,24));
  assert.equal(first.firstFree,true);
  assert.equal(firstOther.firstFree,true);
  await prisma.testCompletion.update({where:{userId_testId:{userId:b.user.id,testId:abstractTest}},data:{unlockedPermanent:true}});
  const permanent=await consume(b,{maxCharge:0},secret().slice(0,24));
  assert.equal(permanent.unlockedPermanent,true);
  const afterFree=await stats();
  assert.equal(afterFree.totalTests,0);
  assert.equal(await prisma.testCompletion.count(),2);
  await page.reload();
  const freeCards=await awaitValues();
  assert.equal(freeCards[1].total,'0');
  const quote=await consume(a,{maxCharge:0},secret().slice(0,24));
  assert.equal(quote.confirmationRequired,true);
  assert.equal((await stats()).totalTests,0);

  const repeatedKey=secret().slice(0,24);
  const sameAttempt=await Promise.all(Array.from({length:2},()=>consume(a,{maxCharge:20,attemptId:repeatedKey})));
  assert.deepEqual(sameAttempt[0],sameAttempt[1]);
  assert.equal(sameAttempt[0].charged,20);
  assert.equal((await stats()).totalTests,1);
  const second=await consume(a,{maxCharge:20,attemptId:secret().slice(0,24)});
  assert.equal(second.charged,20);
  assert.equal((await stats()).totalTests,2);
  assert.equal(await prisma.testCompletion.count(),2);

  const midnight=new Date();
  midnight.setUTCHours(0,0,0,0);
  const yesterday=new Date(midnight.getTime()-60*1000);
  const [previousDay,currentDay]=await Promise.all([yesterday,new Date()].map((createdAt,index)=>
    prisma.order.create({data:{id:secret(),userId:a.user.id,amount:index===0?100:500,
      points:index===0?100:500,status:'pending',createdAt},select:{id:true}})));
  const approve=id=>request('/admin/orders/'+id+'/approve',{token:admin.token,body:{}});
  ok(await approve(previousDay.id));
  const replayApproval=await approve(previousDay.id);
  assert.equal(replayApproval.status,400);
  ok(await approve(currentDay.id));

  const final=await stats();
  assert.deepEqual(final,{totalUsers:3,todayUsers:3,totalTests:2,todayTests:2,totalConsumedPoints:40,
    todayConsumedPoints:40,totalRechargedAmount:600,todayRechargedAmount:500});
  const approvedToday=await prisma.auditLog.findMany({
    where:{action:'recharge_approved',createdAt:{gte:midnight}},select:{target:true},
  });
  const approvedTargets=[...new Set(approvedToday.map(row=>row.target))];
  assert.equal(approvedToday.length,2);
  assert.equal(approvedTargets.length,2);
  const todayByApproval=await prisma.order.aggregate({
    where:{id:{in:approvedTargets},status:'approved'},_sum:{amount:true},
  });
  assert.equal(todayByApproval._sum.amount,600);
  assert.equal(await prisma.pointsLog.count({where:{type:'recharge'}}),2);
  assert.deepEqual(await prisma.$queryRawUnsafe('PRAGMA integrity_check'),[{integrity_check:'ok'}]);
  assert.deepEqual(await prisma.$queryRawUnsafe('PRAGMA foreign_key_check'),[]);
  await page.reload();
  const finalCards=await awaitValues();
  assert.deepEqual(finalCards,[
    {label:'累计用户',total:'3',today:'今日 +3'},
    {label:adjusted?'累计测试扣积分笔数':'累计测试次数',total:'2',today:adjusted?'今日 2 笔':'今日 +2'},
    {label:'累计消耗积分',total:'40',today:'今日 40'},
    {label:adjusted?'累计已通过订单金额':'累计充值金额',total:'¥6',today:adjusted?'今日创建且已通过 ¥5':'今日 ¥5'},
  ]);
  assert.deepEqual(uncaught,[]);
  await statsPanel.screenshot({path:fileURLToPath(new URL('aggregate-only-'+variant+'.png',here))});
  output({kind:'isolated-basis',variant,commit:(await readFile(new URL('commit.txt',here),'utf8')).trim(),
    serverTimezone:'UTC',allExternalBrowserRequestsBlockedOrBlank:true,actualAdminLogin:true,
    noExternalPayment:true,realUsers:false,syntheticDatabaseRemovedOnExit:true});
  output({kind:'count-audit',freeAndPermanentSuccessCalls:3,uniqueEligibleAccountTestRows:2,
    afterFreeCard:freeCards[1],afterQuoteDebitCount:0,keyedDuplicateDebitDelta:1,secondDistinctDebitDelta:1,
    finalDebitRows:2,debitedPoints:40});
  output({kind:'approval-window',approvedTodayAuditRows:approvedToday.length,approvedTodayAmountInCents:todayByApproval._sum.amount,
    onlyCreatedTodayAndAlreadyApprovedInCents:final.todayRechargedAmount,approvedCumulativeCents:final.totalRechargedAmount,
    secondTryWasRejected:true,actualRechargeLedgerRows:2});
  output({kind:'admin-visible',cards:finalCards,serverLocalMidnightNote:adjusted,apiTotals:final,statsFields:Object.keys(final),healthyHttp:200,guestAndRegularDenied:[401,403],
    sqliteIntegrity:true,foreignKeyErrors:0,identifiersInReceipt:false});
} finally {
  if(browser) await browser.close();
  if(prisma) await prisma.$disconnect();
  await new Promise(done=>http.close(done));
  await rm(root,{recursive:true,force:true});
}
