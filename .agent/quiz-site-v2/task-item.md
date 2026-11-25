# 趣味心理测试站 - 第一轮迭代实施计划

- [ ] 1. 扩展 TestEngine 以支持全维度得分数据输出
   - 在 `tests.js` 中为 `calculateResult()` 方法增加返回值：除了最高得分结果外，还返回所有结果项的得分排名数组 `allScores`（格式：`[{key, name, emoji, score, percent}]`，按得分降序排列）和总分 `totalScore`
   - 新增 `getMatchPercent()` 方法：计算最高得分占总分的百分比（保底30%，封顶98%），用于匹配度展示
   - 确保 `allScores` 中每项的 `percent` 是相对于最高得分的百分比（最高项为100%，其余按比例缩放）
   - _需求：1.1、1.2、1.3、1.4_

- [ ] 2. 实现结果页匹配度圆环和维度分析条形图的 CSS 样式
   - 在 `style.css` 中新增匹配度圆环样式（`.match-ring`）：使用 CSS `conic-gradient` 实现渐变圆环，配合 CSS 变量 `--percent` 控制填充比例，带从0%到目标值的动画（`@keyframes ring-fill`，1秒 easeOut）
   - 新增维度分析区域样式（`.dimension-analysis`）：标题、条形图容器、单个条形项（`.dim-bar-item`）的布局
   - 新增条形图样式（`.dim-bar`）：渐变色填充条，带从 `width: 0` 到目标宽度的展开动画（`@keyframes bar-expand`，1秒 easeOut），最高得分项使用主题渐变色（紫→粉），其余项使用浅灰紫色
   - 每个条形项包含：左侧 emoji+名称标签、中间条形、右侧百分比数值
   - _需求：1.1、1.2、1.3、1.5_

- [ ] 3. 修改 `renderResult` 组件以集成匹配度和维度分析
   - 修改 `components.js` 中的 `renderResult()` 函数签名，新增 `allScores` 和 `matchPercent` 参数
   - 在结果名称（`.result-type`）下方插入匹配度圆环 HTML：一个圆环容器内嵌百分比数字，使用 CSS 变量传入百分比值
   - 在结果描述（`.result-desc`）下方、性格标签（`.result-traits`）上方插入维度分析区域 HTML：标题"维度分析"+ 最多4个条形图项（从 `allScores` 取前4项），每项包含 emoji、名称、渐变条形、百分比数值
   - 为条形图项设置递增的 `animation-delay`（0.3s、0.5s、0.7s、0.9s），实现依次展开效果
   - 修改 `main.js` 中的 `showResult()` 函数，将 `engine` 的全维度得分数据传递给 `renderResult()`
   - _需求：1.1、1.2、1.3、1.4、1.5_

- [ ] 4. 实现测试介绍页增强（参与人数 + 热门结果预览）
   - 在 `components.js` 的 `renderTestIntro()` 函数中，在元信息区域（题目数量/预计用时旁边）新增"已有 X 人参与"显示：基于 `test.popularity` 字段乘以随机系数（80-120之间）生成虚拟人数，格式化为"1.2万"等
   - 为参与人数元素添加 `data-target` 属性和 `intro-participant-count` class，在 `main.js` 中模态框打开后触发数字滚动动画（从0增长到目标值，0.8秒）
   - 在"开始测试"按钮上方新增"热门结果预览"区域：从 `test.results` 中随机取3-4个结果，生成横向排列的小卡片（每个包含 emoji 和结果名称）
   - 为预览卡片添加毛玻璃效果样式（`.result-preview-card`）：半透明背景、`backdrop-filter: blur(4px)`、文字使用 `filter: blur(2px)` 轻微模糊，底部叠加"完成测试后解锁 🔓"提示文字
   - 在 `style.css` 中新增热门结果预览相关样式：卡片容器横向 flex 布局、单个卡片的毛玻璃效果、模糊文字、解锁提示
   - _需求：2.1、2.2、2.3、2.4_

