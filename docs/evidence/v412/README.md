# V4.12 · 历史变化后的键盘操作

## MQD-215

b4f36c0 的 five 用两页虚构团队答卷重现。在第一页保存 11111，打开本机历史和「小行动 · 落实交接」。第二页清除历史后，第一页已撤下旧内容，但一次 Tab 把焦点移到弹层外的「跳到测试」，再次 Tab 进入背景品牌链接。两个引擎都能重现，未见已撤销内容泄露。

优先级按影响与可验证性安排。此缺陷影响五项键盘读者，有明确复现，可独立修复。实体设备、批准及两处权重依据仍依赖外部条件。更改须保留正常标题后相邻的控件和取消操作，复验返回和滚动。

[独立重放脚本](flow.mjs)在旧制品的[Chromium](before/chromium-flow.jsonl)和[WebKit](before/webkit-flow.jsonl)各复现清除和替换。第六次 Tab 到达被遮挡的灵魂动物卡，按 Enter 即[误开介绍](before/chromium-clear-hidden-launch.png)。程序记录的 visible 指弹层未被标为隐藏，能否看见须结合[实际屏幕](before/chromium-clear-tab1.png)和 inside 字段。常规回归补查[狐狸](before/fox.jsonl)，原制品[同样失败](before/fox-assertion.txt)。

[修后独立复核](after/README.md)四条路径及 [移除范围复核](removal/README.md)分开取证。旧版 WebKit 首次清除的截图拍到了过渡帧，已用同一制品等动画、字体与三帧后单独复拍。清除后和第一次、六次 Tab 的画面一致，旧键盘轨迹保留。

[Chromium](denied/chromium-denied.jsonl) 与 [WebKit](denied/webkit-denied.jsonl) 在 2b7d26b 额外拒绝阅读页面的一次历史读取，另一页正常替换。新旧结果都不会从弹层显露，三次键盘操作都留在「返回本机历史」。返回后主动重读，替换字节不变。在新目录执行 `node "$E/denial.mjs" "$SOURCE" "$FIVE" chromium` 和同样的 webkit 命令。E 指向本目录。

在 2b7d26b 根目录执行 `node tests/ci/product-history-practice-browser.mjs "$OUT/five"`，换 v32，并两次使用 MQ_INTERNAL_WEBKIT=1。对应 [五项](after/five-0.jsonl) [两引擎](after/five-1.jsonl) 与 [内部](after/v32-0.jsonl) [两引擎](after/v32-1.jsonl) 均通过。MQD-119 的[独立刷新夹具](webkit-control.json)仍在锁定 WebKit 崩溃，外部条件不变。

## MQD-216、217 · 实际操作中的确认

568×320 双倍字号勾选加入角色，狐狸与九角色的范围文字均在视口外，预览与下载字节匹配也不能保证读者先看清内容。另查取消保留时浏览器拒绝一次清除，旧的两题在报告和摘要完成后仍可恢复，但提示消失。分别核对分享内容与本机清除。

[MQD-215 托管结果](after/hosted.json)为 2b7d26b 六项通过，单列后续变更。

### MQD-216 · 259b0fe

[实测基线](share/README.md) · [新增断言的首次失败](share/initial.json) · [键盘与指针混用](share/POINTER.md)。两个引擎各 8 处本可同时显示的内容遭裁切。第一稿靠 :focus-visible 识别输入方式，按 Tab 后改用手指，浏览器仍匹配此状态，按钮会移动到手指下方。16 组在框心连按有 12 次意外下载、4 次未能撤回。第一稿仅在隔离制品复现，未作为产品提交。[两组](share/draft-0.jsonl)[初稿取样](share/draft-1.jsonl)与[意外下载时的屏幕](share/draft/chromium/568-nine-touch-checkbox-twice.png)单列。

只在空格键操作且未介入指针时调整位置。纯指针操作后可手动滚动。焦点离开下载按钮后，迟到的回执不调整位置。九项横屏若容不下全部内容，先显示范围和按钮，下载后先显示按钮和状态。

