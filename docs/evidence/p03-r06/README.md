# P03-R06 同设备双人活动安排

冻结候选 `e30423e`。两位轮流使用同一设备并分别确认参与，各自完成四道关于拼图合作的选择，可各自提出一项办法。进入下一位前清除普通选择，只有双方提出同一项且分别许可后，才显示一条对应提示。公共页只保留该提示。不同、保留或选择通用均得到同一句通用提示。 [原创内容](content.md) · [独立示例](independent-pair-plan.json)

```sh
node scripts/serve-product-candidate.mjs 5512 --pair-plan
node --experimental-default-type=module --test tests/ci/product-pair-plan.test.mjs
node --experimental-default-type=module tests/ci/product-pair-plan-browser.mjs
```

入口 `http://127.0.0.1:5512/candidate/research/pair-planning/`。在 32 种实际 HTTP 组合下，5 个普通详情及目录字节一致，五个新增资源只有显式开启才开放。另有 14 次实际 CLI 启动。 [模式矩阵](runner-matrix.jsonl) · [独立启动、样式与重试](independent-wiring.jsonl)

| Chromium 视口 | 实际结果和主要证据 |
| --- | --- |
| 1440×900 键盘 | 双方同一提议且允许显示时，只出现对应共同提示。 [介绍](screens/desktop-intro.webp) · [个人提议](screens/desktop-individual-offer.webp) · [交接](screens/desktop-handoff.webp) · [共同页](screens/desktop-shared.webp) |
| 768×1024 模拟触屏 | 不同提议得到通用句。参与按钮同坐标连触后，四题保持未填。真实前进后退清除本次界面。 [通用页](screens/tablet-shared.webp) |
| 390×844 模拟触屏 | 一位保留提议时，通用提示和其他通用分支相同。 [个人提议](screens/phone-individual-offer.webp) · [通用页](screens/phone-shared.webp) |
| 320×780 模拟触屏 | 两位提议相同、一位只允许通用，也只展示同一句通用提示。 [通用页](screens/narrow-shared.webp) |
| 320×600 模拟触屏 | 接手和最终同意连触仍要求独立操作两次；正确两次后只出现共同提示。另用浏览器受控时钟验证空闲过期，结束界面与撤回相同。 [介绍](screens/short-intro.webp) · [交接](screens/short-handoff.webp) · [共同页](screens/short-shared.webp) · [清除](screens/short-idle-cleanup.webp) |

完整五个流程共 40 次个人选择及 10 次展示决定。实际交接和共同页不含个人选择节点。浏览器未产生 API、浏览器存储修改及下载，URL 无私有字段。独立枚举 676 组主题和许可，12 组生成允许的共同主题，另外 664 组得到字节一致的通用提示。枚举检验程序规则。 [浏览器](pair-plan-browser.jsonl) · [独立真值](independent-truth-table.jsonl) · [独立实跑](independent-review.json)

初版 `a0a1904` 的原生单选激活可被上一阶段的同坐标连触触发。独立在平板记录了真实点击落到标签并产生 `change`，题目被意外选中。终版在原生默认激活前拦截跨阶段同点连触，原始坐标不变，保持零个已选；明确选另一项正常。桌面尺寸与平板分别复测真实触控和鼠标。 [初版失败](exact-prior-native-red.log) · [固定坐标复测](consent-after.jsonl) · [触屏](exact-final-touch.jsonl) · [鼠标](exact-final-mouse.jsonl)

运行只对应合成的两个席位。共同主题本身会表达两位选择相同的信息，显示前有明确两次许可。真实两人是否照顺序交接、各自掌握屏幕和是否从提示得到帮助仍待研究。真实手机、Safari 与完整读屏另验。
