import { once } from 'node:events';
import { readFile, realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const productRoot = fileURLToPath(new URL('../', import.meta.url));
const localhost = '127.0.0.1';
const marker = '<meta name="mindquiz-product-candidate" content="isolated-guest-v1">';
const researchMarker = '<meta name="mindquiz-product-research" content="big-five-v1">';
const researchPage = '/candidate/research/big-five/';
const researchStyles = '/css/product-scale.css';
const careerMarker = '<meta name="mindquiz-product-research" content="career-interests-v1">';
const careerPage = '/candidate/research/career-interests/';
const logicMarker = '<meta name="mindquiz-product-research" content="logic-challenge-v1">';
const logicPage = '/candidate/research/logic-challenge/';
const logicStyles = '/css/product-logic.css';
const memoryMarker = '<meta name="mindquiz-product-research" content="sequence-memory-v1">';
const memoryPage = '/candidate/research/sequence-memory/';
const memoryStyles = '/css/product-memory.css';
const pairPlanMarker = '<meta name="mindquiz-product-research" content="pair-planning-v1">';
const pairPlanPage = '/candidate/research/pair-planning/';
const pairPlanStyles = '/css/product-pair-plan.css';
const decisionChecklistMarker = '<meta name="mindquiz-product-research" content="decision-checklist-v1">';
const decisionChecklistPage = '/candidate/research/decision-checklist/';
const decisionChecklistStyles = '/css/product-decision-checklist.css';
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'none'",
].join('; ');
const publicTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.webp', 'image/webp'],
]);
const candidatePage = /^\/candidate\/(?:tests\/[a-z0-9]+(?:-[a-z0-9]+)*)?$/;
// Only assets used by the browser app. Commerce pages, scripts and QR assets
// remain outside this runner, including all files in the legacy assets root.
const publicFiles = new Set([
  '/favicon.svg',
  '/css/style.css',
  '/css/product-candidate.css',
  '/css/product-brand.css',
  '/assets/p02-r03/brand-favicon.svg',
  '/assets/p02-r02/woodland.webp',
  '/assets/p02-r02/conversation.webp',
  '/assets/p02-r02/everyday.webp',
  '/assets/p02-r02/lion.webp',
  '/assets/p02-r02/fox.webp',
  '/assets/p02-r02/owl.webp',
  '/assets/p02-r03/wolf.webp',
  '/assets/p02-r03/eagle.webp',
  '/assets/p02-r03/bear.webp',
  '/assets/p02-r03/dolphin.webp',
  '/assets/p02-r03/deer.webp',
  '/assets/p02-r03/leopard.webp',
  '/assets/p02-r03/butterfly.webp',
  '/assets/p02-r03/turtle.webp',
  '/assets/p02-r03/snake.webp',
  '/assets/p03-r01/social-recovery.webp',
  '/assets/p03-r01/team-contribution.webp',
  ...[
    'api', 'auth', 'authModal', 'components', 'confetti', 'data', 'history',
    'main', 'payChannel', 'paywall', 'productArt', 'productBrand', 'productContent', 'productHistory',
    'productRoutes', 'productShare', 'productShareActions', 'productSocialContent', 'productStorage', 'productTeamContent', 'productView',
    'quizAttemptLifecycle', 'quizModal', 'share', 'tests', 'userCenter', 'whimsy',
  ].map(module => `/js/${module}.js`),
]);
const researchFiles = new Set([
  '/js/productBigFiveItems.js',
  '/js/productBigFive.js',
  '/assets/p03-r02/big-five.webp',
]);
const sharedScaleFiles = new Set([
  '/js/productScale.js',
  '/js/productScaleView.js',
  researchStyles,
]);
const logicFiles = new Set([
  '/js/productLogic.js',
  '/js/productCorrectness.js',
  '/js/productLogicView.js',
  logicStyles,
]);
const memoryFiles = new Set([
  '/js/productMemory.js',
  '/js/productMemoryContent.js',
  '/js/productMemoryView.js',
  '/js/productMemoryController.js',
  memoryStyles,
]);
const pairPlanFiles = new Set([
  '/js/productPairPlan.js',
  '/js/productPairPlanContent.js',
  '/js/productPairPlanController.js',
  '/js/productPairPlanView.js',
  pairPlanStyles,
]);
const decisionChecklistFiles = new Set([
  '/js/productDecisionChecklist.js',
  '/js/productDecisionChecklistContent.js',
  decisionChecklistStyles,
]);

