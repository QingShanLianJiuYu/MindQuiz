/**
 * 组件渲染模块 - 负责所有UI组件的HTML生成和渲染
 */

import { categoryConfig } from './data.js';
import { getCompletedTest, formatTime } from './history.js';
import { getEncouragement } from './whimsy.js';
import { isLoggedIn, getCurrentUser } from './auth.js';
import { isTestUnlocked } from './paywall.js';

// 单次测试消耗积分（与后端保持一致）
const POINTS_PER_TEST = 20;

/**
 * 根据用户状态生成卡片标签 HTML
 * - 已解锁（v1 付费用户或服务端迁移） -> 紫色已解锁
 * - 未做过 + 已登录 -> 绿色首次免费
 * - 未做过 + 未登录（还有免费额度）-> 绿色首次免费
 * - 已做过 + 已登录 + 积分充足 -> 蓝色 消耗 20 积分
 * - 已做过 + 已登录 + 积分不足 -> 灰色 积分不足
 * - 已做过 + 未登录 + 超出免费额度 -> 橙色 解锁
 */
function renderCardBadge(test, completed) {
  const unlocked = isTestUnlocked(test.id);
  if (unlocked) {
    return '<div class="card-badge-unlocked"><i class="fas fa-unlock-alt"></i> 已解锁</div>';
  }
  const loggedIn = isLoggedIn();
  const user = getCurrentUser();

  if (!completed) {
    return '<div class="card-badge-first-free"><i class="fas fa-gift"></i> 首次免费</div>';
  }

  if (loggedIn && user) {
    if (user.points >= POINTS_PER_TEST) {
      return `<div class="card-badge-cost"><i class="fas fa-coins"></i> ${POINTS_PER_TEST} 积分</div>`;
    }
    return '<div class="card-badge-insufficient"><i class="fas fa-exclamation"></i> 积分不足</div>';
  }

  // 未登录、已做过：需看免费额度状态（由 paywall 逻辑管理，这里统一显示"登录继续"）
  return '<div class="card-badge-cost" style="background: linear-gradient(135deg, #8b5cf6, #a78bfa);"><i class="fas fa-user-plus"></i> 登录继续</div>';
}

/**
 * 渲染测试卡片网格
 * @param {Array} tests - 测试数据数组
 * @param {HTMLElement} container - 卡片网格容器
 */
