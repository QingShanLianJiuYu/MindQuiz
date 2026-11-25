---
name: paywall-system
overview: 为趣味测试网站实现付费墙系统：前1-2个测试完全免费体验，之后的测试需付费解锁查看详细结果。纯前端实现，使用localStorage追踪用户免费额度。
design:
  architecture:
    framework: html
  styleKeywords:
    - Glassmorphism
    - Premium
    - Modern Gradient
    - Soft Elevation
    - Purple-Pink Theme
  fontSystem:
    fontFamily: PingFang SC
    heading:
      size: 24px
      weight: 700
    subheading:
      size: 16px
      weight: 600
    body:
      size: 14px
      weight: 400
  colorSystem:
    primary:
      - "#7c3aed"
      - "#ec4899"
      - "#8b5cf6"
    background:
      - "#FFFFFF"
      - "#f5f3ff"
      - "#fdf2f8"
    text:
      - "#1f2937"
      - "#6b7280"
      - "#7c3aed"
    functional:
      - "#10b981"
      - "#f59e0b"
      - "#ef4444"
      - "#d97706"
todos:
  - id: create-paywall-module
    content: 创建 paywall.js 核心模块，实现免费额度管理、解锁状态判断、付费墙结果页渲染和付费引导弹窗
    status: completed
  - id: add-paywall-styles
    content: 使用 [skill:frontend-design] 在 style.css 中新增付费墙全套样式（毛玻璃遮罩、CTA卡片、弹窗动画、免费/付费标签）
    status: completed
  - id: integrate-main-components
    content: 修改 main.js 和 components.js 集成付费墙：showResult 分流、事件委托新增解锁动作、卡片标签渲染
    status: completed
    dependencies:
      - create-paywall-module
      - add-paywall-styles
  - id: test-and-polish
    content: 端到端测试完整流程（免费体验2次到第3次触发付费墙到模拟解锁），验证移动端适配和边界情况
    status: completed
    dependencies:
      - integrate-main-components
---

## 用户需求

为趣味心理测试站增加付费墙功能，采用"前N个测试免费体验，之后收费"的策略，让用户先免费体验感受价值后再引导付费。

## 产品概述

在现有纯静态H5趣味测试网站基础上，增加免费/付费分层体验机制。用户可完全免费体验前2个测试（含完整结果），之后的测试仍可免费做题，但结果页的详细解读内容（维度分析、个性化描述、匹配度详情）将被毛玻璃遮罩覆盖，需付费解锁。

## 行业调研结论

- **16Personalities**：做题免费+4字母基础类型免费展示，310页深度报告收费190元
- **壹心理**：专业版付费测试19.9元/次，基础免费测试完整体验
- **趣味测试小程序**：普遍采用"看广告解锁结果"模式
- **行业共识**：做题免费+结果页设付费墙是转化率最高的方式，利用用户已投入时间的沉没成本

## 核心功能

1. **免费额度追踪**：使用 localStorage 记录用户已完成的免费测试数量，前2个测试完全免费，包含完整结果展示
2. **付费墙拦截**：超出免费额度后，结果页展示基础信息（类型名称+emoji+匹配度数值），详细分析区域被毛玻璃模糊遮罩覆盖
3. **付费引导弹窗**：点击被遮罩区域或"解锁完整报告"按钮时，弹出精美的付费引导弹窗，包含价格展示、解锁内容预览、支付方式占位区域
4. **测试卡片标记**：首页测试卡片上显示"免费"或"付费"标签，让用户在选择前即可感知
5. **单次解锁能力**：支持对单个测试进行解锁（模拟付费成功后通过 localStorage 标记该测试为已解锁）

## 技术栈

- 前端：原生 HTML/CSS/JavaScript（ES Module），保持现有技术栈不变
- 样式：原生 CSS + Tailwind CSS CDN（已引入）
- 数据存储：localStorage（无后端，纯前端方案）
- 图标：Font Awesome 6.5（已引入）

## 实现方案

### 整体策略

新增一个独立的 `paywall.js` 模块，作为付费墙的核心控制中心，负责免费额度管理、解锁状态判断、付费墙UI渲染。通过最小化修改现有文件（main.js 结果展示流程、components.js 卡片渲染、style.css 新增样式），将付费逻辑无侵入地集成到现有架构中。