async function readPublicFile(root, relativePath, encoding) {
  const file = resolve(root, relativePath);
  const resolvedFile = await realpath(file);
  if (resolvedFile !== file) return null;
  return readFile(file, encoding);
}

function candidateDocument(index, featureMarker, featureStyles) {
  const localApiScript = /<!-- API 基础地址[^\n]*-->\s*<script>[\s\S]*?<\/script>/;
  const legacyCdn = /[ \t]*<(?:link|script)\b[^>]*(?:https:\/\/cdnjs\.cloudflare\.com|https:\/\/cdn\.tailwindcss\.com)[^>]*>(?:<\/script>)?\r?\n?/g;
  const paidOriginLinks = /<link\b[^>]*rel="canonical"[^>]*>\s*|<meta\b[^>]*property="og:url"[^>]*>\s*/g;
  const legacyKeywords = /^[ \t]*<meta\s+name\s*=\s*(["'])keywords\1[^>\r\n]*>[ \t]*\r?\n/gim;
  const extraMarker = featureMarker ? `\n  ${featureMarker}` : '';
  const extraStyles = featureStyles ? `  <link rel="stylesheet" href="${featureStyles}">\n` : '';
  return index
    .replace(localApiScript, '')
    .replace(legacyCdn, '')
    .replace(/((?:src|href)=["'])(js\/|css\/)/g, '$1/$2')
    .replace('href="favicon.svg"', 'href="/assets/p02-r03/brand-favicon.svg"')
    .replace(paidOriginLinks, '')
    .replace(legacyKeywords, '')
    .replace('<head>', `<head>\n  ${marker}${extraMarker}\n  <meta name="api-base" content="/">`)
    // Let the document load layout styles before the deferred application opens an intro.
    .replace('</head>', `  <link rel="stylesheet" href="/css/product-candidate.css">\n${extraStyles}</head>`);
}

function reply(response, status, type, body, method) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': type,
    'Content-Security-Policy': contentSecurityPolicy,
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow',
  });
  response.end(method === 'HEAD' ? undefined : body);
}

export async function startProductCandidate({
  port = 0, root = productRoot, enableResearch = false, enableLogic = false, enableMemory = false, enableCareer = false,
  enablePairPlan = false, enableDecisionChecklist = false,
} = {}) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The product candidate runner is only for local development');
  }
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error('Candidate port must be a whole number from 0 to 65535');
  }
  if (typeof enableResearch !== 'boolean') {
    throw new TypeError('Candidate research flag must be boolean');
  }
  if (typeof enableLogic !== 'boolean') {
    throw new TypeError('Candidate logic flag must be boolean');
  }
  if (typeof enableMemory !== 'boolean') {
    throw new TypeError('Candidate memory flag must be boolean');
  }
  if (typeof enableCareer !== 'boolean') {
    throw new TypeError('Candidate career flag must be boolean');
  }
  if (typeof enablePairPlan !== 'boolean') {
    throw new TypeError('Candidate pair plan flag must be boolean');
  }
  if (typeof enableDecisionChecklist !== 'boolean') {
    throw new TypeError('Candidate decision checklist flag must be boolean');
  }
  const featureRoutes = new Map([
    [researchPage, enableResearch && { marker: researchMarker, styles: researchStyles }],
    [logicPage, enableLogic && { marker: logicMarker, styles: logicStyles }],
    [memoryPage, enableMemory && { marker: memoryMarker, styles: memoryStyles }],
    [careerPage, enableCareer && { marker: careerMarker, styles: researchStyles }],
    [pairPlanPage, enablePairPlan && { marker: pairPlanMarker, styles: pairPlanStyles }],
    [decisionChecklistPage, enableDecisionChecklist && { marker: decisionChecklistMarker, styles: decisionChecklistStyles }],
  ]);
  const allowedFiles = new Set([
    ...publicFiles,
    ...(enableResearch ? researchFiles : []),
    ...(enableLogic ? logicFiles : []),
    ...(enableMemory ? memoryFiles : []),
    ...(enableCareer ? ['/js/productCareerInterests.js'] : []),
    ...(enableResearch || enableCareer ? sharedScaleFiles : []),
    ...(enablePairPlan ? pairPlanFiles : []),
    ...(enableDecisionChecklist ? decisionChecklistFiles : []),
  ]);
  const staticRoot = await realpath(root);
  const serve = async (request, response) => {
    const send = (status, type, body) => reply(response, status, type, body, request.method);
    const json = (status, body) => send(status, 'application/json; charset=utf-8', JSON.stringify(body));
    const plain = (status, body) => send(status, 'text/plain; charset=utf-8', body);
    const origin = new URL(`http://${localhost}:${server.address().port}`);
    const expectedHost = origin.host;
    // Reject browser requests addressed to another host even if that host later
    // resolves to loopback. Never interpret forwarded host headers.
    if (request.headers.host !== expectedHost) return plain(403, 'Loopback host required');
    if (!['GET', 'HEAD'].includes(request.method)) return plain(405, 'Candidate is read-only at the HTTP boundary');
    const target = URL.parse(request.url, origin);
    if (!target) return plain(400, 'Invalid URL');
    if (target.host !== expectedHost || target.protocol !== 'http:') return plain(403, 'Loopback URL required');
    const pathname = target.pathname;
    if (pathname === '/') {
      response.writeHead(302, { Location: '/candidate/', 'Cache-Control': 'no-store' });
      return response.end();
    }
    if (pathname === '/api/health') return json(200, { ok: true, mode: 'isolated-guest-fixture' });
    if (pathname === '/api/user/me') return json(200, { code: 0, data: null });
    const feature = featureRoutes.get(pathname);
    if (feature || candidatePage.test(pathname)) {
      const index = await readPublicFile(staticRoot, 'index.html', 'utf8');
      if (index === null) return plain(404, 'Not found');
      return send(200, 'text/html; charset=utf-8', candidateDocument(index, feature?.marker, feature?.styles));
    }
    if (!allowedFiles.has(pathname)) return plain(404, 'Not found');
    const body = await readPublicFile(staticRoot, '.' + pathname);
    if (body === null) return plain(404, 'Not found');
    return send(200, publicTypes.get(extname(pathname)), body);
  };
  const server = createServer((request, response) => {
    serve(request, response).catch(error => {
      const status = error.code === 'ENOENT' ? 404 : 500;
      reply(response, status, 'text/plain; charset=utf-8', status === 404 ? 'Not found' : 'Candidate request failed', request.method);
    });
  });
  server.listen(port, localhost);
  await once(server, 'listening');
  const origin = new URL(`http://${localhost}:${server.address().port}`).origin;
  return {
    origin,
    url: origin + '/candidate/',
    researchUrl: enableResearch ? origin + researchPage : null,
    logicUrl: enableLogic ? origin + logicPage : null,
    memoryUrl: enableMemory ? origin + memoryPage : null,
    careerUrl: enableCareer ? origin + careerPage : null,
    pairPlanUrl: enablePairPlan ? origin + pairPlanPage : null,
    decisionChecklistUrl: enableDecisionChecklist ? origin + decisionChecklistPage : null,
    close: () => new Promise((done, failed) => server.close(error => error ? failed(error) : done())),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const [port = '0', ...flags] = args[0]?.startsWith('--') ? ['0', ...args] : args;
  const supportedFlags = ['--research', '--logic', '--memory', '--career', '--pair-plan', '--decision-checklist'];
  if (!/^\d+$/.test(port) || flags.some(flag => !supportedFlags.includes(flag)) ||
      new Set(flags).size !== flags.length) {
    throw new Error('Usage: node scripts/serve-product-candidate.mjs [port] [--research] [--logic] [--memory] [--career] [--pair-plan] [--decision-checklist]');
  }
  const site = await startProductCandidate({
    port: Number(port), enableResearch: flags.includes('--research'), enableLogic: flags.includes('--logic'),
    enableMemory: flags.includes('--memory'), enableCareer: flags.includes('--career'),
    enablePairPlan: flags.includes('--pair-plan'), enableDecisionChecklist: flags.includes('--decision-checklist'),
  });
  console.log(`MindQuiz candidate · ${site.url} · isolated guest fixture`);
  if (site.researchUrl) console.log(`MindQuiz Big Five research candidate · ${site.researchUrl}`);
  if (site.logicUrl) console.log(`MindQuiz logic challenge research candidate · ${site.logicUrl}`);
  if (site.memoryUrl) console.log(`MindQuiz sequence memory research candidate · ${site.memoryUrl}`);
  if (site.careerUrl) console.log(`MindQuiz career interests research candidate · ${site.careerUrl}`);
  if (site.pairPlanUrl) console.log(`MindQuiz pair planning research candidate · ${site.pairPlanUrl}`);
  if (site.decisionChecklistUrl) console.log(`MindQuiz decision checklist research candidate · ${site.decisionChecklistUrl}`);
  const stop = () => site.close().catch(() => { process.exitCode = 1; });
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}
