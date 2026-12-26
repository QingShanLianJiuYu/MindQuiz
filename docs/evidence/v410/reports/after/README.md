# 五项报告复核及幸福来源反例

## 受测版本

各目录下的 `chromium.json` 和 `webkit.json` 记录完整提交、匹配的 five 制品清单 SHA-256、版本、条件判定、得分和截图名。

| 证据 | 源码 | 结论 |
|---|---|---|
| [prior](prior/chromium.json) | 88f2ebd | 幸福来源 v2 未区分意愿和近期经历 |
| [current](current/chromium.json) | 43b9b48 | v3 条件正确。发现两段标题与正文不一致 |
| [final](final/chromium.json) | e5d580d | 复验四项均给了设想下次的选择 |

## 实屏与判断

按屏幕从上到下的选项序号作答。使用 Chromium 141.0.7390.37 和 Linux WebKit 26.0，分别以 Enter 从介绍作答并展开明细。以下为合成答卷和视口原图。并列条目逐个跳转并核查焦点，正文和分数可读，所测弹窗均无横向溢出。字号调整为根字号 200% 的项目需纵向滚动。未涉及真机、真实用户或生产环境。

- 243212「探索与选择」9 分全部来自意愿。1366×768 的[改前](prior/chromium-243212-freedom-example.png)要求回忆一段自己安排的时间，[修正后](final/chromium-243212-freedom-example.png)明确可从愿望出发，并可设想下次散步。
- 221312「推进与完成」与 112421「安静与舒缓」均为意愿 9 分。43b9b48 的[推进](current/chromium-221312-achievement-example.png)和[安静](current/chromium-112421-serenity-example.png)标题请人想象，正文仍只问过去。e5d580d 的[推进](final/chromium-221312-achievement-example.png)可以设想下次动手的第一步，[安静](final/webkit-112421-serenity-example.png)可以想象下次歇一会儿。134121 [连接与陪伴](final/chromium-134121-relational-example.png)可设想下次见面。三者均为 390×844。
- 223212 在 320×568 并列 7 分。同一答卷的[连接与陪伴](final/chromium-223212-relational-reason.png)来自回忆，[探索与选择](final/chromium-223212-freedom-reason.png)含意愿题的两笔主分和一笔辅分，只有后者提示意愿。[改前对照](prior/chromium-223212-freedom-reason.png)。
- 213211 反例在 320×568、根字号 200%。「探索与选择」7 分的前两笔都是意愿，[展开第 6 题](final/webkit-213211-freedom-secondary.png)还可见来自回忆的 +1 辅分，故两个方向均未显示纯意愿提示。114121 同样尺寸与字号，[仅连接与陪伴显示提示](final/chromium-114121-relational-reason.png)。

## 计分和建议

每个版本按选项权重独立累加幸福来源全部 4,096 种答卷，逐一比较实际引擎生成的最高项、分数、贡献排序和提示。2,856 份唯一最高，1,240 份两项并列，共 5,336 个最高方向。仅 H-02、H-03、H-04 加分的情形包括 24 份唯一最高和 67 份并列中各一个方向。另有 1,378 个最高方向的前两笔仅含意愿，明细仍有回忆题加分。组合数不能推断人群占比。H-02-A 的权重依据继续待审。

每个引擎另跑五项共 8 份答卷。对照 [43b9b48](chromium.json)、[e5d580d Chromium](final/meaning-chromium.json) 与 [e5d580d WebKit](final/meaning-webkit.json)，分数、实际选项贡献和展开说明一致。243212、232323 的行动只需挑一项，后续只问这一项。31425、11111 核实信息的行动和限制均用「待核对」。狼 8 分、狐狸 7 分全辅分、先核对信息 9 分、两段休息 7 分仍可复现。仅核对计分实现和文本适配，未批准争议权重。

## 复验命令

本目录执行 `node compare.mjs` 可校验已留存的两引擎数据与截图尺寸。要重放最终整合版，设置 SOURCE 和 FIVE 为受测干净源码与匹配的 five 制品目录、QA_BROWSER_DIR 为 Playwright 1.56.1 安装目录，按环境指定两浏览器路径。OUT 为独立复测目录。

```sh
mkdir -p "$OUT"
for engine in chromium webkit
do
  node ../../before/meaning.mjs "$SOURCE" "$FIVE" "$engine" > "$OUT/meaning-$engine.json" || exit 1
  node preference.mjs "$SOURCE" "$FIVE" "$engine" "$OUT" --future > "$OUT/$engine.json" || exit 1
done
```

若复看 43b9b48 和 88f2ebd 的缺陷，使用各自提交和匹配制品，在各自独立的复测目录运行 preference.mjs，去掉仅用于校验修订后四段正文的 `--future`。旧版 v2 取三份实屏，v3 取七份。4,096 份组合核对均在 Node 中完成。
