# V4.20 · 保留和清除进度遇到短时占用

MQD-233。dab4d2a 的五项 4cef9194…，同源双页、虚构答卷。[Chromium 实际回执](before-chromium.jsonl)复现短时持锁但进度原文未改。[重新勾选](retry.png)仍被告知别处已经改动，刷新只能恢复一题。[清除](clear.png)也没有重试按钮。另一次仅对写入注入一次 QuotaExceededError，照常答完后[报告](report.png)没有提醒，刷新可以恢复先前答案。这些情况都未观察到误删其他页面的草稿。

锁不可用与原文不匹配原先都返回 changed，并设置永久冲突标志。写失败后取消勾选，交卷时直接跳过清理且当作成功。这两项比优化目录和返回导航更影响用户对保存范围的判断。先保护已保存的原文和用户的选择权，再固定沟通报告和新体验。

## 主动重试与交卷回执

[WebKit](before-webkit.jsonl)与 Chromium 在改前制品上均复现上述三项。首稿 02bb389b… 的 [Chromium](first-ch.jsonl) 和 [WebKit](first-wk.jsonl) 已能重新保存和清除，但独立复核发现临交卷删除旧稿时仍报已保留。Chromium 暂停申请写锁，另一页通过「清除进度并重答」删除后才放行。[删除后的原回执](removed-before.jsonl)与实存不符，removed-at-finish 退出 1。[修复后](removed-after.jsonl)核对原文仍为空，明确提示记录不一致。

未取得同题写锁时，停止本次写入，仍保留原字节用于下一次主动操作。真实冲突维持禁止覆盖。交卷时遇到先前写入中断，按需只读核对，既不自动清除也不续期。自己的清除失败、无法确认是否保存和其他页改动分开处理。

- 最终五项 a71e86e6… 的 [Chromium](final-ch.jsonl) 和 [WebKit](final-wk.jsonl) 三组同场景复测。锁释放后[重新勾选](saved.png)，有效期更新且刷新恢复两题。[清除重试](retry-clear.png)后刷新不再显示继续。单次写入被拒后，[报告提醒核对旧进度](retained.png)，刷新仍可恢复之前的一题。
- [独立第二稿](check/edges.json)按五项各 44 条路径模拟浏览器存储、锁回调和事件先后。[与首稿对照](check/compare.json)中，85 条他页改写或删除场景均没有覆盖、误删或恢复，60 条延迟退出与 105 条延迟交卷均等待锁回调。分组可重叠。模拟无法代表浏览器实际调度。
- `node --test tests/ci/product-storage.test.mjs` 49 项通过。新增暂时占用测试的改前结果为 changed，明确改为 busy。最初增加的读取次数断言缺少读取替身，已在该用例单独安装。完整回归保留原有 32 个浏览器场景并增加 7 个。十二项 b7c3a461… 的 WebKit 本地首轮前四条在 start-test 按键处超过 4000 毫秒，后续三条新场景通过。单独记录复测。
- 工作台演练脚本保留 v3 及编辑副本原有通用行动校验。v4 的正式五项报告 111112 另查 C-04-A 的开场，并要求与通用建议不同。[固定启动补验](visit.mjs)核对实际响应摘要、主动重试、444314 换句与复制，使用模拟剪贴板。

从仓库根目录，指定五项制品目录和已安装 Playwright 的 QA_BROWSER_DIR。OUT 为新的空目录。WebKit 加 MQ_INTERNAL_WEBKIT=1。

```sh
MQ_EVIDENCE="$OUT" node docs/evidence/v420/incident.mjs "$FIVE" .
node docs/evidence/v420/check/edges.mjs "$FIVE" > "$OUT/edges.json"
node docs/evidence/v420/check/compare.mjs docs/evidence/v420/check/first.json "$OUT/edges.json"
node tests/ci/product-draft-conflicts-browser.mjs "$FIVE"
```

## MQD-232 · 内部体验

从 87d6267 干净复建[六套制品](profiles.json)。五项和十二项与以上最终实测目录逐文件相同。启动脚本 a935c98 固定六套摘要，工作台单独核验入口字节，同屏练习沿用 be2e3ad。[指南](../../RC15.md)与[脚本摘要](owner-guide.json)两项一致性测试通过。[产品回归](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52282715320)、Windows 托管与本机启动分开检查。负责人尚未签收。

[本地十二项 WebKit](local-v32.json) 首轮全量 31 条通过，8 条在按键或等候控件时超时。只将循环列表改成这 8 条，在同一制品、相同 4000 毫秒上限单独复测，8 条均通过。首轮与复测分列，不合计为一次全过。

[指南 c898c36](https://github.com/QingShanLianJiuYu/MindQuiz/blob/c898c36ef9230367ee1cefc0523dcfdb1e9a2895/docs/RC15.md) 的 [Windows 作业](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52283643012/job/161689688172) 八个入口均通过。已从作业日志核对版本、文件数、清单及回环响应，five 为 87d6267、46 文件、a71e86e6…，工作台依托 v32。本人电脑的浏览器验证和发布批准仍未收到。
