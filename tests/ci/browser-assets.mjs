const assetHosts = new Set(['cdn.tailwindcss.com', 'cdnjs.cloudflare.com']);
const proxiedAssets = new Map();

export async function routeBrowserAsset(route, origin) {
  const url = new URL(route.request().url());
  if (url.origin === origin) return route.continue();
  if (url.protocol !== 'https:' || !assetHosts.has(url.hostname)) return route.abort();
  if (process.env.NODE_USE_ENV_PROXY !== '1') return route.continue();

  // Node can use the cloud's configured proxy and CA bundle. Limit this
  // fallback to public CDN assets and let Chromium keep all app/API traffic.
  if (!proxiedAssets.has(url.href)) proxiedAssets.set(url.href, fetchAsset(url));
  return route.fulfill(await proxiedAssets.get(url.href));
}

async function fetchAsset(url) {
  let response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
  if (response.status >= 300 && response.status < 400 && response.headers.has('location')) {
    const target = new URL(response.headers.get('location'), url);
    if (target.protocol !== 'https:' || !assetHosts.has(target.hostname)) {
      throw new Error('Browser asset redirected outside the CDN allowlist');
    }
    response = await fetch(target, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  }
  if (!response.ok) throw new Error(`Browser asset ${url.hostname} returned ${response.status}`);
  const headers = {};
  for (const name of ['content-type', 'access-control-allow-origin']) {
    if (response.headers.has(name)) headers[name] = response.headers.get(name);
  }
  return { status: response.status, headers, body: Buffer.from(await response.arrayBuffer()) };
}
