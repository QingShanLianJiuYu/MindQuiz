# MQD-254 · 能复制哪条建议

[V4.32 的 112213](../v432/after/112213.png)引出了这个问题。核对 2b5a4694 的五项制品，[安静与舒缓下方](before/112213-narrow-tools.png)写着「本次建议可单独复制」，但其下没有按钮。能复制的探索与选择在前一张卡。类似的落差也出现在[社交恢复](before/1111112-narrow-tools.png)和[团队协作大字](before/11112-large-tools.png)。在按下保存前帮助读者找到本次建议，历史仍只保留摘要。现有答卷可直接验证，无需改动计分或等实机批准。

## 改前

[六份实答](before/record.jsonl)，Chromium 141，每份依次检查 320 × 568、1366 × 860 和 320 × 568 根字号 200%，另在两份报告切换选项。仅用模拟剪贴板。并列报告 111122 与 114121 的分数同为 7、5、7、5，但前者只有探索可复制，后者连接和探索都有按钮。111112 与 114111 都是 8、4、4、8，前者没有按钮，后者只有连接。可复制范围需要根据本次建议确定。

[八组对照](before/pairs.jsonl)和[枚举记录](before/matrix.json)都按画面选项位置从 1 编号。四套全量加灵魂动物固定和抽查共 28228 组理论输入，未统计真实用户。幸福来源 4096 组中并列 1240 组，669 组只有部分方向可复制，其中 231 组最后一个方向没有按钮。社交恢复 7980 组、团队协作 1400 组在可复制的主方向之后还显示相差一分的其他方向，接近分均无复制按钮。

```sh
node docs/evidence/v435/pairs.mjs "$FIVE" --before
node docs/evidence/v435/matrix.mjs "$FIVE" --before
node docs/evidence/v435/read.mjs "$FIVE" . "$OUT" baseline
```

## 先回看，另行复制

在 55efe6d 的五项和十二项产品上修改报告正文的定位与快捷操作。只有部分方向有本次建议或下方还有接近分时，在末尾按方向提供回看按钮。没有对应的复制按钮就不做入口。全都可以复制且没有接近分时，原提示不变。

初稿没有处理第二击。独立评审指出滚动后另一个按钮可能落到原位。先通过键盘测量跳转后的按钮，再只滚动报告，在两个实际可点击区域的交点连续点两次。没有移动单个控件。[初稿五项 8871a950](trial/double.jsonl)在窄屏误复制三次，其中两次触摸和一次鼠标。在桌面另两次未经单独操作就保存了并列摘要。范围仅限可控重现，不能据此推断自然使用频率。剪贴板由模拟对象接收，保存写入全新隔离上下文。

修正后，回看按钮与分享快捷按钮各自使用与实际跳转一致的焦点目标。连续点按沿用距离 6 px 和 500 ms 的敏感操作保护，另认系统连击。首次点击只聚焦建议正文，按 Tab 才到复制。原位连击被拦截后焦点仍回正文。没有增加报告数据或存储字段。

| 场景 | 实测 |
| --- | --- |
| 112213 | [回看入口](after/112213-narrow-tools.png)只列探索与选择，按回车转到[其当前原文](after/112213-narrow-target.png)。 |
| 1111112、11112 | 大字展示[社交恢复](after/1111112-large-tools.png)与[团队协作](after/11112-large-tools.png)主方向。切换场景后的[实际建议](after/1111112-large-target.png)和[主动复制](after/11112-large-copied.png)一致。 |
| 112213、111122 连击 | Chromium [五组全部拦截](after/double.jsonl)，紧接着回车不写入。600 ms 后再次主动点按正确写入。大字对照为[初稿误复制](trial/large-touch-double.png)、[改后无写入](after/large-touch-double.png)、[再次主动复制](after/large-touch-deliberate.png)。 |
| 五项 2eeb2d1c 与十二项 d098e2a1 | [Chromium 141](after/record.jsonl)、[WebKit 26](after/webkit.jsonl)各 6 份实答 × 3 种布局。每次均核对焦点、可见范围、方向及实际写入原文。三种布局按顺序共用同份作答。之前已复制的回执可保留，以模拟写入次数判定跳转有没有额外复制。 |
| 分享和历史 | 从 product-action-copy-browser 单独抽取 143112、344134。[五项](after/five-history.jsonl)和[十二项](after/v32-history.jsonl)都通过。邀请不包含原文，保存后回读是通用建议。 |

[复核全部样本](after/matrix.json)和[八组对照](after/pairs.jsonl)。按选项贡献独立计算总分和接近分，再按实际行动与题库通用行动的差异核对可复制性。新增入口覆盖幸福来源 669 组、社交恢复 7980 组和团队协作 1400 组。其他报告保持原有提示或无提示。没有改题库、权重、可复制范围和内容版本。Node 两批 41 加 138 项通过，包含独立构建与工作台隔离。

```sh
node --test --test-concurrency=1 tests/ci/{quiz-attempt-lifecycle,product-content}.test.mjs
node --test --test-concurrency=1 tests/ci/{candidate-build,internal-candidate,workbench-runtime,workbench-build,workbench-isolation,product-storage,product-expansion}.test.mjs
node docs/evidence/v435/pairs.mjs "$FIVE" --named
node docs/evidence/v435/matrix.mjs "$FIVE"
node docs/evidence/v435/read.mjs "$FIVE" . "$OUT1" verify
MQ_INTERNAL_WEBKIT=1 node docs/evidence/v435/read.mjs "$V32" . "$OUT2" verify
node docs/evidence/v435/same-point.mjs "$FIVE" . "$OUT3" verify
node tests/ci/product-action-copy-browser.mjs "$FIVE" .
```

