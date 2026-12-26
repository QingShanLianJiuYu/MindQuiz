# 未完成稿中断与恢复的独立复核

在 9ff835177ef57f99558bbe3e866240539b10ba35 的隔离副本运行 [interruption.mjs](interruption.mjs)。Linux，Node.js 22.24.0，Playwright 1.56.1。通过本地内容检查服务打开工作台，核对浏览器收到的 editor.js、contract.js 与该副本文件逐字节相同。v32 的 internal-manifest.json SHA-256 为 `f0c236230807bde9f4bfdc8c42c903707397596ab095e2898d2da159b91b8ce2`。

| 浏览器及操作 | 日志 | 唯一错误 | 权重焦点 | 改名提示 |
| --- | --- | --- | --- | --- |
| Chromium 141，320×568 键盘 | [通过](chromium-keyboard.jsonl) | [提示](chromium-keyboard/chromium-invalid.png) | [定位](chromium-keyboard/chromium-focus.png) | [导入](chromium-keyboard/chromium-renamed.png) |
| WebKit 26，320×568 键盘 | [通过](webkit-keyboard.jsonl) | [提示](webkit-keyboard/webkit-invalid.png) | [定位](webkit-keyboard/webkit-focus.png) | [导入](webkit-keyboard/webkit-renamed.png) |
| Chromium 141，390×844 触控 | [通过](chromium-tap.jsonl) | [提示](chromium-tap/chromium-invalid.png) | [定位](chromium-tap/chromium-focus.png) | [导入](chromium-tap/chromium-renamed.png) |
| WebKit 26，390×844 触控 | [通过](webkit-tap.jsonl) | [提示](webkit-tap/webkit-invalid.png) | [定位](webkit-tap/webkit-focus.png) | [导入](webkit-tap/webkit-renamed.png) |

## MQD-206

空白新建「散场前的书店」，留下多个尚未填写的字段，给第 2 题的选项 2 在「留便签」方向填入 10，切回「基本信息」再另存。四组均未下载，仍保留离开保护。提示只有一处可操作的错误，包含题号、选项、方向和取值范围。键盘从另存按钮按回车后聚焦提示区，按一次 Tab 到错误按钮，回车进入题目编辑区，焦点落在原值 10 的 r2。触控轻点也落在同一字段。两处操作目标均在视口内、中心可命中，页面没有横向溢出。只有 r2 标为无效。12 张截图已逐张查看。

将 10 改为 2 后提示和无效标记消失。键盘在两引擎都需 20 次 Shift+Tab 回到另存按钮，按回车可以下载，返回路径较长。每组只下载一次，文件名 `shop-note-v1-9532905aba.progress.json`，1,250 字节，SHA-256 为 `34da0cb6d9ee3b209f60e82295e328e43e0a922799fb8302f39238cc339e8ef1`，与修复前正确保存的样本一致。确认下载后才解除离开保护。

## MQD-207

新浏览器上下文分别导入同一文件的 `.progress (1).json` 编号副本和 `renamed.json`，均提示「这是未完成稿。请将文件名末尾改回 .progress.json，再单独导入。」编号副本未打开草稿，焦点在提示区。再导入原始下载文件可恢复测试名、第二题的选项文字和权重 2。新增文字后尝试切换测试，取消原生确认框，编辑内容与离开保护都保留。四组页面均无未捕获异常。

## 复验方法及范围

在同一源码版本的仓库根目录执行。QA_BROWSER_DIR 指向安装 Playwright 的目录，按环境配置 MQ_CHROMIUM_EXECUTABLE、MQ_WEBKIT_EXECUTABLE。将 CHECK 设为本脚本所在目录，将 V32 设为对应的 v32 制品目录，将 OUT 设为新的输出目录。

```bash
set -eu
mkdir -p "$OUT"
for mode in keyboard tap; do
  for browser in chromium webkit; do
    name="$browser-$mode"
    node "$CHECK/interruption.mjs" "$V32" "$OUT/$name" "$browser" "$mode" > "$OUT/$name.jsonl"
  done
done
```

键盘操作覆盖从另存、定位错误、修正到再次另存的路径。创建测试及恢复后的检查使用表单操作，未验证全程无鼠标。触控由浏览器模拟，副本名称由测试指定，离开保护检查使用可取消的 beforeunload 事件。未覆盖实体手机、系统软键盘、操作系统实际重名机制或关闭页面时浏览器的原生提示。
