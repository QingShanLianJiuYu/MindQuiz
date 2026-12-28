# MQD-250 · 收起摘要后，长按回车再次展示旧结果

在 79ff2b1 的五项制品上，先保存狐狸摘要，再做海豚答卷，展开核对。按住 Enter 收起，271 毫秒后浏览器的重复按键让[狐狸重新出现](before/single-after-repeat.png)。历史中的小行动也重新展开。三项并列的对照能保持收起。更重要的是，在一次长按内，另一页把狐狸替换为狼，当前页[先要求重新核对](before/other-page-before-repeat.png)，下一个 repeat 却[展示了狼](before/other-page-after-repeat.png)。

[原始事件](before/record.jsonl)含真实按键、点击和同址存储更新。跨页组在两次 keydown 之间安排第二页提交，浏览器持续报告焦点。替换需要第二页主动确认。其余操作不改历史。这组实验证明输入可重复触发，未测用户发生频率。52b3aaa 的五项制品清单与全部文件均和 79ff2b1 相同。

按键保护只覆盖带 data-action 的按钮等控件，并列报告还有另一层保护。核对按钮和历史小行动没有 data-action。这个问题会在用户收起后重新显示本机信息。相比只发生过一次的检出超时，当前先修明确可复现的隐私问题。复放可用 `node docs/evidence/v431/held.mjs "$FIVE" . "$NEW" baseline`，修复后用 verify。每次用新目录。

## 同场景复核

先给 product-history-practice-browser 增加收起后再次 keydown 的断言。隔离副本初次未安装候选构建依赖，离线 npm ci 后在原制品运行，第二次 keydown 及松开后 aria-expanded 实际为 true，期望 false。

修复使弹窗内带 aria-expanded 的按钮沿用原有回车保护。[修改后事件](after/record.jsonl)来自五项制品 8bd6e330。四组均收起，焦点在原按钮。每组都有两次可信 keydown，第二次被阻止，每组只记录一次点击。跨页组在两个按键之间收到存储事件，[保持“请重新核对”](after/other-page-after-repeat.png)，松键后再按才显示狼。[单项也保持收起](after/single-after-repeat.png)。历史原文与写入页一致。

```sh
node docs/evidence/v431/assert.mjs
node docs/evidence/v431/held.mjs "$FIVE" . "$NEW" verify
node tests/ci/product-history-practice-browser.mjs "$FIVE" .
node tests/ci/product-summary-conflicts-browser.mjs "$FIVE" .
```

五项 Chromium 的单项和三向并列历史、七项摘要冲突首轮通过。独立复核后，另加松键后焦点断言并用当前焦点重新按键。十二项 WebKit 首跑与 Chromium 并行。小行动通过回车断言后，另一页已定位「清除全部 1 条摘要」，在等待按钮可见、启用和稳定时超过 6000 ms。测试止于该处，不能据此判定清除通过或判定根因。

[十二项 Chromium](local/v32-chromium.jsonl) 加强后的七组全部通过，保留实际记录并省去随机端口。跨页主动替换后，按住回车的页面仍要求核对。重复事件结束后确认原按钮仍有焦点，再由键盘直接发起新核对。十二项 WebKit 首跑中 clear、replace 在开始答题点击超时，后续 first 和 held-lock 已通过。五项原有的完整摘要冲突测试现也加入十二项托管循环，保留同一套断言、两种内核与原等待期限。

## 干净检出

