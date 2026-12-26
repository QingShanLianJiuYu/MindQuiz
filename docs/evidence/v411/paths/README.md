# 权重修正后，键盘如何回到「另存未完成稿」

本地独立复核 179dba232ab28bda72f3d06ec329593f5ac91762。用隔离的 v32 内容检查服务进入草稿工作台。浏览器取得的 editor.js 与源码逐字节相同，在此提交及 9ff8351 均为 SHA-256 `249f888a5c4db8566fde8ef38502ef28773633f0d3ff1df035ef27d215cd9766`。本次 v32 的 internal-manifest.json SHA-256 为 `c1469c27c90dda903f3715a77ca1255c31748e8b64a0ab2113d6b94d946f58aa`。

从空白新建虚构未完成稿。用两题样本复现，再用 12 题样本看路径随内容增长的变化。仅第 2 题增加到 4 个选项。所有样本都把第 2 题、选项 2、「留便签」方向的权重填成 10，切到「基本信息」，用回车另存。提示区按一次 Tab 到唯一错误，回车定位，Ctrl+A 后键入 2。计数从修正后的输入框开始，直至「另存未完成稿」获得焦点，未计入直接在字段按回车的试探及最后一次触发下载的回车。

| 浏览器，320×568 | 题数 / 该题选项 / 方向 | Tab | Shift+Tab | 截图 |
| --- | --- | ---: | ---: | --- |
| Chromium 141 | 2 / 2 / 2 | 14 | 20 | [修正后](chromium/chromium-2q-2o-2r-corrected.png) · [返回](chromium/chromium-2q-2o-2r-returned.png) |
| WebKit 26 | 2 / 2 / 2 | 14 | 20 | [修正后](webkit/webkit-2q-2o-2r-corrected.png) · [返回](webkit/webkit-2q-2o-2r-returned.png) |
| Chromium 141 | 12 / 4 / 4 | 31 | 36 | [修正后](chromium/chromium-12q-4o-4r-corrected.png) · [返回](chromium/chromium-12q-4o-4r-returned.png) |
| WebKit 26 | 12 / 4 / 4 | 31 | 36 | [修正后](webkit/webkit-12q-4o-4r-corrected.png) · [返回](webkit/webkit-12q-4o-4r-returned.png) |

在字段直接按回车，焦点仍在权重框，状态为「有未保存修改」，没有下载。修正后两个样本的另存按钮均在视口上方。正向 Tab 经过新增选项、页面末尾、页首、修订、导入、撤销等位置，反向经过排序、删除、各题编号、预览等位置。两方向均可回到另存按钮，按回车均只下载一份，核实文件内权重为 2。两浏览器及双方向相同样本摘要一致。完整焦点序列见 [Chromium](chromium.jsonl) 与 [WebKit](webkit.jsonl)。这里的 pass 表示复现并核实了最终下载，不能据此认定路径简便。

单独试按 Home、Ctrl+Home 都没有移动焦点或视口。接着按 PageUp，[Chromium](chromium.keys.jsonl) 需两次或三次才能看到另存按钮，焦点仍在原输入框，若要直接点击需配合鼠标或触屏。[WebKit](webkit.keys.jsonl) 两个样本按三次均未滚动。均未改变权重或触发下载。工作台编辑区未发现其他内置保存快捷键。

建议作为 P2 体验问题处理。在从另存错误跳入的字段旁，修改后提供一次 Tab 可达的重试或返回按钮，沿用现有的另存校验和下载确认。保留正常编辑时的 Tab 顺序，输入框回车不应导致意外下载。此次未发现未完成稿丢失。

## 重放

从以上提交的源码根目录运行 [脚本](paths.mjs)。CHECK 指向脚本目录，V32 指向相应的隔离 v32 制品，OUT 为新的空输出目录。QA_BROWSER_DIR 指向安装 Playwright 的目录，按本机环境配置 MQ_WEBKIT_EXECUTABLE 或 MQ_CHROMIUM_EXECUTABLE。

```bash
set -eu
mkdir -p "$OUT"
for engine in chromium webkit; do
  node "$CHECK/paths.mjs" "$V32" "$OUT/$engine" "$engine" > "$OUT/$engine.jsonl"
  node "$CHECK/paths.mjs" "$V32" "$OUT/$engine" "$engine" other > "$OUT/$engine.keys.jsonl"
done
```

环境为 Linux、Node.js 22.24.0、Playwright 1.56.1，无头浏览器模拟 320×568 触屏视口。键盘从另存按钮开始，建稿使用表单操作。正向统计包含一次无可见文档控件获得焦点的 BODY，带地址栏的浏览器可能有额外步骤。未验证物理键盘、读屏器或手机软键盘。仅使用虚构稿件与测试浏览器的临时下载文件，未导入用户文件。
