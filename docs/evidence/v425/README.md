# 本机进度 · 主动查找

MQD-240。[同址保存两份](before/README.md)后，历史与全空画面完全相同。两项都能恢复。样例位于目录末尾，逐个点开要到第七次和第九次操作才认出。能记得名称时原路径只要两次，保留这条路。

五项均已能按实际选择给出建议，三种固定入口已实启。查找可帮助五项用户，也能沿用现有介绍的核对与清除，不需要增加存储。优先于自动在首页标注进度和新建索引，避免给共用屏幕增加暴露或再维护一份记录。另查过 116 份历史构造样本，在两版读取都可用，未证实正常换版会误删，不改清理策略。本人实机与内容权重另等核准。

## 查找与恢复

初始渲染不探测进度。「查找本机进度」按原有读取规则，只核对五个明确的键。没有遍历浏览器存储或读取关系、研究等临时项目。列表只放测试名，按钮和数据的关联只保留到收起，不把原文、答案、时间或题号放到 DOM。拒读、过期和损坏分开处理，不调用清理。点名称时先比对原文，再由测试介绍按当前记录重新核对。继续、清除都沿用原介绍的确认路径。

[390 像素实答与 320 像素大字](lookup/README.md)用空白和两份记录分别比对。打开前两屏一致，展开后两项可见。恢复社交第 2 题和团队第 3 题。初稿 371c7d8a 大字时首项底边到 650，超出高 568 的屏幕。把说明移到结果之后，实测第一项到 310，第二项到 421。[修订实屏](lookup/updated/narrow-disclosure.png)。

第一轮修订的[五项 Chromium](five-chromium.jsonl)、[十二项 WebKit](v32-webkit.jsonl)另用隔离的两页放入虚构进度、无法识别的记录，拒绝其中一项读取。初始草稿读 0 次，按需读 5 个键。另一页更新、同页在消息到达前替换、另一页移除、刷新和时钟越过期限都撤回。一次真实续答到第 2 题。查找全程不写入，过期后仍保留原文，未动摘要和其他键。原摘要的取消、移除、变更与回焦回归也通过。

## 从卡片连点到清除

MQD-241。复核查找入口时在原目录发现数据丢失。目录的第一次点击在弹窗组件外部，原防连点逻辑没有收到触点。在同一处继续点按时，介绍页可能恰好把清除按钮放到指尖下方。

为两个入口登记受信的按下与激活，将原始位置交给现有介绍控件的防连点逻辑。首轮沿用半径 6 像素、350 毫秒窗口，额外识别由浏览器判定的双击。没有延时禁用正常清除。显式键盘输入、取消点按和异位操作单独测试。首版测试先确认没有保护，修复初稿的点坐标多嵌套一层，两个文件中 66/67 通过。按已有坐标格式修正后 67/67。

[原目录](double-before/README.md)从 201 字节变为键不存在。[首轮双内核](double-first/README.md)六组受保护，WebKit 的触摸按下生成鼠标点击。目录相隔 308 毫秒仍清除，查找相隔 406 毫秒也清除，后者超出原来的防护窗口。浏览器不一定把这种操作识别为双击。

修订后由入口和弹窗共用触点配对。只有新打开介绍后同一位置落到清除按钮的保护期延长到 500 毫秒。答题等其他操作仍使用原来的 350 毫秒。测试覆盖边界内外。报告推荐和摘要的查看介绍共用 open-recommend，首次点击发生在弹窗里，也要记录原始位置。

## 复验

使用干净制品和锁定的 Playwright，QA_BROWSER_DIR 指向已安装依赖的位置。

```sh
node --test tests/ci/product-storage.test.mjs tests/ci/quiz-attempt-lifecycle.test.mjs
node docs/evidence/v425/before/assert.mjs
node docs/evidence/v425/lookup/assert.mjs
node tests/ci/product-history-remove-browser.mjs "$FIVE" .
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-history-remove-browser.mjs "$V32" .
```

## 拦下点击后，按 Enter 会怎样

