# 三项并列后的操作距离

只读验证 `0a2c54196ccb82f0324b7c2de95a69e9cec1c3c5` 的 A 和小店 D。两份制品由各自的启动器校验。实际答完 `AAAAAAAACB`（猫头鹰、海豚、狮子）或 `AAAAAAA`（面馆、照相馆、修伞铺），从并列标题跳末项，在末项找到「返回并列结果」，回顶部再找 A 的「预览分享」或 D 的「重新测试」。无勾选保存或对外分享。以下距离均为 CSS 像素，320 × 568，默认字号 16px 和根字号 200% 即 32px，未做浏览器整页缩放。

| Chromium 141 | 总可滚动 | 露出末项跳钮 | 跳转后滚动位置 | 末项至返回按钮 | 回顶至分享或重测 |
| --- | ---: | ---: | ---: | ---: | ---: |
| A 默认 | 4,375 | 0 | 2,916 | 405 / 1 次 | 3,645 / 9 次 |
| D 默认 | 4,343 | 0 | 3,128 | 632 / 2 次 | 4,343 / 11 次 |
| A 200% | 11,667 | 183 / 1 次 | 7,287 | 2,294 / 6 次 | 9,894 / 25 次 |
| D 200% | 12,717 | 296 / 1 次 | 8,539 | 2,969 / 8 次 | 12,675 / 32 次 |

Chromium 使用触摸事件逐段上划，每次手指最多移动 420px，停顿后松开，约滚动 405px。次数随拖动节奏变化。WebKit 26 无同等拖动接口，报告按实际坐标触摸，前置滚动用 Playwright 的 scrollIntoViewIfNeeded，不计作滑动次数。WebKit 200% 的 A、D 总可滚动分别为 11,559、12,532px，末项落点分别为 7,219、8,401px。独立实测未得到先前的 12,823px。

**键盘与焦点**　两引擎均从报告标题逐次 Tab 3 次到末项跳钮，回车后末项标题在距视口顶约 14px，焦点环 3px。再按 A 2 次或 D 1 次 Tab 到返回控件，回车后滚动归零，焦点在并列标题。此处 h2 虽匹配 :focus-visible，轮廓为 none/0px。回顶后再按 A 10 次或 D 8 次 Tab 才到主操作。200% 时 Chromium 分别滚动 9,821 和 12,717px，WebKit 分别滚动 9,725 和 12,532px。

**具体失败**　四条首测命令均退出 1。默认字号的八条路径通过。200% 时 D 四条路径均重测成功，焦点在第 1 题，但标题超出视口，Chromium 为 348.4 至 676px，WebKit 为 349 至 671px。Chromium 键盘 A 的分享按钮底缘 568.5px，未通过完整可见断言。WebKit 此处为 568px，控件刚好容纳，底部焦点环仍被裁掉。两条键盘后续探查均保留原失败并退出 1。Chromium 仍可按 Enter 打开邀请预览，预览标题获焦。两引擎中 D 按一次 PageDown 后题尾可见，题头已滚出。没有页面脚本错误。

**建议**　并列列表附近增加通往主操作的入口，保留原来完整读完再操作的路径。D 仅重测，A 仅预览，不自动分享或保存。末项标题附近放回列表入口，避免读者必须向下跨越整段才能返回。对键盘标题启用焦点轮廓，给可交互控件留出滚动边距。D 题目重测后仅在标题超出且本身能完整容纳时，滚动刚好露出题尾，保留放大字号和正常首屏布局。

**复验**　Node 22.23.5、Playwright 1.56.1。QA_BROWSER_DIR 指向锁定安装。首测使用 report.mjs，后续在保留相同失败的前提下继续按 Enter 或 PageDown，使用 follow.mjs。first 与 follow 各目录的 command、exit、stderr、result.jsonl 和 PNG 为原始回执。环境通过本地动态库启动两引擎，系统登记表预检警告保留。以下从本目录运行，EXP 包含 source、a、shop，T 指向空的外部输出目录。

```sh
timeout 180s node report.mjs "$EXP" chromium touch "$T/chromium-touch"
timeout 180s node report.mjs "$EXP" chromium key "$T/chromium-key"
timeout 180s node report.mjs "$EXP" webkit touch "$T/webkit-touch"
timeout 180s node report.mjs "$EXP" webkit key "$T/webkit-key"
timeout 180s node follow.mjs "$EXP" chromium key "$T/extra-chromium"
timeout 180s node follow.mjs "$EXP" webkit key "$T/extra-webkit"
```