[十二项 WebKit 五组连击](after/double-webkit.jsonl)也通过。三组触摸收到的第二次点击次数都是 1，仍在同点被拦截。每组都测试随后按回车和 600 ms 后单独点击。复现用 `MQ_INTERNAL_WEBKIT=1 node docs/evidence/v435/same-point.mjs "$V32" . "$OUT4" verify`。运行 `node docs/evidence/v435/assert.mjs` 离线核对 V4.33 至 V4.35 的记录。该检查不重新运行浏览器。

## 中断后复查

[55efe6d 的十二项 WebKit](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52326949748/job/161835819652)在申请锁之前等待 start-test 超过 8000 ms。[8bb886d](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52329154697/job/161843443619)提前在 reflectionJumps 第 254 行失败，未覆盖持锁。均为首次手动触发的质量检查。

[本地复核](recovery.jsonl)的产品为 8bb886d。五项 Chromium 用 344134 复现 relational 匹配两个按钮。改按操作和方向定位后，在 320 × 568 大字检查两项各 8 分、标题、正文及下一焦点，完整报告返回通过。十二项 WebKit 的原始持锁单测和完整七组均过，超时未复现，不能确定根因。仅把持锁用例的双页导航分开，保留真实独占锁、并行首次保存及 8000 ms 期限。新单测发现导航结束时开始按钮尚不可见，点击成功，未观察到资源或控制台错误。持锁未写入，释放后重试保存狐狸成功。

## 固定体验与回退

[产品](profiles.json) 8bb886d 的六套清单来自干净检出，构建后分别 verify。[脚本](owner-guide.json) 9ee4eac 的固定下载与仓库逐字节一致。其 push 52560677469 仍带旧版指南，两条一致性检查失败。配套指南 d8d52fe 的 [Windows 八入口](windows.json) 52560888236 attempt 1 全过，工作台核十二项，同屏练习单独来自 be2e3ad。没有本人签收。

按 RC15 的 PowerShell 命令每次新建空目录，替换 scope，其余不动。[实启记录](launch/plan.json) 对应 Linux PowerShell 的 five、v32、workbench。各目录包含浏览器资源、实答和工作台记录。停止后逐一核对退出码、端口和清理。五项、十二项的 cards.json 记录了默认邀请、主动附加和撤回，两张实际下载图与[同址进退](rollback/events.jsonl)中的邀请和角色摘要一致。旧版仅供隔离回退，另一页改动时松键可能误展。

[回退脚本](rollback/rollback.mjs) 与中断前日志的脚本摘要一致。输入两套独立目录，按文件头的顺序传入 V4.35、完整产品 SHA、five 清单摘要和全新输出目录。55 条记录覆盖 4.31 → 4.35 → 4.31 → 4.35，复核原期限、历史和进度。[松开](rollback/return-released.png)后仍收起，[重新主动操作](rollback/return-reopened.png)可见。用 v434 的 release、draft-release、replacement 和触摸模式复验新 five，结果见 review。

在匹配产品的源码根目录运行 node docs/evidence/v435/review/sample.mjs "$FIVE"。独立合计选项并与[实答](review/five-samples.jsonl)比对。狐狸 7 分来自 5 次辅分，344134 两项各 8 分，11111 五项各 1 分。112421、323214 同为 3、5、7、9。前者用愿望引导想象，后者列出第 1、5 题经历。两者均为通用休息建议，无个人复制按钮，保留原设计。

## 托管中断

质量 52560274159 attempt 1 的 6317f79 已过五项双核，含 344134 和持锁。第 162625394932 作业在独立扩展 WebKit 桌面日常练习返回后，立即 goto 幸福来源时报内部错误（原第 134、53 行），尚未执行十二项。改为从返回的目录点击对应卡片，验证目标 URL 再实答。两核桌面和短屏本地通过，见 review/extension-*（本地包含 MQD-256 的工作区修复）。托管另核。没有证明旧 WebKit 偶发错误的根因。
launch/focus.mjs 为入库去掉了末尾一个空行。复核 plan.json 中运行时摘要时在文件末尾补一个 LF。

用 8bb886d 干净检出路径作为第二个源码参数，十二项回归见 review/product-*.jsonl，0 为 Chromium，1 为 WebKit，WebKit 摘要全组为 review/summary-webkit.jsonl。第一次误用已经改动的 4.36 工作树作为制品来源时，清单校验正确拒绝启动，未计入产品结果。改用匹配检出后十项全部通过。摘要日志只去掉环回端口。

## 六组回执

[52562659077](hosted.json) 为质量工作流手动触发的第 1 次尝试，研发分支 969ccac。六个作业通过。按工作流顺序提取独立制品作业 162633700008 的四组原始记录，核对 344134、狐狸建议、进度松开、锁申请前后的状态、历史删除、不可读和延迟完成。产品为 8bb886d，测试定位为 6317f79，独立扩展目录点击为 969ccac。该回执不覆盖此后的分享预览和提交退出保护。
