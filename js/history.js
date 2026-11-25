/**
 * 测试历史记录模块 - 使用 localStorage 存储和管理测试记录
 */

const STORAGE_KEY = 'quiz_site_history';

/**
 * 保存测试结果到历史记录
 * @param {string} testId - 测试ID
 * @param {string} resultKey - 结果key
 * @param {string} resultEmoji - 结果emoji
 * @param {string} resultName - 结果名称
 */
export function saveTestResult(testId, resultKey, resultEmoji, resultName) {
  const history = getTestHistory();

  // 查找是否已有该测试的记录
  const existingIndex = history.findIndex(h => h.testId === testId);
  const record = {
    testId,
    resultKey,
    resultEmoji,
    resultName,
    completedAt: new Date().toISOString()
  };

  if (existingIndex >= 0) {
    // 更新已有记录
    history[existingIndex] = record;
  } else {
    // 添加新记录
    history.unshift(record);
  }

  // 最多保存50条记录
  const trimmed = history.slice(0, 50);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch (e) {
    console.warn('无法保存测试历史记录:', e);
  }
}

/**
 * 获取所有测试历史记录
 * @returns {Array} 历史记录数组
 */
export function getTestHistory() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.warn('无法读取测试历史记录:', e);
    return [];
  }
}

/**
 * 检查某个测试是否已完成
 * @param {string} testId - 测试ID
 * @returns {Object|null} 如果已完成返回记录对象，否则返回null
 */
export function getCompletedTest(testId) {
  const history = getTestHistory();
  return history.find(h => h.testId === testId) || null;
}

/**
 * 检查是否有任何历史记录
 * @returns {boolean}
 */
export function hasHistory() {
  return getTestHistory().length > 0;
}

/**
 * 清除所有历史记录
 */
export function clearHistory() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.warn('无法清除测试历史记录:', e);
  }
}

/**
 * 格式化时间显示
 * @param {string} isoString - ISO时间字符串
 * @returns {string} 格式化后的时间
 */
export function formatTime(isoString) {
  const date = new Date(isoString);
  const now = new Date();
  const diff = now - date;

  // 1分钟内
  if (diff < 60000) return '刚刚';
  // 1小时内
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前';
  // 24小时内
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前';
  // 7天内
  if (diff < 604800000) return Math.floor(diff / 86400000) + '天前';

  // 超过7天显示日期
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${month}-${day}`;
}
