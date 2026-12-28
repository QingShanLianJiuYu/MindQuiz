# 查找进度 · 大字展开前后

**首次展开时能完整看到的名称由 0 项增至 2 项。** Chromium 141.0.7390.37，320 × 568 模拟视口，根字号 200%（32 像素）。两次均在查找按钮上按回车后立即记录，未按 Tab，未手动滚动。数值是相对视口顶部的 CSS 像素，四舍五入。

|版本|社交恢复按钮|团队协作按钮|完整显示|
|---|---|---|---|
|[初稿](first/narrow-disclosure.png)|539 至 650|650 至 761|0 项，首行只露出字顶|
|[修订](updated/narrow-disclosure.png)|199 至 310|310 至 421|2 项，收起按钮也在视野内|

初稿可以逐项按 Tab 读全。修订将说明移到列表后，缩短提示，展开时从查找区顶部显示。修订脚本额外断言第一项须整块在视口内、文字无溢出，且沿中线上中下三个点都能命中此按钮。第二项完整显示是本次观测值。[Tab 到团队](updated/narrow-item-1.png)时仍可见焦点框。两次均未见横向溢出。

## 实测路径

每版各用一个 Chromium 进程、单页和新上下文，在 390 × 844 下实际答题并勾选保留进度，退出并在原地址刷新。两版分别使用虚构选项。每版的窄屏检查均在这条旅程结束后用原页面完成。

1. 未主动查找时，空白与两份进度的正文、五张卡片、11 个控件、焦点和 Tab 顺序相同。修订版首页和[本机历史](updated/two-history.png)两组截图逐像素一致。初稿历史图一致，首页有 837 个差异像素，仅在第一张卡片悬停范围内。[初稿图像记录](first/pixel-check.json)与[修订图像记录](updated/pixel-check.json)可核对。
2. [主动查找](updated/two-open.png)后只列两个名称。先看[社交介绍](updated/intro-ei-person.png)，已答 1 / 7，继续到第 2 题。再查找并看[团队介绍](updated/intro-meeting-role.png)，已答 2 / 5，继续到第 3 题。每次从查找按钮开始共三次控件激活，不含定位本机历史、Tab 或滚动。已知项目名称时原本就能从卡片直接打开介绍。
3. 在[结果内按 Esc](updated/two-escape.png)、介绍内按 Esc、分别退出两份答卷及大字列表内按 Esc，五次焦点都回到查找按钮，列表节点清空。两份进度均未过期，版本和选项匹配，刷新、查找、查看介绍及继续后原文未变。未保存结果摘要。

此处只复核单页、同址、正常存储下的体验。没有测量真实手机、触屏、读屏、不同端口、跨页或转化率。空结果查找说明了地址范围，未据此推断其他地址是否有进度。

## 独立核验

[初稿记录](first/results.json)与[修订记录](updated/results.json)保留各 14 张实屏的哈希与关键读数。这里选留 8 张原图。用 Node 在本目录执行 `node assert.mjs`，可离线核对版本、记录、焦点、续答、版面与选图。

|版本|制品清单 SHA-256|
|---|---|
|first|`371c7d8a97f2a0a1f552be7df92eb15c1ff86b7905d4b20f5e24f033be9934b5`|
|updated|`fe8d8a96eef5570b745db65ba198aac7b8a82d9b85a920bfa2bf4fdff0c695fa`|

重放需提供已有制品 FIVE、对应源码树 SOURCE、尚不存在的 OUT 目录，以及已安装的 Playwright 与 Chromium。可通过 QA_BROWSER_DIR 指定依赖所在的包根目录。将 EDITION 设为表内版本，DIGEST 设为相应清单摘要。每次只执行一个版本。

```sh
timeout --kill-after=5s 245s node "$EDITION/after.mjs" "$FIVE" "$SOURCE" "$OUT" "$DIGEST"
node assert.mjs "$EDITION" "$OUT"
node compare.mjs "$OUT"
```
