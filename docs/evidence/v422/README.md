# V4.22 · 在自己选过的场合试一次

MQD-235。五项 969d6a4 的 [Chromium 实答](before.jsonl)与独立题位表一致。分数相同，具体选择不相同。团队协作的核实模板也有相近的问题，社交恢复有时连先后顺序都反了，先处理这一项。

| 屏幕答卷 | 独处、熟人、参与、两段 | 之前 | 现在 |
|---|---|---|---|
| 2324314 和 1123132 | 4、3、0、0 | 都说散场先独处。[前一份](2324314-solo.png)在多人活动、周末活动和消息之后都选了熟人 | 前者先试[留半小时](after/2324314-solo.png)，后者试[散场独处](after/1123132-solo.png) |
| 4141123 和 2114243 | 1、2、1、3 | [先静再聊的两条依据](4141123-mixed.png)之后，例子却先聊天 | [先安静](after/4141123-mixed.png)与[先聊天](after/2114243-mixed.png)分别对应第 1、5 题 |
| 4141143 | 1、2、0、4 | 仅改 4141123 第 6 题，前两条依据不变 | 可以选第 6 题先旁听再安静，也可以选第 7 题自己定顺序 |
| 1411312 | 1、3、2、1 | [第二稿的近分](near-before.json)说找几块边角，没提是什么 | [单独读这句也能看到拼图](after/puzzle.png) |

报告 v2 的 28 个小安排均为原创。按题序列出当前最高方向的全部加分选择，默认第一项。并列时各选各的。选择藏在折叠区时，换到它会补出原文和题号。第 7 题选两段不代表指定了顺序。接近方向保留首次加分场景的一个建议及完整明细，不提供切换。切换只随当前报告保留，主动复制只取当下这一条。题目、计分、进度版本和摘要字段未变，重开历史用相应版本的通用建议。

## 复核与回归

- [改前独立核分](all.json)与[明细反例](hidden.jsonl)来自 969d6a4 相同内容模块。按[题位矩阵](../../CONTENT.md)枚举社交恢复 16,384 份、团队协作 3,125 份。全部为理论组合。最高分是两段式且含相反顺序的答卷中，363 份独赢与 72 份并列的第二种顺序只出现在第三条或更后。接近项另有 9 份需看明细。
- 首次单测与浏览器对照在独处行动相同处失败。独立复核又发现 SR-03-D 把单独聊推到改天、开放参与缺少今日可做的准备，已经调整。第二稿 1411312 的近分单测仍失败，补全拼图场景。[最终五项](after.jsonl) d764db7a… 的 Chromium 同场景复测通过，前五份按原样复测，最后一份新增。
- [最终独立复核](audit.json)按另一张题位表核对 23,104 张最高分卡片、10,500 张接近项，使用生成的 HTML 和 Node 事件替身模拟切换与复制 67,312 次，含 25,200 次并列切换。不是受试者人数或浏览器次数。
- 131 项 Node 测试通过。新增 v1 历史测试的四条通用建议摘要来自 969d6a4。工作台用 87d6267 的编辑器函数在 Node 中[重放原稿导出](draft-v1.jsonl)，固定完整稿和进度稿摘要。第二稿十二项 e6a3dd7b… 在 [Chromium 实测](workbench.jsonl)22 条迁移，包含这两份稿件，拒绝错误版本，确认迁移后导出再重导。工作台和最终十二项的整套检查分开记录。

从仓库根目录执行。OLD 指向 969d6a4 检出，OUT 为新目录，FIVE 和 V32 为当前五项与十二项制品。浏览器脚本使用已安装 Playwright 的 QA_BROWSER_DIR。第二内核设 MQ_INTERNAL_WEBKIT=1。

```sh
node docs/evidence/v422/verify.mjs "$OLD"
node docs/evidence/v422/hidden.mjs "$OLD"
node docs/evidence/v422/audit.mjs "$FIVE"
node docs/evidence/v422/pair.mjs "$FIVE" "$OUT" chromium
node --test tests/ci/product-expansion.test.mjs tests/ci/product-content.test.mjs tests/ci/product-storage.test.mjs tests/ci/candidate-guide.test.mjs tests/ci/workbench-contract.test.mjs
node tests/ci/product-action-copy-browser.mjs "$FIVE"
node tests/ci/workbench-source-browser.mjs "$V32"
```

[最终五项 Chromium](five-chromium.jsonl)与[十二项 WebKit](v32-webkit.jsonl)只抽取 product-action-copy-browser.mjs 的两个新增 socialBreak 场景，加截图而不改断言。4141143、1111331 在 320 × 568、200% 字号检查[选择器](after/picker.png)自然宽度、切换后的[旁听与独处](after/copied.png)、Tab 到复制、模拟剪贴板、分享与 Escape、历史只见通用建议。三向并列另两条不变。完整套件另计。

## 历史版本

[独立换版](rollback/README.md)在一个 Chromium 会话依次切换 87d6267、94beb91、87d6267、94beb91。保存摘要与未完成进度分开核对。旧版能读新版摘要，略去不认识的报告建议。再次升级后可读通用建议。换版未重写记录或延长有效期。

[94beb91 托管](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52287653303)的两组浏览器验证在 verifyHistory 失败。实际保存了社交报告 v2，测试仍要求 v1。后续 [V4.23](../v423/README.md) 对当前社交与团队都严格要求报告 v2、题版和计分 v1，保留旧摘要用例。本目录 audit.mjs 断言 94beb91 时的完整引文，包括原来的双句号。
