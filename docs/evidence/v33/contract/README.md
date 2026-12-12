# MQD-120 · 加权草稿与计分核验

开工 `88ad931188ad04a1eaab490e167144fd4a151fbe`。首次工作树在 Node.js 24.22.3 运行下列单测，退出 0，10 项通过。随后在 Node.js 22.23.5 从精确提交抽取所需文件，锁定安装及测试均退出 0，10 项通过。[原始 TAP](907ecae.tap)

```sh
set -e -o pipefail
work=$(mktemp -d)
git archive 907ecae2632de8e3a594d6a8adc322f38751c401 scripts js tests/ci | tar -x -C "$work"
cd "$work"
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node --test tests/ci/workbench-contract.test.mjs
```

## 合同与取舍

- 数据为 UTF-8 JSON。格式 1 仅涵盖五项既有加权候选的修订、复制及同机制新建。普通测试身份由 `id` 表示，题和选项用稳定 ID，顺序由数组决定，结果键顺序决定并列阅读顺序。修订保留测试 ID，复制使用另一 ID，均留下原始来源及三个原版号。新建来源为 null，另填创作来源。禁止推断授权。
- 工作台限制为 256 KiB、深度 6、6,000 个值、每段文字 600 字符，名称 80 字符。允许 1–32 题，每题 2–8 选项，2–12 个结果。权重为 1–9 的整数，空缺方向不计分。多个方向中最高为主分，其余权重须更低。保留灵魂动物第十题的三个并列主分和两个辅分。最高总分并列全部显示，仅在唯一最高时可选带出差 1 分的正分方向。
- `parseDraft` 拒绝结构错误、未知字段、重复键、假批准或任意路径。`validateSource` 对照本地真实来源。`verifyVersions` 重算三个 SHA-256，核对题目与文案、评分方向与选项权重、报告与配图。字段名排序，保留题目、选项与结果顺序。原始序号不计入摘要，恢复相同内容可以新建草稿版本并保留原内容身份。摘要用于核对一致性，任何人都可重新计算，无法据此批准发行。
- `toTest` 只适配数据结构。五项转换结果均再次通过原 `validateBank`。预览和候选用原 `TestEngine` 及 `buildCandidateReport`。不写账户、历史或答卷。结果与答案不匹配时，即使关闭近分也核对计分。回退时保留原始文件和旧报告，禁止用新版本重算旧记录。

## 独立核验与边界

沟通风格按原权重表手算。按稳定选项后缀，`BADBCD` 为 6/10/4/4，`ABCDAD` 为 18/4/0/2，`AAAAAB` 为 7/3/7/7。只把第一题 A 的倾听辅分从 1 改为 2，最后一组变成 7/3/7/8。启用近分后仍只显示一个最高方向，另有两个接近方向。撤销首题再改选 B 得到 5/6/7/6。缺答、重复题号、非法答案和篡改得分均不产出有效报告。

可达性只验证是否能成为最高分之一。组合数不超过 32,768 时独立枚举。五项中四项走全量，灵魂动物的 1,048,576 组走有界搜索。大空间内，对某个对手逐题求最大分差，再加总。若总和小于 0，整份答卷不可能追平该对手。其他情况用各方向及两两分差挑出见证向量。没找到见证且未证否的标为尚未充分验证。五项的 29 个结果均用实际引擎复验了见证。另用小空间穷举证否、大空间严格上界和未决情形检验三类结论。

继续用内部工具走完整导入、作答、回退和制品隔离。文本风险提示和总分不等警告供编辑复核，无法衡量人群分布、专业适用性、版权或使用者满意度。

## 独立复核发现与回归

| 首次现场 | 实际问题与判断 | 修正和保留的断言 |
| --- | --- | --- |
| [早期编辑器](editor-initial.log) · `node /workspace/work/contract-review.mjs` 退出 1 | 合法结果键 `theme` 被当作切换封面，`duration` 不能正确撤销辅分。仅改变 JSON 顶层字段顺序也误报冲突。 | `450000b` 用准确字段路径，`53a10c5` 改为比较已经核实的三轴摘要。同版不新增快照。 |
| [负号](number-initial.log) · `node /workspace/work/contract-number.mjs` 退出 1 | 输入框只有负号时浏览器值为空，被当成主动删除，导致错误存版。 | `53a10c5` 保留浏览器无效数字状态并阻断校验。仅有真实清空时才删除权重。 |
| [见证选择](reachability-initial.tap) · `node --test --test-name-pattern='search prefers' tests/ci/workbench-contract.test.mjs` 退出 1 | 旧算法找到并列见证后，即使后来有唯一最高分路径也沿用首次并列。 | `691dc2a` 在找到独占最高时优先采用，仍保留只有并列的见证。有界搜索中的并列仅代表这份答卷。五项 29 个结果均由真实引擎和报告核对为唯一最高。 |
| [大稿嵌入](embedding-initial.log) · `node /workspace/work/contract-embedding.mjs` 退出 1 | 32 道题的合法 JSON 由 69,364 字节膨胀到 325,364 字节。隐藏元素里转义后的文本超过解析上限。 | `691dc2a` 使用 HTML 文本实体，读取时恢复原文。补充带标记、实体和替换符号的浏览器回归场景。 |

最早的编辑器反例来自尚未提交的工作树。首个脚本所测的 `editor.js` SHA-256 为 `6624977fccc83907cdf3ac8df23c15305a154c49240a8f9a26d71c36acc93979`。表中临时脚本仅记录当时命令，复现用仓库内 [编辑器浏览器测试](../../../../tests/ci/workbench-editor-browser.mjs) 和 [合同单测](../../../../tests/ci/workbench-contract.test.mjs)。

`691dc2a02e20fcfcc25b4f8e221bd164743a84ef` 的精确 Git 归档在 Node.js 22.23.5、Playwright 1.56.1 运行下列命令，全部退出 0。[11 项单测](691dc2a.tap) · [Chromium 141、Linux WebKit 26 编辑器复验](691dc2a.jsonl)。该提交的浏览器脚本含合法同名键、同版导入、残缺权重，另检查损坏 UTF-8、重复键及伪造来源。嵌入边界在后续提交加入脚本。

```sh
set -e -o pipefail
sha=691dc2a02e20fcfcc25b4f8e221bd164743a84ef
work=$(mktemp -d)
mkdir "$work/source"
git archive "$sha" | tar -x -C "$work/source"
cd "$work/source"
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node --test tests/ci/workbench-contract.test.mjs
node scripts/build-internal-candidate.mjs --internal-v32 "$work/v32"
node scripts/build-internal-candidate.mjs --verify-internal-v32 "$work/v32"
node tests/ci/workbench-editor-browser.mjs "$work/v32"
MQ_INTERNAL_WEBKIT=1 node tests/ci/workbench-editor-browser.mjs "$work/v32"
```

将 `sha` 换成 `968fe4247355a953007d3103291c5db5aae1b9ad` 后从新归档独立重建，以上各命令仍退出 0。[单测 11/11](968fe42.tap) · [双引擎复验](968fe42.jsonl)。新增嵌入场景使用另一段含结束标签、HTML 实体及替换符的合成文本。两种引擎准确回读 69,318 字节，无额外元素，重新解析与原草稿深比较相等。
