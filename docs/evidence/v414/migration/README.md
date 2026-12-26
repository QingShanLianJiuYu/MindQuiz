# MQD-221 工作台迁移复核

取样时用干净源码 `1b5d9dbea3aa0e647ae59b408c7429f134831fd4`，通过 Chromium 141.0.7390.37 从内容检查器进入工作台，修订幸福来源原测试。先下载完整稿，再把标题清空，另存进度。[取样日志](origin.jsonl)列出两个原件的文件名、摘要、来源及版本。两份原件进入 tests/ci/fixtures/workbench-1b5d9db。均为虚构样本，未获准供独立候选使用。

## 变更与复验

工作树以 `1c22032d56b2c2749513d3fea62ca0eee2cd155a` 为起点，包含当时未提交的 v4 题库和工作台修改。v32 清单为 `9a45d3d528aa2d13ce93dcf4ab66b7cfe0f1ac4faa7326ca65012253a61682f4`。此次是开发中复核，需以集成提交重跑。工作台由服务在启动时附加到检查器，日志另列 editor.js 和 index.html 的字节摘要。

- 先用新题库配旧编辑器。[失败记录](red.jsonl)中的两次旧稿迁移都没有确认弹窗，入口显示[只支持幸福来源 v1 与 v2](red-chromium-complete.png)，驱动在核对两次确认时退出 1。
- 显式登记幸福来源 v1、v2、v3 到 v4 的路径并校正提示。实测 [Chromium](green-chromium.jsonl) 与 [WebKit](green-webkit.jsonl)，普通导入仍拒绝旧来源。确认迁移后，[完整稿](green-webkit-complete.png)进入草稿 v2，[未完成稿](green-chromium-progress.png)进入进度 v3，都需要另行导出。旧完整稿在独立构建处因来源不一致被拒绝，迁移后的完整稿因未登记被拒绝，进度文件未进入独立构建。
- 工作台原回归扩至 14 条路径，包含三代幸福来源、双代灵魂动物、沟通风格和团队协作。每份均核对旧版普通导入拒绝、取消迁移、确认、下载、重导与再次导出。v3 样本还覆盖当前版本再次误走迁移入口、快照恢复成新修订、混用题面版本、计分或报告的拒绝。详见 [Chromium](browser-0.jsonl) 和 [WebKit](browser-1.jsonl)。
- [独立字节对照](bytes.jsonl)从两个原件按报告来源规则推导导出内容，不调用工作台实现。完整稿 v2 的文件摘要以 15f44544 开头，进度 v3 以 a0d740aa 开头，补回原题名后完整稿 v3 以 b02d42be 开头。源报告、工作台内容摘要和修订号按规则变化，保留旧文字、计分和待审范围。进度在补完之前保留原草稿的本地版本字段，进度摘要另算。

## 重跑方法

按项目工作流准备构建和浏览器依赖。E 指向本证据目录，OUT 指向新的仓库外空目录。取样时在旧版源码根目录执行以下两条命令。

```sh
node scripts/build-internal-candidate.mjs --internal-v32 "$OUT/old"
node "$E/origin.mjs" "$OUT/old" "$OUT" > "$OUT/origin.jsonl"
```

在新源码根目录执行以下命令。若仅复测迁移，原件已在仓库，直接从此处开始。脚本串行运行。

```sh
set -e
node scripts/build-internal-candidate.mjs --internal-v32 "$OUT/v32"
for engine in chromium webkit; do
  node "$E/probe.mjs" "$OUT/v32" "$OUT" "$engine" green > "$OUT/green-$engine.jsonl"
done
for n in 0 1; do
  MQ_INTERNAL_WEBKIT=$n node tests/ci/workbench-source-browser.mjs "$OUT/v32" > "$OUT/browser-$n.jsonl"
done
python3 "$E/bytes.py" "$OUT" > "$OUT/bytes.jsonl"
```
