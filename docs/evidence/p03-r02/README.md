# P03-R02 大五人格工程候选证据

2026-12-01（上海时区）。复验使用 Git 冻结快照 `102f802`（继承基线）与 `6f9d2d5`（最终功能）。Playwright 1.56.1 和 Chromium 156 使用本机环回，账户回归使用临时数据库及合成账户。浏览器截图与答卷全部为合成夹具。 [工程退出码与汇总](integrated-regression.json) · [结构化评审](../../P03-R02.review.json)

## 启动与复跑

```sh
node scripts/serve-product-candidate.mjs 5508 --research
node --experimental-default-type=module --test tests/ci/product-scale.test.mjs
node --experimental-default-type=module tests/ci/product-scale-browser.mjs
```

开启后访问 `http://127.0.0.1:5508/candidate/research/big-five/`。默认运行省略 `--research`，研究入口与六个研究资源都返回 404。五项普通候选仍在 `/candidate/`。脚本使用质量门现有浏览器依赖，可通过 `QA_BROWSER_DIR` 定位 Playwright、通过 `MQ_CHROMIUM_EXECUTABLE` 选用本机 Chromium。浏览器脚本自启环回实例。 [默认目录与详情 HTTP 对照](runner/real-default-comparison.jsonl) · [研究资源响应](runner/real-research-complete-assets.jsonl)

## 50 题实跑与截图

读数依次为外向性、宜人性、尽责性、情绪稳定性、智性／想象力，均为 10–50 范围的原始分。五条路径分别完成 50 题。紧凑排版、控件焦点、文字数值和条形值均由页面实测。 [全套浏览器原始记录](scale-browser.jsonl)

| 视口与操作 | 原始分及增强检查 | 实际截图 |
| --- | --- | --- |
| 1440×900，键盘 | 30／30／30／30／30。逐题检查可见焦点，使用 Tab、Space 和 Enter 完成。 | [介绍](screens/desktop-intro.webp) · [首题](screens/desktop-q1.webp) · [末题](screens/desktop-q50.webp) · [五维报告](screens/desktop-report.webp) |
| 768×1024，触控模拟 | 10／10／10／10／10。浏览器后退再前进时不恢复报告。 | [首题](screens/tablet-q1.webp) · [报告](screens/tablet-report.webp) |
| 390×844，触控模拟 | 50／50／50／50／50。非法选项、缺答、返回改答及报告退出。 | [介绍](screens/phone-intro.webp) · [首题](screens/phone-q1.webp) · [报告](screens/phone-report.webp) |
| 320×780，触控模拟 | 20／17／24／21／22。末题缺答后保持 49 题进度，完成后刷新清除报告。 | [末题](screens/narrow-q50.webp) · [报告](screens/narrow-report.webp) |
| 320×600，触控模拟 | 20／17／24／21／22。连续触控、取消及确认退出、重开及刷新。 | [首题](screens/short-touch-q1.webp) · [末题](screens/short-touch-q50.webp) · [报告](screens/short-touch-report.webp) · [情绪稳定性正文](screens/short-touch-report-stability.webp) |

封面响应在独立 Chromium 会话中模拟返回 503。真实介绍继续显示用途和方法并能进入首题。慢样式专项在样式完整可用后才激活研究界面。 [封面 503 截图](screens/short-touch-cover-503.webp) · [样式检查](runner/research-style-smoke.jsonl)

320×600 初版在同一位置连点时，第 2 次触控会落入下一题第 5 项，已答数被错误加到 2。最终功能快照中，同位置仍产生 `detail=2` 并落在该控件，但没有选中，已答数保持 1。其后单独点选第 2 项正常。独立复验同时完成 50 题、报告阅读和数据清除。 [初版触控日志](regression/research-real-touch-before-fix.log) · [修正前截图](screens/short-touch-before-guard.webp) · [终版触控日志](regression/research-real-touch-after-fix.log) · [修正后截图](screens/short-touch-after-guard.webp) · [55 个原文件与测试文件校验](regression/research-archive-source-digests.json)

## 来源、计分与隐私

- 逐题记录保留英文官方题句、简体初译、IPIP 样卷编号、分组键、方向、语义适配和权利状态。英文原题按 IPIP 官方公有领域条件使用。简体表述和封面仅用于隔离研究。 [50 题记录](ipip50-items.json) · [内容与使用权](../../CONTENT.md) · [封面记录](artwork.json) · [IPIP 官方权限](https://ipip.ori.org/newPermission.htm)
- 独立预期从官方题键整理，不导入被测评分程序。250 个题项与选项映射、边界、混合值、独立种子和非法数据均取证。手算混合向量为 22／28／29／25／33，浏览器的混合向量另用固定选项测试。30 是理论中点。 [官方键联结](scoring/official-joined-key.json) · [手算明细](scoring/fixed-mixed.json) · [独立计算方法](scoring/independent-review.md) · [实测计分](scoring/actual-scale-outputs.json)
- 五条实跑的网络记录共 530 次同源静态 GET，包含各次运行开始时核查普通目录的静态请求。请求无查询字段或正文，API 请求为 0，浏览器控制台消息为 0。实际前后对比浏览器既有本机存储、会话存储、IndexedDB 名称、Cache Storage 和 Cookie，均未改变。本机与会话存储修改调用为 0。研究报告 URL 无分数及选项，页面没有复制链接、下载 PNG 或存历史操作，实跑无下载。默认目录和已有摘要夹具独立检查。 [浏览器断言与运行记录](scale-browser.jsonl) · [独立短屏实跑](regression/research-real-touch-after-fix.log)

## 原有候选与未验证范围

冻结基线和最终功能版本均验证了五项普通候选、12 种灵魂动物结果及 PNG、30 条旧游客路径、隔离 API、可靠性、本机真实账号及合成管理员。研究开关两侧同一普通文档字节一致。独立基线也实际完成社交恢复和团队协作在桌面、手机宽度的报告、PNG 和主动历史。 [产品浏览器](product-browser.jsonl) · [目录浏览器](catalog-browser.jsonl) · [独立基线流程](baseline-independent.json) · [38 份既有候选 PNG 的字节清单](inherited-png-manifest.json) · [全量汇总](integrated-regression.json)

中文测量适用性、正式双语及专业复核、受试者试测、常模、真实手机、Safari、完整读屏、生产性能、正式内容及发行权审批均待完成。原有五项 P0 继续开放。 [问题台账](../../ISSUES.md) · [后续验收](../../ROADMAP.md)
