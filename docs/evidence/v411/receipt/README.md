# MQD-212 · 保留进度回执复验

干净检出 `b4f36c0b89af037f01c6befa3170f1f97fb0f3d3`，Chromium 141 five 与 WebKit 26 v32 各一组。真实制品清单摘要见[前者](proof/chromium-five.jsonl)、[后者](proof/webkit-v32.jsonl)首行。仅用虚构灵魂动物作答，隔离浏览器上下文，CSS 根字号 200%，计算值 32px。每次截图前未为回执滚动，触屏用例仅在操作前将保留框标签置于视口底部。

- 568×320 键盘 Tab、空格首存、关闭、再开，数字键改选时模拟一次草稿键拒写。焦点保留在框上，长回执下沿均在 313px。[Chromium 拒写](proof/chromium-keys-failed.png) · [WebKit 首存](proof/webkit-keys-first.png)
- [320×568 点方框](proof/chromium-tap-first.png)、[点标签清除](proof/webkit-tap-clear.png)、重新点标签保存，再转横屏点方框清除、保存。每个引擎 5 次触摸、5 次可信 change、3 次实际存入、2 次实际移除。浏览器后退再前进实查首存回原题，清除后从第一题重答，改选写入失败时旧稿字节未变，恢复此前保存的第 2 题选项 B。
- 已转回选项后改选拒写，[选项保持焦点](proof/webkit-keys-option-after.png)，面板滚动 Chromium 380→380、WebKit 377→377。用草稿键的锁请求延迟一次写入再拒写，[第 3 题题干](proof/chromium-keys-late.png)保持焦点，滚动均为 0→0。此时回执留在框旁，未抢到视口内。
- 另测 [Chromium 竖屏同点连触](paired-chromium.jsonl)。在标签位于底部时，保存和清除各连续两次点原方框中心，首触触发实际变更，第二触落在提示文字上，未改选或误跳题。仅代表该位置和时序，非通用双击拦截承诺。

[复跑脚本](receipt.mjs) · [入口](run.sh) · [20 处同屏断言](summary.py) · [连触对照](rapid.mjs)。先把本目录中的驱动复制到新的空目录，设置 SOURCE 为受测检出，DIST 为含有 five、v32 的制品目录，并按 QA 准备 QA_BROWSER_DIR，执行 `bash run.sh` 后再执行 `python3 summary.py`。连触用同一 Chromium 命令把驱动换成 rapid.mjs，输出到单独文件。仅为托管浏览器触摸模拟与键盘验证，不是实体设备、真实系统配额、读屏或全部题库覆盖。
