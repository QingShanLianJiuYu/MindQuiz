# 五项报告独立复核

受测 e49c9ff6cd392f608345354d53cecbe3d1413767，five 制品清单 SHA-256 为 a886afa258028e0e004d8f4977f2be8c149b75b8588cc7ac2c6108c367e607ff。仅用虚构答卷，没有改写题库、权重、行动或存储。组合数不代表实际参与者占比。

## 确定的结果

按每道题的显示顺序遍历选项，独立累加，再逐份调用制品的 TestEngine 与 buildCandidateReport。比较了各方向分数、最高项、接近项、证据的选项与题号、得分、主辅标记及展示的两条例子是否出自本次作答。1,076,277 份合法答卷共 1,375,221 个最高项和 14,300 个接近项，未发现错算或引用未选选项。社交恢复与团队使用每次 1 分的计数规则。动物第 10 题可同时给三个角色主分，判定逐项与原表一致。[动物枚举](animal.json) · [另四项](short.json) · [复核摘要](verified.json)

| 测试 | 答卷组合 | 含并列的最高项 | 接近项 |
| --- | ---: | ---: | ---: |
| 灵魂动物 | 1,048,576 | 1,337,172 | 0 |
| 沟通风格 | 4,096 | 5,104 | 0 |
| 幸福来源 | 4,096 | 5,336 | 0 |
| 社交恢复 | 16,384 | 23,104 | 10,500 |
| 团队协作 | 3,125 | 4,505 | 3,800 |

## 需要澄清的阅读风险

幸福来源将第 1、5、6 题分为回忆，第 2、3、4 题分为愿望、想多留的时间或打动自己的话。只有后一组加分时，报告会说明全来自意愿。**回忆题只给辅分的情况下，报告沿用「回看一个近期片段」。** 例子正文允许设想下次，但标题未说明该方向的主分全来自意愿。读者可能把题库给的关联分当作近期经历的证据。

- [332121 的说明](before/chromium-332121-relational-example.png)与[分数](before/webkit-332121-relational-points.png)。按选项位置输入 332121，对应稳定字母 DADACB。连接与陪伴 8 分，安静与舒缓 7 分，探索与选择 5 分，推进与完成 4 分。连接的两笔主分是理想周末聊天和被陪伴的话。唯一起作用的回忆来自第 1 题「安静独处时内心的平和」，给安静 3 分、连接 1 分。连接恰好只领先这一分。该回忆没有表明当时与人在一起。
- [344134 的连接](before/chromium-344134-relational-example.png)和[安静](before/chromium-344134-serenity-example.png)均为 8 分。稳定字母 DCAABD。连接的主分来自愿望，安静的主分来自回忆。[连接明细](before/chromium-344134-relational-points.png)和[安静明细](before/chromium-344134-serenity-points.png)镜像对应。两处却都提示回看近期片段。两笔意愿辅分也不能证明用户想增加安静时间。
- 仅改第 1 题的控制组。其余五题顺序及 ID 相同。第 2 题屏幕第 3 项是 H-02-A，故不能按字母顺序还原屏幕序号。

| 屏幕序号 | 稳定字母 | 第 1 题为连接贡献 | 连接总分 | 提示 |
| --- | --- | --- | ---: | --- |
| [134121](before/chromium-134121-relational-example.png) | CAAACB | 尝试新事物，0 分 | 9 | 想象一个你期待的片段 |
| [334121](before/chromium-334121-relational-example.png) | DAAACB | 安静独处，辅分 1 | 10 | 回看一个近期片段 |
| [234121](before/chromium-234121-relational-example.png) | AAAACB | 与重要的人相处，主分 3 | 12 | 回看一个近期片段 |

## 范围与建议

按稳定字母独立重算，与屏幕序号枚举逐方向比对。[完整分组、题序与样例](matrix.json)中，斜线前为回忆，后为意愿。primary 表示至少一笔主分，secondary 表示有加分且只有辅分，none 为未加分。各格按最高项统计。

| 方向 | 回忆仅辅分 | 意愿仅辅分 | 仅意愿贡献 | 仅回忆贡献 | 两组都有主分 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 连接与陪伴 | 127 | 145 | 19 | 26 | 1,027 |
| 推进与完成 | 139 | 127 | 26 | 26 | 1,036 |
| 探索与选择 | 145 | 158 | 26 | 13 | 1,072 |
| 安静与舒缓 | 133 | 86 | 20 | 30 | 955 |
| 合计 | 544 | 516 | 91 | 95 | 4,090 |

回忆仅辅分共 139 份独占、405 份并列。意愿仅辅分共 123 份独占、393 份并列。171 份并列答卷同时出现这两类，去重后共 889 份。幸福来源没有任何一个最高项全靠辅分。H-01-D 给连接加辅分且连接最高共 274 份，其中 54 份仅领先 1 分。以独处作为连接唯一回忆贡献的有 28 份，其中 8 份只领先 1 分。

**建议**　先按最高方向分别区分回忆仅给辅分时的提示。例如「这一项的主分来自你期待的事或打动你的话。回忆题只给了辅分，可以先想想下次想怎么做。」标题可用「想象一个你期待的片段」。保留仅意愿时已有说明，避免对混合来源宣称全部来自愿望。对意愿仅给辅分的方向，可以先从用户实际回忆引导，避免代替用户断言未来想要什么。行动文本本身未见确定的事实错误，连接的「如果想再试一次」属于条件式邀请。

**待内容复核**　H-01-D 与连接的关联需要原始依据。这里未作权重变动，也未调整历史行动。既有 H-02-A 与 A-06-B 仍沿用原复核边界。未做真实用户、真机或发行验证。

## 浏览器与复算

[Chromium 常规](before/chromium.jsonl) · [两类并列](before/chromium-paired.jsonl) · [Linux WebKit 常规](before/webkit.jsonl) · [两类并列](before/webkit-paired.jsonl)。每引擎通过 11 份合成答卷，覆盖 14 个最高项。实际从介绍进入，以 Enter 按显示顺序选择，核对按钮 ID、原文、最高项、分数和展开明细。首轮直接比较 innerText 时，段落连续空行与行尾换行数量不同。原日志保留，只对齐换行和截图中的引擎前缀再比较，实际文字和分数一致。

Node 22.24.0 与 Playwright 1.56.1。SOURCE 和 FIVE 指配套干净源码与五项制品，TOOL 为此证据目录的绝对路径。设置 QA_BROWSER_DIR 和相应引擎路径，在独立空目录执行。已有记录可在本目录直接运行 `node verify.mjs` 复核。

```sh
node "$TOOL/enumerate.mjs" "$SOURCE" "$FIVE" happiness-source communication-style meeting-role ei-person > short.json
node "$TOOL/enumerate.mjs" "$SOURCE" "$FIVE" spirit-animal > animal.json
node "$TOOL/combinations.mjs" "$FIVE" > matrix.json
mkdir before
(
  cd before || exit 1
  for engine in chromium webkit
  do
    node "$TOOL/review.mjs" "$SOURCE" "$FIVE" "$engine" > "$engine.jsonl" || exit 1
    node "$TOOL/review.mjs" "$SOURCE" "$FIVE" "$engine" --paired > "$engine-paired.jsonl" || exit 1
  done
)
node "$TOOL/verify.mjs" > verified.json
```