| 同一操作 | 原版 | 修后 |
| --- | --- | --- |
| 勾选九个角色 | [仅见勾选](share/base/chromium/568-nine-included.png) | [范围与下载](share/final/chromium/568-nine-included.png) |
| 竖屏狐狸 | [角色名被裁切](share/base/webkit/320-fox-included.png) | [角色名可见](share/final/webkit/320-fox-included.png) |
| 撤回后导出失败 | [回执下方被裁切](share/base/webkit/568-nine-invite-failed.png) | [可见重试提示](share/final/webkit/568-nine-invite-failed.png) |

[Chromium](share/final-0.jsonl) 与 [WebKit](share/final-1.jsonl) 同一套 80 个屏幕状态复验，没有可避免的裁切。16 次实际 PNG 下载与预览字节一致，另测 16 次模拟编码失败。独立[混合输入](share/revised-0.jsonl)[双引擎](share/revised-1.jsonl)共 48 次，含按住空格再介入指针。所有连按都原地撤回，没有误下载，16 次有意延迟的导出均未抢焦点或滚动。[角色常规回归](share/role-0.jsonl)[两个引擎](share/role-1.jsonl)另含窄屏触摸与桌面。259b0fe 从新目录重建的 five 与修订稿清单逐字节一致。

### MQD-217 · 1601f9b

[两次旧版实跑](clear/README.md)与[新增三条断言](clear/old-assertions.json)确认移除失败后没有直接重试入口，报告不再提醒。[单测](clear/unit.json)75 项通过。重试只用本页上次核对过的草稿原文作条件。另一页已改写时保留新值。报告上的提醒独立于摘要回执，查看推荐时只携带本次提醒，不把草稿复制到摘要或历史。

- 1601f9b 使用双引擎[拒绝一次移除后](clear/first/chromium.jsonl)[继续操作](clear/first/webkit.jsonl)。[交卷未清提示](clear/first/chromium-report-report.png)在报告顶部。保存摘要、从分享或推荐返回后焦点按本次操作恢复，可能要滚回顶部查看。另有[32 条产品检查](clear/first/release.json)和[两组](share/revoke-0.jsonl)[下载复验](share/revoke-1.jsonl)。[Chromium 五项](clear/first/0-five.jsonl)与[内部目录](clear/first/0-v32.jsonl)各通过 25 条。WebKit 五项[24 条通过](clear/first/five-webkit.json)，exit-confirm 在按开始键时超出 4 秒，退出 1，后续本机 WebKit 内部目录该轮未执行。
- 第一次修正把焦点交还保留框。[独立复核](clear/paired/README.md)发现这样会在连按两次空格时保存第三题，[新断言](clear/first/repeat-failure.json)在旧制品复现。b9fb908 把焦点交给清除回执。[五项 Chromium](clear/final/0-five.jsonl) 和 [WebKit](clear/final/1-five.jsonl)，[内部 Chromium](clear/final/0-v32.jsonl) 和 [WebKit](clear/final/1-v32.jsonl) 在新版本各检查这条案例。单次重试后按 Shift+Tab 可回到保留框，再主动按空格才能重新保留。直接在保留框连点两次仍会执行两次切换，本次改变的是重试后被动获得焦点的位置。
- [干净恢复记录](../v411/combined/restore.json)从仅 main 的独立克隆恢复 1601f9b 及当时固定体验。开发预览和 b4f36c0 固定版分别运行狐狸答卷、续答、两种图片与历史。复核指出交接页断点和任务状态落后，QA 漏了小店构建，已补齐。

b9fb908 的 WebKit 完整回归在原等待上限内通过，含上次超时的 exit-confirm。[默认五项](clear/final/full-five.jsonl)和[内部十二项](clear/final/full-v32.jsonl)各 25 条，首行另记版本和摘要。实屏复核可见连按后的焦点在「已清除本机草稿」，框为空。上一个提交 1601f9b 的 [Linux 托管](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51902090073) 六组通过，覆盖范围早于连按修正。

[b9fb908 Linux 托管](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51902542192)六组通过。V4.13 固定体验已包含清除重试和连按保护，见[固定版复核](../v413/README.md)。
