/**
 * 前端 API 客户端
 * 统一封装 fetch 调用、错误处理、Cookie 携带、基础 URL 自适配。
 *
 * 规则：
 * - 同源部署时（yaoxing.store/fun.yaoxing.store）直接走 /api
 * - 本地开发可通过 <meta name="api-base" content="http://localhost:3001"> 指定
 */

// ===== 基础 URL 推断 =====
function getBaseUrl() {
  // 优先读取 <meta name="api-base">
  const meta = document.querySelector('meta[name="api-base"]');
  if (meta && meta.content) return meta.content.replace(/\/$/, '');
  // 默认同源
  return '';
}

const BASE = getBaseUrl();
let browserAccountId = null;

export function setApiAccountId(accountId) {
  browserAccountId = accountId;
}

/**
 * 统一请求封装
 * @param {string} path 以 /api 开头的路径
 * @param {object} opts fetch 选项
 * @returns {Promise<any>}  解析后的 data 字段；非业务错误会抛 Error
 */
export async function request(path, opts = {}) {
  const url = `${BASE}${path}`;
  const requestAccountId = browserAccountId;
  const headers = {
    'Content-Type': 'application/json',
    ...(opts.headers || {}),
  };
  if (opts.method === 'POST' && /^\/api\/(?:user|points|orders|admin)\//.test(path)) {
    headers['X-MindQuiz-Account'] = requestAccountId === null ? 'guest' : String(requestAccountId);
  }

  let resp;
  try {
    resp = await fetch(url, {
      credentials: 'include',
      ...opts,
      headers,
    });
  } catch (e) {
    const err = new Error('网络错误，请检查连接');
    err.kind = 'network';
    throw err;
  }

  let body = null;
  try {
    body = await resp.json();
  } catch {
    body = null;
  }

  if (!resp.ok) {
    if (resp.status === 409 && body?.code === 'ACCOUNT_CHANGED' && requestAccountId === browserAccountId) {
      window.dispatchEvent(new Event('auth-account-mismatch'));
    }
    const err = new Error((body && body.message) || `HTTP ${resp.status}`);
    err.status = resp.status;
    err.code = body && body.code;
    err.data = body && body.data;
    err.body = body;
    throw err;
  }

  if (body && body.code !== 0 && body.code !== undefined) {
    const err = new Error(body.message || '业务错误');
    err.code = body.code;
    err.data = body.data;
    err.body = body;
    throw err;
  }

  return body ? body.data : null;
}

// ===== 便捷方法 =====
export const get = (path) => request(path, { method: 'GET' });
export const post = (path, body, operationKey) => request(path, {
  method: 'POST',
  body: JSON.stringify(body || {}),
  headers: operationKey ? { 'Idempotency-Key': operationKey } : undefined,
});

export function createOperationKey() {
  return crypto.getRandomValues(new Uint32Array(4)).join('-');
}

// A network failure may arrive after commit. Replay the same keyed request
// only while the original session still owns it.
export async function retryNetwork(operation, stillCurrent) {
  try {
    return await operation();
  } catch (error) {
    if (error.kind !== 'network' || !stillCurrent()) throw error;
    return operation();
  }
}

// ===== 分组 API =====
export const authApi = {
  register: (payload) => post('/api/auth/register', payload),
  login: (payload) => post('/api/auth/login', payload),
  logout: () => post('/api/auth/logout'),
};

export const userApi = {
  me: () => get('/api/user/me'),
  migrate: (payload) => post('/api/user/migrate', payload),
};

export const pointsApi = {
  signin: () => post('/api/points/signin'),
  consume: (testId, options = {}, key) => post('/api/points/consume', { testId, ...options }, key),
  shareReward: (payload, key) => post('/api/points/share-reward', payload, key),
  log: (page = 1, pageSize = 30) => get(`/api/points/log?page=${page}&pageSize=${pageSize}`),
  status: () => get('/api/points/status'),
};

export const ordersApi = {
  tiers: () => get('/api/orders/tiers'),
  create: (payload, key) => post('/api/orders/create', payload, key),
  confirm: (payload) => post('/api/orders/confirm', payload),
  mine: (page = 1, pageSize = 20) => get(`/api/orders/mine?page=${page}&pageSize=${pageSize}`),
  detail: (id) => get(`/api/orders/${encodeURIComponent(id)}`),
};

export const adminApi = {
  stats: () => get('/api/admin/stats'),
  orders: (status = '', page = 1, pageSize = 30) =>
    get(`/api/admin/orders?status=${encodeURIComponent(status)}&page=${page}&pageSize=${pageSize}`),
  approveOrder: (id) => post(`/api/admin/orders/${encodeURIComponent(id)}/approve`),
  rejectOrder: (id, reason) => post(`/api/admin/orders/${encodeURIComponent(id)}/reject`, { reason }),
  users: (keyword = '', page = 1, pageSize = 30) =>
    get(`/api/admin/users?keyword=${encodeURIComponent(keyword)}&page=${page}&pageSize=${pageSize}`),
  adjustPoints: (userId, delta, reason, key) =>
    post(`/api/admin/users/${userId}/adjust-points`, { delta, reason }, key),
  alerts: () => get('/api/admin/alerts'),
  audit: () => get('/api/admin/audit'),
  exportCsvUrl: () => `${window.location.origin}/api/admin/stats/export`,
};
