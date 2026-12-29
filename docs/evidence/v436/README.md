# 生成结果期间退出

MQD-256。8bb886d 的 five 上勾选保存进度，完成灵魂动物十题。只把最终清理推迟到申请原生锁之前，分别 Esc、点关闭或浏览器后退，再放行并等实际锁回执。[改前](before.jsonl)三次原记录都消失，另两项对照通过。

在写入锁内检查仍是本次提交，退出后拒绝这次删除。不延长原期限，不补写，不改变主动清除、撤回保存或到期清理。仅保护尚未执行的清理，已经删除的进度不会重建。独立单测让最后一次答题写入与清理共享延迟批次，验证既不覆盖也不删除旧值，仍能单独清除。

Node 22 下运行 node --test tests/ci/product-storage.test.mjs（70 项通过）。分别构建 five 和 v32 后运行 node tests/ci/product-draft-conflicts-browser.mjs "$FIVE"，换用十二项目录，再各用 MQ_INTERNAL_WEBKIT=1 运行。f256 和 v256 记录本地抽取的三种退出及 removed-at-finish、pending-finish 两个对照。0 为 Chromium，1 为 WebKit。核对整条原记录、重新进入第十题、恢复全部选择计数、正常完成后清空。

## 接续

[分享预览](share-before.jsonl)用 8bb886d，从目录实答狐狸后主动附加结果。页内返回和 Esc 都能回到报告并聚焦原按钮。浏览器后退直接回目录，未保存的完整报告消失。优先修复该路径，保留隐私默认值和明确关闭能力。
