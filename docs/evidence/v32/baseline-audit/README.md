# RC23-R01 十二项产品及关联练习实测

从 d5b7f69 的 Git 存档重建 V3.1，Node 22 和已锁定构建依赖，构建与复验清单字节一致。候选清单摘要 649bbd25b64cf65968a901704e6f85c3524cfd25391883b2997d7d35dd009035。 产品运行在本机 IPv4 环回地址，使用合成答卷。 [构建清单](build.json) · [源码提交](source-commit.txt)

## 按任务走查

| 入口 | 实际任务、收尾及区别 | 截图或本机原件文件名 |
| --- | --- | --- |
| 灵魂动物 | 用 10 个虚构场景探索角色。独立加权结果为猫头鹰，能读取角色卡。真实 PNG 可取，主动保存的一条摘要可重开并清除。 | screens/spirit-animal-01-intro.png、03-report、04-invitation、05-history |
| 沟通风格 | 在 6 个具体对话场景里选择沟通动作，结果为「先讲重点」，与下次如何开场直接相关。 | screens/communication-style-03-report.png |
| 幸福来源 | 回看近期的满足感线索。运行的选择产生两项并列，各得 7 分，与人际社交恢复的休息安排有区别。 | screens/happiness-source-03-report.png |
| 社交恢复 | 就社交后的恢复做选择。普通浏览样本给三个 2 分的并列方向，报告有行动和可读的相关练习。 | screens/ei-person-03-report.png |
| 团队协作 | 5 个群体协作场景定位愿意尝试的动作。独立复算五项各 1 分，显示并列。报告不把这次选择当职业能力。 | screens/meeting-role-03-report.png |
| 关系计划 | 8 个低敏感虚构场景让用户确认可协商的小约定。样本四项各 2 分。只在当页、通用邀请 PNG、没有保存/结果附加开关。 | screens/relationship-plans-03-report.png、04-invitation |
| 黄昏车站 | 8 幕固定主线，选择素材得到主题尾声，实际四主题同分后显示「今夜不止一个尾声」。通用邀请、答卷不保存。 | screens/twilight-station-story-01-intro.png、03-report、04-invitation |
| 逻辑推理 | 实跑原 16 题，全 A 为 4/16；报告提供正确解法，第二套材料故障可原地刷新恢复。 | screens/logic-challenge-03-report.png、resource-logic-module-recovered.png |
| 数字顺序记忆 | 原材料 5 轮，包含故意重复的数字 6，复原 5/5 及 20/20。可返回来源卡，报告能转到语义复述练习。 | screens/sequence-memory-02-recall.png、03-report |
| 学习回顾 | 收起短说明、自愿练习复述，再原文对照。两项固定核对得 1/2 并显示选错原因。回退是干净的阅读阶段。 | screens/study-recall-practice-03-report.png |
| 印样观察 | 找四张复印图中的具体改变位置。桌面独立向量 4/4，窄屏混合向量 2/4；解释逐处展开，说明本次结果不能判断智力或注意力。 | screens/observation/chromium-touch-report.png |
| 退潮邮亭 | 两次选择实际改变场景与四个不同结局。回退再选后替换路径，邀请 PNG 与选项及结局无关。封面不可用时仍能玩。 | screens/tide/chromium-320-TL-E01.png、chromium-320-TL-E04.png |
| 日常应对 | 从「社交恢复」一个真实报告打开。两种做法均有何时停下，征得同意后才请求帮助。返回情境后没有保留计划，独立目录无入口。 | screens/daily-reset-reflection-01-report-entry.png、03-compare |

用独立脚本从实际记录的七项选项 ID 累加打包题库权重，浏览器最终标题逐一符合最高分及并列规则，见 weighted-independent.jsonl。逻辑、记忆、观察及剧情使用既有固定判定独立核验。未对所有加权组合做穷尽，亦未以工程正确性验证测量效度。

## 证据支持的措辞修订

1. 首页明示「探索测试」「免登录 · 免费完整报告」和「做完就能看到依据和一个小建议」。退潮邮亭实际结尾是虚构场景与后果，日常练习只比较两种动作，学习回顾的计分可跳过。首页应保留可跨类型共用的免费与免登录说明，再分别告知类型会得到报告、核对、建议或结局。原件 screens/catalog-00-first-screen.png。
2. 黄昏车站已贴「趣味故事」，但详情使用「题目」「报告」「开始答题」，报告则确为尾声。它和可改路径的退潮邮亭是一类故事用途、两种交互模式。用「故事选择」「尾声」「开始故事」等专属动词即可改善，保留原动作 ID、图卡隐私以及进度。对照 screens/twilight-station-story-01-intro.png 与 screens/tide/chromium-320-TL-E01.png。
3. 页尾从「测试按这次的选择生成报告」起笔，随后同段说明续答和历史。可用普通测试支持的主动保存与当前页一次性练习/故事分开说明。实测关系计划及故事无隐藏保存按钮，PNG 不含结果；原五项的主动保存继续沿用。原始渲染文案见 trips-chromium.jsonl 第一行。

## 真实运行结果

- trips-chromium.jsonl 记录 320×600 Chromium 的十项目录常规流程、日常报告内入口，共 11/11，退出 0。未见横向溢出，七项普通开始按钮完整可见。三种通用 PNG 实际下载。
- observation-{chromium,webkit}.jsonl 各两条，退出 0。窄屏、桌面、固定计分、返回和无写入。
- tide-{chromium,webkit}.jsonl 各五条，退出 0。两种视口分别认真走完四条分支，也校验触控重复、封面失败、返回和通用邀请。
- resources-chromium.jsonl 4/4，退出 0。真 HTTP 注入一个封面 503 并滚动等待后恢复，逻辑新题模块 503 同路径重试，连触第 2 题无误选，未知详情 404。第一轮 harness 在尚未赋 src 时立即 decode、第三次触碰仍在重复窗口，已保留 resources-initial-chromium.* 的失败。校正同步条件后重新运行，没有放松产品断言。

## 复验与证据位置

本目录收录实际输出、退出码、题目复算、关键截图和原脚本。表中未归档的全部截图留在当次运行的 `/workspace/work/mq-v32/audit/screens/`，对应完整运行证据也留在 `/workspace/work/mq-v32/audit/`。归档选择了能复核开场措辞、历史、故事因果、观察得分和资源错误的代表性画面。

在当前受控环境复验时，准备 Node.js 22、Playwright 及可运行的 Chromium 或 Linux WebKit。在新的 Git 存档目录安装候选构建的锁定依赖。从仓库根目录执行：

```sh
audit=/workspace/work/mq-v32/audit
mkdir -p "$audit/source" "$audit/screens"
git archive d5b7f69e486119c148f9bfcd005a33698978fdae | tar -x -C "$audit/source"
cp docs/evidence/v32/baseline-audit/{audit.mjs,check-weighted.mjs,resources.mjs} "$audit/"
cd "$audit/source"
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node scripts/build-internal-candidate.mjs --internal-v31 "$audit/v31"
node scripts/build-internal-candidate.mjs --verify-internal-v31 "$audit/v31"
node "$audit/audit.mjs" > "$audit/trips-chromium.jsonl"
node "$audit/check-weighted.mjs"
node "$audit/resources.mjs"
```

输出目录须为新目录。三份自定义脚本保留当次 Linux 执行器与 Playwright 工具路径。其他引擎及项目自带脚本的实际命令见 [commands.txt](commands.txt)。

浏览器为 Chromium 156 和 Linux WebKit 26.0，移动覆盖为触控模拟。无真实用户、实体设备 Safari 或完整读屏结论。
