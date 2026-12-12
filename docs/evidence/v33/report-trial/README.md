# MQD-130 · 灵魂动物报告解释试稿

本机隔离草稿，未经正式批准，未替换产品内容。打开本机检查页，点击「打开草稿工作台」，导入 [v2 修订稿](spirit-animal-v2.json) 即可预览。可同时导入 [v1 原稿](spirit-animal-v1.json) 恢复两版历史。两份均为浏览器实际下载文件。

## 为什么修改

依据 [MQD-129 对 1,048,576 种答卷的枚举](../report-basis/summary.json)，狼、鹰、熊、狐狸、海豚、鹿、龟可以仅靠辅分独占第一。豹、蝴蝶、狮子、蛇仅靠辅分时最高可并列第一。草稿只在这 11 个角色的 `rationale` 后补充对应可能性，猫头鹰保持原文。逐字段比较只另有版次及报告摘要变化，题目内容与计分摘要均保持一致。

## 复验

从 `beeb059dc` 工作台点击修订，下载 v1，逐项填写并校验后下载 v2。关闭编辑页，在新页导入 v2，再次导出与原文件逐字节相同。各引擎在预览中完整作答三次，独立累加十道题的权重，核对所有最高分角色、解释和各自展示的前两条选项证据。选项对某角色的正权重低于该选项最高权重时，报告应显示「加辅分」。

| 答卷 | 预期及实测 | 目标角色的得分 |
| --- | --- | --- |
| CDBADBBCAC | [狐狸独胜](fox.png) | 7 分，5 次辅分 |
| AABBBCADBC | 鹰、猫头鹰、鹿、[蛇](snake.png)并列 | 蛇 7 分，5 次辅分 |
| AAACACAAAA | 猫头鹰独胜 | 11 分，4 次主分 |

Chromium 与 Linux WebKit 首轮均退出 0，未遇首败。[运行记录](runs.json) 含命令、文件摘要、浏览器版本、逐题贡献和标准错误。环境另行提供浏览器动态库，跳过 Playwright 主机依赖预检。检查范围限本机工作台预览，未验证正式发布页、真机 Safari 或读者理解效果。

## 重跑

从含本证据的仓库根目录执行。使用 Node 22，令 `QA_BROWSER_DIR` 指向已安装 Playwright 1.56.1 的目录，并准备对应 Chromium、WebKit 和系统依赖。

```sh
out=$(mktemp -d)
mkdir "$out/source"
git archive beeb059dc7858e6e59323870e0602913703f7e42 | tar -x -C "$out/source"
(
  cd "$out/source" || exit 1
  npm ci --prefix scripts/candidate-build --no-audit --no-fund
  node scripts/build-internal-candidate.mjs --internal-v32 "$out/v32"
)
MQ_INTERNAL_WEBKIT=0 node docs/evidence/v33/report-trial/browser.mjs "$out/source" "$out/v32" "$out/chromium"
MQ_INTERNAL_WEBKIT=1 node docs/evidence/v33/report-trial/browser.mjs "$out/source" "$out/v32" "$out/webkit"
```