五项 2956b08f 对原目录、查找两个入口做[实际双击和双触](double-paired/README.md)。每个入口在 Chromium 和 WebKit 各两组，八组均核对受信的第二击确实落在清除按钮上，原文仍在，稍后有意单击能正常清除。WebKit 目录的 424 毫秒间隔同时复核了跨类型触点和延长的清除保护。

[另一份报告的推荐卡](recommend/README.md)也能对齐到清除按钮。团队 14253 进入灵魂动物，有进度时初版会清除，没有进度时会开始答题，两种情况后退都回不到刚才的团队报告。2956b08f 拦住推荐卡两次点按，四种情况都可按 Esc 回去。但原生按下先把焦点放到清除按钮，此时直接按 Enter 仍会清稿，鼠标与触屏都复现。

五项 02a1d6a0、十二项 4eef5d08 改为拦下后把焦点放回介绍标题。与 2956b08f、2a4df756 逐文件比较，只改 quizModal.js 及对应清单。推荐入口在 Chromium 的鼠标、触屏和有无草稿四组，第二击与 Enter 均未额外触发操作，[进度与入口还在](recommend/focus-d/saved-mouse-enter.png)，[Esc 后回到原报告](recommend/focus-d/saved-mouse-back.png)并聚焦原卡。事件来自 Playwright 可信输入，不等同于真实设备、Safari 或读屏。

```sh
(cd docs/evidence/v425/double-before && node check-before.mjs)
(cd docs/evidence/v425/double-first && node check-after.mjs)
(cd docs/evidence/v425/double-paired && node check-after.mjs)
(cd docs/evidence/v425/recommend && node assert.mjs && node focus-assert.mjs)
```

## 最终制品复核

[目录及查找的八组复验](double-final/README.md)均在第二次命中清除后按一次 Enter，焦点仍为标题、原文仍是相同的 201 字节。WebKit 目录触摸实测两次按下间隔 509 毫秒，两次点击间隔 493 毫秒，按点击时刻判定。随后有意单击均能清除。超过窗口且浏览器不认作连击的操作按普通点击处理。

```sh
(cd docs/evidence/v425/double-final && node check-after.mjs)
node --test --test-concurrency=1 tests/ci/{quiz-attempt-lifecycle,product-storage,product-content,product-expansion,candidate-guide,candidate-build,workbench-contract,workbench-isolation,workbench-runtime,workbench-build}.test.mjs
```

十个 Node 测试文件 178 项通过。[五项 Chromium](final-five-chromium.jsonl)两页通过。十二项 WebKit 首次在 product-history-remove-browser.mjs 第 75 行等旧版狐狸摘要可见时，6 秒超时，退出 1。未执行到新增查找。保留制品和超时门限，在其他两组检查退出后单独重跑。调试记录里原等待用时 1.8 秒，未证明第一次超时的具体原因。

[十二项 WebKit 单独重跑](final-v32-webkit.jsonl)通过。两组都通过撤销、移除和移除时列表变动，并验证按需读取、过期、刷新、改写和只读查找。完整集成另核。

## 交付复核

从 [5ac6102](https://github.com/QingShanLianJiuYu/MindQuiz/commit/5ac61022a22fe007146bbb35eb44dcc68894c257) 独立检出，离线安装锁定构建依赖，六份制品均构建并验证，五项和十二项逐文件与实测目录一致。[同址回退](rollback/README.md)检查四次启动的 36 个资源。三次恢复到第 3 题。回退到 6bdeba8 可打开 v3 摘要，显示名称和版本，旧版不提供新版小行动。回到 5ac6102 又可展开同版通用建议。没有跨地址搬运记录。[产品回归](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52297174719)与启动脚本、Windows 和本人验收分开核对。

[5ac6102 的六组检查](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52297174719)均通过。核对五项和十二项各两内核的清单。[查找](lookup.json)均初始零读取、主动查五项、零写入、两次恢复。[并发](hosted.json)每组 44 项通过。[报告与迁移](views.json)含两个浏览器各 24 份迁移。此轮没有测试历史摘要删除确认按钮随滚动移位，后续已[复现误清](../v427/README.md)。MQD-242 保留原起点，将在修复后重新固定并实测。
