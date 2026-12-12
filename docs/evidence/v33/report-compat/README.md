# MQD-132 · 同源切换与旧摘要

**隔离试验通过，五项产品源未改。** 从 `beeb059dc7858e6e59323870e0602913703f7e42` 单独导出构建输入，应用 [MQD-131 窄版](../report-order/minimal.patch) 与[试作版本和标识](presentation.patch)。使用原构建器，原版和试作版分别由自己的 `startCandidateArtifact` 校验并以同一环回地址、端口依次启动，保留同一浏览器页面。未拦截网络、伪造存储或修改原始制品。清单外仅 `js/productContent.js` 和 `js/productView.js` 的字节有差异。

[Chromium 141](chromium.jsonl) 与 [Linux WebKit 26](webkit.jsonl) 均完成 375×812 浏览器点击。

1. 原版 `AAAAAACDCB` 海豚报告展示 A-02-A 和 A-03-A。手动点击保存后，读取本机海豚摘要。
2. 切至 `spirit-animal-v33-report-trial-v3`，同一答卷展示 A-02-A 和 A-10-B，仅第一项标注辅分。`CDBADBBCAC` 狐狸报告的 A-06-B 与 A-07-B 都有辅分说明。
3. 切回原版，同一海豚答卷恢复原两项。各次点开本机摘要，显示文字和存储字节在各自上下文中前后一致，均保留 `spirit-animal-p02-r02-report-v1`。点击摘要时对实际 `TestEngine.calculateResult` 的调用计数为零，未生成完整报告。

旧存储只含摘要，不保存原答卷或完整报告。试作期间未再次点击保存，既有「同一测试主动保存时替换摘要」规则未改。本次检验覆盖前台读取和回退，不包含真实用户、设备、Safari 或发布签收。

## 重现

Node 22.23.5、Playwright 1.56.1，已配置 QA_BROWSER_DIR。`S/source` 为安装锁定构建依赖的干净受测检出，`S/a` 是其原始五项制品。首次试作补丁误用相邻函数的结束行作为上下文，`bash "$E/prepare.sh" "$OUT/temp"` 退出 1，原始错误为 `error: patch failed: js/productContent.js:23` 和 `error: js/productContent.js: patch does not apply`。换成实际 questions、results 两行上下文后另开空目录，从同一提交重建。归档、两个补丁校验与应用、锁定安装、构建、验证及两次浏览器命令均退出 0。

```sh
E="$PWD/docs/evidence/v33/report-compat"
S=/workspace/work/studio/beeb059dc
OUT=/workspace/work/navigation/compat
mkdir "$OUT/variant"
bash "$E/prepare.sh" "$OUT/variant"
node "$E/history.mjs" "$S/source" "$S/a" "$OUT/variant" chromium
node "$E/history.mjs" "$S/source" "$S/a" "$OUT/variant" webkit
```

复跑需使用新的外部工作目录，设置 `OUT` 为该目录的绝对路径。两个制品的完整清单摘要、实际同源端口、合成摘要、页面原文、回退前后字节摘要和调用次数见两份 JSONL。
