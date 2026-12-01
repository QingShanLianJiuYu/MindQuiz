# MindQuiz P02-R03 运行证据

2026-12-01（上海时区）。对照使用 P02-R02 交付 `5da52e9` 与 P02-R03 功能 `a3402cd` 的归档源。实际页面通过环回候选入口打开，用 Chromium 156 与合成答卷运行。手机、平板和短屏为浏览器仿真。

## 品牌和关键页面对照

[标志三个方向](brand/directions.png) · [浅色原生 favicon](brand/light-favicon.png) · [深色原生 favicon](brand/dark-favicon.png) · [品牌实跑](brand-browser.jsonl) · [规范及取舍](../../DESIGN.md#p02-r03-品牌定型候选)

| 页面 | 基线 | 候选 |
| --- | --- | --- |
| 1440×900 首页首屏 | [基线](before/catalog-desktop.webp) | [新版](after/catalog-desktop.webp) |
| 390×844 首页首屏 | [基线](before/catalog-phone.webp) | [新版](after/catalog-phone.webp) |
| 动物详情与答题 | [详情](before/spirit-animal-phone-intro.webp) · [答题](before/spirit-animal-phone-answer.webp) | [详情](after/spirit-animal-phone-intro.webp) · [答题](after/spirit-animal-phone-answer.webp) · [320×600](after/spirit-animal-short-touch-answer.webp) |
| 桌面揭晓及方法 | [狮子](before/spirit-animal-desktop-report.webp) | [同答卷狮子](after/spirit-animal-desktop-report.webp) |
| 手机动物并列 | [基线](before/spirit-animal-phone-report.webp) | [新并列](after/spirit-animal-phone-report.webp) |
| 手机沟通并列 | [基线](before/communication-style-phone-report.webp) | [新导航](after/communication-style-phone-report.webp) · [跳转至第三项](after/r03-communication-390-third-jump.webp) |
| 手机幸福来源 | [基线](before/happiness-source-phone-report.webp) | [新报告](after/happiness-source-phone-report.webp) · [320×600 可试行动](after/r03-happiness-320x600-action.webp) |
| 分享和历史 | [预览](before/spirit-animal-phone-share.webp) · [历史](before/spirit-animal-phone-history.webp) | [预览](after/spirit-animal-phone-share.webp) · [历史](after/spirit-animal-phone-history.webp) · [320×600 摘要详情](after/r03-happiness-320x600-saved-summary.webp) |
| 角色图受控失败 | — | [真结果文字保留](after/spirit-animal-wolf-failed-art-report.webp) · [同名图符预览](after/spirit-animal-wolf-failed-art-share.webp) |

页面截图以 WebP 存放，两张首页对照裁到相同视口。实际下载的 PNG 保留原始文件。独立观察记录同一狮子答卷移动至首屏、并列跳转与摘要清除，过程附所用源文件摘要。 [独立观察](report-and-history-observations.json)

## 十二个角色实际揭晓和下载

[原创画像总览](role-contact.jpg) · [路径、字节、来源及权利](assets.json) · [按冻结权重表独立核算的答卷](frozen-role-vectors.json) · [原始 PNG 文件摘要](download-manifest.json)

| 角色 | 真实报告 | 用户主动加入角色的实际 PNG |
| --- | --- | --- |
| 狼 | [报告](role-reports/wolf.webp) | [下载](png/wolf.png) |
| 鹰 | [报告](role-reports/eagle.webp) | [下载](png/eagle.png) |
| 熊 | [报告](role-reports/bear.webp) | [下载](png/bear.png) |
| 狐狸 | [报告](role-reports/fox.webp) | [下载](png/fox.png) |
| 猫头鹰 | [报告](role-reports/owl.webp) | [下载](png/owl.png) |
| 海豚 | [报告](role-reports/dolphin.webp) | [下载](png/dolphin.png) |
| 鹿 | [报告](role-reports/deer.webp) | [下载](png/deer.png) |
| 豹 | [报告](role-reports/leopard.webp) | [下载](png/leopard.png) |
| 蝴蝶 | [报告](role-reports/butterfly.webp) | [下载](png/butterfly.png) |
| 龟 | [报告](role-reports/turtle.webp) | [下载](png/turtle.png) |
| 狮子 | [报告](role-reports/lion.webp) | [下载](png/lion.png) |
| 蛇 | [报告](role-reports/snake.webp) | [下载](png/snake.png) |

[动物公共邀请](png/animal-invitation.png) · [沟通公共邀请](png/communication-invitation.png) · [幸福公共邀请](png/happiness-invitation.png) · [实际三并列](png/animal-tie.png) · [角色插画失败的实际下载](png/wolf-fallback.png)

PNG 从浏览器下载事件保存。校验标头、IEND、尺寸和当时预览的摘要。角色卡 960×991，公开邀请 960×904。实际发送到外部渠道及用户分享意愿独立待验证。

## 目录规模

3 项取自真实候选。5、8、30 项明确标为合成布局夹具，已经断开打开测试的动作。首屏可见条目数、目录高度、末卡焦点和断行均来自实际浏览器。

| 规模 | 1440×900 桌面 | 320×600 短屏 |
| --- | --- | --- |
| 3 项实际候选 | [桌面](catalog/catalog-03-desktop.webp) | [短屏](catalog/catalog-03-short-touch.webp) |
| 5 项合成 | [桌面](catalog/catalog-05-desktop.webp) | [短屏](catalog/catalog-05-short-touch.webp) |
| 8 项合成 | [桌面](catalog/catalog-08-desktop.webp) | [短屏](catalog/catalog-08-short-touch.webp) |
| 30 项合成 | [桌面](catalog/catalog-30-desktop.webp) | [短屏首屏](catalog/catalog-30-short-touch.webp) · [真实末卡焦点](catalog/catalog-30-last-short-touch.webp) |

[长标题及无图](catalog/catalog-long-card-short-touch.webp) · [实际 503 回退](catalog/catalog-cover-failure-short-touch.webp) · [空列表](catalog/catalog-empty-short-touch.webp) · [合成筛选零匹配](catalog/catalog-filter-empty-short-touch.webp) · [40 场景浏览器记录](catalog-browser.jsonl)

## 完整回归与首发依据

[基线候选浏览器](baseline-product-browser.jsonl) · [精确候选浏览器](product-browser.jsonl) · [隔离启动器](isolation-a3402cd.jsonl) · [资源实际响应](art-a3402cd.jsonl) · [完整回归汇总](integrated-regression.json) · [原始日志](regression/)

[五个遗留候选的桌面与手机实跑](launch-content-browser.jsonl) · [权重核算](launch-content-weights.json) · [逐项准入与角色对应](../../CONTENT.md#p02-r03-首发内容复核与角色对应) · [首发候选路线](../../ROADMAP.md#p02-r03-首发候选与开发次序) · [历史体积样本](history-research.jsonl) · [结构化评审与遗留](../../P02-R03.review.json)
