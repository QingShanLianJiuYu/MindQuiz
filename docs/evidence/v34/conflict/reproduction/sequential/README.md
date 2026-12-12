# 双页进度冲突复现

受测旧版 fa321db633f268429f3724c748eed70d2c4785c0。A 五项与 C v32，Linux Chromium 141.0.7390.37 和 WebKit 26.0。四轮均退出 1，全部复现相同的 7 处冲突。产品未修复前，intro 用例在第一项原文校验即失败，后续进度文案和恢复断言尚未得到验证。

|用例|UI 操作|旧版观测|
|---|---|---|
|intro|一页停留在无进度介绍页，另一页已答 6 题并回到第 4 题，前页点击开始|原记录消失|
|finish / finish-saved|第一份答卷已答完尚未进入报告，另一页更新存档，第一份答卷进入狐狸报告|两种保存设置下均改变另一页记录|
|edit / go-back / next-question / disable|前页已勾选保存，另一页继续同一份并更改答案，旧页分别改选、回退、前进、取消保存|四条路径均改变另一页记录|
|restart|另一页留有两项进度，确认当前介绍页对应的是同一份记录后只点一次重新开始|第 1 题零作答，当前草稿清除，另一测试进度不变|

每个用例使用新的双页浏览器上下文。操作由正常按钮与键盘输入触发。测试脚本对持久存储只读，使用原始字符串比较，不写入测试草稿。覆盖先后交错操作，不代表同时写入的原子性。

日志名中的 0 表示 Chromium，1 表示 WebKit。第一版 A Chromium 取证保留在 first/。在同级空目录复制脚本后，以下命令可复核最终脚本的基线。替换构建目录可评估相同条件下的修复效果。

```bash
source /workspace/work/qa-tools/env
build=../fa321db63
for artifact in a c; do
  for webkit in 0 1; do
    MQ_INTERNAL_WEBKIT=$webkit node product-draft-conflicts-browser.mjs "$build/$artifact" "$build/source"
  done
done
```
