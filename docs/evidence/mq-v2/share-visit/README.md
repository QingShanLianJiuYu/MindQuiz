# 精品分享重新进入后的异步动作

从精确源码 `1b55a5dbbd2480826417d80f39887b079dbd6c01` 启动环回预览。Chromium 156 用鼠标，WebKit 26 用浏览器模拟的 390×844 触屏。浏览器原生完成剪贴板写入和 PNG 编码，测试只延迟应用收到完成通知的时机。两种浏览器每种复现三个场景。 [逐项观察](baseline-browser.jsonl) · [源码哈希和范围](baseline.json) · [WebKit 截图](webkit-stale-copy.png)

| 操作 | 归档中的实际结果 |
| --- | --- |
| 复制链接后立即返回报告、重新进分享，最后交付上一次的完成通知 | 新分享出现上次复制的成功提示，焦点从当前标题跳到复制按钮。实际剪贴板只写入公开测试介绍链接，重开的结果开关仍为关闭。 |
| 开始编码已勾选角色的图片，返回报告再进入默认邀请并点下载 | 旧私有角色图片完成编码但未导出。新下载按钮显示可用，首次按下被旧任务阻挡。旧任务返回后再次按下才下载公开邀请。 |
| 复制后重开分享并开始下载当前默认邀请，再交付旧复制通知 | 旧提示重建页面且结束加载状态。当前邀请 PNG 已真实编码，浏览器没有触发下载。 |

待验项以一次分享访问和当前预览为范围。离开旧访问后，旧回调不得更新新状态、移动焦点或阻挡新下载。同一预览中的重复下载仍只提交一次，新的有效下载必须取得当前用户已预览的内容；较早回调先到达时也成立。浏览器已执行的剪贴板写入只含测试介绍链接。未执行外部分享、正式发行或真机 Safari 验收。

下一版用于持续回归的 Chromium 断言，在旧归档确实因重开后首按未开始下载而退出 1。 [永久用例原失败](baseline-permanent.stderr)

## 修订与复验

`a1cfb5e9bdbf57d76a2b970a3620ad06a733a582` 将分享动作抽为共用模块。返回、重入和改变角色选择会更换预览。异步回调只在原预览仍有效时更新。当前预览上的复制和下载分别呈现反馈，保持原画布。暂时禁用下载按钮避免重复操作，不会阻挡下一次预览。下载完成时保留当前复制按钮或手动复制框的焦点。

- 第一版修订解决跨预览时序，但现有预览内的复制晚到时仍可取消当前下载，反序会丢掉有效复制提示。两引擎均实测重现。终版 16 条独立本地复验通过，其中八条覆盖开始与结束先后、两种引擎，八条覆盖重开、取消角色、旧复制与新下载、旧编码未结束时的首按。每次有请求的浏览器都读取真实 PNG。 [初版剩余问题](fixed/overlap-preliminary.jsonl) · [同页并发通过](fixed/overlap-corrected.jsonl) · [重入与角色撤回](fixed/fixed-final-trace.jsonl)
- 守卫站和 37 文件独立制品各七条，14 次实际 PNG，观测一致。包含真实权限拒绝后的手动复制，同时显示当前下载结果。独立包另通过 70 条 HTTP 和十条旅程，312 次同源浏览器 GET；默认旧版仍为 19 文件。 [守卫](isolated/guarded-corrected.jsonl) · [独立](isolated/isolated-corrected.jsonl) · [制品验证](isolated/artifact-verify.jsonl) · [制品构建器补丁](isolated/artifact-share-actions-corrected.patch)
- 永久 Chromium 用例确认旧操作先完成以后当前图片仍待处理，实际导出和预览字节一致。同一次预览的第二条路径还确认两个反馈和复制焦点可共存。 [追加的质量门断言](fixed/permanent-browser.jsonl)
- 精确 `a1cfb5e` 22 个进程退出 0，增加后精品为 64 条。新增用例在浏览器实际下载并在内存比较两份 PNG，另外 38 份既有导出与前版逐字节一致。默认 19 文件未收录候选模块，明确选择管理端才得到 21 文件。 [全量](final/final-regression.json) · [原始退出](final/final-exits.jsonl) · [证据清单](final/verified-manifest.json) · [默认制品](final/default-stage-browser.jsonl) · [选择管理端](final/opt-in-admin-diff.json)

将脚本复制到空白临时目录，把精确提交解包到同目录的 `source/`。以项目的 Node 22、Playwright 运行，环境设置 `QA_BROWSER_DIR` 和可用的 Chromium 路径 `MQ_CHROMIUM_EXECUTABLE`，准备 Playwright 对应的 WebKit 运行环境。脚本断言旧缺陷，运行修订后源码需要启用相应的正向用例。 [基线脚本](baseline-browser.mjs) · [WebKit 环境](../compatibility/webkit/README.md)

```sh
node --experimental-default-type=module baseline-browser.mjs
```
