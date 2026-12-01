# P05 候选路由职责的小步提取

基线为 `fbb5324ef8e7eace05c71e7b00b28f74b49c7170`。独立试验均在临时副本。功能后来接入 `659f25d` 和 `0ee77fa`。 [组合提交](https://github.com/QingShanLianJiuYu/MindQuiz/commit/0ee77fa)

## 先验证候选页的账号订阅边界

`auth.js` 在求值时挂载四类自动重同步信号。未经初始化的守卫研究页会收到这些信号。原版 Chromium 每个隔离夹具发出一次 `GET /api/user/me`。`auth-resync-only.patch` 在现有进行中会话变更判断后增加 `if (!initPromise && !inited) return;`。在同样的 persisted `pageshow`、BroadcastChannel、存储事件回退和账号不一致信号下，四个新上下文均无 API 请求。初始化进行中和完成后的回查保持相同，退出期间的信号仍合并到退出后的单次回查。已有隐私套件 6/6 和真实本地合成账号流程通过。 [原版信号](../auth-isolation/auth-resync-browser-baseline.jsonl) [修复后信号](../auth-isolation/auth-resync-browser-auth-only.jsonl) [已启用会话对照](../auth-isolation/auth-resync-state-auth-only.jsonl) [隐私测试](../auth-isolation/auth-guard-privacy.tap) [本地账号](../auth-isolation/auth-guard-account.log)

两版实际浏览器 Back 都是重新加载，原文档标志消失，`pageshow.persisted` 为 `false`，均无请求。专项探针允许 Chromium 使用 BFCache，浏览器报告本地响应的 `no-store` 等阻断理由。问题由受控的 `persisted: true` 页面事件确认。这次没有观察到本地实际 BFCache 命中。 [原版](../auth-isolation/auth-bfcache-baseline.jsonl) [修复后](../auth-isolation/auth-bfcache-guard.jsonl)

## 候选路由复用

以下路由补丁以之前的一行账号保护为验收前置。`productRoutes.js` 负责解析介绍页 ID、决定目录和未找到分支、写入 URL、订阅历史导航，以及选择性处理共享研究页面的离开和恢复。现有 `main.js` 的环回与标记检查、三种独立研究控制器、测试查询和渲染，以及服务端路由、HTTP 状态和选项校验仍由既有路径负责。接口为一次创建、一个挂载和两个 URL 方法。挂载从既有入口接收三个短 DOM 回调，启用共享式研究时再传一路清理回调。

| 方案 | 结果 |
| --- | --- |
| 只抽取 URL 匹配 | 保留两份历史写入和事件顺序，无法消除已观察到的投影片段。 |
| 共用候选路由模块 | 守卫内动态载入同一模块，独立精品包静态载入源文件。`main.js` 只留适配，独立入口没有 `popstate`、`pagehide`、`pageshow` 或 `history.pushState/replaceState`。 |
| 一次迁移候选完整控制器 | 还会移动作答、报告、历史及跨模式条件。将来要移除全部临时源码投影，仍需继续抽取真实源控制器。本次路由职责可以单独迁移。 |

候选包由 34 增至 35 文件，静态 JS 由 12 增至 13。原 33 个文件字节一致，入口减 187 字节，路由模块增 1,197 字节，总增 1,010 字节。守卫和精品共用的路由模块源字节精确一致。旧版默认名单仍为 19 个文件，路由模块不进入旧制品。相对账号保护后的对照仅 `main.js` 入口文件改变。 [尺寸和版本](results/summary.json) [旧版名单](results/final-legacy-proposed.json) [白名单回归](results/final-legacy-public-files.tap)

## 实跑

- 守卫账号保护后和再加入路由复用后各得到 15 条一致结果。每边七条 HTTP 记录覆盖默认关闭和六个分别启用的组合，八条浏览器记录覆盖双视口的介绍页直达、原生同文档 Back/Forward、缺失 ID、三种共享研究的恢复和三种独立研究的直达。各阶段无 API。研究无存储变动，普通候选未启用保存时保留原有清除旧草稿调用。在两种界面分别验证新的尝试回到题 1、没有旧选择和自动历史。
- 守卫直接访问格式正确但不存在的 ID 仍返回 HTTP 200 并显示未找到。精品包仍由服务端返回 HTTP 404，同文档历史遇到该路径仍显示相同的友好提示。另有 70 条独立精品 HTTP 检查、10 条完整评分与分享／摘要流程、两条焦点竞态通过。精品实际浏览器 288 个请求皆为同源 GET，无数据 API 请求。
- 从旧版名单制品实际跑通五套访客浏览器流程，没有请求新增路由文件。再建精品清单逐字节一致，改变路由模块哈希的夹具在生成制品前被拒绝。 [守卫对照](results/auth-only-routes.jsonl) [守卫提案](results/proposal-routes.jsonl) [精品路由](results/isolated-routes.jsonl) [精品独立检查](results/artifact-verify.jsonl) [焦点和时序](results/artifact-focus.jsonl) [旧版访客验证](results/legacy-guest-summary.json) [重建](results/artifact-source-proof.log)

请按账号前置、候选路由、独立制品验证脚本的顺序评审。源码两个补丁可一同正反验证，也能独立回滚路由。在冻结提交的归档中应用前两个补丁后，用第三个补丁修改早前 34 文件制品 `build.mjs` 的副本，指向提案源码目录，并运行原校验器与 `route-browser.mjs`。 [账号前置](auth-resync-only.patch) [路由源码](route-lifecycle.patch) [独立构建器](artifact-route-reuse.patch) [正反应用](results/patch-proof.log)

接入后的 `0ee77fa` 路由模块、主入口和运行器与隔离试验逐字节相同。账户模块只有解释注释差异。独立精确浏览器六条通过，其中环回 HTTP 代理实际让新文件先返回 503。320×600 首屏焦点落在恢复标题，真实触控刷新取得原服务 200 后出现五张卡。已核实直达、未知 ID、导航及独立决策入口。实际默认旧暂存文件范围仍为 19，普通旧页没有请求路由模块，直接请求新文件返回 404。 [精确集成](integrated/route-proof.json) · [短屏恢复](integrated/recovery-320x600.png) · [默认文件核对](exact-legacy/diff.json)
