/**
 * 前端登录态管理
 * - 内存缓存当前用户信息
 * - 发布 auth-state-change 事件，供 UI 统一刷新
 */
import { authApi, setApiAccountId, userApi } from './api.js';

let currentUser = null;
let inited = false;
let initPromise = null;
let authRevision = 0;
let sessionChangePending = false;
let externalChangePending = false;

const listeners = new Set();
const sessionChannel = typeof window.BroadcastChannel === 'function'
  ? new window.BroadcastChannel('mindquiz-session')
  : null;
const sessionSignalKey = 'quiz_site_session_signal';

function emit() {
  const snapshot = currentUser ? { ...currentUser } : null;
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch (e) {
      console.error('[auth listener]', e);
    }
  });
  // DOM 事件广播
  window.dispatchEvent(new CustomEvent('auth-state-change', { detail: snapshot }));
}

function applySession(user, { ready = true, replace = false } = {}) {
  if (replace || currentUser?.id !== user?.id) authRevision++;
  currentUser = user;
  setApiAccountId(user?.id ?? null);
  inited = ready;
  emit();
}

function resyncSession() {
  if (sessionChangePending) {
    externalChangePending = true;
    return;
  }
  // Loading the module for a research page does not start an account session.
  if (!initPromise && !inited) return;

  // The browser cookie is shared between tabs. Hide the old account while the
  // server confirms the current one, and ignore responses from before this change.
  applySession(null, { ready: false, replace: true });
  initPromise = refreshUser();
}

sessionChannel?.addEventListener('message', (event) => {
  if (event.data === 'session-changed') resyncSession();
});
if (!sessionChannel) {
  window.addEventListener('storage', (event) => {
    if (event.key === sessionSignalKey && event.newValue) resyncSession();
  });
}
window.addEventListener('auth-account-mismatch', resyncSession);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) resyncSession();
});

function announceSessionChange() {
  if (sessionChannel) {
    sessionChannel.postMessage('session-changed');
    return;
  }
  try {
    // Only trigger the storage event. No account data is shared.
    localStorage.setItem(sessionSignalKey, `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  } catch {}
}

/**
 * 首次加载尝试拉取当前用户（静默失败）
 */
export async function initAuth() {
  if (inited) return getCurrentUser();
  initPromise ??= refreshUser();
  return initPromise;
}

export function isAuthReady() {
  return inited;
}

export function getAuthRevision() {
  return authRevision;
}

export function getCurrentUser() {
  return currentUser ? { ...currentUser } : null;
}

export function isLoggedIn() {
  return !!currentUser;
}

export function onAuthChange(cb) {
  listeners.add(cb);
  // 立即触发一次
  if (inited) cb(currentUser ? { ...currentUser } : null);
  return () => listeners.delete(cb);
}

async function changeSession(request) {
  if (sessionChangePending) throw new Error('账户操作正在进行，请稍候');
  sessionChangePending = true;

  try {
    const data = await request();
    applySession(data?.user ?? null, { replace: true });
    announceSessionChange();
    if (data?.user) await refreshUser();
    return getCurrentUser();
  } finally {
    sessionChangePending = false;
    if (externalChangePending) {
      externalChangePending = false;
      resyncSession();
    }
  }
}

/**
 * 注册
 */
export async function register({ email, password, inviteCode, fingerprint }) {
  return changeSession(() => authApi.register({ email, password, inviteCode, fingerprint }));
}

/**
 * 登录
 */
export async function login({ email, password }) {
  return changeSession(() => authApi.login({ email, password }));
}

/**
 * 登出
 */
export async function logout() {
  await changeSession(() => authApi.logout());
}

/**
 * 刷新用户信息（例如积分变动后）
 */
export async function refreshUser() {
  const revision = authRevision;
  try {
    const me = await userApi.me();
    if (revision !== authRevision) return null;
    applySession(me);
    return getCurrentUser();
  } catch (error) {
    if (revision === authRevision && (!inited || error.status === 401)) applySession(null);
    return null;
  }
}

/**
 * 本地缓存更新积分（避免每次都刷接口，扣/加分后前端先乐观更新）
 */
export function setLocalPoints(points) {
  if (!currentUser) return;
  currentUser.points = points;
  emit();
}
