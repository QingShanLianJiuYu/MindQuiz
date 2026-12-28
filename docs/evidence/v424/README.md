# 团队协作 · 从一次选择写一条可用的记录

MQD-239。6bdeba8 上[实答六份](before.jsonl)，核对 16 张最高或接近卡片、选项原文、每项分数与历史。按屏幕位置作答，方向依次为明确议题、提出备选、核实信息、协调需求、落实交接。

- [11335](before/11335-verification.png) 核工具人数与库存，[15421](before/15421-verification.png) 核通知和原书页码。两份都是 1、1、2、1、0。前者确实选了社区活动题，但选的是排列内容顺序。两份仍举通知为例，带走的是同一条通用建议。working note 新用例在此处失败。
- [31224](before/31224-verification.png) 与 [31215](before/31215-verification.png) 的前两条证据相同，第三条分别为引文页码和库存。展开前整份报告相同。点击明细才能看到差别。
- [11111](before/11111-verification.png) 五向各 1，[14253](before/14253-framing.png) 明确议题 5。每项都需要真实依据。单次选择不能说明职业适配或实际表现。

按题位合同独立转写[矩阵](audit.mjs)，反序录入[3,125 份理论答卷](before.json)。核实独赢 421 份，其中 212 份未选核对通知。905 份有第三条及以后的最高方向依据。只说明能生成这样的报告。没有用作人数、比例估计或权重依据。

草稿问题已有独立修复，团队报告是默认五项中仍只给通用行动的一项。现有选择器和复制逻辑可复用。先做这 25 项场景，不改题版、分数、存储字段或默认目录。

## 改后复核

团队报告 v3。每个方向从实际获得的那几分中选场景。只有一次贡献时直接写题号和主题，不增加选择框。接近卡只给首个来源的行动和计分详情。切换最高方向时不动其他卡，主动复制才取当下的一条。摘要与分享都不加入选项和协作记录。保留旧版的通用行动、题库 v1 和计分 v1。

- 首稿五项 96406733 的六份实答检查了 16 张卡片。初稿把碰头前准备写成开会时提问，脱离上下文的第三方案省略了前两种方法，还假定介绍稿已写好。按[独立审读](interaction/README.md)改正，加入反例断言。另将具体数字和地点写成假设。
- 最终五项 b569ef62、十二项 68259cbe。八个 Node 测试文件 154 项通过。[独立枚举](audit.json)和两份制品的事件模拟分别核对 3,125 份答卷，包含 [4,505 张最高卡片](interaction/five.json)、[十二项中的同一测试](interaction/v32.json)和[复制延迟及拒绝](interaction/copy.json)。模拟剪贴板不验证系统权限。
- 窄屏新增 teamNote 起初错把 11111 的核实方向写成通知。实答和独立矩阵都是 ACEBD，第 2 题工具。修正用例后，[五项 Chromium](five-chromium.jsonl) 与 [十二项 WebKit](v32-webkit.jsonl) 在 320 × 568、200% 字号核对 31215、11111。单独运行这两个用例加截图。选择器自然宽度分别为 202 和 206 像素，均完整显示。[五向并列](tied-large.png)每项一条，无多余菜单。[第 5 题库存](stock-large.png)可通过键盘复制。两份都核对邀请预览、Esc 返回、摘要剔除选择和报告版本。

从相应源码根目录运行。安装与仓库匹配的 Playwright，设置 QA_BROWSER_DIR，输出目录必须尚不存在。改前 pair.mjs 传入 v2 和 6bdeba8 的源码及制品。

```sh
node docs/evidence/v424/audit.mjs "$FIVE" v3
node docs/evidence/v424/pair.mjs "$FIVE" "$OUT" chromium v3 .
node --test tests/ci/{product-storage,product-content,product-expansion,workbench-contract,candidate-guide,workbench-isolation,workbench-runtime,workbench-build}.test.mjs
node tests/ci/product-action-copy-browser.mjs "$FIVE" .
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-action-copy-browser.mjs "$V32" .
node tests/ci/workbench-source-browser.mjs "$V32"
```

375 像素宽的[六份改后实答](after.jsonl)核对了 16 张卡片。截图截取单张完整卡片，按内容长度延伸。[工具](after/11335-verification.png)和[通知](after/15421-verification.png)分别落在可参与人数、通知时间地点。[引文](after/31224-last.png)和[库存](after/31215-last.png)切换后可直接核对原选项，分别提示版本页码和可用数量。[五向](after/11111-verification.png)与[明确议题](after/14253-framing.png)保留全部加分详情入口。

[工作台独立复核](migration/README.md)在实际十二项制品运行编辑器逻辑。24 份迁移后重导，50 份错误来源和 2 份异常摘要均在确认前拒绝。直接与分步升级只差修订计数。双内核工作台实测另记。

## 集成回归

[cac48f4 的六组质量检查](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52293541870)全部通过。[实际运行](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52293541870/job/161722702386)中五项 b569ef62、十二项 68259cbe 与本地实测清单一致。Chromium 和 WebKit 的四组各通过 [44 个草稿场景](hosted.json)，另有四份关系项目的隐私与邀请检查。[团队报告、复制与历史](views.json)包括 31215、11111 和工作台两个内核各 24 份升级。此处没有验证随后发现的目录同点连击，见[进度与误清](../v425/README.md)。