### 关键技术决策

1. **独立模块设计**：将付费逻辑封装到 `paywall.js` 中而非分散到各个文件，降低耦合度，便于后续接入真实支付系统时只需修改该模块
2. **localStorage 双 key 存储**：`quiz_free_count`（已使用的免费次数）和 `quiz_unlocked_tests`（已解锁的测试ID数组），分离计数和解锁状态
3. **结果页分层渲染**：付费墙模式下由 `paywall.js` 的 `renderPaywall()` 独立渲染基础结果+遮罩，而非修改现有的 `renderResult()` 内部逻辑，保持原有代码不被污染
4. **CSS 毛玻璃方案**：使用 `filter: blur()` + `pointer-events: none` 对占位内容进行模糊处理，配合渐变遮罩层实现"可见但不可读"的效果

### 防规避设计

- 毛玻璃遮罩下渲染的是占位假数据（固定模板文字），而非真实计算结果，防止通过 DevTools 移除遮罩获取内容
- 作为纯前端方案，完全防规避不现实且不必要（趣味测试非高价值内容），主要依靠用户体验引导

### 免费/付费判断逻辑

```
如果测试ID在已解锁列表中 → 显示完整结果
否则如果已使用免费次数 < 2 → 显示完整结果 + 消费免费额度
否则 → 显示付费墙（基础结果+遮罩）
```

## 实现要点

### 对现有代码的修改点

1. **main.js - showResult()**: 在 `engine.calculateResult()` 之后、`renderResult()` 之前，插入 `shouldShowPaywall()` 判断。如果需要付费墙，调用 `renderPaywall()` 替代 `renderResult()`；否则调用 `consumeFreeQuota()` 消费免费额度后正常渲染
2. **main.js - 事件委托**: 在 modalContent 的 click 事件委托中新增 `unlock-test`（打开付费弹窗）和 `confirm-payment`（模拟支付成功）两个 action 分支
3. **components.js - renderTestCards()**: 在卡片 HTML 模板中，import paywall 模块后调用判断函数，为每张卡片在左上角添加免费/付费标签
4. **style.css**: 新增所有付费墙相关样式类

## 架构设计

```mermaid
graph TD
    A[用户完成答题] --> B[engine.calculateResult]
    B --> C{shouldShowPaywall?}
    C -->|已解锁 或 有免费额度| D[consumeFreeQuota]
    D --> E[renderResult - 完整结果]
    C -->|需要付费| F[renderPaywall - 基础结果+遮罩]
    F --> G[用户点击 解锁完整报告]
    G --> H[renderPaywallModal - 付费弹窗]
    H --> I[用户点击 已完成支付]
    I --> J[unlockTest - 标记解锁]
    J --> E
```

## 目录结构

```
i:\个人\趣味测试\
├── paywall.js        # [NEW] 付费墙核心模块。封装免费额度管理（localStorage 双key读写：quiz_free_count / quiz_unlocked_tests）、解锁状态综合判断、付费墙结果页渲染（基础信息展示+占位假内容+毛玻璃遮罩+CTA解锁引导卡片）、付费引导弹窗渲染（价格信息+支付方式占位+确认按钮）、模拟解锁流程。导出接口：shouldShowPaywall / renderPaywall / renderPaywallModal / consumeFreeQuota / unlockTest / isTestFree / getFreeTestsRemaining
├── main.js           # [MODIFY] 主入口。在 showResult() 中集成付费墙判断：import paywall 模块，calculateResult 后调用 shouldShowPaywall 分流；modalContent 事件委托新增 unlock-test / confirm-payment action；免费路径调用 consumeFreeQuota
├── components.js     # [MODIFY] 组件渲染。renderTestCards() 中 import paywall 的 isTestFree 函数，在卡片模板左上角添加 .free-badge 或 .paid-badge 标签
├── style.css         # [MODIFY] 新增付费墙样式：.paywall-blur-section（毛玻璃遮罩容器）、.paywall-blur-content（模糊占位内容）、.paywall-overlay（渐变遮罩层）、.paywall-cta-card（解锁引导卡片）、.paywall-modal / .paywall-modal-content（付费弹窗）、.free-badge / .paid-badge（卡片标签）、.paywall-unlock-btn（按钮pulse动画）、移动端响应式适配
├── data.js           # 不修改
├── tests.js          # 不修改
├── history.js        # 不修改
├── index.html        # 不修改（弹窗通过JS动态创建插入body）
├── share.js          # 不修改
├── confetti.js       # 不修改
└── whimsy.js         # 不修改
```

