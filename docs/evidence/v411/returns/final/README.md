# MQD-209 · 首次定位错误值

仅复核 b4f36c0b89af037f01c6befa3170f1f97fb0f3d3 的 large-text，320×568，根字号 200%。对照 529c654，用相同合成稿定位第 2 题、选项 2、「留便签」权重 10。逐张查看实屏，两引擎首次定位均能看到字段名、输入框、完整错误说明和返回按钮。

| 实测日志 | 原版按钮底边 | 本版按钮底边 | 屏内余量 | 实屏 |
| --- | ---: | ---: | ---: | --- |
| [WebKit 26](webkit.jsonl) | 593 px | 486 px | 82 px | [原值 10](webkit-large-text-invalid.png) · [改为 2](webkit-large-text-corrected.png) · [Tab](webkit-large-text-tab.png) · [返回](webkit-large-text-returned.png) |
| [Chromium 141](chromium.jsonl) | 596 px | 488 px | 80 px | [原值 10](chromium-large-text-invalid.png) · [改为 2](chromium-large-text-corrected.png) · [Tab](chromium-large-text-tab.png) · [返回](chromium-large-text-returned.png) |

改为 2 后，按钮和输入框均在视口内。按一次 Tab、长按回车仅将焦点移至「另存未完成稿」，无误下载。另行长按回车，各下载一份，权重为 2，均为 2,709 字节，SHA-256 与基线相同。测试使用 Linux Playwright 1.56.1 模拟键盘连发，未验证真机。

在对应源码根目录用已准备好的浏览器和 v32 制品执行，OUT 指向新的空目录。

```bash
set -eu
mkdir -p "$OUT"
for engine in webkit chromium; do
  node docs/evidence/v411/returns/returns.mjs "$V32" "$OUT" "$engine" large-text > "$OUT/$engine.jsonl"
done
```