- [ ] 5. 实现结果页"你可能还想试试"推荐功能
   - 在 `components.js` 中新增 `getRecommendedTests(currentTestId, category, allTests)` 辅助函数：优先选择同分类的其他测试，不足时从其他分类随机补充，排除当前测试，返回2-3个推荐测试对象
   - 修改 `renderResult()` 函数，在操作按钮（`.result-actions`）和分享卡片区域之间插入推荐区域 HTML：标题"✨ 你可能还想试试"+ 2-3个迷你推荐卡片（每个包含 emoji、测试名称、题目数量、"去测试 →"按钮），卡片带 `data-action="open-recommend"` 和 `data-test-id` 属性
   - 推荐区域初始 `opacity: 0`，通过 JS 在渲染后延迟500ms添加 `.visible` 类触发淡入动画
   - 在 `style.css` 中新增推荐区域样式（`.recommend-section`）：淡入动画、迷你卡片的 flex 布局、悬停效果
   - 在 `main.js` 的模态框事件委托中新增 `open-recommend` action 处理：获取 testId 并调用 `openTestIntro()` 打开推荐测试
   - _需求：3.1、3.2、3.3、3.4_

- [ ] 6. 实现答题过程视觉增强（涟漪动效 + 题号翻转 + 分析过渡页 + 进度条弹性）
   - 在 `style.css` 中新增选项涟漪动画样式（`.ripple-effect`）：使用 `::after` 伪元素实现从点击位置向外扩散的圆形波纹（紫色半透明，0.4秒），通过 CSS 变量 `--ripple-x` 和 `--ripple-y` 控制位置
   - 在 `main.js` 的 `handleOptionSelect()` 函数中，在选项按钮上添加涟漪动画：获取点击位置相对于按钮的坐标，设置 CSS 变量，添加 `.ripple-effect` 类，动画结束后移除
   - 在 `style.css` 中新增题号翻转动画（`.question-number-flip`）：数字从下方滑入的 translateY 动画（0.3秒 easeOut）
   - 修改 `components.js` 的 `renderQuestion()` 中题号显示部分，为题号数字添加 `.question-number-flip` 类
   - 在 `style.css` 中新增"分析中"过渡页样式（`.analyzing-overlay`）：全屏居中布局、旋转加载动画（CSS spinner）、渐变文字
   - 在 `main.js` 的 `handleOptionSelect()` 中，当完成最后一题时，先在 `modalContent` 中渲染"分析中..."过渡页（旋转动画 + "正在分析你的答案..." 文字），延迟约1.2秒后再调用 `showResult()`
   - 修改 `style.css` 中进度条 `.progress-bar-fill` 的 `transition` 属性，改为 `transition: width 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)`，实现弹性过冲效果
   - _需求：4.1、4.2、4.3、4.4_

- [ ] 7. 页脚签名恢复
   - 修改 `index.html` 中页脚的 `.footer-bottom` 区域，在免责声明 `<p>` 标签下方添加签名行：`<p>由 <a href="https://with.woa.com/" style="color: #8A2BE2;" target="_blank">With</a> 通过自然语言生成</p>`
   - _需求：5.1、5.2、5.3_

- [ ] 8. 集成测试与整体调优
   - 验证结果页完整流程：答题完成 → 分析过渡页 → 匹配度圆环动画 → 维度条形图展开 → 推荐区域淡入
   - 验证测试介绍页：参与人数滚动动画 → 热门结果预览毛玻璃效果 → 开始测试按钮
   - 验证推荐测试点击：点击推荐卡片 → 打开对应测试介绍页
   - 验证答题涟漪动效、题号翻转动画、进度条弹性效果
   - 检查所有新增 CSS 动画在移动端的表现，确保流畅无卡顿
   - 确保所有模块导入导出正确，无控制台报错
   - _需求：全部需求的集成验证_
