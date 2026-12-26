# MQD-222 · 复验说明

两个版本均用各自源码目录的 `scripts/serve-candidate-artifact.mjs` 在本地随机端口读取五项静态制品。请准备 Node.js 22、包含 Playwright 1.56.1 的独立 QA 目录，以及可运行的 Chromium 和 WebKit。指定 `QA_BROWSER_DIR` 为 QA 目录，必要时以 `MQ_CHROMIUM_EXECUTABLE`、`MQ_WEBKIT_EXECUTABLE` 指向对应可执行文件。将 `SRC`、`FIVE` 分别设置为同一版本的源码和五项制品目录，`OUT` 设成新的空目录。在本说明所在目录执行以下命令，每次只启动一个浏览器。

```bash
mkdir -p "$OUT"
for engine in chromium webkit
do
  for suite in retention guards
  do
    code=0
    node "$suite.mjs" "$SRC" "$FIVE" "$engine" "$OUT" > "$OUT/$engine-$suite.jsonl" || code=$?
    printf '%s %s %d\n' "$engine" "$suite" "$code" >> "$OUT/exits.log"
  done
done
```

只复验最小路径时，可用以下两条命令分别模拟键盘和触控。两个脚本都根据成功保留的预期执行断言，旧版应报错，新版应通过。

```bash
node retention.mjs "$SRC" "$FIVE" chromium "$OUT" local-exit sleep-exit
node guards.mjs "$SRC" "$FIVE" webkit "$OUT" edit-opt-in prompt-expiry
```

## 数据范围与依据

`inventory.mjs` 按顺序接收旧源码、旧制品、新源码、新制品路径。对照清单校验全部文件及字节数，确认清单中的主入口源文件与本地源码匹配、存储模块与制品逐字节一致。其结果保存在 `checksums.json`。聚合哈希按相对路径升序逐行连接「SHA-256、两个空格、相对路径、换行」后计算，包含清单。两个版本按不同来源查验。

| 运行 | 源码 | 五项制品清单 SHA-256 |
| --- | --- | --- |
| 原始 | 1b5d9db | a886afa258028e0e004d8f4977f2be8c149b75b8588cc7ac2c6108c367e607ff |
| 更新 | 9ec39e5 上的 js/main.js 与 js/productStorage.js 工作区改动 | 466268f71a45b25ca821a0ddaaeeedf0577b189b8ebfa6fbecd59574eba4680e |

两个制品各有 45 个登记文件，路径集合相同。清单之外有四个文件内容不同。两个提交之间已有 productContent、productView 和历史摘要版本表变化。9ec39e5 至受测工作区的 MQD-222 修改集中在 main 与 productStorage，对应制品中的 candidate-entry 与 productStorage。文件名和各自实际哈希以 `checksums.json` 为准。

`node compare.mjs` 从原始日志和 `after/` 中的复验日志核对清单哈希、引擎、测试名、旧版失败原因、更新后提示与保存状态，输出逐项比较。原始日志在当前目录，截图在 `before/`，复验日志与截图在 `after/`。复验新一轮时请使用另外的输出目录，保留已有证据。
