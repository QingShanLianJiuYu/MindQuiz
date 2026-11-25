/**
 * 前端登录态管理
 * - 内存缓存当前用户信息
 * - 发布 auth-state-change 事件，供 UI 统一刷新
 */
import { authApi, userApi } from './api.js';

let currentUser = null;
let inited = false;
let initPromise = null;

const listeners = new Set();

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

/**
 * 首次加载尝试拉取当前用户（静默失败）
 */
export async function initAuth() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      const me = await userApi.me();
      currentUser = me;
    } catch (e) {
      currentUser = null;
    } finally {
      inited = true;
      emit();
    }
    return currentUser;
  })();
  return initPromise;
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

/**
 * 注册
 */
export async function register({ email, password, inviteCode, fingerprint }) {
  const res = await authApi.register({ email, password, inviteCode, fingerprint });
  currentUser = res.user;
  await migrateLocalData().catch(() => {});
  await refreshUser();
  emit();
  return currentUser;
}

/**
 * 登录
 */
export async function login({ email, password }) {
  const res = await authApi.login({ email, password });
  currentUser = res.user;
  await migrateLocalData().catch(() => {});
  await refreshUser();
  emit();
  return currentUser;
}

/**
 * 登出
 */
export async function logout() {
  try {
    await authApi.logout();
  } finally {
    currentUser = null;
    emit();
  }
}

/**
 * 刷新用户信息（例如积分变动后）
 */
export async function refreshUser() {
  try {
    const me = await userApi.me();
    currentUser = me;
    emit();
    return me;
  } catch {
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

/**
 * 合并 localStorage 老数据到服务端（登录/注册成功后调用）
 */
async function migrateLocalData() {
  try {
    const unlocked = safeParseJSON(localStorage.getItem('quiz_unlocked_tests')) || [];
    const historyRaw = safeParseJSON(localStorage.getItem('quiz_history')) || [];
    const completedTests = Array.isArray(historyRaw)
      ? historyRaw
          .filter((h) => h && h.testId)
          .map((h) => ({ testId: h.testId, completedAt: h.timestamp || null }))
      : [];

    if (unlocked.length === 0 && completedTests.length === 0) return;
    await userApi.migrate({ unlockedTests: unlocked, completedTests });
  } catch (e) {
    // 静默，不阻塞登录流程
    console.warn('[auth] 老数据迁移失败:', e.message);
  }
}

function safeParseJSON(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
