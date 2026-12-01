# P03-R07 · 旧完整报告计分说明

隔离基线为 `b6bb64e`，功能修订为 `6ecf3bd`。变动限于 `js/tests.js` 和 `js/components.js` 的通用区块，另有两个合成固定用例。 [提交](https://github.com/QingShanLianJiuYu/MindQuiz/commit/6ecf3bd)旧 `profile` 通过分差、相对占比和近期作答规律生成罕见程度、固定人格、灵活性等叙述。这些规则没有验证相关人群或个人能力。补丁保留返回值 `profile` 的字符串类型，并用当次选项权重相加的说明、实际最高原分和相应内容名称填入。报告中的区块题目改为「本次计分说明」，辅助技术可按标题找到。保留了现有弹窗对可聚焦原生标题的查找行为。

只有一项最高时给出原分与名称。精确同分时说明每个最高名称及共同分数，并解释上方仍按题库顺序显示其中一个标题。原分排名、相对份额、规则匹配度、结果键、旧报告正文与标签、建议、旧历史键和权限均维持原合同。独立锁定文案、收费入口及支付逻辑没有变动。此次修改处理通用区块。`stress-coping` 等旧题的作者描述仍需按自己的权利、内容和隐私问题另行审阅。

## 固定边界

| 实际旧测试与合成答卷 | 原分与计分说明 |
| --- | --- |
| `stress-coping` `BBBBBB` | 18 分单一最高。显示「情绪调节型」，不从高权重推断常模稀有程度。 |
| `stress-coping` `ABCDAB` | 8 比 7，只有一项最高。 |
| `stress-coping` `AABBCC` | 情绪调节和缓冲应对各 8 分，标题仍是旧首项。 |
| `communication-style` `AAAAAB` | 直接、表达、温和三种旧标题各 7 分。 |
| `spirit-animal` `DABAABAABB` | 狐狸、海豚、鹿、龟、狮子、蛇各 7 分。五行旧维度图不变，计分说明完整显示六项。 |

独立计分脚本将这五条冻结向量分别与逐项相加对照，另外跑全 30 项的 121 条固定位置向量。除 `profile` 外公开对象逐字段相同。五条少答末题的情况两版均无结果。另以合成的一项结果定义保持旧空字符串处理。

Chromium 在本地环回打开两种归档，用隔离访客逐题操作。实际记录报告区 DOM/ARIA、主标题、规则匹配度、维度、原正文、原标签、操作名称、历史与免费额度。触发原分享卡预览，用 Canvas 计算实际 PNG 字节摘要，未点击下载或发送。身份接口仅使用合成 401；外部 CDN 以测试桩代替，其他外部访问与网络写入均拦截。该验证不涉及正式环境或真实支付。

Chromium 156 的基线五条都在通用解读区命中无依据人群或人格文案，退出码 1。补丁五条在 DOM 与 ARIA 都展示新的计分说明，退出码 0。53 个前端归档文件校验只发现上述两份变化。对照逐条确认主标题、匹配度、维度和作者正文标签、操作、历史、额度与实际 PNG 摘要相同。短屏的六项并列说明覆盖完整。 [前测浏览器](before-browser.jsonl) [补丁浏览器](after-browser.jsonl) [边界与对照证据](verified-manifest.json)

完整计分事实与方法见 [固定答卷](vectors.json) · [计分对照](score-contract.json) · [短屏六项](green-six-way-320.png)。新增测试在原版失败，修订后通过。 [失败](before.tap) · [通过](after.tap)

`6ecf3bd` 精确归档真实五条报告另外通过。该归档的完整 21 进程中有一次旧键盘进入测试超时，保留退出 1；其余 20 个进程通过，所有 38 份精品图卡同字节。键盘根因在原继承版本已独立复现，修正另一项。 [精准五条](exact-browser.jsonl) · [完整原退出](inherited-initial/exits.jsonl) · [原测试](inherited-initial/reliability.jsonl) · [焦点修复](../../mq-v2/catalog-focus/README.md)

```sh
node --experimental-default-type=module --test --test-name-pattern='legacy explanation' tests/ci/quiz.test.mjs
```
