# V4.8 · 报告和独立测试的焦点

从 54e70be 干净制品评审。用 320×568 和虚构答卷，不接入用户数据。上一阶段托管检查独立跟进。

- MQD-193 优先处理五项的反向键盘导航。团队 11111 从第一项标题按 Shift+Tab，焦点直接落到「返回目录」，Chromium 滚动位置从 517 变为 5332。保存摘要后同样跳到末尾。[Chromium](reverse/before-0.jsonl) · [WebKit](reverse/before-1.jsonl) · [实屏](reverse/before.png)。独立原创三向并列可按原生顺序反向导航。影响长报告，全程可以用本机复测。
- MQD-194 独立测试刷新问题。Chromium 读完 rain-radio 后在底部操作区刷新，焦点回到介绍标题，视口却恢复在中段。WebKit 同操作正常。清空答卷的语义保持不变，单独验证单项入口。
- 可独立验证的界面和数据问题优先于需权利人或真机核定的事项。未扩展生产权限或更改正式权重。

## MQD-193 及 194 · 已在集成制品核对

- bebb6db 让弹窗内不在 Tab 顺序中的标题和状态使用相邻控件，首尾仍循环。在 54e70be 新断言首先失败。两款引擎各在五项及内部十二项完成 7 组，见[五项 Chromium](reverse/five-0.jsonl)、[WebKit](reverse/five-1.jsonl)、[十二项 Chromium](reverse/v32-0.jsonl)、[WebKit](reverse/v32-1.jsonl)。首次 WebKit 在已通过新断言后，旧 reload 场景打开题卡时超过 6 秒，未放宽断言，单独完整重放通过。
- 053a0da 干净检出重建五项和十二项，上述清单分别逐字节一致。再用 [独立驱动](reverse/report-reverse.mjs) 按真实 Tab 访问五项及独立雨声，前一站为「落实交接」和「预览分享」，[实屏](reverse/after.png)、[Chromium](reverse/after-0.jsonl)、[WebKit](reverse/after-1.jsonl)。[版本和历史](reverse/version-five.jsonl)、[受保护预览](reverse/version-guarded.jsonl)各 3 组，以及[内部研究入口](reverse/research.jsonl) 4 组通过。命令为 `node tests/ci/product-version-focus-browser.mjs "$OUT/five"`，再将路径改为 --guarded，及 `node --experimental-default-type=module tests/ci/product-research-focus-browser.mjs`。
- [独立单项刷新和模拟缓存恢复](reload/README.md)分开记录。切换 D 入口源码时一次 WebKit 驱动连接旧制品被清单校验拒绝。053a0da 干净重建三个 D 并逐个 --verify，[复测](reload/integrated.jsonl) 46 份报告、6 次刷新、6 次模拟恢复。五项与雨声联查用 `node docs/evidence/v48/reverse/report-reverse.mjs "$OUT/five" "$OUT/rain-radio" "$OUT/images"`，另设置 MQ_INTERNAL_WEBKIT=1 重放。
- 额外尝试 Playwright Firefox 142.0.1，当前 Linux 环境未能建立浏览器会话，启动超时。未取得 Firefox 产品结论。

## 新发现 · MQD-195

两页真实清除、一次模拟历史读取被拒。54e70be 的团队 14253 在两页都已读回空历史，原页仍显示“已保存摘要”，按钮禁用，分享返回仍然如此。[Chromium](receipt-before/chromium.jsonl)与[WebKit](receipt-before/webkit.jsonl)都有成功读取的对照。未观察到数据被写回。该问题误导保存状态，优先于其他体验优化。可用本机独立复验，不需改存储格式或授权。选择先撤销无法核实的回执，保留明确操作和已有替换确认。
