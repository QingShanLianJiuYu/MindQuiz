# V4.12 · 历史变化后的键盘操作

## MQD-215

b4f36c0 的 five 用两页虚构团队答卷重现。在第一页保存 11111，打开本机历史和「小行动 · 落实交接」。第二页清除历史后，第一页已撤下旧内容，但一次 Tab 把焦点移到弹层外的「跳到测试」，再次 Tab 进入背景品牌链接。两个引擎都能重现，未见已撤销内容泄露。

优先级按影响与可验证性安排。此缺陷影响五项键盘读者，有明确复现，可独立修复。实体设备、批准及两处权重依据仍依赖外部条件。更改须保留正常标题后相邻的控件和取消操作，复验返回和滚动。

[独立重放脚本](flow.mjs)在旧制品的[Chromium](before/chromium-flow.jsonl)和[WebKit](before/webkit-flow.jsonl)各复现清除和替换。第六次 Tab 到达被遮挡的灵魂动物卡，按 Enter 即[误开介绍](before/chromium-clear-hidden-launch.png)。程序记录的 visible 指几何位置，能否看见须结合[实际屏幕](before/chromium-clear-tab1.png)和 inside 字段。常规回归补查[狐狸](before/fox.jsonl)，原制品[同样失败](before/fox-assertion.txt)。
