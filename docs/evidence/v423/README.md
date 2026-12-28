# V4.23 · 取消保存后能看到清除结果

首稿 4a626e0 解决回执挂起。随后[独立复核](intent/README.md)发现锁内一次拒绝会让下一次选择落空。修订五项 b5d68898、十二项 44a47b5e。下列改前、改后分别指 94beb91 和 4a626e0。

MQD-237。94beb91 已保存第 1 题 C。改选 B 后，在这笔写入返回前取消保存。两次操作共享一次锁请求。写入回调先取走了结果，清除回调以为已有更新请求而返回。清除失败时，[页面停在等待中](before.png)，刷新可以继续原来的 C。清除成功时，记录确已消失，提示仍卡住。先处理这处与本机隐私直接相关的问题，再做团队报告。

|同一操作|改前五项 d764db7a|改后五项 8c283438|
|---|---|---|
|Chromium 141|[三次均不通过](before-ch.jsonl)|[三次通过](after-ch.jsonl)|
|WebKit 26|[三次均不通过](before-wk.jsonl)|[三次通过](after-wk.jsonl)|
|五项存储和页面替身|[25 条重叠失败，10 条对照通过](before-node.jsonl)|[35 条通过](after-node.jsonl)|

浏览器用 375 × 812 视口，两页键盘实答。脚本延迟实际 Web Locks 回调，检查[正常删除](cleared.png)、[注入一次删除拒绝](denied.png)和[第二页持锁](held.png)。核对存储原文、退出提示、重试和刷新。停止保存时让清除操作处理共用的返回值。没有改变锁、记录、计分或保存时限。这些受控时序只能说明问题可以发生。

在锁请求发出前延迟的五条新增场景还包括退出中拒绝删除、重新勾选保存、另一页先改写和交卷清理失败。单独执行新增分组的[十二项 Chromium](v32-ch.jsonl)与[五项 WebKit](five-wk.jsonl)均通过。未把抽测算作完整回归。

独立回退时发现社交第 6 题[引号内外都有句号](../v422/rollback/screens/report-v2.png)。原选项和完整计分不变，仅补引文时去掉内部末尾句号。[实际画面](quote.png)和[两个社交用例](social.jsonl)取自 Chromium 五项。后者只运行 socialBreak，截图时暂时回到常规字号。

## 复验

从对应源码根目录运行。FIVE 与源码必须匹配，QA_BROWSER_DIR 指向已装 Playwright 的目录，OUT 是空目录。改前的两条诊断程序应返回 1。最后一条是完整套件。

```sh
node docs/evidence/v423/batch.mjs .
MQ_EVIDENCE="$OUT" node docs/evidence/v423/receipt.mjs "$FIVE" .
MQ_INTERNAL_WEBKIT=1 MQ_EVIDENCE="$OUT_WK" node docs/evidence/v423/receipt.mjs "$FIVE" .
node tests/ci/product-draft-conflicts-browser.mjs "$FIVE" .
```

[独立题位检查](audit.json)覆盖社交 16,384 份理论答卷。用上版 audit.mjs 的副本，仅将第 93 行期望引文中的 `w.basis.contributions[n].text` 改成 `w.basis.contributions[n].text.replace(/。$/, '')`，然后对五项制品执行。选项与计分原文仍逐字检查。另跑 product-storage、product-content、product-expansion、candidate-guide 与 internal-candidate 五个 Node 测试文件，共 119 项通过。

## 固定体验

从 6bdeba8 干净检出构建并校验[六套制品](profiles.json)，与 87d6267 对照。五项及十二项另与改后实测目录全树比对相同。工作台另外比对实际入口及四份静态资源。同屏练习独立沿用 be2e3ad。脚本 151a670 已固定，见[启动命令](../../RC15.md)和[对应摘要](owner-guide.json)。两项指南检查通过。[产品托管运行](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52290303807)、Windows 重建、实际启动和本人签收分开记录。

### 重建和产品验证

[6bdeba8](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52290303807) 六组通过，包括 94beb91 失败的两个历史步骤。按日志中的实际清单，五项 b5d68898、十二项 44a47b5e 在 Chromium 和 WebKit 各通过 [44 个进度场景](hosted.json)。[报告及工作台](views.json)的四组清单逐一匹配，每种引擎各校验 22 份迁移。此前失败没有改判。

[1a08dd8 的 Windows 托管验证](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52290867378/job/161713833779)八入口均通过。逐项核对回环、首页 200、异主机头 403、POST 405、实际产品提交、文件数和清单。另在[干净指南检出](rollback/README.md)核对两套各 46 个文件、四次同源启动共 28 项真实响应。复用已有本地 Git 对象和实测制品。Windows 本人验收、真机、Safari、读屏和 MQ-001 至 005 仍待独立确认。
