# P05 独立精品制品复用真实模态模块

隔离源提交为 `b6bb64e7fa42d4e4448b6a67d81d30169d97cc93`。原 `ce877f6` 原型、原证据目录及其 32 个制品文件都通过事后摘要对照。本次只在独立副本改变源码投影。它直接读取被冻结的 `main.js` 导入和 `createQuizModal` 绑定，生成入口的关闭动作只调用模块并保留候选业务清理。生成入口没有重复的标题焦点函数、打开动效 RAF、旧模态视图号、返回焦点或关闭计时状态。 [验证工具补丁](reuse-modal.patch) · [原证据核对](original-subset-unmodified.log)

| 项 | 原本地原型 | 复用真实模态后 |
| --- | ---: | ---: |
| 制品文件 | 32 | 33 |
| 静态 JS 闭包 | 10 | 11 |
| 累计字节 | 1,548,053 | 1,548,836 |
| 生成的 `candidate-entry.js` 字节 | 23,309 | 21,877 |

只替换生成的 `js/candidate-entry.js`，只增加一份 `js/quizModal.js`，其它 31 个文件逐字节不变。新制品中 30 个文件与精确源字节一致。主入口 SHA-256 从 `6001f1efe70b236317df51090383f08b6b9d6bcd8fa958084f2f3d8aef313476` 变为 `1088fa271bea05dd07c8e29c9c12ea00fd3e2316ba2b48b8c345ee0c2228e22f`。模态文件 SHA-256 为 `cb8e012d09018ae1a11947a862d71605160292c1874d6e3da6c67bddfc772caf`。第二次隔离构建的清单字节相同，故意改变模态文件会在制品目录创建前拒绝构建。 [制品清单](artifact-manifest.json) · [大小、哈希与交集](payload-comparison.json) · [构建重放](rebuild.jsonl)

真实 ES import/re-export 的静态闭包包含新增 `quizModal.js`。模块没有下一层依赖。候选制品没有可变动态导入，也没有旧主入口、旧题库、账户、支付或可选研究 JS。独立运行同一精确提交的旧版默认暂存得到 18 个文件。两套制品中的 JS 交集只有 `tests.js` 和 `quizModal.js`，两个共有模块的字节来自各自同一源码。默认暂存的四条原校验都通过。第一次测试缺少只用于“显式开关允许管理与充值”的源夹具，恢复精确 `admin.html` 和 `recharge.html` 后四条通过，两文件均不进入默认产物或精品制品。 [旧版独立清单](legacy-stage.json) · [暂存用例](legacy-public-files.tap) · [首次缺夹具](legacy-public-files-missing-fixtures.tap)

## 实跑验证

- 在环回服务器对候选制品实际执行 70 次 HTTP 检查，得 `302×2`、`200×12`、`404×52`、`405×4`。各研究路由和 25 个旧版独有 ID 不可达。
- 桌面 1280×800 和移动宽度 390×844 各走五个实际旅程。每条包含真实详情直达、作答、正确的报告与并列／近分、分享预览、手动保存摘要、再次读出和主动清除。十条通过，264 个浏览器请求皆为同源 GET，零查询参数、API、XHR、WebSocket 或浏览器异常。
- 在同一制品的 1280×800 和 320×600 运行额外模态实验。键盘打开后焦点及 `aria-labelledby` 均指向介绍标题。349ms 时面板仍在，350ms 隐藏并返回起始卡片焦点。用合成历史事件制造新详情与旧关窗交错，新详情在最后仍获焦点且保持开放。两次通过。 [70/10 原始断言记录](observations.json) · [模态时序](focus-timing.jsonl) · [汇总](spike-summary.json)

测试用 Chromium。入选制品仍供本地技术判断，正式品牌与内容权利、部署和用户数据政策根据各自门槛签收。

复制早前证据目录到新工作目录，在副本应用 `reuse-modal.patch`，再用 Node 22 和现成 Playwright 环境运行。原先的 `serve.mjs`、`verify.mjs`、两份壳文件与继承脚本直接复用。补丁可还原为原证据目录的精确文件。 [补丁验证](patch-verification.log)

```sh
git apply /path/to/reuse-modal.patch
MQ_SKIP_INHERITED=1 bash reproduce.sh /path/to/MindQuiz
```

## 下一段可独立抽取的共享流程

共享模态已经隔离自身视图号。下一段应仅移动答题尝试所有权与题步延迟任务。冻结 `main.js` 235–241 行的 `cancelAttempt` 和 345–382 行的 `startAnswering`、`isCurrentAttempt`、`showCurrentQuestion` 前半段都操作同一个尝试对象和 `advanceTimer`。404–459 行旧版选择后调度 600ms 前进，回调要求尝试对象、当前题库身份、可见视图、题步序号及当前题索引一致。精品及共享研究采用手动下一题，取消、当前尝试校验和题步作废仍真实共用。这些同一状态和防旧任务操作也仍出现在临时生成入口。

1. 移动唯一的当前尝试引用、取消与重置、题步序号、停止或兑现已安排前进任务。共用 `TestEngine` 的实例与既有选择记录，保持创建、点击、退出和回退顺序。模态可见状况通过现有调用提供，题步作废依旧和模态视图作废分别管理。先保留各模式 `showCurrentQuestion` 的渲染及前进、回退、提交策略。
2. 旧版告诉共享流程是否继续遵守捕获的真实账户版本，操作 ID 只生成给既有记账与重试路径。旧版继续决定响铃及 600ms 自动前进。精品继续显式操作下一题、仅主动保存草稿和摘要。研究继续选择稳定题项和专用评分，结果及清理由原控制器负责。这次保持账户、存储、审计和历史格式。
3. 在同一提交移除原处的共享执行片段，再用原主入口和封闭制品同时复用新模块。冻结正常游客、提示与回退、双击、旧计时器、候选工件、账号和研究用例。新文件一处边界加入两个允许清单。撤销这一提交应恢复本次已验证的静态闭包及旧调用，无兼容数据迁移。题库路由、评分输出和分享的移转留给各自小步。

当前步骤保留最初 `build.mjs` 的临时源码投影作为验证工具。迁移验收继续以真实源移转以及无第二份控制器为准。 [尝试与题步源代码](https://github.com/QingShanLianJiuYu/MindQuiz/blob/b6bb64e/js/main.js#L345-L459) · [真实模态模块](https://github.com/QingShanLianJiuYu/MindQuiz/blob/b6bb64e/js/quizModal.js)
