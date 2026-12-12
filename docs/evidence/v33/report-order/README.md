# MQD-131 · 灵魂动物同分依据排序试作

仅在 `beeb059dc7858e6e59323870e0602913703f7e42` 的独立源码副本应用 [补丁](trial.patch)。测试复制灵魂动物定义，将报告版本指定为 `spirit-animal-v33-report-trial-v2`。先按角色所得权重降序，同权重优先选择给该角色题内最高分的答案，仍同级则按原题序。共同最高也算主分。未改候选、报告注册、题库、权重或已存结果。

五项共 1,076,277 个组合逐一独立加总，真实原报告函数、打补丁后的原版及试作版均核对最高名单、依据 ID 和权重。旧版均无变化。另在两份指定答卷和 [原审计](../report-basis/summary.json) 的 58 组最弱路径运行真实 TestEngine，核对全部分数、报告版本和倒序传入答案的稳定性。[试作结果及摘要](results.json)

- `AAAAAACDCB` 海豚独占 8 分，`AAAAAAAACB` 猫头鹰、海豚、狮子并列 8 分。两份海豚依据均由 A-02-A、A-03-A 变为 A-10-B、A-02-A。三项权重均为 2，只有 A-10-B 是共同主分。
- 按最高角色出现次数计，原先隐藏主分的 10,079 次独占及 14,738 次并列都恢复了主分依据。全靠辅分的 9,237 次独占及 14,297 次并列保留原证据，仍需另行说明辅分含义。
- 同分优先还会调整已有一条主分的报告或两项顺序。共改变 95,595 组独占及 106,534 组并列角色依据，影响超出原目标 177,312 组。建议再试仅在两条均为辅分且有同权重主分时补入一条，比较变更范围后决定是否推广。未做浏览器、存量历史、正式发布或真实参与者验收。

在仓库根目录用 Node.js 22.23.5 复验。首次归档、应用检查、应用补丁和核验均退出 0。

```sh
set -e -o pipefail
d="$PWD/docs/evidence/v33/report-order"
work=$(mktemp -d)
git archive beeb059dc7858e6e59323870e0602913703f7e42 js | tar -x -C "$work"
cp "$work/js/productContent.js" "$work/js/previous.js"
(cd "$work" && git apply --check "$d/trial.patch" && git apply "$d/trial.patch")
node "$d/check.mjs" "$work" > "$work/results.json"
cmp "$d/results.json" "$work/results.json"
```

## 追加对照 · 仅补入缺失的主分

推荐后续验证 [窄版补丁](minimal.patch)。它沿用原权重与题序，仅在原两条依据都是辅分且存在与第二条同权重的主分时，按题序取首个符合条件的主分替换第二条。脚本保留原版对照，另断言所有第一条依据不变，并逐个核对变更集。

| 方案 | 独占角色改动 | 并列角色改动 | 仍隐藏主分 | 目标之外改动 |
| --- | ---: | ---: | ---: | ---: |
| 原版 | 0 | 0 | 24,817 | 0 |
| 同权重优先主分 v2 | 95,595 | 106,534 | 0 | 177,312 |
| 仅补第二条 v3 | 10,079 | 14,738 | 0 | 0 |

[窄版记录](minimal.json)使用 `spirit-animal-v33-report-trial-v3`。两份海豚答卷都保留 A-02-A，第二条改为 A-10-B。其余四项、全靠辅分的角色及原版本的两条依据全部保持不变。两方案都使用同一批独立计分的 1,076,277 组路径及 60 次真实引擎运行。这里比较证据是否如实体现主分，仍需在界面验证对辅分的说明及回退。

两个方案分别从干净基线应用，不能叠加。下列归档、校验、应用及试验退出 0。共用核验脚本更新后另行跑回 v2，与首次记录逐字节相同。

```sh
set -e -o pipefail
d="$PWD/docs/evidence/v33/report-order"
work=$(mktemp -d)
git archive beeb059dc7858e6e59323870e0602913703f7e42 js | tar -x -C "$work"
cp "$work/js/productContent.js" "$work/js/previous.js"
(cd "$work" && git apply --check "$d/minimal.patch" && git apply "$d/minimal.patch")
node "$d/check.mjs" "$work" --minimal > "$work/minimal.json"
cmp "$d/minimal.json" "$work/minimal.json"
```
