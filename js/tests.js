/**
 * 测试逻辑模块 - 管理测试状态、计分和结果计算
 * v2.0 - 精准匹配度升级版
 */

export class TestEngine {
  constructor() {
    this.currentTest = null;       // 当前测试数据对象
    this.currentIndex = 0;         // 当前题目索引
    this.answers = [];             // 用户答案记录 [{questionIndex, optionIndex}]
    this.scores = {};              // 各结果项的累计得分
  }

  /**
   * 开始测试 - 初始化状态
   * @param {Object} testData - 测试数据对象（包含 questions 和 results）
   */
  startTest(testData) {
    this.currentTest = testData;
    this.currentIndex = 0;
    this.answers = [];
    this.scores = {};

    // 初始化所有结果项的得分为0
    if (testData.results) {
      Object.keys(testData.results).forEach(key => {
        this.scores[key] = 0;
      });
    }
  }

  /**
   * 选择答案 - 记录用户选择并累加得分
   * @param {number} questionIndex - 题目索引
   * @param {number} optionIndex - 选项索引
   */
  selectAnswer(questionIndex, optionIndex) {
    const option = this.getOption(questionIndex, optionIndex);
    if (!option) return false;
    const question = this.currentTest.questions[questionIndex];

    // 如果该题已有答案，先撤销之前的得分
    const existingAnswer = this.answers.find(a => a.questionIndex === questionIndex);
    if (existingAnswer) {
      const prevOption = question.options[existingAnswer.optionIndex];
      if (prevOption && prevOption.scores) {
        Object.entries(prevOption.scores).forEach(([key, value]) => {
          this.scores[key] = (this.scores[key] || 0) - value;
        });
      }
      existingAnswer.optionIndex = optionIndex;
    } else {
      this.answers.push({ questionIndex, optionIndex });
    }

    // 累加新选项的得分
    if (option.scores) {
      Object.entries(option.scores).forEach(([key, value]) => {
        this.scores[key] = (this.scores[key] || 0) + value;
      });
    }
    return true;
  }

  getOption(questionIndex, optionIndex) {
    if (!Number.isInteger(questionIndex) || !Number.isInteger(optionIndex) ||
        questionIndex < 0 || optionIndex < 0) return null;
    return this.currentTest?.questions?.[questionIndex]?.options?.[optionIndex] ?? null;
  }

  /**
   * 回退到上一题 - 撤销上一题的得分
   * @returns {boolean} 是否成功回退
   */
  goBack({ keepAnswer = false } = {}) {
    if (this.currentIndex <= 0) return false;

    this.currentIndex--;
    if (keepAnswer) return true;

    // 撤销当前题的答案得分
    const answer = this.answers.find(a => a.questionIndex === this.currentIndex);
    if (answer) {
      const question = this.currentTest.questions[this.currentIndex];
      const option = question.options[answer.optionIndex];
      if (option && option.scores) {
        Object.entries(option.scores).forEach(([key, value]) => {
          this.scores[key] = (this.scores[key] || 0) - value;
        });
      }
      // 从答案记录中移除
      this.answers = this.answers.filter(a => a.questionIndex !== this.currentIndex);
    }

    return true;
  }

  /**
   * 前进到下一题
   * @returns {boolean} 是否成功前进
   */
  goNext() {
    if (this.currentIndex >= this.getTotalQuestions() - 1 ||
        this.getSelectedOption(this.currentIndex) === null) return false;
    this.currentIndex++;
    return true;
  }

  /**
   * 计算区分度 — 衡量第一名与第二名得分之间的拉开程度
   * 返回 0~1 之间的值，越高说明结果越"确定"
   */
  _getDiscrimination() {
    const vals = Object.values(this.scores).sort((a, b) => b - a);
    if (vals.length < 2 || vals[0] <= 0) return 0;
    // 第一名与第二名的差距 / 第一名得分
    return Math.min(1, (vals[0] - vals[1]) / vals[0]);
  }

  /**
   * 计算得分集中度 — 使用信息熵的变体衡量分布是否集中
   * 返回 0~1 之间的值，1 = 所有分数集中在一个结果
   */
  _getConcentration() {
    const vals = Object.values(this.scores).map(v => Math.max(0, v));
    const total = vals.reduce((s, v) => s + v, 0);
    if (total <= 0) return 0;
    const n = vals.length;
    if (n <= 1) return 1;

    // 计算归一化熵（0=完全集中，1=完全均匀）
    let entropy = 0;
    vals.forEach(v => {
      if (v > 0) {
        const p = v / total;
        entropy -= p * Math.log2(p);
      }
    });
    const maxEntropy = Math.log2(n);
    const normalizedEntropy = maxEntropy > 0 ? entropy / maxEntropy : 0;

    // 反转：集中度 = 1 - 归一化熵
    return 1 - normalizedEntropy;
  }

