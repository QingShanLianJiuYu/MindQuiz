# MQD-133 · 同项摘要再次保存

[Chromium 141](chromium.jsonl) 和 [Linux WebKit 26](webkit.jsonl) 在同一浏览器页面、同一环回地址及端口依次启动原版、试作、原版。每次均用各自的构建校验和 `startCandidateArtifact`。用户流程通过真实按钮完成，Playwright 监听并接受或取消浏览器原生对话框。仅使用合成答案。

| 步骤 | 双引擎结果 |
| --- | --- |
| 原版保存海豚，再保存狐狸 | 两次均无提示，狐狸覆盖海豚。通过页面清除测试记录。 |
| 试作首次保存海豚 | 无提示，单条摘要。 |
| 试作保存狐狸，取消 | 弹出同项替换确认。旧摘要字节不变，狐狸报告仍在，焦点回到可用的保存按钮。 |
| 再次点击并确认 | 仅留狐狸，仍为原五个字段和原版本，没有保留答卷。 |
| 回退后打开历史、清除 | 原版能读到狐狸及三项版本，存储摘要与切换前逐字节相同，清除后本地和会话存储均为空。 |

试作以 `beeb059dc7858e6e59323870e0602913703f7e42` 原五项为基线，未叠加 MQD-132。首次尝试在入口直接读取历史，构建的模块职责校验拒绝，退出 1。[最终补丁](confirm.patch)将同项检测留在存储模块，入口仅调用布尔查询和原生确认。保留构建断言、保存函数、字段及单项一条规则。原制品和工作台均未修改。[首次失败与复验](processes.json)保留命令、首个补丁、错误片段和输出摘要。

本轮只验证单页主动替换。不同标签页同时保存的竞争、真实读屏和设备上的原生提示行为尚未验收。补丁仅供内部比较。

## 重现

使用 Node 22.23.5、Playwright 1.56.1 及已配置的 QA_BROWSER_DIR。`S/source` 指向有锁定构建依赖的干净原检出，`S/a` 为原五项构建。新的 `OUT` 应在仓库外。试作重建及两个浏览器命令均退出 0，完整制品摘要见各自日志首行。

```sh
E="$PWD/docs/evidence/v33/report-replace"
S=/workspace/work/studio/beeb059dc
OUT=$(mktemp -d)
mkdir "$OUT/variant"
bash "$E/prepare.sh" "$OUT/variant"
node "$E/check.mjs" "$S/source" "$S/a" "$OUT/variant" chromium
node "$E/check.mjs" "$S/source" "$S/a" "$OUT/variant" webkit
```
