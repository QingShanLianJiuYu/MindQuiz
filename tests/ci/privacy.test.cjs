const assert = require('node:assert/strict');
const test = require('node:test');

test('history is scoped to the current browser session', async (t) => {
  const storage = new Map([
    ['quiz_site_history', JSON.stringify([{ testId: 'unattributed' }])],
    ['quiz_history', JSON.stringify([{ testId: 'legacy' }])],
    ['quiz_unlocked_tests', JSON.stringify(['legacy-unlock'])],
  ]);
  const initialStorage = [...storage];
  const browserGlobals = {
    window: new EventTarget(),
    document: { querySelector: () => null },
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
  };
  for (const [name, value] of Object.entries(browserGlobals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous);
      else delete globalThis[name];
    });
  }

  const channel = new EventTarget();
  channel.postMessage = () => {};
  window.BroadcastChannel = function BroadcastChannel() { return channel; };

  const accountA = { id: 1, email: 'a@example.test', points: 100 };
  const accountB = { id: 2, email: 'b@example.test', points: 80 };
  const accounts = new Map([[accountA.email, accountA], [accountB.email, accountB]]);
  let cookieUser = null;
  let pendingProfile = null;
  let logoutFails = false;
  const requestPaths = [];
  const response = (data, status = 200) => Response.json({ code: status === 200 ? 0 : status, data }, { status });

  t.mock.method(globalThis, 'fetch', async (path, options) => {
    requestPaths.push(path);
    switch (path) {
      case '/api/user/me': {
        if (pendingProfile) {
          const pending = pendingProfile;
          pendingProfile = null;
          return pending.promise;
        }
        return cookieUser ? response(cookieUser) : response(null, 401);
      }
      case '/api/auth/login':
      case '/api/auth/register':
        cookieUser = accounts.get(JSON.parse(options.body).email);
        return response({ user: cookieUser });
      case '/api/auth/logout':
        if (logoutFails) return response(null, 503);
        cookieUser = null;
        return response(null);
      default:
        assert.fail(`Unexpected request ${path}`);
    }
  });

  const auth = await import('../../js/auth.js');
  const history = await import('../../js/history.js');
  const ids = () => history.getTestHistory().map((item) => item.testId);
  const save = (testId) => history.saveTestResult(testId, 'result', '◇', '测试结果');

  await t.test('preserves old entries and separates guest, A and B without importing', async () => {
    assert.deepEqual(ids(), []);
    await auth.initAuth();
    save('guest-result');
    assert.deepEqual(ids(), ['guest-result']);

    await auth.login({ email: accountA.email });
    assert.deepEqual(ids(), []);
    save('a-result');
    await auth.logout();
    assert.deepEqual(ids(), ['guest-result']);

    await auth.register({ email: accountB.email });
    assert.deepEqual(ids(), []);
    save('b-result');
    history.clearHistory();
    assert.deepEqual(ids(), []);

    await auth.login({ email: accountA.email });
    assert.deepEqual(ids(), ['a-result']);
    assert.equal(requestPaths.includes('/api/user/migrate'), false);
    for (const [key, value] of initialStorage) assert.equal(storage.get(key), value);
  });

  await t.test('keeps the confirmed session on failed logout and ignores a late account response', async () => {
    logoutFails = true;
    await assert.rejects(auth.logout(), { status: 503 });
    assert.equal(auth.getCurrentUser()?.id, accountA.id);
    assert.deepEqual(ids(), ['a-result']);

    logoutFails = false;
    const lateA = Promise.withResolvers();
    pendingProfile = lateA;
    const refresh = auth.refreshUser();
    await auth.logout();
    lateA.resolve(response(accountA));
    assert.equal(await refresh, null);
    assert.equal(auth.getCurrentUser(), null);
    assert.deepEqual(ids(), ['guest-result']);
  });

  await t.test('hides the previous account during another tab’s session change', async () => {
    await auth.login({ email: accountA.email });
    cookieUser = accountB;
    const nextProfile = Promise.withResolvers();
    pendingProfile = nextProfile;
    channel.dispatchEvent(new MessageEvent('message', { data: 'session-changed' }));
    assert.equal(auth.getCurrentUser(), null);
    assert.deepEqual(ids(), []);

    nextProfile.resolve(response(accountB));
    await auth.initAuth();
    assert.equal(auth.getCurrentUser()?.id, accountB.id);
    assert.deepEqual(ids(), []);
  });
});