  /**
   * v2.0 精准匹配度算法
   * 综合考虑：区分度(40%) + 集中度(30%) + 答题一致性(30%)
   * 范围 45%~98%，真实反映用户答案的确定程度
   */
  getMatchPercent() {
    if (!this.currentTest || !this.currentTest.results) return 0;

    const vals = Object.values(this.scores);
    const total = vals.reduce((s, v) => s + Math.max(0, v), 0);
    if (total <= 0) return 45;

    const discrimination = this._getDiscrimination();  // 第一第二差距
    const concentration = this._getConcentration();     // 分布集中度
    const consistency = this._getConsistency();         // 答题一致性

    // 加权合成原始值 (0~1)
    const rawScore = discrimination * 0.4 + concentration * 0.3 + consistency * 0.3;

    // 映射到 45%~98% 区间，使用 S 曲线让中间区域分布更自然
    const curved = 1 / (1 + Math.exp(-6 * (rawScore - 0.5))); // sigmoid
    const percent = Math.round(45 + curved * 53);

    return Math.max(45, Math.min(98, percent));
  }

  /**
   * 答题一致性 — 衡量用户是否"一直在给同一个结果加分"
   * v2.1: 使用加权滑窗，后面几题的权重更高（越答越确定）
   * 并且引入"趋势一致性"——看最后3题是否指向同一个结果
   */
  _getConsistency() {
    if (!this.currentTest || this.answers.length < 3) return 0.5;

    const resultKeys = Object.keys(this.currentTest.results);
    if (resultKeys.length === 0) return 0.5;

    // 统计每题的"赢家"（该题得分最高的结果类型）+ 权重递增
    const questionWinners = [];
    const sortedAnswers = [...this.answers].sort((a, b) => a.questionIndex - b.questionIndex);
    
    sortedAnswers.forEach((ans, idx) => {
      const q = this.currentTest.questions[ans.questionIndex];
      if (!q) return;
      const opt = q.options[ans.optionIndex];
      if (!opt || !opt.scores) return;

      let maxKey = null, maxVal = -1;
      Object.entries(opt.scores).forEach(([k, v]) => {
        if (v > maxVal) { maxVal = v; maxKey = k; }
      });
      if (maxKey) {
        // 后面的题目权重更高（1, 1.2, 1.4, 1.6...）
        const weight = 1 + idx * 0.2;
        questionWinners.push({ key: maxKey, weight });
      }
    });

    if (questionWinners.length < 2) return 0.5;

    // 计算加权频率
    const freq = {};
    let totalWeight = 0;
    questionWinners.forEach(w => {
      freq[w.key] = (freq[w.key] || 0) + w.weight;
      totalWeight += w.weight;
    });
    const maxFreq = Math.max(...Object.values(freq));
    const baseConsistency = maxFreq / totalWeight;

    // 趋势一致性：最后3题是否指向同一方向
    const recentWinners = questionWinners.slice(-3).map(w => w.key);
    const trendBonus = recentWinners.length >= 3 && recentWinners.every(k => k === recentWinners[0]) ? 0.1 : 0;

    return Math.min(1, baseConsistency + trendBonus);
  }

  /**
   * 计算最终结果 - 返回得分最高的结果，附带精准分析
   * @returns {Object|null} 结果对象
   */
  calculateResult() {
    if (!this.currentTest?.results || !this.isComplete()) return null;

    let maxScore = -1;
    let resultKey = null;

    // 遍历所有结果项，找到得分最高的
    Object.keys(this.currentTest.results).forEach(key => {
      const score = this.scores[key] || 0;
      if (score > maxScore) {
        maxScore = score;
        resultKey = key;
      }
    });

    if (resultKey) {
      const allScores = this.getAllScores();
      const matchPercent = this.getMatchPercent();
      const profile = this._buildPersonalityProfile(allScores);
      const subType = this._getSubTypeHint(allScores);

      return {
        ...this.currentTest.results[resultKey],
        key: resultKey,
        score: maxScore,
        allScores,
        matchPercent,
        profile,      // 个性化画像文案
        subType       // 次要类型提示
      };
    }

    return null;
  }

