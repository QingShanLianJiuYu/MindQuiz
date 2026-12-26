# V4.9 · 复评与后续工作

从 20e116e 的[工作台实屏](../v48/progress/after/webkit-320-checked.png)排查。320×568 双倍根字号下，两栏工具按钮的文字被挤成竖排，容易混淆几个同级操作。另有多文件错误在取消导入后滞留。已有双引擎实屏及真实操作记录，可以局部修正，无需修改题库及文件格式。MQD-198 先做。普通五项同类问题独立核查。正式内容、真机和发行等待各自外部条件。

## 五项复核 · MQD-199

Chromium 320×568、根字号 200%，团队协作 11111 通过按键保存后回看。获焦标题高度 444，位置却在 236 到 680，最后一项在屏外。WebKit 同样，社交恢复也有截断。该问题直接影响结果阅读，当前优先于继续调整制作工具。保持排序、真实内容和字号。

## MQD-198 · 编辑操作

[原图](before.png)、[Chromium](before-chromium.jsonl)、[WebKit](before-webkit.jsonl)。320 双倍字号“另存未完成稿”独占六行，“校验并存版”五行。多选进度文件报错后，改为单份、取消切换仍显示上次错误。对应两条新增断言在原先样式和逻辑下失败。840fd12 只改变两个操作区的换行和取消提示，保留原字号，重新渲染的编辑字段未变。使用 workbench-editor-browser 和 workbench-progress-browser 双引擎分别复测[操作](editor/editor-0.json)、[进度](editor/progress-0.json)和 [WebKit 操作](editor/editor-1.json)、[进度](editor/progress-1.json)。

在 b557ea3 干净复建的 v32 运行 [buttons.mjs](buttons.mjs)，参数为制品目录、外部图片目录、chromium 或 webkit、after。320 和 390 双倍及 320、780、1366 普通字号，七个按钮均为单行，无横溢和裁剪。[Chromium 实屏](editor/chromium-320-2.png)及[回执](editor/chromium.jsonl)、[WebKit 实屏](editor/webkit-320-2.png)及[回执](editor/webkit.jsonl)。

## MQD-199 · 交叉复核

[20e116e 实测](history/before/README.md)在五项中找到两例。原始记录的末项露出顶部，未完整可读。新断言首先退出 1。[b557ea3 的第一轮修正](history/intermediate/README.md)让焦点进入视口，原有字号不变。实屏另见“明确议题”等四字词在窄屏中被拆行，标题贴近下沿。85f155c 仅将 350 像素及以下的摘要卡片左右内距从 16 改为 10 像素，并给末行少量滚动留白。同一份驱动实际输入 11111 和 1111111，保存后回历史，按键打开记录。320 双倍字号的五项标题在 Chromium 高度从 444 变为 317，保留完整的五个名称和原顺序。568 横屏双倍与 1366 桌面常规、双倍也通过。[团队](history/after/chromium-meeting-role-320-200-open.png)及[社交](history/after/chromium-ei-person-320-200-open.png) · [Chromium](history/after/chromium.jsonl) · [WebKit](history/after/webkit.jsonl)。使用 history/before/tie-reader.mjs 传 five、外部输出目录、引擎和 green，原版取 red。

85f155c 的 [五项](history/after/five-0.jsonl)、[WebKit](history/after/five-1.jsonl)、[十二项](history/after/v32-0.jsonl)、[WebKit](history/after/v32-1.jsonl) 均通过 product-history-practice-browser。240 高且标题超过屏幕时从开头读，568 高能读完整。返回、版本和[首尾循环](history/after/version.jsonl)也通过。

## MQD-200 · 同源两页的保存回执

优先处理已经证实的错误状态。85f155c 团队第一题选择 1、主动保存，另一页从介绍继续再关闭保存或改选 2。原页在收到浏览器原生 storage 通知后仍然声称本机已保存进度。静置 2500 毫秒并来回切换按钮焦点仍如此。退出确认才发现更改。没有覆盖另页内容。见 [Chromium](drafts/before/chromium.jsonl)、[WebKit](drafts/before/webkit.jsonl)、[清除后原页](drafts/before/chromium-clear-idle.png)。保护本页正在阅读及填写的选择，沿用已有写入和退出前检查，不扩大自动保存范围。

## 保存状态复核 · MQD-200、201

736f02e 对同源通知做只读核对，用当前存储值过滤延迟事件，不解析或移除存档。正在写入的答卷继续走原来的写后检查。新测试 idle-clear 与 idle-edit 在 85f155c 都失败，修改后双引擎通过。首轮全套在 edit、go-back、next-question 与 disable 因退出文案语序未匹配而退出 1。统一为「本页未保存的选择会在退出后丢失」，保留原断言。

