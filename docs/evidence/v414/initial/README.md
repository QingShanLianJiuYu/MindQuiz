# 幸福来源报告 v4 双引擎复核

以 [e49c9ff 的 v3](previous.json) 对照 [基于 1c22032 的未提交工作区 v4](working.json)。两份记录列出源码、five 制品与清单的 SHA-256。受测工作区的改动涉及 productContent.js、productStorage.js 和 productView.js，三个文件在源码与制品中逐一同值。结论仅适用于记录中的文件。

Chromium 141 和 WebKit 26 顺序运行。每个引擎在 v4 通过键盘完成 11 份虚构答卷，逐项对照 v3 的既有实答日志。独立将第 1、5、6 题作为回忆题，将第 2、3、4 题作为意愿题。根据选项的最高加分认定主分，并核对屏幕上的选项 ID、四项总分、最高方向、主辅分次数、前两条依据、例子、小行动与展开明细。[对照结果](checked.json) 中每个引擎的 14 个最高方向均与预期相符。

## 读者会看到的区别

数字为屏幕从上到下的选项位置，从 1 起算。字母为题库中对应的原始 ID 后缀。两种记法不可混用。

| 屏幕位置 | ID 后缀 | 最高方向与判断 |
|---|---|---|
| 332121 | DADACB | 连接 8 分，回忆题只贡献第 1 题辅分 +1，新增说明 |
| 134121 | CAAACB | 连接 9 分，完全来自意愿，保留纯意愿说明 |
| 334121 | DAAACB | 连接 10 分，回忆仅辅分，新增说明 |
| 234121 | AAAACB | 连接 12 分，回忆有主分，保留回看标题 |
| 344134 | DCAABD | 连接与安静各 8 分，只有连接新增说明 |
| 324123 | DBAACC | 连接与自主各 7 分，只有连接新增说明 |
| 314121 | DDAACB | 连接与安静各 8 分，只有连接新增说明 |
| 121312 | CBBBDA | 进展 10 分，回忆仅辅分，新增说明 |
| 233211 | AACCDB | 自主 8 分，回忆仅辅分，新增说明 |
| 112422 | CDDDCA | 安静 10 分，回忆仅辅分，新增说明 |
| 211242 | ADBCAA | 连接 10 分，意愿仅辅分，回忆有主分，保留回看标题 |

8 项新增「这一项的主分来自你想做的事或打动你的话。回忆题只按规则加了辅分，不能据此判断你最近有过这样的经历。」并使用「想象一个你期待的片段」。[332121 的展开明细](live/webkit-332121-relational-points.png) 中，「安静独处时内心的平和」给安静主分 +3，另外给连接辅分 +1。新说明区分了计分规则与真实经历。并列答卷 [344134 的连接](live/chromium-344134-relational-example.png) 和 [同卷的安静](live/chromium-344134-serenity-example.png) 分别处理。其余 1 项纯意愿、5 项含回忆主分保留原解释。样本中未发现误加、漏加或明细错配。例子和行动沿用原文，均可选择未来尝试。

[134121 的行动](live/chromium-134121-relational-example.png) 沿用了「如果想再试一次」。在没有该方向回忆加分时，「再」可能让人误以为之前试过。可考虑改为「如果愿意」，属于措辞建议，未在本次改动中试用。

## 并列导航与窄屏

另用 344134 在两个版本、两个引擎各实答一次。直接经并列导航跳到连接，采集 12 个落点，无额外滚动。标题均获焦并在视口内。[坐标记录](jump-checked.json) 以 CSS 像素计，数值取两款引擎范围。live 子目录中的其他截图为方便阅读已滚至目标处。

| 视口和根字号 | 新说明 | 读者刚到达时 |
|---|---|---|
| [390×844，100%](jump/v4-webkit-390-100.png) | 3 行，高约 78–79 | 依据和小行动均在首屏 |
| [320×568，100%](jump/v4-chromium-320-100.png) | 4 行，高约 104–106 | 依据可见，小行动标题从[旧版](jump/v3-chromium-320-100.png)的 y=508–515 移到 y=612–621 |
| [320×568，200%](jump/v4-webkit-320-200.png) | 7 行，高约 364–370 | 约需再滚动 141–151 像素[读完提示](live/webkit-344134-relational-large-center.png)，依据标题在 y=739–749 |

新说明 49 字，常用宽度下读者可直接看到分数、解释和具体依据。大字下纵向阅读成本增加，说明自身可在单屏内读完，无水平溢出。200% 通过将页面根字号从 16px 改为 32px 模拟。未覆盖真机、系统放大、读屏或真实读者任务。不推断出现频率、测量效度、权重合理性或审批情况。

## 复算

在本目录中，将 PRIOR_LOGS 指向包含两款引擎的原始 JSONL 和 -paired.jsonl 文件的 v3 日志目录，使用 Node 22 复核保存的结果。

```sh
node check.mjs "$PRIOR_LOGS" | cmp checked.json -
node check-jump.mjs | cmp jump-checked.json -
```

重新实答需提供对应源码和 five 目录绝对路径，以及带 Playwright 1.56.1 的 QA_BROWSER_DIR、MQ_CHROMIUM_EXECUTABLE、MQ_WEBKIT_EXECUTABLE。以下命令只在空白输出目录写入新的复核记录。digest.mjs 需要对应 Git 工作区，若提交基线已变，可直接按保存的哈希复核制品。

```sh
set -e
TOOL="$PWD"
mkdir "$OUT/live" "$OUT/jump"
node digest.mjs "$NEW_SOURCE" "$NEW_FIVE" > "$OUT/new-stamp.json"
node digest.mjs "$OLD_SOURCE" "$OLD_FIVE" > "$OUT/old-stamp.json"
for engine in chromium webkit
do
  (cd "$OUT/live" && node "$TOOL/review.mjs" "$NEW_SOURCE" "$NEW_FIVE" "$engine" "$TOOL/working.json" > "$engine.jsonl")
  (cd "$OUT/jump" && node "$TOOL/focus.mjs" "$OLD_SOURCE" "$OLD_FIVE" "$engine" "$TOOL/previous.json" > "v3-$engine.json")
  (cd "$OUT/jump" && node "$TOOL/focus.mjs" "$NEW_SOURCE" "$NEW_FIVE" "$engine" "$TOOL/working.json" > "v4-$engine.json")
done
node check.mjs "$PRIOR_LOGS" "$OUT/live"
node check-jump.mjs "$OUT/jump"
```
