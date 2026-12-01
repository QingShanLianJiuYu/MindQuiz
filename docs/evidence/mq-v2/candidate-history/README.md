# P05 候选本机历史小步提取

基线为 `0ee77fa63ffa1c72d8b9ba72c57309a17ecc2bc3`，源码提取已提交 `1b55a5dbbd2480826417d80f39887b079dbd6c01`。守卫预览和闭合制品共用实际 `productHistory.js`。比较用的源码、工具和浏览器测试均在临时副本执行。

`mountCandidateHistory(container, openRecord)` 接管候选摘要列表、状态提示、点击打开、主动清除和清除后焦点，并返回现有刷新动作。它只直接依赖现有存储和视图。唯一应用回调在打开摘要时取消上一尝试、更新引用、渲染摘要并打开模态。完整报告的保存入口、结果与分享状态、旧版历史处理及持久化格式沿用原行为。守卫仅在候选启动时动态加载模块。独立精品包静态载入同字节文件，投影入口已移除相同的历史事件和状态代码。

只提取历史列表渲染仍会复制提示状态、点击清除和摘要读取。完整报告和分享还需要传递答题阶段、异步下载守卫、焦点和多个渲染动作。历史模块具备连贯职责，现阶段只需一个状态回调。

| 项目 | 前一步 | 本次提案 |
| --- | ---: | ---: |
| 独立精品文件 | 35 | 36 |
| 静态 JavaScript | 13 | 14 |
| 默认旧版文件 | 19 | 19 |

精品生成入口减少 985 字节，历史模块增加 1,216 字节，总计增加 231 字节。原有 34 个文件字节一致。默认旧版 19 个文件清单相同，除入口之外其余 18 个文件字节相同，默认制品没有新增历史模块，实际访客流程 5/5。 [摘要和来源](results/summary.json) [默认旧版清单](results/legacy-proposed.json) [旧版白名单四项通过](results/legacy-public-files.tap)

## 实跑

- 原守卫预览、提案预览和提案闭合精品各跑四条 Chromium 路径，行为断言一致。手动保存仅写入名称、版本等摘要，刷新后可打开摘要和测试介绍，成功清除后焦点落到历史标题且刷新后仍为空。独立注入读取、写入及移除拒绝。读取失败显示提示。保存失败保留报告和分享。清除失败保留原摘要、焦点、可打开和刷新后的内容。
- 三套浏览器测试均无 API 请求，旧访客历史夹具未被修改。启用的共享研究期间未读写候选历史。退出回目录后原版和提案各读一次，无 API。
- 精品独立 70 次 HTTP 检查、十条完整旅程、300 次同源浏览器 GET。重建产生一致清单，在历史模块哈希漂移时提前拒绝。 [原预览](results/baseline-history.jsonl) [提案预览](results/proposal-history.jsonl) [精品](results/isolated-history.jsonl) [研究范围](results/research-proposed-history.jsonl) [独立验证](results/artifact-verify.jsonl) [重建](results/artifact-source-proof.log)
- 从精确提交重新解包的四条历史和一条研究边界通过，包括研究期零历史读取、离开时一次读取及全程零 API。独立复核另有三条交互，验证委托点击、清除失败和历史隔离。 [精确历史](results/integrated-history.jsonl) · [精确研究](results/integrated-research.jsonl) · [独立复核](results/independent-history.json)
- 同一精确提交的 22 个完整回归进程全部退出 0。 [全量](final/final-regression.json) · [退出](final/final-exits.jsonl)

源码补丁仅三个文件。另有一份工具补丁应用于前一步精品构建器副本。源码与工具分别执行正向应用、字节比较及逆向恢复。本地隔离制品仍使用临时源码投影，可用于检查代码复用，正式发布及消除其余投影应单独评审。 [源码补丁](candidate-history.patch) · [构建器补丁](artifact-history-reuse.patch) · [正反应用](results/patch-proof.log) · [历史复验脚本](history-browser.mjs) · [研究边界脚本](research-history-boundary.mjs)
