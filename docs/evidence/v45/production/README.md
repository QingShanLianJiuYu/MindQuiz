# MQD-185 · 给早市剪一张有声明信片

《雨停之前，你会留下哪段城市的声音？》有六道文字选择题。作者从空白工作台逐项输入，读者沿着一场阵雨剪出路线、人物接力或节拍。每题只投一票，报告按实际选择给出两个例子和可尝试的动作。没有采集声音。仅供 D 线内部单项体验，默认五项不收录。详见[审读与位置矩阵](internal-review.md)。

## 受测范围

- 研发分支 `codex/mindquiz-development` 的干净集成检出 `1c2e569fddfe99105e684e51f797c965cda20880`，Linux、Node 22.24.0、Playwright 1.56.1、Chromium 141.0.7390.37 和 WebKit 26.0。工作台核对 v32 清单 `4f6c03ce39774f8e5297dd7d09ff5fef0170fb36af5b1d5af5f184387b5423ac`。D 清单 `d3a5eda5c151934e5de47248380c1807784b17c0c31ecb0d1a7abf59e36ac79f` 只含 rain-radio，共 19 份文件及清单自身。两者分别启动，浏览器仅使用本机隔离会话。见[集成核验](checks/integrated.json)、[制品验证](checks/verified.json)。
- [开发过程记录](checks/development.json)单列较早的 `9f204765419cae6db54c9502582f0901505c1e49` 分离工作树和当时未提交的工作台改动。该阶段工作台套件 32/32，另测修订和旧原创样例。旧共享展示代码下的开发制品只用于定位问题。下方改前截图和首次失败属于这一阶段。改后截图与双引擎回放日志来自上述集成检出。
- 独立研发复核仅覆盖虚构内容、计分及可操作性。真人读者、真机、权利、专业、隐私和正式发行仍待外部核验。制品验证只证明输出一致，未修改其待审字段。任何后续共享展示改动都需在新版本复跑。

## 空白录入和恢复

工作台先拒绝预览空白草稿。随后录入说明、三份结果、六题十八选项和每格权重，经校验、存版、下载、预览、修改后，关闭旧页，在新页按 v2、v1 倒序导入。工作台仍选最新的 v2。把历史 v1 恢复成 v3，原有两版均保留。[第六题和权重](screens/sixth-question.png) · [窄屏校验](screens/mobile-checks.png)

初稿原件是 Chromium 从空白编辑导出的 v1。回放脚本只在驱动端读取这一份作为录入配方，第一次把文件送进页面发生在导出 v2 之后。两种浏览器三个修订号的下载各自一致，完整 SHA-256 及内容、计分、报告三个版本见 [Chromium](checks/author-chromium.jsonl) 和 [WebKit](checks/author-webkit.jsonl)。

|原始下载|改动和预期|实测全部选第一项|
|---|---|---|
|[v1](../../../../scripts/content-workbench/examples/rain-radio.json) · 6,025 字节|第六题 A 剪掉最后一滴，给节拍一票|2 / 2 / 2，三向并列|
|[v2](revisions/rain-radio-v2.json) · 5,992 字节|第六题 A 改成脚边和对岸的雨声，换投地图，另改地图行动。三个版本均变|3 / 2 / 1，地图最高，接力接近。重导后相同|
|[v3](revisions/rain-radio-v3.json) · 6,025 字节|恢复 v1，三个版本回到原值。除修订号外内容等同原件|2 / 2 / 2，三向并列|

仅 v1 的原始字节通过独立登记。登记前 v1 无法构建。登记后实跑 v2、v3 仍被拒绝，均退出 1 并且未写目标目录。完整性校验不能替代准入。

## 三个实测问题