[7f9d26f](https://github.com/QingShanLianJiuYu/MindQuiz/commit/7f9d26f2d22a3ed611a89b8f00d97bf4bf0d9e7a) 重新核对 V4.27 至 V4.31 记录和两条启动指南断言。构建及校验六套。五项和十二项与改后实测目录一致。[逐文件差异](compare.json)中，相对 52b3aaa，五项、六项、十二项各仅入口脚本和清单改变，三个独立测试逐字节相同。工作台页面和检查快照带入新的底座清单，编辑器未再变化。

[五项 Chromium](local/history-chromium.jsonl) 和 [十二项 WebKit](local/history-webkit.jsonl) 的历史小行动、清除与撤回后的焦点检查通过。后者在干净检出单独执行，保持原 6000 ms 限制。WebKit 摘要冲突初次七组过五组，单跑时 clear 已过，replace 仍在两页同时准备答卷的「开始答题」点击阶段超过 8000 ms。此时尚未进入保存确认框。另一个跨页长按组 saved-replace 已在首轮通过。

```sh
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-history-practice-browser.mjs "$V32" .
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-summary-conflicts-browser.mjs "$V32" .
```

十二项 WebKit 完整脚本第二轮也过五组，replace 和 saved-replace 在点击「开始答题」时超时，尚未执行对应替换。两轮均保留 8000 ms。读取失败后重试的 saved-unreadable 两轮均过。不能把两个局部通过组合成完整通过。

## 托管复查

[7f9d26f 六项通过](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52315134266/job/161795332471)。提取同一任务日志，交叉核对五项 8bd6e330 和十二项 c03e877a，Chromium 141 与 WebKit 26 各一组。每一组[单项与并列历史、七种摘要冲突](disclosure.json)均完整通过。连续按键期间收起，主动再按才显示狼。保留上面本地两次超时的记录，托管结果不能说明本地超时的成因。

同次运行还核对了[进度并发](hosted.json)、[续答核对](lookup.json)、[报告视图](views.json)、[角色下载](preview.json)和[工作台重复导出](progress.json)。[指南 5dafa30 对应的托管 Windows](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52317749705/job/161804308176) 八个入口均按[各自固定来源与摘要](windows.json)核对。首页 200、外部 Host 403、POST 405，仅回环。工作台以十二项为底座，同屏练习保持独立来源。负责人验收仍独立待办。

## 按固定命令实际启动

[5dafa30 的五项、十二项和工作台命令](https://github.com/QingShanLianJiuYu/MindQuiz/blob/5dafa30161e9de809176aa15d3ea3fe7eaeb2e07/docs/RC15.md)逐个在 Linux PowerShell 7 前台执行。每次核对脚本 24a0428 的 SHA-256，独立重建 7f9d26f，访问终端实际给出的回环地址。浏览器操作后发送 Ctrl+C。[三份进程记录](owner-guide.json)均为退出码 0，监听已关，临时目录已移除。没有代替负责人进行 Windows 实机签收。

- [五项 Chromium](launch/five-chromium.jsonl)、[五项 WebKit](launch/five-webkit.jsonl)及[十二项 Chromium](launch/v32-chromium.jsonl)核对实际响应、答题、结果、历史、分享和返回。狐狸 7 分为 2、2、1、1、1 五笔辅分。另核对[沟通](launch/five-communication-v5.jsonl)、[社交](launch/five-social.jsonl)、[团队与续答](launch/five-team-progress.jsonl)及[历史确认](launch/five-history-confirm.jsonl)。
- [工作台资源](launch/workbench-assets.json)与[操作日志](launch/workbench-v5.jsonl)核对版本、复制、改权重、导入和恢复。使用虚构草稿，正式配置未动。
- 补查旧版发生过的误触。[实际邀请卡](launch/probes/invite.png)与[主动加入狐狸后的文件](launch/probes/role.png)都与各自画布相同。撤回后回到原邀请卡。[持续按住](launch/probes/retracted.png)没有重新显示摘要，[重新按键](launch/probes/five-explicit.png)才显示。工作台拒收下载后再次点击，同一位置命中核对按钮但仍保留未核对状态。[增补记录](launch/probes/README.md)列出核验范围。早期预检曾将脚本响应路径写成带有 candidate 前缀的地址，修正为实际的根路径后才开始上述三次固定启动。

## 真实同址进退

[五项回退与再升级](rollback/README.md)独立执行 V4.27、V4.31、V4.27、V4.31 四次载入。每次实际响应都与对应入口、清单和共用模块一致。旧摘要、进度与到期时间保留，完成后进度清除。三次重复按键都保持收起。四份下载与同次画布相同，也与前台启动时对应类型的两个文件相同。此处未跨页替换，按住空格或鼠标准备收起时被另一页更新仍有风险，另见 MQD-253。
