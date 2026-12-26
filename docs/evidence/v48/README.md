# V4.8 · 报告和独立测试的焦点

[本机体验](../../RC15.md) · [固定来源和制品](profiles.json) · [运行记录](owner-guide.json) · [前版回归](../v47/README.md)

固定产品 20e116e、脚本 f4136a8。工作台相对 59d8a14 只修改 editor.js，六套静态制品清单复建一致。新脚本与旧指南混用时指南断言按预期失败，两者按同一登记更新。托管结果与个人验收独立记录。

## MQD-197 · 实际下载及复建

产品 `20e116ef0ea8744bed799e6aacaf8d19943722a8`，脚本 `f4136a8212bf6b180aaaeb777b22f1453bb920cd`，指南 `40452386c1798f8edc8f71b33bf3b0c8d6d816d3`。默认 five，46 文件含清单。五项免费、免登录、完整报告。另七个入口的用途见 [RC15](../../RC15.md)。同屏练习另取 be2e3ad。

- [桌面首页](screenshots/five-catalog-1366.png) · [平板](screenshots/five-catalog-768.png) · [窄屏](screenshots/five-catalog-390.png) · [介绍](screenshots/five-intro-390.png) · [答题](screenshots/five-answer-390.png) · [续答](screenshots/five-resume-390.png) · [狐狸](screenshots/five-report-390.png) · [完整计分](screenshots/five-report-expanded-1366.png) · [历史](screenshots/five-history-390.png) · [默认邀请](screenshots/心测-邀请卡-灵魂动物.png) · [主动加入](screenshots/心测-角色卡-灵魂动物.png)。[原图摘要](screenshots/index.json)。
- Linux PowerShell 7.4.19 按指南对八种 scope 分别在含中文和空格的新目录下载，验脚本、源码与制品、请求入口，发送 Ctrl+C 后进程退出且端口关闭，[八份回执](owner-guide.json)。[托管 Windows](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51892997733) 用检出的脚本执行。两者均不代签 MQD-116。
- 使用实际下载启动的服务。[Chromium](combined/tour-chromium.jsonl) 和 [WebKit](combined/tour-webkit.jsonl) 分别实测选择后修改、两题续答、狐狸五笔辅分、两种图片下载及历史，按响应字节核对样式与脚本。各有 12 份固定答卷，[Chromium](combined/reports-chromium.jsonl)、[WebKit](combined/reports-webkit.jsonl)。[十二项](screenshots/v32-catalog-1366.png)的[回执](combined/v32-tour-chromium.jsonl)、[工作台](screenshots/workbench-1366.png)的[编辑与恢复](combined/workbench-chromium.jsonl)、[独立雨声三向并列](screenshots/tied.png)的[答题实测](combined/rain-radio-listen-chromium.jsonl)单独保留。
- 在固定产品检出运行 `node tests/ci/candidate-deployment-rehearsal.mjs "$OUT"`。使用新目录进行[六项隔离演练](combined/recovery.json)，包含拒绝残缺制品、入口恢复、同源重启和图标对照 A→B→A，虚构摘要保留。未操作生产环境。
- 复验入口时设置 QA_BROWSER_DIR。在下载的 source 中运行 `node "$E/v46/tour.mjs" "$url" "$preview" "$out" chromium "$E/v48/profiles.json"`。E 指指南检出的 docs/evidence 绝对路径，preview 是本次启动生成的 preview 目录，url 取本次终端输出，out 用新目录。五项还可将引擎换成 webkit。固定答卷用 `node "$E/v44/reports.mjs" "$preview/artifact" "$out" "$url"`，WebKit 设置 MQ_INTERNAL_WEBKIT=1。启动器停止后会清理临时目录。

- 干净源码运行 [五项工程核验](../v46/gates/check.mjs)，[回执](combined/gates.json)显示正常和拒绝存储两组各核对 45 份有效资源。用 [分享复核驱动](../v44/sharing/product-share-revocation-browser.mjs) 在 [Chromium](combined/revoke-0.jsonl)、[WebKit](combined/revoke-1.jsonl) 各落盘 20 份 PNG，预览和文件字节匹配，各 4 次撤回后阻止延迟下载。命令均传本次 five 目录，分享脚本第二参数为外部新目录。单独保存[离线实屏册核对结果](combined/gallery.json)。未取得真机和发行签收。
- [托管结果](hosted.json)中 51891856048、51892173484 与 51892781839 依次对应 053a0da、59d8a14 与 20e116e，Linux 各 6 项通过。指南 4045238 的 Windows 作业也通过。后续开发版不使用本页的回执替代。

## 研发起点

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

### 59d8a14 · 核验结果

用 [clear-receipt.mjs](clear-receipt.mjs) 传入五项制品目录、外部输出目录、chromium 或 webkit、red 或 green。改前 54e70be 的[错误回执](receipt-before/chromium-post-clear.png)在 59d8a14 [显示暂时无法确认](receipt-after/chromium-post-clear.png)。真实清除后两页为空，分享返回仍然为空，主动重新保存才写入。见[一](receipt-after/chromium.jsonl)、[二](receipt-after/webkit.jsonl)。

另用海豚和狼先在 053a0da 替换复现，同一单次拒读使旧回执继续显示成功，断言失败。变更仅在更新历史时核对状态，不改存储协议。使用 product-summary-conflicts-browser 覆盖清除、替换、并发首次保存、持锁重试、确认后清除和替换、拒读后取消替换。各 7 组全部通过，取消后字节不变。[五项 Chromium](receipt-after/summary-five-0.jsonl) · [五项 WebKit](receipt-after/summary-five-1.jsonl) · [十二项 Chromium](receipt-after/summary-v32-0.jsonl) · [十二项 WebKit](receipt-after/summary-v32-1.jsonl)。[独立核对分享中清除及残缺记录](active-share/README.md)，四次真实下载匹配预览，残缺列表拒绝重写，原字节保留。

## 制作复评 · MQD-196

[两次实际导出](progress/before/chromium.jsonl)的同一 v2 进度内容不同、建议文件名却相同。[当前是乙稿](progress/before/chromium-latest.png)，选中较早的文件就[直接变为甲稿](progress/before/chromium-earlier.png)，无提示。[WebKit](progress/before/webkit.jsonl) 同样。两份都已核对，可用文件恢复。没有丢失未保存文字，未核对、脏稿、拒绝批量和保留首版都正常。优先解决实际制作中的混淆，范围仅编辑器和驱动，兼容既有文件。

[实测复核](progress/after/README.md)及[窄屏](progress/after/chromium-320-checked.png)。改前新增断言在未完成稿 v2 文件名相同时失败。首版补丁误把没有校验值的空白新稿当作已导出的进度，打开新稿失败。仅在存在有效校验值时显示。20e116e 比较完整校验值，前十位供人核对。使用双引擎各跑 workbench-progress、workbench-editor 和 workbench-source 三条浏览器脚本，实测空白、原稿、恢复、取消和迁移，配合工作台单测 32/32。双引擎分别留存[主流程一](progress/after/workbench-progress-0.json)和[二](progress/after/workbench-progress-1.json)。窄屏次生问题[另行实测](../v49/README.md)。