1. 在沟通草稿第一题第一项末列填入 10。旧版将整行四格标错，按回车跳到第一列。现在按题号、选项、结果名指向错误格。多个错误分别定位，空行仍按整组选项提示。校验通过后，键盘可直接往返底部可达性和校验按钮。[改前](screens/before-weight.png) · [改后](screens/after-weight.png)
2. 独立答题数值全对，读图却发现介绍和报告写成了「社交恢复」。原因是封面插画决定了类别。现在原创和另存副本使用中性标签，只有同 ID 修订继承原类别。[介绍改前](screens/before-intro.png) · [介绍改后](screens/intro.png) · [报告改前](screens/before-report.png) · [报告改后](screens/after-report.png)
3. 独立报告刷新时，旧页面在 pagehide 重画介绍，两个引擎都出现封面请求被内容安全策略阻止。现在离开时清空作答与画面，仅在页面从缓存恢复时重画。保留原有安全策略。实测刷新返回介绍，无失败请求。额外分发带 persisted 的页面事件，验证缓存恢复后重新开始为零题。事件模拟不代表真实浏览器一定会缓存页面。

## 独立作答

显示顺序从 1 起算。213213、321132、132321 分别令地图、接力、节拍得 6 分。111111 得 2 / 2 / 2，只改第一题为 211111 就得到 3 / 2 / 1。[第三题](screens/third.png) · [320 像素宽接近报告](screens/near.png) · [三向并列报告](screens/tied.png)

独立矩阵同实际引擎逐条比对 729 种理论答卷的分数、最高项、接近项和具体选择依据。双引擎各实做 10 组固定答卷，覆盖所有独占、两向和三向并列、三个接近情形，另有未选拦截、返回改选、重答、刷新和版本检查。没有真实用户统计。另一路从浏览器响应核对资源字节与摘要，逐项检查三个方向行动、跳到第三项与返回、接近项，以及刷新后无历史残留。见[固定答卷](checks/cases-chromium.jsonl)及[实际响应](checks/listen-chromium.jsonl)，同目录含 WebKit 回执。

## 复跑

从受测源码根目录执行。先按仓库质量门准备锁定的候选构建依赖，令 `QA_BROWSER_DIR` 指向装好 Playwright、Chromium、WebKit 的隔离测试环境。下面使用 Bash，所有制品和下载放在新建的仓库外临时目录。前后截图另用分离的旧检出复现。旧树中从新版绝对路径调用 weight-focus.mjs，把 after 改成 before，v32 必须由旧树重建。

```bash
set -eu
out="$(mktemp -d)"
proof=docs/evidence/v45/production
sample=scripts/content-workbench/examples/rain-radio.json
node --test tests/ci/workbench-rain-radio.test.mjs
node scripts/build-internal-candidate.mjs --internal-v32 "$out/v32"
node scripts/build-workbench-candidate.mjs "$sample" "$out/radio"
node scripts/build-workbench-candidate.mjs --verify "$out/radio"
node "$proof/weight-focus.mjs" "$out/v32" after "$out/focus"
for engine in 0 1
do
  export MQ_INTERNAL_WEBKIT="$engine"
  node "$proof/author.mjs" "$out/v32" "$sample" "$out/author-$engine"
  cmp "$sample" "$out/author-$engine/rain-radio-v1.json"
  node "$proof/listen.mjs" "$out/radio" "$out/listen-$engine"
  MQ_WORKBENCH_EVIDENCE_DIR="$out/cases-$engine" node tests/ci/workbench-cases-browser.mjs --candidate "$out/radio"
done
for n in 1 2 3
do
  cmp "$out/author-0/rain-radio-v$n.json" "$out/author-1/rain-radio-v$n.json"
done
```

早期开发回归另执行 `node --test tests/ci/workbench-*.test.mjs`，两个引擎分别运行 `node tests/ci/workbench-editor-browser.mjs "$out/v32"`、`node tests/ci/workbench-runtime-browser.mjs "$out/v32"` 和 `node tests/ci/workbench-cases-browser.mjs "$out/v32"`。其余两个已登记样例 resume-task、night-shop 分别独立构建并运行 --candidate 检查。当前阶段留下的复核重点是读者是否能区分桥下传篙的接力与突然切入的节拍，以及是否能找到所有并列结尾。