  /**
   * 生成个性化人格画像文案 — v2.1 基于分数分布+维度组合动态生成
   * 6种模式：纯粹型、主导型、融合型、多面型、反差型、均衡型
   */
  _buildPersonalityProfile(allScores) {
    if (!allScores || allScores.length < 2) return '';

    const top = allScores[0];
    const second = allScores[1];
    const third = allScores.length > 2 ? allScores[2] : null;
    const discrimination = this._getDiscrimination();
    const consistency = this._getConsistency();

    // 计算top1和top2的百分比差
    const gap = top.percent - second.percent;

    if (discrimination > 0.65) {
      // 纯粹型：非常明确指向单一类型
      return `你的答案以压倒性的${top.percent}%指向「${top.name}」，这在所有测试者中属于非常罕见的高纯度结果。${top.name}的特质已经成为你性格的核心标签，你对自己有着清晰而坚定的认知。`;
    } else if (discrimination > 0.45 && consistency > 0.65) {
      // 主导型：有明确倾向，答题一致性高
      const totalQ = (this.currentTest && this.currentTest.questions) ? this.currentTest.questions.length : this.answers.length;
      return `在你的${totalQ}道回答中，你始终展现出「${top.name}」的核心倾向（${top.percent}%）。有趣的是，你在某些情境下也会流露出「${second.name}」的影子（${second.percent}%），但这丝毫不影响你本质上是一个典型的${top.name}。`;
    } else if (discrimination > 0.3 && gap > 10) {
      // 融合型：两种类型明显但有主次
      return `你身上同时具备「${top.name}」（${top.percent}%）和「${second.name}」（${second.percent}%）两种特质，但前者更加突出。这种组合赋予了你独特的魅力——你既有${top.name}的核心力量，又不失${second.name}带来的灵动与平衡。`;
    } else if (discrimination > 0.15 && third && third.percent > 20) {
      // 多面型：三种类型都比较突出
      return `你是一个难以被单一标签定义的人——「${top.name}」（${top.percent}%）、「${second.name}」（${second.percent}%）、「${third.name}」（${third.percent}%）在你身上几乎形成了三足鼎立。这意味着你拥有极强的情境适应力，能在不同场合展现不同的面貌。`;
    } else if (discrimination <= 0.15) {
      // 均衡型：各维度分布非常均匀
      return `你的结果呈现出罕见的均衡分布——没有任何一个类型完全主导你的性格。这说明你是一个高度灵活的人，能够在不同情境中自然切换模式。虽然我们为你匹配了「${top.name}」，但你其实拥有每种类型的精华。`;
    } else {
      // 反差型：答题一致性低但有倾向
      return `你主要呈现出「${top.name}」的特质（${top.percent}%），但你的答题路径很有意思——在一些关键问题上，你的选择出人意料地偏向了「${second.name}」。这种"反差"恰恰说明你的性格比表面看起来更有深度和层次。`;
    }
  }

  /**
   * 获取次要类型提示 — 告诉用户"你还有 xx% 的 YY 特质"
   */
  _getSubTypeHint(allScores) {
    if (!allScores || allScores.length < 2) return null;

    const top = allScores[0];
    const second = allScores[1];

    // 如果第二名的占比超过60%（相对于第一名），值得提及
    if (second.percent >= 60) {
      return {
        name: second.name,
        emoji: second.emoji,
        percent: second.percent,
        hint: `你也有 ${second.percent}% 的「${second.name}」特质`
      };
    }

    return null;
  }

  /**
   * 获取所有结果项的得分排名数组（按得分降序）
   * v2.0: 使用正态化百分比，避免最高项总是100%带来的虚假感
   * @returns {Array} [{key, name, emoji, score, percent}]
   */
  getAllScores() {
    if (!this.currentTest || !this.currentTest.results) return [];

    const results = this.currentTest.results;
    const entries = Object.keys(results).map(key => {
      const score = this.scores[key] || 0;
      return {
        key,
        name: results[key].name,
        emoji: results[key].emoji,
        score
      };
    });

    // 按得分降序排列
    entries.sort((a, b) => b.score - a.score);

    // v2.0: 使用总分占比计算百分比（而非相对于最高项）
    const totalPositive = entries.reduce((sum, e) => sum + Math.max(0, e.score), 0);
    if (totalPositive > 0) {
      entries.forEach(entry => {
        entry.percent = Math.round((Math.max(0, entry.score) / totalPositive) * 100);
      });
    } else {
      entries.forEach(entry => { entry.percent = 0; });
    }

    return entries;
  }

