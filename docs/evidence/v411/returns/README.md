# MQD-209 · 从权重纠错处返回另存

在 a07a9377005bd90ec994ebe416c4fc9bc66ec507 及其重建的 v32 上运行 [returns.mjs](returns.mjs)。浏览器拿到的 editor.js、editor.css、contract.js 与源码逐字节比对。v32 的 internal-manifest.json SHA-256 为 `c1469c27c90dda903f3715a77ca1255c31748e8b64a0ab2113d6b94d946f58aa`。用 179dba2 的相同样本和摘要作对照。

两份合成草稿均从空白建立。小稿为 2 题、2 选项、2 方向。长稿共 12 题，目标题有 4 选项、4 方向。两份均在第 2 题、选项 2、「留便签」方向填 10，切回基本信息再另存，从唯一错误跳到权重框并改成 2。保留其他空白，未导入真实文件。

键盘路径在字段内先按回车验证不会保存，再按一次 Tab 到「返回『另存未完成稿』」并长按回车。每次长按先触发一次 keydown，等待编辑区可操作及 360 ms，再触发四次 repeat，最后松开。检查焦点、未保存状态、下载事件和离开保护，再在另存按钮单独长按一次回车。触控路径轻点错误和权重框、填入 2、轻点返回，再单独轻点另存。每次读取浏览器实际下载的临时文件，核对权重、题数、选项数、方向数和摘要，最后点击或键盘确认已核对。

## 功能与实屏分开判断

[Chromium 141](chromium.jsonl) 与 [WebKit 26](webkit.jsonl) 共 12 组功能检查通过。小稿与长稿都从原来 14 或 31 次 Tab 缩短到一次 Tab 加回车。触控点一次返回。输入框回车不另存，返回动作只移动焦点，重复的四次按键均被阻止，返回后未保存状态及离开保护保留。另按回车或点另存后每组恰好下载一份，文件与旧版同样本摘要一致。小稿 1,250 字节，长稿 2,709 字节。确认文件之前离开保护有效，确认后解除。

**大字可见性仍有问题。** 320×568 双倍根字号下返回按钮只有 101 像素宽，折成五行。Chromium 修正后按钮底部超出视口 41 像素。WebKit 修正后输入框移到视口上方，按钮仅露出最后两行。[独立等待 1.5 秒再取样](delay/webkit.jsonl)，[截图](delay/webkit-large-text-corrected.png)与立即取样逐字节相同，输入框顶部仍为 -271 像素。按 Tab 后两引擎均能看到完整按钮并操作。360×800 下第二行只剩「稿」和后引号。桌面上按钮一行可读，其他权重输入框被推到与按钮底端对齐，较当前输入框低约 51 像素。建议改进窄屏大字排版、同组选项对齐和纠错后的滚动位置。

| 浏览器 | 视口与根字号 | 题数 | 操作 | 返回文字行数 | 截图 |
| --- | --- | ---: | --- | ---: | --- |
| Chromium | 320×568，200% | 12 | 键盘 | 5 | [修正](chromium/chromium-large-text-corrected.png) · [Tab](chromium/chromium-large-text-tab.png) · [返回](chromium/chromium-large-text-returned.png) |
| Chromium | 360×800，100% | 2 | 触控 | 2 | [修正](chromium/chromium-small-touch-corrected.png) · [返回](chromium/chromium-small-touch-returned.png) |
| Chromium | 360×800，100% | 12 | 触控 | 2 | [修正](chromium/chromium-long-touch-corrected.png) · [返回](chromium/chromium-long-touch-returned.png) |
| Chromium | 320×568，100% | 2 | 键盘 | 2 | [修正](chromium/chromium-small-key-corrected.png) · [Tab](chromium/chromium-small-key-tab.png) · [返回](chromium/chromium-small-key-returned.png) |
| Chromium | 320×568，100% | 12 | 键盘 | 2 | [修正](chromium/chromium-long-key-corrected.png) · [Tab](chromium/chromium-long-key-tab.png) · [返回](chromium/chromium-long-key-returned.png) |
| Chromium | 1366×768，100% | 12 | 键盘 | 1 | [修正](chromium/chromium-desktop-corrected.png) · [Tab](chromium/chromium-desktop-tab.png) · [返回](chromium/chromium-desktop-returned.png) |
| WebKit | 320×568，200% | 12 | 键盘 | 5 | [修正](webkit/webkit-large-text-corrected.png) · [Tab](webkit/webkit-large-text-tab.png) · [返回](webkit/webkit-large-text-returned.png) |
| WebKit | 360×800，100% | 2 | 触控 | 2 | [修正](webkit/webkit-small-touch-corrected.png) · [返回](webkit/webkit-small-touch-returned.png) |
| WebKit | 360×800，100% | 12 | 触控 | 2 | [修正](webkit/webkit-long-touch-corrected.png) · [返回](webkit/webkit-long-touch-returned.png) |
| WebKit | 320×568，100% | 2 | 键盘 | 2 | [修正](webkit/webkit-small-key-corrected.png) · [Tab](webkit/webkit-small-key-tab.png) · [返回](webkit/webkit-small-key-returned.png) |
| WebKit | 320×568，100% | 12 | 键盘 | 2 | [修正](webkit/webkit-long-key-corrected.png) · [Tab](webkit/webkit-long-key-tab.png) · [返回](webkit/webkit-long-key-returned.png) |
| WebKit | 1366×768，100% | 12 | 键盘 | 1 | [修正](webkit/webkit-desktop-corrected.png) · [Tab](webkit/webkit-desktop-tab.png) · [返回](webkit/webkit-desktop-returned.png) |

## 重放

在上述版本源码根目录中执行。CHECK 为脚本目录，V32 为对应制品，OUT 为新的输出目录。QA_BROWSER_DIR 指向安装 Playwright 的目录，按环境配置 MQ_WEBKIT_EXECUTABLE 或 MQ_CHROMIUM_EXECUTABLE。

```bash
set -eu
mkdir -p "$OUT"
for engine in chromium webkit; do
  node "$CHECK/returns.mjs" "$V32" "$OUT/$engine" "$engine" > "$OUT/$engine.jsonl"
done
node "$CHECK/delay/probe.mjs" "$V32" "$OUT/delay" webkit large-text > "$OUT/delay.jsonl"
```

Linux、Node.js 22.24.0、Playwright 1.56.1。建稿使用表单操作，键盘或触控覆盖另存与纠错路径。200% 仅将根字号加倍。触控、键盘连发和可取消的 beforeunload 事件由测试模拟。未验证真机、系统键盘、读屏器或原生关闭提醒。