export function renderTestCards(tests, container) {
  if (!container) return;

  container.innerHTML = tests.map((test, index) => {
    const catConfig = categoryConfig[test.category] || categoryConfig.fun;
    const tagClass = catConfig.tagClass || 'tag-fun';
    const bgClass = catConfig.bgClass || 'bg-fun';
    const catLabel = catConfig.label || '趣味测试';
    const completed = getCompletedTest(test.id);
    const pointsBadge = renderCardBadge(test, completed);

    return `
      <div class="test-card" data-test-id="${test.id}" style="animation-delay: ${index * 0.08}s">
        ${pointsBadge}
        ${completed ? '<div class="completed-badge"><i class="fas fa-check"></i> 已完成</div>' : ''}
        ${test.isHot ? '<div class="hot-badge"><i class="fas fa-fire"></i> HOT</div>' : ''}
        ${test.isNew ? '<div class="hot-badge" style="background: linear-gradient(135deg, #3b82f6, #8b5cf6);"><i class="fas fa-sparkles"></i> NEW</div>' : ''}
        <div class="card-icon ${bgClass}">
          <span class="icon-emoji">${test.emoji}</span>
        </div>
        <div class="card-body">
          <span class="card-tag ${tagClass}">
            <i class="${catConfig.icon || 'fas fa-gamepad'}" style="font-size: 0.65rem;"></i>
            ${catLabel}
          </span>
          <h3 class="card-title">${test.name}</h3>
          <p class="card-desc">${test.description}</p>
        </div>
        <div class="card-footer">
          <div class="card-meta">
            <span><i class="fas fa-list-ol"></i> ${test.questionCount}题</span>
            <span><i class="fas fa-clock"></i> ${test.duration}分钟</span>
          </div>
          <button class="start-btn" data-test-id="${test.id}">
            开始 <i class="fas fa-arrow-right"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

/**
 * 渲染空状态
 * @param {HTMLElement} container - 卡片网格容器
 */
export function renderEmptyState(container) {
  if (!container) return;
  const emptyMessages = [
    { emoji: '🔭', title: '这个星球暂时还没有测试', desc: '宇宙正在酝酿新的神秘测试，敬请期待！' },
    { emoji: '🐾', title: '测试小精灵去度假了', desc: '它们正在收集灵感，很快就会带着新测试回来！' },
    { emoji: '🌱', title: '新测试正在悄悄发芽', desc: '好的测试需要时间培育，先去其他分类逛逛吧！' }
  ];
  const msg = emptyMessages[Math.floor(Math.random() * emptyMessages.length)];
  container.innerHTML = `
    <div class="empty-state">
      <div class="empty-emoji">${msg.emoji}</div>
      <div class="empty-title">${msg.title}</div>
      <div class="empty-desc">${msg.desc}</div>
      <button class="btn-primary" data-action="view-all-tests" style="padding: 0.7rem 1.8rem; border-radius: 0.75rem; font-size: 0.9rem; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 0.5rem;">
        <i class="fas fa-th-large"></i> 查看全部测试
      </button>
    </div>
  `;
}

/**
 * 渲染测试介绍页（模态框内）
 * @param {Object} test - 测试数据对象
 * @param {HTMLElement} container - 模态框内容容器
 */
export function renderTestIntro(test, container) {
  if (!container) return;

  const catConfig = categoryConfig[test.category] || categoryConfig.fun;
  const tagClass = catConfig.tagClass || 'tag-fun';
  const catLabel = catConfig.label || '趣味测试';

  // 生成虚拟参与人数
  const randomFactor = 80 + Math.random() * 40; // 80-120
  const participantCount = Math.round((test.popularity || 5000) * randomFactor / 100);
  const formattedCount = participantCount >= 10000
    ? (participantCount / 10000).toFixed(1) + '万'
    : participantCount.toLocaleString();

  // 热门结果预览（随机取3-4个）
  const resultKeys = test.results ? Object.keys(test.results) : [];
  const shuffledKeys = resultKeys.sort(() => Math.random() - 0.5);
  const previewResults = shuffledKeys.slice(0, Math.min(4, shuffledKeys.length));
  const previewHTML = previewResults.length > 0 ? `
    <div class="result-preview-area">
      <div class="preview-title"><i class="fas fa-eye"></i> 热门结果预览</div>
      <div class="result-preview-cards">
        ${previewResults.map(key => `
          <div class="result-preview-card">
            <span class="preview-emoji">${test.results[key].emoji}</span>
            <span class="preview-name">${test.results[key].name}</span>
          </div>
        `).join('')}
      </div>
      <div class="result-preview-unlock">🔓 完成测试后解锁完整结果</div>
    </div>
  ` : '';

  container.innerHTML = `
    <div class="modal-header">
      <button class="close-btn" data-action="close-modal">
        <i class="fas fa-times"></i>
      </button>
    </div>
    <div class="fade-in-up" style="padding: 0 2rem 2rem; text-align: center;">
      <div style="font-size: 4rem; margin-bottom: 1rem;">${test.emoji}</div>
      <span class="card-tag ${tagClass}" style="margin-bottom: 0.75rem; display: inline-flex;">
        <i class="${catConfig.icon || 'fas fa-gamepad'}" style="font-size: 0.65rem;"></i>
        ${catLabel}
      </span>
      <h2 style="font-size: 1.5rem; font-weight: 800; color: #1f2937; margin: 0.75rem 0 0.5rem;">${test.name}</h2>
      <p style="color: #6b7280; line-height: 1.8; margin-bottom: 1.5rem; font-size: 0.95rem;">${test.description}</p>
      <div style="display: flex; justify-content: center; gap: 1.5rem; margin-bottom: 1.5rem; color: #9ca3af; font-size: 0.85rem; flex-wrap: wrap;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <i class="fas fa-list-ol" style="color: #7c3aed;"></i>
          <span>${test.questionCount} 道题目</span>
        </div>
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <i class="fas fa-clock" style="color: #ec4899;"></i>
          <span>约 ${test.duration} 分钟</span>
        </div>
        <div class="participant-count">
          <i class="fas fa-users"></i>
          <span class="intro-participant-count" data-target="${participantCount}">0</span> 人参与
        </div>
      </div>
      ${previewHTML}
      <button class="btn-primary" data-action="start-test" data-test-id="${test.id}" style="padding: 0.85rem 2.5rem; border-radius: 0.75rem; font-size: 1rem; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 0.5rem;">
        <i class="fas fa-play"></i> 开始测试
      </button>
    </div>
  `;
}

/**
 * 渲染单道题目
 * @param {Object} test - 测试数据对象
 * @param {number} questionIndex - 当前题目索引
 * @param {number|null} selectedOption - 已选选项索引
 * @param {HTMLElement} container - 模态框内容容器
 */
export function renderQuestion(test, questionIndex, selectedOption, container) {
  if (!container || !test.questions) return;

  const question = test.questions[questionIndex];
  if (!question) return;

  const total = test.questions.length;
  const progress = ((questionIndex + 1) / total) * 100;
  const showBack = questionIndex > 0;

  // ✨ 获取鼓励话语（中间节点展示）
  const progressRatio = (questionIndex + 1) / total;
  const encouragement = (questionIndex > 0 && questionIndex % 2 === 0) ? getEncouragement(progressRatio) : null;
  const encourageHTML = encouragement ? `<div class="encouragement-bubble">${encouragement}</div>` : '';

  container.innerHTML = `
    <div class="modal-header" style="position: relative;">
      <button class="close-btn" data-action="close-modal">
        <i class="fas fa-times"></i>
      </button>
      ${encourageHTML}
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
        <span style="font-size: 0.85rem; color: #7c3aed; font-weight: 600;">${test.emoji} ${test.name}</span>
        <span style="display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.82rem; color: #6b7280; font-weight: 600; background: #f5f3ff; padding: 0.2rem 0.6rem; border-radius: 9999px;">
          <span class="question-number-flip" style="color: #7c3aed; font-weight: 700;">${questionIndex + 1}</span>
          <span>/</span>
          <span>${total}</span>
          <span style="margin-left: 0.4rem; color: #a78bfa; font-weight: 700;">· ${Math.round(progress)}%</span>
        </span>
      </div>
      <div class="progress-bar-container">
        <div class="progress-bar-fill" style="width: ${progress}%"></div>
      </div>
    </div>
    <div class="question-enter" style="padding: 0 2rem 2rem;">
      <div style="background: linear-gradient(135deg, #f8f7ff, #fdf2f8); border-radius: 1rem; padding: 1.25rem; margin-bottom: 1.5rem; border: 1px solid rgba(124,58,237,0.06);">
        <h3 style="font-size: 1.15rem; font-weight: 700; color: #1f2937; line-height: 1.7; margin: 0;">
          ${question.question}
        </h3>
      </div>
      <div style="display: flex; flex-direction: column; gap: 0.85rem;">
        ${question.options.map((opt, idx) => `
          <button class="option-btn ${selectedOption === idx ? 'selected' : ''}" data-action="select-option" data-option-index="${idx}">
            <span class="option-letter">${opt.letter}</span>
            ${opt.text}
          </button>
        `).join('')}
      </div>
      ${showBack ? `
        <div style="margin-top: 1.5rem; text-align: center;">
          <button data-action="go-back" style="background: #f5f3ff; border: 1px solid #e5e7eb; color: #7c3aed; cursor: pointer; font-size: 0.9rem; padding: 0.55rem 1.2rem; border-radius: 9999px; font-weight: 600; transition: all 0.3s; display: inline-flex; align-items: center; gap: 0.35rem;" onmouseover="this.style.background='#ede9fe';this.style.transform='translateX(-2px)'" onmouseout="this.style.background='#f5f3ff';this.style.transform='none'">
            <i class="fas fa-chevron-left"></i> 上一题（修改答案）
          </button>
        </div>
      ` : ''}
    </div>
  `;
}

/**
 * 获取推荐测试列表
 * @param {string} currentTestId - 当前测试ID
 * @param {string} category - 当前测试分类
 * @param {Array} allTestsList - 所有测试数据
 * @returns {Array} 推荐测试数组（2-3个）
 */
export function getRecommendedTests(currentTestId, category, allTestsList) {
  // 优先同分类
  const sameCategory = allTestsList.filter(t => t.category === category && t.id !== currentTestId);
  const otherCategory = allTestsList.filter(t => t.category !== category && t.id !== currentTestId);

  // 随机打乱
  const shuffle = arr => arr.sort(() => Math.random() - 0.5);
  const recommended = [...shuffle(sameCategory), ...shuffle(otherCategory)];
  return recommended.slice(0, 3);
}

/**
 * 渲染测试结果页面
 * @param {Object} animalResult - 动物结果对象（含 allScores, matchPercent）
 * @param {HTMLElement} container - 模态框内容容器
 * @param {Array} recommendedTests - 推荐测试列表（可选）
 */
export function renderResult(animalResult, container, recommendedTests) {
  if (!container || !animalResult) return;

  const traitColors = [
    'background: #ede9fe; color: #7c3aed;',
    'background: #fce7f3; color: #ec4899;',
    'background: #dbeafe; color: #3b82f6;',
    'background: #fef3c7; color: #d97706;',
    'background: #d1fae5; color: #059669;'
  ];

  // 匹配度圆环
  const matchPercent = animalResult.matchPercent || 0;

  // 维度分析条形图（取前5项，展示更完整的画像）
  const allScores = animalResult.allScores || [];
  const topScores = allScores.slice(0, Math.min(5, allScores.length));
  const dimensionHTML = topScores.length > 1 ? `
    <div class="dimension-analysis">
      <div class="dim-title"><i class="fas fa-chart-bar" style="color: #7c3aed;"></i> 维度分析</div>
      ${topScores.map((item, idx) => `
        <div class="dim-bar-item ${idx === 0 ? 'top-score' : ''}" style="animation-delay: ${0.3 + idx * 0.15}s">
          <span class="dim-label">${item.emoji} ${item.name}</span>
          <div class="dim-bar-track">
            <div class="dim-bar-fill" style="width: ${item.percent}%; animation-delay: ${0.3 + idx * 0.15}s"></div>
          </div>
          <span class="dim-percent">${item.percent}%</span>
        </div>
      `).join('')}
    </div>
  ` : '';

  // 推荐区域
  const recommendHTML = recommendedTests && recommendedTests.length > 0 ? `
    <div class="recommend-section" id="recommend-section">
      <div class="recommend-title">✨ 你可能还想试试</div>
      <div class="recommend-cards">
        ${recommendedTests.map(t => `
          <div class="recommend-mini-card" data-action="open-recommend" data-test-id="${t.id}">
            <span class="rec-emoji">${t.emoji}</span>
            <span class="rec-name">${t.name}</span>
            <span class="rec-meta">${t.questionCount}题 · ${t.duration}分钟</span>
            <span class="rec-go">去测试 →</span>
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

  container.innerHTML = `
    <div class="modal-header">
      <button class="close-btn" data-action="close-modal">
        <i class="fas fa-times"></i>
      </button>
    </div>
    <div class="result-container" style="position: relative;">
      <canvas id="confetti-canvas" class="confetti-canvas"></canvas>
      <div class="result-emoji pulse-glow">${animalResult.emoji}</div>
      <div class="result-title">测试结果揭晓</div>
      <div class="result-type">
        ${animalResult.emoji} ${animalResult.name}
      </div>
      <!-- 匹配度圆环 -->
      <div class="match-ring" style="--percent: ${matchPercent}">
        <span class="ring-value">${matchPercent}%</span>
        <span class="ring-label">匹配度</span>
      </div>
      ${animalResult.subType ? `
        <div style="margin-bottom: 1.25rem;">
          <span style="display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.4rem 1.1rem; border-radius: 9999px; background: linear-gradient(135deg, #fef3c7, #fde68a); color: #92400e; font-size: 0.82rem; font-weight: 600; box-shadow: 0 2px 8px rgba(217,119,6,0.1);">
            ${animalResult.subType.emoji} ${animalResult.subType.hint}
          </span>
        </div>
      ` : ''}
      <div style="margin-bottom: 1.5rem;">
        <span style="display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.35rem 1.1rem; border-radius: 9999px; background: #f5f3ff; color: #7c3aed; font-size: 0.85rem; font-weight: 600;">
          <i class="fas fa-star" style="font-size: 0.7rem;"></i> ${animalResult.symbol}
        </span>
      </div>
      <div class="result-desc">
        ${animalResult.description}
      </div>
      ${animalResult.profile ? `
        <div style="margin: 0 0 1.5rem; padding: 1.15rem 1.3rem; background: linear-gradient(135deg, #f5f3ff 0%, #fce7f3 100%); border-radius: 1rem; border-left: 4px solid #7c3aed; text-align: left;">
          <div style="font-size: 0.82rem; color: #7c3aed; font-weight: 700; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.4rem;">
            <i class="fas fa-fingerprint"></i> 你的专属解读
          </div>
          <div style="font-size: 0.9rem; color: #4b5563; line-height: 1.75;">${animalResult.profile}</div>
        </div>
      ` : ''}
      <!-- 维度分析 -->
      ${dimensionHTML}
      <div class="result-traits">
        ${animalResult.traits.map((trait, idx) => `
          <span class="result-trait" style="${traitColors[idx % traitColors.length]}">
            <i class="fas fa-check-circle" style="font-size: 0.65rem;"></i>
            ${trait}
          </span>
        `).join('')}
      </div>
      <div class="result-actions">
        <button class="btn-primary" data-action="generate-share" style="background: linear-gradient(135deg, #f59e0b, #ef4444);">
          <i class="fas fa-share-alt"></i> 生成分享卡片
        </button>
        <button class="btn-primary" data-action="retry-test">
          <i class="fas fa-redo"></i> 再测一次
        </button>
        <button class="btn-primary" data-action="take-another" style="background: linear-gradient(135deg, #10b981, #14b8a6);">
          <i class="fas fa-dice"></i> 换一个测
        </button>
        <button class="btn-secondary" data-action="go-home">
          <i class="fas fa-home"></i> 返回首页
        </button>
      </div>
      <div id="share-card-area" class="share-card-container"></div>
      <!-- 推荐区域 -->
      ${recommendHTML}
    </div>
  `;
}

/**
 * 渲染历史记录面板
 * @param {Array} history - 历史记录数组
 * @param {Array} allTests - 所有测试数据
 * @param {HTMLElement} container - 容器元素
 */
export function renderHistoryPanel(history, allTests, container) {
  if (!container || !history || history.length === 0) {
    if (container) container.innerHTML = '';
    return;
  }

  const items = history.slice(0, 8).map(record => {
    const test = allTests.find(t => t.id === record.testId);
    const testName = test ? test.name : '未知测试';
    const timeStr = formatTime(record.completedAt);
    return `
      <div class="history-item" data-test-id="${record.testId}">
        <span class="history-emoji">${record.resultEmoji}</span>
        <div class="history-info">
          <div class="history-test-name">${testName}</div>
          <div class="history-result-name">${record.resultEmoji} ${record.resultName}</div>
        </div>
        <span class="history-time">${timeStr}</span>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="history-panel">
      <div class="history-header">
        <h3><i class="fas fa-history" style="color: #7c3aed;"></i> 我的测试记录</h3>
        <button data-action="clear-history" style="background: none; border: none; color: #9ca3af; font-size: 0.8rem; cursor: pointer; transition: color 0.3s;">
          <i class="fas fa-trash-alt"></i> 清除记录
        </button>
      </div>
      <div class="history-list">
        ${items}
      </div>
    </div>
  `;
}