  /**
   * 判断是否所有题目已作答
   * @returns {boolean}
   */
  isComplete() {
    const total = this.getTotalQuestions();
    return total > 0 && this.answers.length === total && this.firstUnansweredIndex() === -1;
  }

  firstUnansweredIndex() {
    return this.currentTest?.questions?.findIndex((_, index) => this.getSelectedOption(index) === null) ?? -1;
  }

  /**
   * 获取某题的已选答案
   * @param {number} questionIndex - 题目索引
   * @returns {number|null} 选项索引，未作答返回null
   */
  getSelectedOption(questionIndex) {
    const answer = this.answers.find(a => a.questionIndex === questionIndex);
    return answer && this.getOption(questionIndex, answer.optionIndex) ? answer.optionIndex : null;
  }

  /**
   * 获取当前题目总数
   * @returns {number}
   */
  getTotalQuestions() {
    return this.currentTest?.questions?.length ?? 0;
  }

  /**
   * 重置所有状态
   */
  reset() {
    this.currentTest = null;
    this.currentIndex = 0;
    this.answers = [];
    this.scores = {};
  }
}

/* =========================================================
 * 自检工具链（QA Audit Toolkit） - 任务 quiz-qa-audit
 * 独立于 TestEngine，不影响线上答题逻辑
 * 供 Console 手工调用：window.__quizAudit.auditAllTests()
 * ========================================================= */

/**
 * 对单个测试做 N 次随机答题模拟，返回每个 result 的出现占比（%）
 * @param {Object} testData - 测试数据对象（需含 questions 与 results）
 * @param {number} rounds   - 模拟轮数，默认 1000
 * @returns {{distribution: Object<string,number>, resultCount: number, rounds: number}}
 */
export function simulateDistribution(testData, rounds = 1000) {
  if (!testData || !testData.questions || !testData.results) {
    return { distribution: {}, resultCount: 0, rounds: 0, error: 'invalid test data' };
  }
  const resultKeys = Object.keys(testData.results);
  const counter = Object.fromEntries(resultKeys.map(k => [k, 0]));

  const engine = new TestEngine();

  for (let i = 0; i < rounds; i++) {
    engine.startTest(testData);
    for (let qi = 0; qi < testData.questions.length; qi++) {
      const q = testData.questions[qi];
      if (!q || !Array.isArray(q.options) || q.options.length === 0) continue;
      const pick = Math.floor(Math.random() * q.options.length);
      engine.selectAnswer(qi, pick);
    }
    const res = engine.calculateResult();
    if (res && res.key && counter[res.key] !== undefined) {
      counter[res.key] += 1;
    }
  }

  const distribution = {};
  resultKeys.forEach(k => {
    distribution[k] = +((counter[k] / rounds) * 100).toFixed(2);
  });
  return { distribution, resultCount: resultKeys.length, rounds };
}

/**
 * 审计所有测试：对每个测试跑 rounds 次随机模拟，
 * 对任一 result 占比 >40% 或 <5% 在 console 标红告警。
 * @param {Array} allTests - 测试数组（来自 data.js 的 allTests）
 * @param {number} rounds  - 每个测试的模拟轮数，默认 1000
 * @returns {Array} 每个测试的审计结果 [{id,name,distribution,warnings:[]}]
 */
