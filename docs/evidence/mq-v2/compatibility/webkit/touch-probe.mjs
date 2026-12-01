import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const requireBrowser = createRequire(resolve(process.env.QA_BROWSER_DIR || '/workspace/scratch/mindquiz-dev/tools', 'package.json'));
const { webkit } = requireBrowser('playwright');
const browser = await webkit.launch({headless:true, executablePath:webkit.executablePath()});
try {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await page.goto('data:text/html,<meta name="viewport" content="width=device-width"><button>tap control</button>');
  await page.evaluate(() => {
    window.events = [];
    for(const kind of ['pointerdown','touchstart','mousedown','mouseup','touchend','click']) {
      addEventListener(kind, event => window.events.push({kind, trusted:event.isTrusted, pointerType:event.pointerType}));
    }
  });
  await page.getByRole('button').tap();
  console.log(JSON.stringify(await page.evaluate(() => ({ maxTouchPoints: navigator.maxTouchPoints, events }))));
} finally { await browser.close(); }
