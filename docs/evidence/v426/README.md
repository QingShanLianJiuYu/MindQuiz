# 同分的开场方式

MQD-243。五项均已能按所选场景给建议。沟通报告会在计分方向下提供真实的对话练习，但同一个方向内的方法可能很不同。先修复开头和主分不符的问题，保留计分名称、题版、权重和原来的逐题练习。与交付固定并行，在独立副本中修改报告。

[改前实答八份](before.jsonl)用 5ac6102 五项 02a1d6a0，Chromium 375 × 812，按每题屏幕位置作答。分值顺序为先讲重点、先核对信息、先说感受与意图、先听清彼此需求。

- [134333](before/134333-lead.png)三次主分来自找机会私下说，[412111](before/412111-lead.png)三次主分都是询问对方的看法、需要和顾虑。六题选项都不同，总分都是 5、6、3、10。开头均为「先确认对方需要什么」。[333333](before/333333-lead.png)同样只在私下沟通的选项得到该方向主分。
- [144332](before/144332-lead.png)举出例子澄清数字和观点，[111121](before/111121-lead.png)说自己的感受。均为 5、6、7、6，开头却都是「说清感受，也说明缘由」。
- [444314](before/444314-lead.png)的主分来自当场说明礼物用不上和指出分歧，[121141](before/121141-lead.png)来自先说方案时间和指出待核对处。都是 8、7、4、5。另核 111112 三向并列。截图中并列卡片截取范围受弹窗滚动位置影响，核对数值使用实际页面记录。

用该提交的制品与匹配的 Playwright。输出目录尚不存在。

```sh
node docs/evidence/v426/observe.mjs "$FIVE" "$OUTPUT" chromium v4
```

## 开头按选择写，计分按原方向算

沟通报告 v5 按 24 个选项的主分写开场方式，依次说明对应的题号和做法。并列卡和接近项各自用自己的依据。保留计分方向名称、辅分和完整计分。保存的摘要只留通用结果，旧版仍按原来的说明打开。

先在旧源码加对照测试，134333 没有按实际选择给出的开头，退出 1。初稿 c5cfea14 在 111112 第 4 题只问担心什么，却把询问看法和需要也写入概括。增加反例复现后按原选项拆分。第二稿 e6597ca3 把 111121 的「听到」写成「听完」，反例再次退出 1。修订为「听到朋友倾诉时的感受」。

- [八份真实答题对照](after.jsonl)由虚构输入重放，五项 Chromium 375 × 812。[私下商量](after/134333-lead.png)与[询问对方](after/412111-lead.png)、[用例子](after/144332-lead.png)与[说感受](after/111121-lead.png)、[当场说立场](after/444314-lead.png)与[直说要点](after/121141-lead.png)不再共用开头。111112 的三个入口逐一按 Enter，焦点进入对应标题。[第四题](after/111112-amiable.png)只解释一个主分，另有四次辅分。
- [独立核对](audit/README.md)分别枚举两个目录的 4,096 种理论输入。逐项对照 5,104 个最高项和 13,636 次主分引用。除了新增解释和版本，两版报告逐字段一致。未用组合数估计真实人数。
- [工作台仿真](migration/README.md)通过 26 份正向、4 条跨版链，拒绝 58 份错误来源、4 份损坏文件。内部目录 91 个文件、嵌入五项与来源相符。真实浏览器导出另查集成回执。
- [五项 Chromium](chromium/result.jsonl)和[十二项 WebKit](webkit/result.jsonl)各抽取 product-action-copy-browser 的沟通场景实跑 444314 和 111112，增加大字实屏及横向溢出断言。[单项](chromium/444314-headline.png)和[并列](webkit/111112-headline.png)标题可换行，选择框内容可读，键盘跳到复制按钮。模拟剪贴板延迟拒绝，查看邀请预览返回后保留场景，保存摘要未含练习内容。没有测试系统剪贴板、真机或读屏。

以下从仓库根目录运行。FIVE、V32 分别为本轮五项和十二项的干净制品，QA_BROWSER_DIR 指向含锁定 Playwright 的依赖目录，OUTPUT 是不存在的截图目录。后两条执行完整脚本。

```sh
node docs/evidence/v426/mirror.mjs "$FIVE" "$OUTPUT" chromium v5
node tests/ci/product-action-copy-browser.mjs "$FIVE" .
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-action-copy-browser.mjs "$V32" .
```

十个文件的 182 项通过。受测五项清单 1c637369 与十二项 0f23f9a1 均与构建测试回执一致。另发现历史移除时连续点按能直接确认，先处理这一风险再更新固定入口。

```sh
node --test --test-concurrency=1 tests/ci/{quiz-attempt-lifecycle,product-storage,product-content,product-expansion,candidate-guide,candidate-build,workbench-contract,workbench-isolation,workbench-runtime,workbench-build}.test.mjs
```

## 受测提交

[6aff0ba](https://github.com/QingShanLianJiuYu/MindQuiz/commit/6aff0ba8b1738bc0ff7945dda67d9bee96fdfb80) 的[产品质量检查](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52300303200)六组全部通过。五项与十二项的 SHA-256 和本地实测相同。[报告、焦点与旧稿](views.json)含两引擎各 26 份工作台迁移，其中各 6 份来自沟通 v2、v3、v4，普通稿与待修复稿各一，迁移文件摘要逐份一致。四组[并发](hosted.json)各 44 项与[进度查找](lookup.json)通过。连续按删除及分享生成中的下载由后续任务单独核对。启动脚本与本人验收另记。
