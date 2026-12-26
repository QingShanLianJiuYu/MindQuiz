# MQD-189 · 横屏大字下的题干和漏答提示

受测基线 `5927266d40b2a00fcc79b2ba81b3cb1b39cf6ec5`，分支 `codex/mindquiz-development`。在分离工作树先只加浏览器测试，确认两个引擎都失败，再应用局部产品改动并在新目录复建制品。该目录记录开发期结果。补丁包含四个源文件、一份测试，未更改既有断言。原始提交、代码与制品摘要见 [summary.json](summary.json)，后续集成提交需要单独复跑。

## 复现与复核

568×320，Chromium 使用浏览器标准字号 32 px，Linux WebKit 把文档根字号设为 32 px。进入团队协作，键盘选择第 1 题第二项，再 Tab 到下一题并按 Enter。第 2 题不作选择，再 Tab 到下一题并按 Enter。此后 Shift+Tab 返回选项，空格选定，向左键返回上一题并确认保留原选择。所有答卷均为虚构。真实桌面和手机设备尚待外部复核。

|观察点|改前|改后|
|---|---|---|
|Chromium 题干焦点|[第二题纵坐标 320–525，首屏只有进度](before-chromium-five-second.png)|[108–313，保留题号、已答数和题干](after-chromium-five-second.png)|
|Chromium 漏答反馈|[按钮 322–382，文字不可见](before-chromium-five-invalid.png)|[按钮 252–313，提示和焦点框同屏](after-chromium-five-invalid.png)|
|WebKit 工作台预览|[按钮底部越界](before-webkit-editor-invalid.png)|[完整显示](after-webkit-editor-invalid.png)|
|WebKit 单项 rain-radio|[按钮底部越界](before-webkit-radio-invalid.png)|[完整显示](after-webkit-radio-invalid.png)|

旧页面总把弹窗滚至顶部，并且禁止标题获得焦点时滚动。漏答提示又会在按钮前插入一行。修订后在短横屏合并进度行，保留题头和测验上下文。进入题目时仅在必要处滚动，超长题干从头开始。漏答时保持原焦点，让按钮及提示可见。普通桌面 1280×800、16 px 首题、第二题和告警前后均保持滚动位置 0。

每引擎运行六种组合，五项制品使用团队协作的横屏 32、24 px，竖屏 320×568 的 32 px，桌面 16 px。另测工作台团队协作预览和 D 单项横屏 32 px。每组检查首题、第二题、告警前、告警后、改选和返回。改前每个引擎 11 处失败，均以 1 退出。改后每个引擎 36 处通过，均以 0 退出。检查焦点、几何边界和顶部底部命中，不用定位器自动滚动替代键盘动作。日志为浏览器输出的每组 JSON，失败的程序栈与机器目录不入库。

## 复跑

按质量门准备候选构建锁定依赖和 QA_BROWSER_DIR 的 Playwright 1.56.1。以下用 Bash 在受测源码根目录执行，所有产物放到新建临时目录。改前仅引入新增浏览器测试即可复现。

```bash
set -eu
out="$(mktemp -d)"
node scripts/build-candidate.mjs "$out/five"
node scripts/build-internal-candidate.mjs --internal-v32 "$out/v32"
node scripts/build-workbench-candidate.mjs scripts/content-workbench/examples/rain-radio.json "$out/radio"
for engine in 0 1
do
  export MQ_INTERNAL_WEBKIT="$engine"
  MQ_CANDIDATE_EVIDENCE_DIR="$out/screens" node tests/ci/product-question-focus-browser.mjs "$out/five" "$out/v32" "$out/radio"
  node tests/ci/product-short-screen-browser.mjs "$out/five"
  node tests/ci/workbench-runtime-browser.mjs "$out/v32"
done
node --test tests/ci/candidate-build.test.mjs tests/ci/quiz-attempt-lifecycle.test.mjs tests/ci/workbench-runtime.test.mjs tests/ci/workbench-build.test.mjs tests/ci/workbench-rain-radio.test.mjs
```
两个引擎原有的短屏旋转、触控、重答与工作台预览测试均退出 0。相关构建、生命周期与工作台单测 34/34 通过。

### 集成验证

78d5748 在实际研发树复建 five、v32、rain-radio，清单分别为 76eaebd7、d0c40aba、f628a3f2 开头。运行本文所列 product-question-focus-browser.mjs，[Chromium](combined-0.jsonl)、[WebKit](combined-1.jsonl)分别六组全部通过。实屏复核团队第二题、错误提示和独立测试下的下一题按钮，题目未被进度栏挡住。已有 Windows 固定入口仍指 1c2e569。
