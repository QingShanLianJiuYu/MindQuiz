# MindQuiz P02-R02 实际页面与下载证据

2026-12-01（上海时区）。修改前使用冻结版本 `4f54e09e4c5e07e6744bd2bddd28314098fd342c`，修改后使用功能提交 `2fc64d00869c35587540a0d34dd55c96e035d990`。两边都通过隔离候选启动器运行同一应用，使用合成游客答卷。截图为 Chromium 156 的实际画面，浏览器视口模拟相应设备宽度。清晰度受当前系统中文字体影响。

## 同条件对照

| 旅程 | 修改前 | 修改后 |
| --- | --- | --- |
| 首页 1440×900 | [桌面](before/catalog-desktop.webp) | [桌面](after/catalog-desktop.webp) |
| 首页 390×844 | [手机](before/catalog-phone.webp) | [手机](after/catalog-phone.webp) |
| 灵魂动物详情及答题 | [桌面详情](before/spirit-animal-desktop-intro.webp) · [手机答题](before/spirit-animal-phone-answer.webp) | [桌面详情](after/spirit-animal-desktop-intro.webp) · [手机答题](after/spirit-animal-phone-answer.webp) |
| 沟通风格详情及答题 | [桌面详情](before/communication-style-desktop-intro.webp) · [手机答题](before/communication-style-phone-answer.webp) | [桌面详情](after/communication-style-desktop-intro.webp) · [手机答题](after/communication-style-phone-answer.webp) |
| 幸福来源详情及答题 | [桌面详情](before/happiness-source-desktop-intro.webp) · [手机答题](before/happiness-source-phone-answer.webp) | [桌面详情](after/happiness-source-desktop-intro.webp) · [手机答题](after/happiness-source-phone-answer.webp) |
| 灵魂动物结果与完整报告 | [桌面单结果](before/spirit-animal-desktop-report.webp) · [手机三并列](before/spirit-animal-phone-report.webp) · [手机猫头鹰全长报告](before/spirit-animal-phone-full-report.webp) | [桌面单结果](after/spirit-animal-desktop-report.webp) · [手机三并列](after/spirit-animal-phone-report.webp) · [手机猫头鹰全长报告](after/spirit-animal-phone-full-report.webp) |
| 沟通风格结果与完整报告 | [桌面单结果](before/communication-style-desktop-report.webp) · [手机三并列](before/communication-style-phone-report.webp) · [手机先讲重点全长报告](before/communication-style-phone-full-report.webp) | [桌面单结果](after/communication-style-desktop-report.webp) · [手机三并列](after/communication-style-phone-report.webp) · [手机先讲重点全长报告](after/communication-style-phone-full-report.webp) |
| 幸福来源结果与完整报告 | [桌面单结果](before/happiness-source-desktop-report.webp) · [手机两并列](before/happiness-source-phone-report.webp) · [手机连接与陪伴全长报告](before/happiness-source-phone-full-report.webp) | [桌面单结果](after/happiness-source-desktop-report.webp) · [手机两并列](after/happiness-source-phone-report.webp) · [手机连接与陪伴全长报告](after/happiness-source-phone-full-report.webp) |
| 分享预览 | [动物并列](before/spirit-animal-phone-share.webp) · [沟通](before/communication-style-phone-share.webp) · [幸福](before/happiness-source-phone-share.webp) | [动物并列](after/spirit-animal-phone-share.webp) · [沟通](after/communication-style-phone-share.webp) · [幸福](after/happiness-source-phone-share.webp) |
| 本机记录 | [空状态](before/phone-edge-history-empty.webp) · [记录列表](before/phone-spirit-06-history-list.webp) · [详情](before/phone-spirit-06-history.webp) | [空状态](after/phone-edge-history-empty.webp) · [摘要列表](after/phone-spirit-06-history-list.webp) · [摘要详情](after/phone-spirit-06-history.webp) |
| 缺答、退出与续答 | [缺答](before/phone-edge-unanswered.webp) · [退出](before/phone-edge-exit.webp) · [续答](before/phone-edge-resume-intro.webp) | [缺答](after/phone-edge-unanswered.webp) · [退出](after/phone-edge-exit.webp) · [续答](after/phone-edge-resume-intro.webp) |

全长报告由同一次真实打开后的连续滚屏截图按实际滚动坐标拼接，方法中的版本已展开。页面截图转为 WebP 供文档阅读，对照首页保持首屏视口范围，下载 PNG 保留原始文件。完整报告的固定向量分别为动物 `AAAAAAAAAA`、沟通 `AAAAAA`、幸福 `AAAAAA`。首页与候选主路径按 [浏览器测试的固定向量](../../../tests/ci/product-browser.mjs) 复跑。宽度补证为 [768×1024 首页](after/catalog-tablet.webp) 和 [320×780 首页](after/catalog-narrow.webp)。

## 实际下载文件

| 测试或变体 | 文件与公开范围 |
| --- | --- |
| 旧版动物卡 | [旧版实际 PNG](png/before-lion.png)。狮子名可选，图仍是蓝色玻璃 |
| 本轮动物通用邀请 | [空林景公开卡](png/animal-invitation.png)。无结果名 |
| 本轮主动加入角色 | [狮子](png/lion.png) · [狐狸](png/fox.png) · [猫头鹰](png/owl.png) · [三并列](png/animal-tie.png) · [熊符号回退](png/bear-symbol.png) |
| 本轮沟通 | [沟通风格公开邀请](png/communication-invitation.png) |
| 本轮幸福 | [幸福来源公开邀请](png/happiness-invitation.png) |

上述文件来自实际 Chromium 下载事件。用 PNG 标头与 IEND 检查完整性。本轮每次下载的内容摘要与当时 Canvas 预览一致。公开邀请在同主题不同答卷与视口间一致。动物可选卡仅加上允许的角色字段。点击下载和复制地址各有独立反馈，复制链接只定位当前候选的公开测试介绍。

## 运行记录

[基线候选浏览器](baseline-browser.jsonl) · [精确候选浏览器](candidate-browser.jsonl) · [独立观察摘要](independent-observations.json) · [独立布局及焦点](live-review.jsonl) · [320 短屏触屏及视觉顺序](edge-review.jsonl) · [隔离启动器](launcher-isolation.jsonl) · [完整回归](integrated-regression.json) · [下载文件校验](download-manifest.json) · [图像比较](card-pixel-comparison.json) · [实际资源响应](asset-delivery.jsonl) · [原画尺寸、权利与回退](assets.json) · [总体验收](../../QA.md) · [结构化评审](../../P02-R02.review.json)
