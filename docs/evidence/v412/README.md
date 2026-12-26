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
