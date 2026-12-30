# MQD-267 · 从目录进入时保留已答题目

Chromium 在 320 × 568 连续触摸时，两次按下和抬起都可发生在灵魂动物卡片。第一次点击打开介绍，第二次点击在同一位置重新命中「清除并重新开始」。[V4.39](old.json) 的两题草稿被删除。[dddcbfd](new.json) 只把来自同一编号的按下关联到该次点击。拦截后焦点回到标题，回车不清除，稍后主动重开成功。

以对应版本的 five 制品执行 `node docs/evidence/v440/catalog.mjs "$FIVE"`。用虚构答卷保存第一题 C 和第二题 B，取得存储锁后核对整条记录。两次点击如依次完成或第二次未命中清除，脚本报未覆盖。该项是受控的 Chromium 事件排序实验，真机体验待验。

`node --test tests/ci/quiz-attempt-lifecycle.test.mjs` 同一套断言对原源码 11/12、修后 12/12。交错点击、取消、异位选择与兼容鼠标事件分开验证。[六套制品](profiles.json) 除清单仅 js/quizModal.js 有变化。工作台入口和检查快照跟随 v32，五份静态资源与模板未变。

## 交付检查

脚本 40ecc47，指南 71482c3。[Windows 八入口](windows.json) 52713523132 与 [Linux 实启](launch/plan.json) 分开验。三个前台进程实际响应正确，Ctrl+C 后退出 0、端口关闭、临时目录清除。v32 [完整输入](v32-input.json) 和角色旅程 [Chromium](role-v32-0.jsonl)、[WebKit](role-v32-1.jsonl) 均退出 0。[同址升降级](rollback/events.jsonl) 依次用 V4.39、V4.40、V4.39、V4.40。复现脚本从 v436/rollback/rollback.mjs 应用 [差异](rollback/previous.patch)。运行 `node docs/evidence/v440/assert.mjs` 只核归档。

[继续探索](exploration.json) 在 Chromium 中按 3421422313、444314、344134、4141143、11111 完成五项，预览分享再返回。分别打开其余四个介绍，Esc 后原卡片获得焦点，三种布局共 60 条。另测缓存恢复，Chromium 完整浏览器报告 no-store，WebKit 也未观察到产品页 pageshow.persisted 为真。该场景未覆盖。

[质量作业 52712725909](quality-52712725909.json) 为 dddcbfd 的 workflow_dispatch 首次运行。6 组成功，独立制品 163138706618。five 双核各 16 项连续输入，five 和 v32 双核各 47 项草稿冲突，4 项持锁检查。
