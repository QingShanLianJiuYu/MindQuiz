# MindQuiz P03-R01 实际运行与题库证据

2026-12-01（上海时区）。基线为 `defc75f`，四项阶段为 `f47f873`，五项终版功能为 `6c428ab`。真实页面运行在隔离环回访客入口，图像来自 Chromium 156。手机、平板和短屏为视口与触控模拟。答卷为固定合成数据。

## 真实目录的三次状态

[三项基线](screens/baseline-three-desktop.webp) · [四项阶段](screens/stage4-four-desktop.webp) · [五项桌面](screens/final-five-desktop.webp) · [五项平板](screens/final-five-tablet.webp) · [五项手机](screens/final-five-phone.webp) · [五项 320×780](screens/final-five-narrow.webp) · [五项 320×600](screens/final-five-short-touch.webp)

五项都可以真实作答。另保留 8、30 项等既有合成布局压力场景，分别记录于目录测试。每个真实入口在五种视口完成进入和返回。 [五项目录及失败回退](catalog-browser.jsonl)

## 新测试主路径

| 测试 | 桌面 | 手机 |
| --- | --- | --- |
| 社交恢复 | [独立详情](screens/ei-person-1440-02-intro.webp) · [答题](screens/ei-person-1440-03-question.webp) · [近分及实际依据](screens/ei-person-1440-04b-report-near.webp) · [主动摘要](screens/ei-person-1440-07-saved-summary.webp) | [详情](screens/ei-person-390-02-intro.webp) · [答题](screens/ei-person-390-03-question.webp) · [并列](screens/ei-person-390-04-report-start.webp) · [分享](screens/ei-person-390-06-sharing.webp) |
| 团队协作 | [独立详情](screens/meeting-role-1440-02-intro.webp) · [答题](screens/meeting-role-1440-03-question.webp) · [三项接近的方向](screens/meeting-role-1440-04b-report-near.webp) · [主动摘要](screens/meeting-role-1440-07-saved-summary.webp) | [详情](screens/meeting-role-390-02-intro.webp) · [答题](screens/meeting-role-390-03-question.webp) · [五路并列](screens/meeting-role-390-04-report-start.webp) · [跳转至选中解释](screens/meeting-role-390-04b-report-tie-jump.webp) · [分享](screens/meeting-role-390-06-sharing.webp) |

[团队草稿续答](screens/meeting-draft-resume.webp) · [封面 503 后的目录](screens/meeting-cover-failure-catalog.webp) · [封面 503 后的详情](screens/meeting-cover-failure-details-settled.webp)

## 每种结果报告与计分

| 测试 | 由有效固定答卷得到的实际报告 | 独立证据 |
| --- | --- | --- |
| 社交恢复 | [自己的时间](screens/result-solo.webp) · [熟悉的陪伴](screens/result-familiar.webp) · [轻松接触新鲜感](screens/result-open.webp) · [两段式](screens/result-mixed.webp) | [固定答卷](social-vectors.json) · [独立枚举](social-independent-enumeration.json) · [真引擎报告模型和选择依据](social-actual-reports.json) |
| 团队协作 | [明确议题](screens/result-framing.webp) · [提出备选](screens/result-alternatives.webp) · [核实信息](screens/result-verification.webp) · [协调需要](screens/result-coordination.webp) · [落实交接](screens/result-handoff.webp) | [固定答卷](team-vectors.json) · [独立枚举](team-independent-enumeration.json) · [真引擎报告模型和选择依据](team-actual-reports.json) |

题目原文、结果文本与真实权重在候选源码内。枚举覆盖全部 16,384 份社交和 3,125 份团队有效答卷，只用于验证计分规则、到达能力和差距处理。 [内容规格](../../CONTENT.md) · [原创与使用范围](assets.json)

## 实际下载的公共邀请

[社交桌面 PNG](png/ei-person-desktop.png) · [社交手机 PNG](png/ei-person-phone.png) · [团队桌面 PNG](png/meeting-role-desktop.png) · [团队手机 PNG](png/meeting-role-phone.png) · [尺寸、字节及校验摘要](download-manifest.json)

文件来自实际浏览器下载事件。每份与当时预览逐字节一致。两项在不同测试答案下，分别生成相同主题的图卡，没有将个人选项、结果、近分或摘要带入公开邀请。发往外部平台的使用情境仍需经批准的真实观察。

## 原始测试与阶段结论

- 基线 [候选浏览器](baseline-product-browser.jsonl)、[目录](baseline-catalog-browser.jsonl)、[独立复核](baseline-independent.json)。
- 四项 [候选浏览器](stage4-product-browser.jsonl)、[目录](stage4-catalog-browser.jsonl)、[社交单项独立签收](social-first-independent.json)。
- 五项终版 [候选浏览器](product-browser.jsonl)、[目录](catalog-browser.jsonl)、[390px 慢样式前后实测](mobile-style-repro-and-fix.json)。桌面及手机旅程配图由五项初版样式正常加载后取得，[独立组合检查](independent-user-journeys.json)挂在 `f3c9666`。原独立审计对失效详情图是否可见预期不符，保留[首轮记录](independent-first-run.json)及[校正后的直接验证](independent-cover-confirmation.json)。
- 完整 [基线及终版回归退出记录](integrated-regression.json) · [账号专项 A/B 和独立复跑](account/account-timing-summary.json) · [应用素材与样式顺序](startup-art-6c428ab.jsonl) · [环回启动器](isolation-6c428ab.jsonl)。
- 档案 [可复现 QA](../../QA.md) · [结构化评审](../../P03-R01.review.json) · [下一批内容准入](../../ROADMAP.md)。

[修复前等待样式时的窄屏](screens/f3-held-style-mobile.webp) · [修复后样式到达的窄屏](screens/final-loaded-style-mobile.webp) · [初版全套失败](regression/f3-candidate-first-run.log)

四项工作区试跑跨入团队文件正在接入的时段，初始化超时。它与冻结源复跑分开保留，阶段门以 `f47f873` 独立复跑为准。 [工作区试跑日志](regression/stage4-warm-shared.log)
