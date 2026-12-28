# 同一把写锁里的下一次选择

MQD-238。独立复核 4a626e0（五项 8c283438）时发现，改选成功后锁仍在手上，中间一次拒绝会使下一次请求直接使用拒绝结果。原先已有重试入口，但程序没有执行用户刚选的操作。

|故障与后续选择|[改前 Chromium](before.jsonl)|改后五项 b5d68898|
|---|---|---|
|拒绝一次改选，然后取消保存|剩下 B，没有调用删除|[实际删除](deny-write.png)，刷新无稿|
|拒绝一次清除，然后选 D 并重新勾选保存|[仍是 B，勾选消失](before.png)，没有再次写入|[成功保存](deny-clear.png)，刷新续答选中 D|

[Chromium](chromium.jsonl) 与 [WebKit](webkit.jsonl) 用真实键盘事件、存储及两页 Web Locks。为了稳定控制顺序，只暂停第一笔成功写入后的 16 毫秒释放计时器，中途注入一次异常，再验证另一页暂时拿不到锁。实测不能估算普通操作的发生频率。

将持锁状态与操作结果分开。没有新请求时不会自行重试。每次操作前仍要核对原文。无 Web Locks 时只能逐次乐观比较，单次调用分别返回自己的回执，不能保证多页原子写入。

## 反例与交叉核验

- 新增前六个存储用例在 4a626e0 四败两过。没有锁时，同一调用栈内的第二次操作即使被拒也复用了第一次成功。另两个对照要求发现删除或改写后，即使后来又读到原文也不能清除。
- 首稿 f07c6a92 双内核两次拒绝已过，但再延迟锁管理器的返回，新增单测得到 true，预期 changed。最终版在读取差异时立即记录冲突，拦住结果送达前的后续操作。该时序由替身控制。
- 五项各 9 条独立模拟。改前[控制释放](controlled.json)和[原计时器](native.json)各有 10 条失败。改后[控制释放](after.json)与[原计时器](after-native.json)均无异常。[退出、交卷等 44 种组合](edges.json)也在每项上核对。均为理论覆盖。
- 原回执模拟在首稿压力下第 31 次检查前，3 毫秒的测试回调错过 16 毫秒的窗口。改成控制释放、断言共享并保留先结束的对照。[最终 35 条](batch.jsonl)通过。独立脚本另有未调整计时的运行。

## 复验

用受测制品及相应源码。截图目录应已创建且为空。诊断程序 last-intent.mjs 记录每组 affected，逐组应为零。Chromium 改前退出 1，改后两内核均应为 0。

```sh
D=docs/evidence/v423/intent
node --test tests/ci/product-storage.test.mjs
node "$D/last-intent.mjs" "$FIVE"
node "$D/last-intent.mjs" "$FIVE" --real-time
node docs/evidence/v420/check/edges.mjs "$FIVE"
MQ_EVIDENCE="$OUT" node "$D/active.mjs" "$FIVE" .
MQ_INTERNAL_WEBKIT=1 MQ_EVIDENCE="$OUT_WK" node "$D/active.mjs" "$FIVE" .
```

最终制品还复跑了 [Chromium](receipt-ch.jsonl) 和 [WebKit](receipt-wk.jsonl) 的成功、删除拒绝、占用三种回执。实际删除、重试与刷新均过。Node 五个文件 product-storage、product-content、product-expansion、internal-candidate、candidate-guide 共 126 项通过。两份浏览器诊断文件补正了省略可选源码路径时的相对目录，以上实测均显式指定源码。
