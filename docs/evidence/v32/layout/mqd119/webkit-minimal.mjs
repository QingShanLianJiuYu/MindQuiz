import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const require = createRequire(join(process.env.QA_BROWSER_DIR, 'package.json'));
const { webkit } = require('playwright');
const http = createServer((_req, res) => {
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>button{width:240px;height:64px;margin:24px}</style><button id="write">Set fixture and open detail</button><script>document.querySelector("button").onclick = () => { localStorage.setItem("draft","fixture");history.pushState({}, "", "/candidate/tests/communication-style"); };</script>');
});
http.listen(0, '127.0.0.1');
await once(http, 'listening');
const origin = 'http://127.0.0.1:' + http.address().port;
const browser = await webkit.launch({executablePath:process.env.MQ_WEBKIT_EXECUTABLE});
try {
  const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 600 } });
  page.setDefaultTimeout(6000);
  const start = origin + '/candidate/';
  const detail = origin + '/candidate/tests/communication-style';
  await page.goto(start);
  await page.getByRole('button').tap();
  await page.waitForURL(detail);
  await page.goBack();
  await page.waitForURL(start);
  await page.goForward();
  await page.waitForURL(detail);
  await page.reload();
  assert.equal(await page.evaluate(() => localStorage.getItem('draft')), 'fixture');
  console.log(JSON.stringify({engine:browser.version(),sameDocumentBackForward:true,browserReload:true,storageRetained:true}));
} finally {
  await browser.close();
  await new Promise(resolve => http.close(resolve));
}
