# MQD-119 · 同一文档中多级返回后刷新

183e4c3 的预览增加了一层浏览器历史。在 183e4c3 的质量运行 52563659768，作业 162637176423 两次关系练习都在第 190 行 page.reload 崩溃。90a86d5 干净检出同样复现。[初始日志](before.tap)与[等待报告后重试](continuous.tap)保留首错，移除本机前缀和颜色控制符。

## 最小对照

用同一套 Playwright 1.56.1 与 Linux WebKit 26.0。QA_BROWSER_DIR 设为安装 Playwright 的包目录，在仓库根执行以下命令。静态页只提供三个按钮，既不加载心测，也不读写存储。脚本分别记录每种组合的结果，需读 crash 字段，退出码不能视为浏览器通过。

```sh
node docs/evidence/v436/webkit/control.mjs
node docs/evidence/v436/webkit/variants.mjs
node docs/evidence/v436/webkit/boundary.mjs
```

[第一组](control.jsonl)直接进入详情再做两轮预览返回，或从目录重开详情但不预览，均可刷新。从目录重开后增加一轮或两轮预览返回，再刷新就崩溃。换成页面内 reload 或重新导航到该 URL 仍崩溃。[第二组](variants.jsonl)只打开一次详情也可复现。空状态、片段、不同路径和 replaceState 均未消除。[第三组](boundary.jsonl)在开始两轮预览前从同一上下文重新访问详情地址通过，用刷新代替这次访问仍崩溃。这些结果只说明纯静态页也受影响，无法推断设备 Safari 的表现。

## 恢复连续操作

90a86d5 的质量运行 52565059754 作业 162642023909 重现上述失败。2173f84 的分段实验仅用于定位，现已移除。当前实现从应用内进入时不为卡面额外压入历史。两种内核均连续运行目录、退出、重开、两轮答题和邀请下载、返回、焦点与刷新。命令如下。

```sh
node --test tests/ci/product-relationship-browser.mjs
MQ_INTERNAL_WEBKIT=1 node --test tests/ci/product-relationship-browser.mjs
node docs/evidence/v436/webkit/flat.mjs
node docs/evidence/v436/webkit/share-refresh.mjs "$FIVE"
node docs/evidence/v436/webkit/related.mjs "$FIVE"
```

[纯静态对照](flat.jsonl)运行十组。真实五项从直达或目录开始，[90a86d5](share-before.jsonl)与[改后](share-after.jsonl)分别记录刷新结果。再用狐狸 3421422313 继续探索幸福来源 344134，[只改目录路径](related-before.jsonl)仍有两处失败。[扩展到已知上一页后](related-after.jsonl)，两内核的 Esc 和 Chromium 后退均通过。Linux WebKit 26.0 后退能看到两个方向各得 8 分且存储为空，但随后刷新崩溃，最后一条命令因此退出 1。此路径与原多级后退风险保留 MQD-119，设备 Safari 未验。

运行 node docs/evidence/v436/webkit/reload-parent.mjs "$FIVE" 补测[先刷新介绍及先后退再前进](reload-parent.jsonl)。9132d66 两个内核共六组都能从分享返回本次报告。Linux WebKit 26 的这两种变体再次刷新崩溃，保持未解。临时分段运行 52566585611 在暮光故事 169 行刷新失败，9132d66 本地 MQ_INTERNAL_WEBKIT=1 node --test tests/ci/product-twilight-story-browser.mjs 两组均通过。
