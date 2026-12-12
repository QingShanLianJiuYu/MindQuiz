# MQD-135 · 同一隔离副本上的报告与保存

基线 `196bec8dbf627c4664da1450e36253f69a8d5d57`。先取 [窄版依据](../report-order/minimal.patch)、[角色辅分提示及试作版本](../report-compat/presentation.patch)、[替换确认](../report-replace/confirm.patch) 和 [跨页重读](../report-concurrency/recheck.patch) 组合。未叠加工作台导出的静态解释稿。对照为 `beeb059` 的独立检出和 A、C、D。所有试作仅在外部空目录生成。正式源、受测候选和负责人复建脚本未改。

## 实际失败

- 首轮 `bash "$E/prepare.sh" "$OUT" --reproduce` 退出 1。A 和 C 构建并校验成功。[D 首次失败](first.log)探测到角色判断多了一处。将新增的主辅分条件整体映射为工作台条件，再核验原有三处插图和角色判断。[投影修订](projection.patch)只改变外部副本，保留原匹配数量和模块完整性断言。
- 首次 [Python 驱动错误](driver-first.log)退出 1。合并标准错误输出与 capture_output 不能同时指定，改用 stdout 管道。首次矩阵的内部双页用例未进入产品。内部服务器只返回 origin，五项服务器另有 url，误用时两引擎导航至无效地址。对照 [进程结果](first-matrix.json)，修正为既有的 `/candidate/` 目录，在新的外部目录重建后重新执行全部命令。
- 试作中的 A 与 C 对比原版，各自仅入口、题库报告、存储、视图四份脚本和清单改变。D 仅共享报告模块及清单有差异，原始导出与评分不变。脚本逐项校对文件集合、差异清单及五项试作 SHA。试作对话框后的重读只覆盖指定交错，不能提供原子写入。

## 本机通过范围

独立复建的三份制品与前一轮已修正投影的目录分别执行 `diff -qr`，三次均退出 0。最终驱动退出 0，68 项相关 Node 测试全部通过。两个浏览器各自执行六次，覆盖原版与试作同源回退、五项和十二项的双标签清除、十二项快速返回、工作台两个案例、单项 D 答题。十二次浏览器命令均退出 0。详细摘要和命令收录于 [最终记录](matrix.json)。这些结果只适用于本机组合副本。未对其运行完整托管、Windows、六项扩展和真实设备验收。

## 复验

采用 Node 22.23.5、Playwright 1.56.1 及其两套锁定引擎。`QA_BROWSER_DIR` 指向 Playwright 安装目录。以下从包含证据脚本的仓库根目录开始，S 必须为空，复建路径均在外部。

```sh
set -eo pipefail
E="$PWD/docs/evidence/v33/combined"
S=$(mktemp -d)
OUT=$(mktemp -d)
git worktree add --detach "$S/source" beeb059dc7858e6e59323870e0602913703f7e42
(
  cd "$S/source"
  npm ci --prefix scripts/candidate-build --no-audit --no-fund
  node scripts/build-candidate.mjs "$S/a"
  node scripts/build-internal-candidate.mjs --internal-v32 "$S/v32"
  node scripts/build-workbench-candidate.mjs scripts/content-workbench/examples/resume-task.json "$S/d"
)
bash "$E/prepare.sh" "$OUT"
python3 "$E/check.py" "$S" "$OUT"
```

[重建和原版本适配](prepare.sh) · [差异及浏览器检查](check.py) · [本机结果](matrix.json)。组合试验与原提交的托管结果分开。退出时关闭服务，移除试作即可回到原有范围。没有把试作注册为获准候选。
