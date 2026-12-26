# MQD-190 · 工作台排序与窄屏

修复位于 `7141eb3`。集成复核从干净检出 `54e70be3bcaf4eb59b549da9324c4b4e7891318d` 运行，v32 清单 SHA-256 为 `bcbff738c28f49bbcf7851cfb06562245c71215a2556ec06ba1440323459b721`。工作台由本机内容检查服务按检出源码另行加载。两个引擎都比对了实际收到的 editor.js、editor.css 与源码字节。使用 Linux、Node 22、Playwright 1.56.1 和虚构编辑，未发布内容。改前复现来自 `5927266d40b2a00fcc79b2ba81b3cb1b39cf6ec5` 及其独立构建。

## 键盘操作

- 将灵魂动物第 7 题上移到第 6 题，改前选中 6，焦点却到了 1。上移该题第 3 个选项后，回到它的上移按钮仍需 30 次 Tab。两次改前截图完全相同，保留[一份](before-webkit-question.png)。修复后焦点在[第 6 题上移](checked-webkit-question.png)和[第 2 个选项上移](checked-webkit-option.png)，回到该操作需要 0 次 Tab。
- 可以继续同方向移动时焦点留在该按钮。到首尾或删除后落在相应正文，删除最后一道题后落在新增。删除结果后选择相邻结果。补查取消删除、增删选项、空白新建、删空后重建和结果数下限。长按按钮的 Enter 只执行一次移动，进入正文后重新按住 Enter 可以连续换行。
- 320 × 568 双倍字号下，WebKit 中新增题目、选项及错误权重原来只露出部分字段。[权重改前](before-webkit-weight.png)与[修正后](checked-webkit-weight.png)使用同一异常值 10。

## 页面宽度

WebKit 320 宽的来源和快照下拉框曾让工作台横向多出 100 像素。两种引擎 780 宽时，基本信息和结果页插画多出 172 像素。根字号 200% 下，基本信息、题目与权重、结果报告在 320、390、568、780、1024 和 1280 宽复验均未横溢。窗口缩放只断言页面宽度，未要求切换尺寸后继续显示此前的控件。[WebKit](webkit-source.png) 会折行，[Chromium](chromium-source.png) 收起原生下拉框时只显示长标题的开头。

[Chromium 改前](before-chromium.jsonl) · [改后](checked-chromium.jsonl) · [WebKit 改前](before-webkit.jsonl) · [改后](checked-webkit.jsonl)。回执中 editor 按 JS、CSS 顺序记录摘要，widths 汇总各页超出视口的像素数，bad 标明失败检查。改后末行附空白工作台复核。

## 实际下载与倒序重导

灵魂动物内测修订先下载 v1，再长按两次不同的上移按钮。v2 中仅交换第 6 与第 7 题，以及移动后第 6 题的第 2 与第 3 个选项。对比完整 JSON，A-07 与 A-07-C 的标识、文字和分值跟随移动，未修改权重或结果。内容与计分版本因顺序而变化，报告版本保持不变。新标签页按 v2、v1 顺序导入，再次导出 v2 与前一份逐字节相同。两引擎三次下载的文件名、长度和摘要逐项一致。[Chromium 下载](chromium-export.json) · [WebKit 下载](webkit-export.json)

## 复跑

在干净受测源码根目录启动，按项目说明准备 QA_BROWSER_DIR 和浏览器。proof 为本目录绝对路径。改前仅运行 regression.mjs，最终断言会因位移和焦点异常而失败。

```sh
set -eu
out="$(mktemp -d)"
v32="$out/v32"
node scripts/build-internal-candidate.mjs --internal-v32 "$v32"
for browser in chromium webkit; do
  node "$proof/regression.mjs" "$v32" "$out" "$browser" integrated
  node "$proof/blank.mjs" "$v32" "$out" "$browser"
  node "$proof/exports.mjs" "$v32" "$browser"
done
node --test tests/ci/workbench-*.test.mjs
for engine in 0 1; do
  for script in workbench-editor-browser workbench-cases-boundaries workbench-progress-browser; do
    MQ_INTERNAL_WEBKIT="$engine" node "tests/ci/$script.mjs" "$v32"
  done
done
```