## 关键数据结构

```javascript
// localStorage 存储格式
// key: 'quiz_free_count' → string of number (已使用的免费次数, 初始"0")
// key: 'quiz_unlocked_tests' → JSON string of string[] (已解锁测试ID数组, 初始"[]")

// paywall.js 核心导出接口签名
export function shouldShowPaywall(testId): boolean;
export function consumeFreeQuota(testId): void;
export function unlockTest(testId): void;
export function isTestUnlocked(testId): boolean;
export function isTestFree(testId): boolean;
export function getFreeTestsRemaining(): number;
export function renderPaywall(container, testData, result, recommendedTests): void;
export function renderPaywallModal(testData, onUnlockCallback): void;
```

## 设计风格

在现有紫粉渐变的柔和视觉基调上，新增付费墙相关UI元素。设计追求"高级感"而非"廉价感"，让用户感受到被遮挡的内容是有价值的，从而产生付费意愿。

## 付费墙结果页设计

### 顶部基础结果区（完全可见）

- 保留原有的 emoji 爆炸入场动画、类型名称大字、匹配度圆环
- 圆环下方增加一行小字："你的匹配度超过了 XX% 的测试者"，制造价值感和好奇心
- 基础结果区底部有一条柔和的渐变分割线

### 中间毛玻璃遮罩区

- 维度分析条形图、专属解读、性格标签等区域渲染占位假内容
- 覆盖毛玻璃效果：从上到下模糊度渐增（blur 4px 到 12px），顶部略可见轮廓，底部完全模糊
- 模糊内容上方叠加一层半透明白色到白色的线性渐变遮罩，增强"被遮挡"的视觉感

### 解锁引导CTA卡片（悬浮在遮罩区中央）

- 白色圆角卡片（border-radius: 1.25rem），轻微阴影 + 左侧紫色4px边框
- 顶部：锁图标（渐变紫粉色圆形背景）+ "解锁完整测试报告" 标题
- 中间：可解锁内容清单，每项带紫色对勾 -- 维度深度分析 / 你的专属人格解读 / 性格标签与特质 / 精美分享卡片
- 底部：紫粉渐变大按钮 "立即解锁 - 9.9元"，带柔和 pulse 呼吸动画
- 按钮下方灰色小字："解锁后可永久查看本测试完整报告"

### 付费引导弹窗（点击解锁按钮后弹出）

- 居中弹出，半透明黑色背景遮罩（与现有 test-modal 一致的视觉语言）
- 弹窗白色圆角卡片，最大宽度 420px
- 顶部：测试emoji + 测试名称 + "解锁完整报告"
- 中部：价格信息区（大字 9.9元），支付方式区域（放置收款码图片占位框，标注"微信扫码支付"/"支付宝扫码支付"切换标签页）
- 底部："我已完成支付" 确认按钮（紫色渐变）+ 灰色文字链接 "稍后再说"
- 弹窗右上角有关闭按钮

## 测试卡片标签

- 免费标签：卡片左上角，绿色渐变小标签（#10b981 → #34d399），白色文字"免费"，圆角pill形状
- 付费标签：卡片左上角，橙金渐变小标签（#f59e0b → #fbbf24），深色文字"付费"
- 标签位于卡片左上角，与已有的 HOT/NEW 标签（右上角）不冲突

## 响应式适配

- 移动端付费弹窗：宽度 calc(100% - 2rem)，底部固定弹出样式
- CTA卡片：宽度自适应，内部padding减小
- 解锁按钮：最小高度 48px，确保触摸友好

## Agent Extensions

### Skill

- **frontend-design**
- Purpose: 设计并实现付费墙UI组件（毛玻璃遮罩效果、CTA引导卡片、付费弹窗），确保视觉效果高级精美，与现有紫粉渐变风格完美融合
- Expected outcome: 生成生产级别的付费墙界面代码，包含平滑动画效果和完善的移动端适配