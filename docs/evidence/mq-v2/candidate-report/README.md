# P05 精品报告呈现复用

精确实验基线为 `400a979eb97c6a08e66eb030122e8e4e825847c2`。37 文件独立制品仍以临时源码投影生成入口。入口 18,499 字节，26 个命名函数中十个在词法上与真实入口相同，16 个有环境适配。独立制品还含三个直接事件块。去掉投影仍涉及初始化、模态、题步、键盘和研究门控，需单独设计和验证。

本次将精品报告挂载、跳转到实际并列结果和回到顶部移入一个共用模块，复用一个现有焦点回调及同一报告视图。调用端继续负责已完成校验、实际计分、短期草稿和主动保存。页面取相关测试及当前保存状态。报告位置仅匹配已渲染结果键，分享返回依然聚焦分享按钮。历史写入沿用原摘要按钮和存储接口。

| 项目 | 基线 | 共用后 |
| --- | ---: | ---: |
| 独立制品文件 | 37 | 38 |
| 独立 JavaScript 文件 | 15 | 16 |
| 默认旧制品文件 | 19 | 19 |

独立入口少 756 字节，共用模块 1,337 字节，总计增加 581 字节，36 个旧制品文件逐字节一致。两套 HTML 和样式壳按各自原版本继续使用，默认旧包未收录新模块。 [文件、字节及验证摘要](results/summary.json)

- 从原守卫、修订守卫、原独立和修订独立分别执行四条路径，每种含两个视口。通过单一角色、三项并列、逐个跳转、回到顶部、返回分享和主动保存焦点。各次有一次显式摘要保存，过程没有自动历史写入或 API 请求。修订入口只读取一次共用模块。 [原守卫](results/guarded-baseline.jsonl) · [修订守卫](results/guarded-proposal.jsonl) · [原独立](results/closed-baseline.jsonl) · [修订独立](results/closed-proposal.jsonl)
- 38 文件本地制品通过 70 条 HTTP、十条完整旅程，浏览器实际发出 324 次同源请求。旧白名单四项通过。独立制品仍限环回工程验收。 [独立验收](results/artifact-verify.jsonl) · [默认老站](results/legacy-public-files.tap) · [临时制品构建器补丁](artifact-report-presentation.patch)
- `c3bb1db` 与独立评审运行源码七文件哈希相符。Linux WebKit 26 在 320×600 分别验证原版和修订后的三个并列角色，六次用键盘聚焦目标标题。分享返回、关闭后的旧异步回调、手动摘要、介绍 URL 和默认邀请的实际隐私边界保持一致。候选模块一条实际请求，研究和外部接口未参与。 [独立 WebKit 实跑](results/webkit-independent.json) · [保存焦点](results/webkit-save-focus-320.png) · [精确集成](results/integrated-source-match.log)
- 同一 `c3bb1db` 的精确 22 个进程全部退出 0，含 64 条精品流程和 38 个既有 PNG 的字节对照。实际默认 19 文件暂存里新报告模块 404，普通旧站首题可答。 [精确全量](final/final-regression.json) · [退出码](final/final-exits.jsonl) · [默认暂存](final/default-stage-browser.jsonl)

共用后投影仍有 25 个命名函数和三个事件块。守卫恢复模块目前依赖原主入口和自己的 HTML。用它替换独立入口会重新带进旧题库及账号，且失去现有独立壳的启动形状。原生候选入口是否值得推进，要以有实际用户价值的独立交付范围为前提，再明确开题、题步、事件绑定及兼容责任。单独迁移很短的草稿提示对这一约束帮助有限。 [依赖及投影实测](native-entry/README.md)

可从环回候选或上一步独立制品根目录复验。使用项目 Node 22、Playwright 与 Chromium，设置 `QA_BROWSER_DIR`，可用 `MQ_CHROMIUM_EXECUTABLE` 指定 Chromium。 [浏览器脚本](report-presentation-browser.mjs)

```sh
node --experimental-default-type=module report-presentation-browser.mjs guarded-proposal /path/to/MindQuiz
```

## 从干净克隆复建

从远端 `fbbfe03` 新克隆后，实际取回所需的八个固定提交，按序应用六个仓库内的补丁。使用 Node 22.23.5、Playwright 1.56.1 和 Chromium 156。构建器保留实验基线 `400a979`，其源码校验实际对应 `c3bb1db`。两个 SHA 分开记录。旧阶段的 `reproduce.sh` 固定 `fbb5324`，直接套到最终生成器会因源码哈希不同而退出。 [提交检查](reproduction/refs.log) · [补丁顺序](reproduction/patch-chain.log) · [旧脚本预期失败](reproduction/historical-wrapper.stderr)

新脚本从 Git 读取源码和证据，在临时目录生成制品，主代理也从当前安全工作区重新跑通。两次都验证 38 文件、16 个 JS、17,743 字节入口、70 条 HTTP、十条完整旅程、两个焦点竞态和默认旧制品。重复构建的清单逐字节相同。 [重建脚本](reproduce.sh) · [干净克隆](reproduction/wrapper-replay.stdout) · [第二次执行](reproduction/archive-script-replay.stdout)

```sh
QA_BROWSER_DIR=/path/to/playwright-install \
MQ_NODE22=/path/to/node22 \
MQ_CHROMIUM_EXECUTABLE=/path/to/chromium \
bash docs/evidence/mq-v2/candidate-report/reproduce.sh .
```
