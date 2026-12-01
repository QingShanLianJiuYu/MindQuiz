# P03-R05 职业活动兴趣

研究候选冻结功能 `3486afe`。18 道中文活动题由本轮独立原创，六个方向各三题。框架参考 RIASEC。来源核查区分了 O*NET 工具的原样许可和改编许可，以及职业数据库的单独许可。 [官方来源与使用条件](ONET-preflight.md) · [内容与版本](content.md) · [独立盲审](independent-language-verified.json)

```sh
node scripts/serve-product-candidate.mjs 5511 --career
node --experimental-default-type=module --test tests/ci/product-interest.test.mjs
node --experimental-default-type=module tests/ci/product-interest-browser.mjs
```

入口 `http://127.0.0.1:5511/candidate/research/career-interests/`。服务器允许显式开启职业兴趣，与大五共享量表计分、样式和展示。两套题库和入口各自受控，普通目录仍为五项。在 16 种开关组合比较 96 个普通文档，另有 29 次实际 CLI 启动。大五初始介绍及六组报告与前一功能提交的渲染 HTML 字节一致，浏览器独立实际完成旧大五 50 题再比对。 [资源开关](runner-matrix.jsonl) · [渲染对照](ipip-renderer-exact-parity.jsonl) · [实际大五与职业浏览器](independent-renderer-browser.jsonl)

| Chromium 视口 | 每条均作答 18 题 | 截图 |
| --- | --- | --- |
| 1440×900 | 全程键盘，各 9 分 | [介绍](screens/desktop-intro.webp) · [选项](screens/desktop-q1.webp) · [报告](screens/desktop-report.webp) |
| 768×1024 | 触屏，各 3 分，返回前进清除 | [报告](screens/tablet-report.webp) |
| 390×844 | 触屏，各 15 分，拦截非法选项和缺答，返回改答 | [首题](screens/phone-q1.webp) · [报告](screens/phone-report.webp) |
| 320×780 | 触屏，4、6、8、11、13、15 分，末题缺答拒绝 | [末题](screens/narrow-q18.webp) · [报告](screens/narrow-report.webp) |
| 320×600 | 触屏，同一混合分，连点、取消退出、重开和刷新 | [介绍](screens/short-intro.webp) · [首题](screens/short-q1.webp) · [六项首屏](screens/short-report.webp) |

真实浏览器核对 90 次作答。281 个同源静态 GET 无查询及正文，API 请求、存储改写和导出均为 0。五档标签表达参与这次活动的意愿。六个原始分按固定方向展示，3–15 分范围由三题直接相加。报告包含自己可以尝试的一项活动，并说明用途限本次偏好探索。 [原始浏览器](interest-browser.jsonl) · [短屏及来源键盘实跑](independent-wiring.jsonl)

独立盲审先按打散且无预期类别的旧题面归类，再逐项核验。18 项归类均一致，澄清协商交换、主动邀请两题的意思，调整五级端点并要求把熟练度放在一旁。独立单测验证每项 1–5 的总共 90 个响应映射、固定手算、换答与交叉题库拒绝。候选的专业测量适用性、实际用时、真机、Safari 及完整读屏仍待验证。 [盲审过程](independent-language-verified.json) · [题库合同](content.md)
