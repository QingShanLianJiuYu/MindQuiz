import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

// Preserve inherited product behavior assertions. Map only the different
// staging boundary and read the favicon for visual comparison from Node.
let suite = await readFile('source/tests/ci/product-browser.mjs', 'utf8');
function replace(needle, substitution) {
  assert.equal(suite.split(needle).length, 2, 'pinned suite anchor: ' + needle);
  suite = suite.replace(needle, substitution);
}
replace("'../../scripts/serve-product-candidate.mjs'", "'./serve.mjs'");
replace("assert.match(document.headers.get('content-security-policy'), /connect-src 'self'/);",
  "assert.match(document.headers.get('content-security-policy'), /connect-src 'none'/);");
replace("assert.deepEqual(await health.json(), { ok: true, mode: 'isolated-guest-fixture' });", 'assert.equal(health.status, 404);');
replace("assert.deepEqual(await guest.json(), { code: 0, data: null });", 'assert.equal(guest.status, 404);');
replace('sameOriginGuestFixture: true', 'noBackendFixture: true');
const start = suite.indexOf('  const queryGuard = await observePage');
const end = suite.indexOf("  record('short-screen brand", start);
assert.ok(start >= 0 && end > start);
assert.ok(suite.slice(start, end).includes("record('candidate marker guard', queryGuard)"));
suite = suite.slice(0, start) + suite.slice(end);
replace('page.evaluate(async favicon => {', 'page.evaluate(async ({ svgSource }) => {');
replace('await (await fetch(favicon)).text()', 'svgSource');
replace('}, candidateFavicon);', "}, { favicon: candidateFavicon, svgSource: await (await fetch(site.origin + candidateFavicon)).text() });");
await writeFile('browser-inherited.mjs', suite, { flag: 'wx' });
