# MQD-209 · 纠错后可见性复核

在 529c6546013b24d2ef587a338dd329ba63ea8f58 的隔离检出中，原样复用该提交的 `docs/evidence/v411/returns/returns.mjs` 和 `delay/probe.mjs`。以 a07a937 的实测记录作对照。v32 的 internal-manifest.json SHA-256 为 `092c3beb7cb227664a038289929abbf2743a8a25c866e6a236a47cb6a44799c7`，工作台的 editor.js、editor.css 和 contract.js 均与浏览器实际收到的文件逐字节比对。

[WebKit 26](webkit.jsonl)、[Chromium 141](chromium.jsonl) 各 6 组，另加 [WebKit 延时复验](delay/webkit.jsonl)，均通过。[对照脚本](compare.mjs) 与[核验记录](compare.jsonl)覆盖视口、中心命中、长按回车及下载字节。每组将第 2 题、选项 2、「留便签」的权重由 10 改为 2，未完成内容保持空白。小稿共 2 题、2 个选项、2 个方向。长稿共 12 题，第 2 题有 4 个选项，共 4 个方向。

- 键盘按一次 Tab 即可到达返回按钮，长按回车仅返回「另存未完成稿」，四次重复按键全部被阻止。触控轻点一次返回。此时没有下载，未保存状态和离开保护仍有效。
- 另行长按回车或轻点另存后，各下载一次。核对实际文件的权重、题数、方向数、选项数、文件名、大小和 SHA-256。小稿 1,250 字节，长稿 2,709 字节，各与对应基线摘要相同。确认文件后才解除离开保护。

## 实屏判断

| 键盘或触控场景 | Chromium 141 | WebKit 26 |
| --- | --- | --- |
| 320×568 双倍根字号，12 题 | [原值 10](chromium/chromium-large-text-invalid.png) · [改为 2](chromium/chromium-large-text-corrected.png) · [Tab](chromium/chromium-large-text-tab.png) · [返回](chromium/chromium-large-text-returned.png) | [原值 10](webkit/webkit-large-text-invalid.png) · [改为 2](webkit/webkit-large-text-corrected.png) · [Tab](webkit/webkit-large-text-tab.png) · [返回](webkit/webkit-large-text-returned.png) |
| 320×568，2 题 | [改为 2](chromium/chromium-small-key-corrected.png) · [Tab](chromium/chromium-small-key-tab.png) · [返回](chromium/chromium-small-key-returned.png) | [改为 2](webkit/webkit-small-key-corrected.png) · [Tab](webkit/webkit-small-key-tab.png) · [返回](webkit/webkit-small-key-returned.png) |
| 320×568，12 题 | [改为 2](chromium/chromium-long-key-corrected.png) · [Tab](chromium/chromium-long-key-tab.png) · [返回](chromium/chromium-long-key-returned.png) | [改为 2](webkit/webkit-long-key-corrected.png) · [Tab](webkit/webkit-long-key-tab.png) · [返回](webkit/webkit-long-key-returned.png) |
| 360×800 触控，2 题 | [改为 2](chromium/chromium-small-touch-corrected.png) · [返回](chromium/chromium-small-touch-returned.png) | [改为 2](webkit/webkit-small-touch-corrected.png) · [返回](webkit/webkit-small-touch-returned.png) |
| 360×800 触控，12 题 | [改为 2](chromium/chromium-long-touch-corrected.png) · [返回](chromium/chromium-long-touch-returned.png) | [改为 2](webkit/webkit-long-touch-corrected.png) · [返回](webkit/webkit-long-touch-returned.png) |
| 1366×768，12 题 | [改为 2](chromium/chromium-desktop-corrected.png) · [Tab](chromium/chromium-desktop-tab.png) · [返回](chromium/chromium-desktop-returned.png) | [改为 2](webkit/webkit-desktop-corrected.png) · [Tab](webkit/webkit-desktop-tab.png) · [返回](webkit/webkit-desktop-returned.png) |

**320×568 双倍根字号。** 原本 101 像素宽的返回按钮改为 222 像素，五行文字缩为两行。Chromium 修正后按钮底边从 609 移至 469 像素。WebKit 的输入框顶部从 −271 移回 197 像素，返回按钮位于 298 至 423 像素。两处都能直接看到修改后的数值、字段名和完整返回按钮，按一次 Tab 能看到完整焦点框。

WebKit 在另一轮纠错后等待 1.5 秒再采样，输入框顶部仍在 197 像素。[延时截图](delay/webkit-large-text-corrected.png)与即时截图完全相同。两引擎 320、360 像素常规字号下，同组权重输入框重新对齐，返回按钮文字均衡分为两行。1366 像素桌面四个方向的输入框水平对齐，按钮单独放在目标权重下方，文字一行可读。

**仍有一处可见性限制。** 首次进入权重框、错误值仍为 10 时，红字说明占三行。此时权重框与错误说明完整可读，但返回按钮底部在第一屏以外，Chromium 约 28 像素，WebKit 约 25 像素。改为 2 后两者都完整显示。

## 重放

在上述提交的源码根目录执行。CHECK 指本目录，V32 指本次提交重建的 v32 制品，OUT 为新的输出目录。QA_BROWSER_DIR 指向 Playwright 安装目录。可按环境指定 MQ_WEBKIT_EXECUTABLE 或 MQ_CHROMIUM_EXECUTABLE。每轮先关闭浏览器再启动下一轮。

```bash
set -eu
BASE=docs/evidence/v411/returns
mkdir -p "$OUT/delay"
for engine in webkit chromium; do
  node "$BASE/returns.mjs" "$V32" "$OUT/$engine" "$engine" > "$OUT/$engine.jsonl"
done
node "$BASE/delay/probe.mjs" "$V32" "$OUT/delay" webkit large-text > "$OUT/delay/webkit.jsonl"
node "$CHECK/compare.mjs" "$BASE" "$OUT" > "$OUT/compare.jsonl"
```

Linux、Node.js 22.24.0、Playwright 1.56.1。两份未完成稿均用表单从空白新建。键盘及触控测试从首次另存开始，触控输入使用表单填值，键盘长按由重复按键事件模拟。根字号 200% 用于复验窄屏大字。离开保护用可取消的 beforeunload 事件核验。未验证真机、软键盘、读屏器或关闭窗口的原生对话框。
