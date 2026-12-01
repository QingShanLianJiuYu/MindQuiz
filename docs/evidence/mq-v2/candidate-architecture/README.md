# P05 精品目录独立制品的代码边界审计

审计基线 `c5fdc5a3a1dad511e5e3fdef5180641b196d1435`。候选 `js/main.js` 的 SHA-256 为 `6001f1efe70b236317df51090383f08b6b9d6bcd8fa958084f2f3d8aef313476`。它与已有静态包装原型采用的 `ce877f6` 主入口逐字节相同。两版间相关运行时文件差异仅在候选制品闭包之外的 `js/whimsy.js`。下面是独立源码追踪和既有制品的字节比对，原型的浏览器执行由原评审人保留。 [受测源码](https://github.com/QingShanLianJiuYu/MindQuiz/blob/c5fdc5a/js/main.js) · [独立导入和调用图](import-proof.json) · [复核脚本](inspect-imports.mjs)

## 当前边界的事实

`main.js` 的静态闭包含 14 个 JS，和 `stage-public-site.mjs` 的旧版 JS 允许列表逐项一致。旧版库 `data.js`、账户、API、支付、历史和奖励模块在页面执行分支选择前就已载入。`auth.js` 的模块初始化还会注册 BroadcastChannel 与恢复监听器。精品入口不主动初始化帐号的流程事实，不能用于证明现脚本的实体不存在这些能力。受支持的开发主入口若考虑全部显式动态分支，共可到达 40 个 JS。 [旧版暂存白名单](https://github.com/QingShanLianJiuYu/MindQuiz/blob/c5fdc5a/scripts/stage-public-site.mjs#L8-L16) · [主入口静态导入及加载](https://github.com/QingShanLianJiuYu/MindQuiz/blob/c5fdc5a/js/main.js#L131-L168) · [帐号模块初始化](https://github.com/QingShanLianJiuYu/MindQuiz/blob/c5fdc5a/js/auth.js#L15-L65)

五项精品实际内容侧的最小现成 JS 闭包为九文件。`productContent.js` 只拉两份扩展题库，`productView.js` 只拉美术、品牌和分享，`productShare.js` 只拉美术和品牌；`productStorage.js` 和 `tests.js` 均为叶子。它与旧版静态闭包的唯一交集是 `tests.js` 的共享 `TestEngine` 和诊断函数。分析器读取了精确归档的实际 ImportDeclaration、re-export 和字面量 ImportExpression，验证所有相对目标存在。现有原型制品的 32 文件中，九个 JS、两份现成 CSS、18 个现成图片共 29 文件，与 `c5fdc5a` 归档及原型清单均逐字节一致。余下三项为原型生成的 HTML、薄 shell CSS 和实验入口。该实验入口用于验证可行性，正式抽取要从源文件移走相同实现，避免两套控制器。 [闭包](import-proof.json) · [现有候选视图](https://github.com/QingShanLianJiuYu/MindQuiz/blob/c5fdc5a/js/productView.js#L1-L4) · [候选题库](https://github.com/QingShanLianJiuYu/MindQuiz/blob/c5fdc5a/js/productContent.js#L1-L4)

大五和职业分别在共同页面流程上额外需要 4、3 个静态模块，两个分支共用评分和报告渲染器。逻辑额外需要 3 个。记忆、双席位和决策分别依附各自已经独立的控制器，共享启用 `stageBar` 后静态子图为 8、8、6 个 JS。这里是各选中分支独立的静态子图。三组库门控与独立控制器门控都保持在当前本地启动器。精品制品只从明确的精品入口启动，受控研究模块不成为此入口的静态依赖。 [研发动态入口](https://github.com/QingShanLianJiuYu/MindQuiz/blob/c5fdc5a/js/main.js#L1523-L1595)

## 现有职责和拟定唯一归属

| 当前源码 | 当前绑定及不变量 | 拟定归属 |
| --- | --- | --- |
| `main.js` 145–189、238–354 | 一个 `TestEngine`，`currentTestData`、`currentAttempt`、关闭计时器、模态视图序号和返回焦点。关闭先取消尝试，研发报告可立即清掉 DOM，再执行原 350ms 动画。`requestAnimationFrame` 回调按模态视图号校验。 | 从真实源码移动到共享答题流程模块。使用已有节点和标准浏览器接口。仅保留一次绑定和一次状态初始化。不同模式下退出说明和研究即时清理交给窄回调。 |
| `main.js` 359–452、454–517 | 路由先按模式找定义。开考取 `createOperationKey()` 和 `getAuthRevision()`，开始动作随后装入引擎。`isCurrentAttempt` 同时校验对象、题库身份、账号版本和模态是否活动。旧版点击后 600ms 自动前进，候选和共享研究手动「下一题」。候选/研究返回保留选择。 | 共享流程持有尝试与防旧动作检查。旧版专用适配提供账号版本和账务操作键，保留自动前进、取消回退值和声效。候选控制器和研究描述不引用 `auth` 或 `api`。每个控制器独有的本次尝试对象和视图号仍负责本地作废。 |
| `main.js` 582–629 | 评分前检查当前尝试和完成性。研究从现有索引状态转换为稳定题项与选项键，调用其专用评分，随后重置引擎，再渲染研究报告。旧版和精品计算同一 `TestEngine` 的各自题库，先到 `submitting`，保留当前异常和缺答恢复提示。 | 保持唯一共享完成时序，评分及后续呈现由现有三类接口各自完成。把 `scoreResearchAttempt` 窄化为研究适配负担。 |
| `main.js` 519–580、631–701 | 旧版账务需账号初始化、确认、积分重试及售罄回退。每个 `await` 后检查还是同一尝试，完成后历史最多写一次。锁定报告、免费额度和旧分享奖励属旧版。 | 旧版适配和现有 `history.js`/`paywall.js`。保留 `stillViewing`、相同 `attempt.id` 派生和消费顺序。无代码进入精品制品。 |
| `main.js` 703–859 | 精品草稿按主动开关保留，回复失败给面向用户提示。报告必须先用当前答案构建证据，再删草稿和渲染。保存是显式动作，`productStorage.js` 86–89 校验 `testId` 和三版本相同。分享相对本地 origin、默认邀请、过期下载只在同一尝试及同一报告节点仍显示时导出。 | 精品控制器。报告版本校验及存储格式一次也不重写。继续使用 `productContent.js`、`productView.js`、`productStorage.js` 和 `productShare.js`。下载的 `pendingView` 和 `stillSharing` 保留。 |
| `main.js` 878–895、992–1192、1353–1440 | 卡片、overlay、模态点击及历史监听目前混在主模块顶层。研究连点有逻辑专用条件，键盘支持现有五选项与部分详情焦点。目录 `pushState`、`popstate`、陌生详情页、返回目录都走同一个模态生命周期。研究进页不读候选历史；主动退出进入普通目录时可按既有行为读历史。研究 `pagehide` 即关闭，BFCache 返回重进研究介绍。 | 共享处理通用按钮和键盘。每个挂载仅装一组事件。精品目录/历史事件和路由只在精品控制器，旧版历史和支付/分享动作只在旧版适配，显式研究描述保留专门的连点和焦点规则。研究完成分支没有草稿、摘要、导出或分享接口。 |

精品页面骨架需保持 `productView.activateCandidateView()` 当前使用的 `.hero-banner`、`#nav-logo` 所在 `nav`、`#tests-section`、`#history-section`、`footer` 及其子层级。共享答题流程另需 `#test-modal`、`#modal-overlay`、`#modal-content`，目录和历史分别有 `#test-cards-grid` 与 `#history-container`。候选壳的最小 CSS 保持 `hidden`、焦点、滚动、进度和模态状态语义。先装样式再挂载直达详情，原短屏启动缺陷有专门浏览器夹具。 [现状骨架消费](https://github.com/QingShanLianJiuYu/MindQuiz/blob/c5fdc5a/js/productView.js#L35-L77) · [主入口 DOM](https://github.com/QingShanLianJiuYu/MindQuiz/blob/c5fdc5a/js/main.js#L179-L189)

## 最小可维护迁移与回滚

1. **先移动共享答题流程。** 在单独提交中从 `main.js` 移走上述共享状态、开关模态、完成校验、通用题步和动作一次绑定。保留 `TestEngine` 和 DOM 行为。新模块只需要 `tests.js` 与浏览器标准接口。继续使用原数据和控制器，先复跑同一个精确双模式运行环境。旧版适配保留所需的帐号版本、操作键、声效、旧答案回退和 `finishResult`。对接接口只暴露各模式现实已有的职责。现有执行关口及副作用时序先保持。新共享 JS 若由旧入口静态引用，显式加入其暂存白名单并验证此次增加，原 17 文件以外无需其它旧源文件。单独撤销此提交即可回到原共同流程。
2. **再移动精品控制器。** 从 `main.js` 剪切候选目录/路由、报告、草稿、历史和分享动作，形成独立 `productController` 入口。`main.js` 在当前既有旗标入口下动态加载，调同一共享模块。开发运行器继续按原顺序传入严格门控好的可选研究描述，包括 `path/test/attribute/score/renderIntro/renderReport/renderVisual`。描述缺省就是五项精品。`big-five`、`career-interests` 和 `logic-challenge` 只按已有精确路径及标记注入。三个已经独立的记忆、双席位、决策分支继续经原 `mountStandaloneCandidate` 启动。证据通过后再删原地不再引用的分支。第二步的回滚将这些候选动作还原到原主体。
3. **最后建立封闭制品入口。** 用一条显式 ES module 入口引用同一精品控制器，再配精简候选 HTML，开发环回验证可先使用现有原型的静态壳作参照。新入口无需载入 `main.js`、旧 `data.js`、帐号、支付或任何可选研究。制品只从明确的候选路径启动。构建白名单独立于旧发布包，按实际图走字面量导入并验证每一文件的已审资源。保持现有旧版发布用法和输出选择。生成器的文本裁切实现停留在一次性实验。回滚只删除精简入口、该壳和局部打包接线。两个运行入口仍共用前两步经过验收的状态流程。

没有数据库迁移或存储键升级。五个重复 bare slug 必须按入口和保存区域继续区分。研发门控判断留在已有精确主控处。避免把普通页面的付费按钮、账户修订和旧批量统计装进通用接口。若两模式的共有初始化无法用已有小边界表达，先完成一个较小阶段，保留原界面逐步迁移。 [静态模块及控制器调用边](import-proof.json)

## 延续冻结门槛

- 迁移前保存最近一次完整受测提交、`c5fdc5a` 冻结源图、精确文件摘要和生成前后来路。阶段验证允许主入口和明确新增模块发生变化，其余现成内容、样式、图像与独立评分文件逐 SHA 验证。小包装需要明确生成文件清单，与已有 29 份可比较原始资源校验分开。单独检查静态 JS 闭包不含 `main`、旧库、登录、付费、充值、服务器、实验研究数据与未核权历史资源。动态导入只在授予其能力的开发入口内，实际浏览器请求独立检查。
- 复跑完整普通候选、小屏 CSS 就绪、五个真实详情直达、旧摘要只读、显式摘要、草稿 24h、存储失败、两类分享、导出与旧回调。继续通过 `product-storage` 与内容契约的正反条件。候选-only 壳借用原有的完整产品浏览器夹具，明确标注无帐务或联网依赖后的适配条件，保持各断言的用户行为意义。
- 旧版正常主页同 30 个入口、11 条可靠性、真实本机账号、后台模拟、API、旧展示、额度和积分流原样回归。旧站白名单的任何新增纯模块单独列出。研究跑两个量表、正误、三条独立候选和加载失败恢复以及当前所有 64 个门控组合。用现有焦点、前后台、退出、防多次触控的负例复跑。其入口与静态资源在精品制品实跑时保持不可达。
- 在检查点区分精确冻结回归、已观察原型和正式许可。独立制品在证明精确候选并完成权利、部署、数据政策和既有权益签收前仍是本地成果。原型不代表生产发布结果。

以 Node 22 复算。将 `c5fdc5a` 解包到第一个目录，第二个目录使用制品复现脚本打印的临时路径。

```sh
node --expose-internals inspect-imports.mjs /path/to/source-c5fdc5a /path/to/p05-reproduction
```
