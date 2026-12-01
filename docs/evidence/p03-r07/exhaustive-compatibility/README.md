# 旧题全组合兼容性复核

使用 Git 对象中的 `07a1718` 及 `fbb5324` 两份实际旧版题库与 `TestEngine`，保持工作树只读。每组答卷使用真实 `startTest`、`selectAnswer` 和 `calculateResult`。逐组比较删除 `profile` 这一项后的结果序列化，覆盖主结果键、名称、分数、排序 `allScores`、`matchPercent`、`subType`、图符、标签及作者描述。按每题实际选项数算出完整作答空间，保留各测试的两份流式 SHA-256、完成数、差异数和合成夹具。题面变化定位到现有 `life-movie` Q5-B 病句修复，所有题、选项位置、权重与发布结果定义维持同一合同。

每个新 `profile` 都核对实际最高分以及全部并列最高键。每套另取一个不同位置混合答卷，从冻结题行的字面权重独立相加验证最高分、旧标题和新说明。两版本的历史模块与分享模块逐字节一致，并核对页面发布旧历史时传入的 `testId`、`result.key`、`result.emoji` 和 `result.name`。这项是结果与写入参数的兼容性验证，不替代实际浏览器历史、账户权益或 PNG 复验。

实际退出码 `0`。30 套合计 1,943,817 个完整输入全部执行，两版删除 `profile` 后无差异。30 对结果流摘要分别相同，最高分和并列说明的映射无差异。跨题库合计验证 7,374 种题库内不同的计分说明，每套另有一个原权重夹具。运行约 64 秒。 [分套覆盖与摘要](coverage.json) [运行记录](run.jsonl)

复跑时把 `exhaustive.mjs` 和 `verify.py` 复制到新空目录。脚本拒绝覆盖已有 `coverage.json`。独立校验从逐题存量审计重算组合数，并核对 Git 源码和 30 对输出摘要。每完成一套记录一次，较大题库另按十万组记录进度。 [验收脚本](verify.py)

```sh
nice -n 12 node --max-old-space-size=256 exhaustive.mjs /path/to/MindQuiz > run.jsonl
python verify.py /path/to/MindQuiz
```