额外复现 MQD-201。736f02e 灵魂动物保存两题，主动取消，读回空，下一题重新开启。实测读回有草稿，却同时显示「本机已保存进度」及「已清除本机草稿」。save-again 期望 1 个状态，实际 2 个。换题时由模板重建的提示缺少异步更新用的标识。只给答题页的进度提示补回标识，其他通知保持原样。

e69ed02 干净复建。默认五项和内部十二项各 19 场景 × 两引擎，76 项通过。原来失败的四项均已保留，覆盖清除、更新、继续、重复按键、完成和退出。见[默认 Chromium](drafts/draft-five-0.jsonl)、[默认 WebKit](drafts/draft-five-1.jsonl)、[内部 Chromium](drafts/draft-v32-0.jsonl)、[内部 WebKit](drafts/draft-v32-1.jsonl)。另有 96 项单测和 18 项独立构建及 HTTP 测试通过。

独立实测团队协作的[改后 Chromium](drafts/after/chromium.jsonl)与[改后 WebKit](drafts/after/webkit.jsonl)，[改答后原页](drafts/after/chromium-edit-idle.png)、[清除后原页](drafts/after/webkit-clear-idle.png)。保留本页选择和焦点，复选框回到未选，退出再次提示会丢失本页未保存的选择。另有[先打开退出框、换题后再启用保存](drafts/retry/README.md)的实屏及首次勾选边界说明。WebKit 在 736f02e 的托管 51894378304 曾在摘要并发 first 等待开始按钮超过 8 秒，和本地退出语序断言分开记录，托管另按版本追踪。

## MQD-202 · 不离开报告核对旧摘要

e69ed02 虚构答卷，A 完成狐狸还未保存，B 保存狼。仅在 A 的 storage 通知上模拟一次拒读。此后直接读能拿到狼，但用户取消替换后仍无法在原页核对。返回目录丢失狐狸完整报告，目录仍提示读失败，没有重试。另测首次载入失败一次。[两个引擎](history/before.json)均在重试入口断言退出 1，刷新后狼仍在，未观察到真实数据丢失。[复现驱动](history/retry-history.mjs) · [历史面板](history/before/chromium-panel.png)

这会让用户在覆盖之前无法核对旧值，且切换页面要放弃当前报告。风险高于不影响行动执行的用语差异。优先以只读方式解决，沿用保存前的独立检查。随后复核 243212 探索与选择的行动和 31425 核实信息的标签。需要设备、作者或审批的事项仍独立挂起。

### 从失败中恢复

按版本区分结果，均用虚构答卷。53bcfe4 在默认 five 通过两引擎只读核对。加测曾显示「已保存」的报告，重读成功后仍出现「暂时无法确认」。88f2ebd 清除这条旧提示，保存记录独立判断。两种制品 × 两款引擎 × 7 组摘要冲突均通过。此检出的[独立交接复核](handoff.json)从当时指南恢复了 20e116e，指出源码检出与指南检出不同，后续已补充回到研发树的说明。

88f2ebd 的 51895657498 和 43b9b48 的 51896199043 在平板 Tab 第 16 次落于保存按钮，原本此时应到版本摘要。两款制品的入口共用了一个空历史也可见的核对按钮。在 43b9b48 另加空历史断言，复现退出 1。e5d580d 不再为无记录的正常读者显示此入口。重读只使用刚读取的同一测试结果，不新增历史写入或默认分享。其他页面有改动会撤回旧值，已出现的按钮留在原位，避免挪走焦点。原 Tab 上限不变。

[默认制品键盘](../v410/combined/keyboard-five.jsonl)和[受保护入口](../v410/combined/keyboard-guarded.jsonl)均在 1440、768、320 通过。用[独立故障驱动](history/retry-history-complete.mjs)在 e5d580d 实测 [Chromium](history/retry/chromium.jsonl)、[WebKit](history/retry/webkit.jsonl)。[两次拒读](history/retry/chromium-panel-denied.png)、[恢复](history/retry/chromium-panel-recovered.png)、[原报告核对](history/retry/chromium-report-open.png)、[更新后撤回](history/retry/webkit-report-retracted.png)、[并列](history/retry/webkit-report-tie.png)。取消替换、分享勾选、刷新、清除及保留展开项通过。部分损坏时不把残缺列表当成可覆盖的历史。