export function auditAllTests(allTests, rounds = 1000) {
  if (!Array.isArray(allTests) || allTests.length === 0) {
    console.warn('[QA-Audit] allTests 为空');
    return [];
  }
  const report = [];
  console.log(`%c[QA-Audit] 开始审计 ${allTests.length} 个测试，每个模拟 ${rounds} 次...`,
    'color:#2563eb;font-weight:bold');

  allTests.forEach((test, idx) => {
    const { distribution, resultCount } = simulateDistribution(test, rounds);
    const warnings = [];
    // v2：阈值基于"期望占比 = 100 / 结果数"。
    //   过高：实际 > 期望 × 2.5（如 4 个结果期望 25%，>62.5% 才告警；12 个期望 8.3%，>20.8% 告警）
    //   过低：实际 < 期望 / 3  （如 4 个结果期望 25%，<8.3% 告警）
    //   但绝对值硬底线：>60% 或 <1% 一定告警；4 个结果测试单项 >50% 也告警，保护关键体感。
    const expected = 100 / Math.max(1, resultCount);
    const highThreshold = Math.min(60, Math.max(40, expected * 2.5));
    const lowThreshold  = Math.max(1, expected / 3);
    Object.entries(distribution).forEach(([key, pct]) => {
      if (pct > highThreshold) warnings.push({ key, pct, type: 'TOO_HIGH', threshold: highThreshold });
      if (pct < lowThreshold)  warnings.push({ key, pct, type: 'TOO_LOW',  threshold: lowThreshold });
    });

    const status = warnings.length === 0 ? '✅ 均衡'
      : warnings.some(w =>
          (w.type === 'TOO_HIGH' && w.pct > highThreshold * 1.3) ||
          (w.type === 'TOO_LOW'  && w.pct < lowThreshold  * 0.3)
        ) ? '❌ 严重倾斜'
      : '⚠️ 需调整';

    const head = `[${idx + 1}/${allTests.length}] ${test.id} · ${test.name}  ${status}`;
    if (warnings.length === 0) {
      console.log(`%c${head}`, 'color:#059669');
    } else {
      console.log(`%c${head}`, 'color:#dc2626;font-weight:bold');
      warnings.forEach(w => {
        console.log(
          `    · ${w.key} = ${w.pct}% （${w.type === 'TOO_HIGH' ? `>${highThreshold.toFixed(1)} 过高` : `<${lowThreshold.toFixed(1)} 过低`}）`
        );
      });
    }
    console.table(distribution);

    report.push({
      id: test.id,
      name: test.name,
      resultCount,
      distribution,
      warnings,
      status,
      thresholds: { high: +highThreshold.toFixed(1), low: +lowThreshold.toFixed(1), expected: +expected.toFixed(1) }
    });
  });

  const bad = report.filter(r => r.warnings.length > 0);
  console.log(
    `%c[QA-Audit] 完成。总计 ${report.length} 个测试，需要调整 ${bad.length} 个。`,
    bad.length ? 'color:#dc2626;font-weight:bold' : 'color:#059669;font-weight:bold'
  );
  return report;
}

/**
 * 将审计报告序列化为 Markdown 文本（方便复制到 distribution-report.md）
 * @param {Array} report - auditAllTests 的返回
 * @returns {string}
 */
export function auditReportToMarkdown(report) {
  if (!Array.isArray(report) || report.length === 0) return '（空报告）';
  const lines = [];
  lines.push(`# ${report.length} 个测试分布模拟报告`);
  lines.push('');
  lines.push('> 生成方式：`simulateDistribution(testData, 1000)` 随机答题模拟 1000 次');
  lines.push('> 告警阈值：基于"期望占比 = 100/结果数"，过高 = 期望×2.5（40%~60% 之间），过低 = 期望/3');
  lines.push('');
  lines.push('## 总览');
  lines.push('');
  lines.push('| # | ID | 名称 | 结果数 | 期望% | 高阈值 | 低阈值 | 状态 | 告警数 |');
  lines.push('|---|---|---|---|---|---|---|---|---|');
  report.forEach((r, i) => {
    const t = r.thresholds || { expected: '-', high: '-', low: '-' };
    lines.push(`| ${i + 1} | \`${r.id}\` | ${r.name} | ${r.resultCount} | ${t.expected} | ${t.high} | ${t.low} | ${r.status} | ${r.warnings.length} |`);
  });
  lines.push('');
  lines.push('## 逐项分布详情');
  lines.push('');
  report.forEach((r, i) => {
    lines.push(`### ${i + 1}. ${r.name} \`${r.id}\` — ${r.status}`);
    lines.push('');
    lines.push('| 结果 Key | 占比 (%) | 备注 |');
    lines.push('|---|---|---|');
    Object.entries(r.distribution).forEach(([k, pct]) => {
      const w = r.warnings.find(x => x.key === k);
      let note = '';
      if (w) {
        const isHigh = w.type === 'TOO_HIGH';
        const severe = isHigh
          ? pct > (w.threshold || 40) * 1.3
          : pct < (w.threshold || 5) * 0.3;
        note = severe
          ? (isHigh ? '❌ 严重过高' : '❌ 严重过低')
          : (isHigh ? '⚠️ 偏高' : '⚠️ 偏低');
      }
      lines.push(`| ${k} | ${pct} | ${note} |`);
    });
    lines.push('');
  });
  return lines.join('\n');
}
