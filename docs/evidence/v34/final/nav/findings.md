# 文泉驿正黑下的目录与答题页

本机 Linux 模拟移动视口。使用 /workspace/work/v34/ci/linux.conf。Chromium 141.0.7390.37 通过 Page.setFontSizes 设置标准字号 24px、32px，CSS.getPlatformFontsForNode 确认目录链接「探索测试」4 个字命中 WenQuanYi Zen Hei。WebKit 26.0 使用同一字体配置，设置 CSS 根字号 150% 和 200%。A 构建的 product-candidate.css 与 fa321db 的源码散列相同。A 与 night-shop 的制品清单摘要见 summary.json。

- 375×667、200% 时，Chromium 目录的视口和文档宽度均为 375px。「方法与隐私」右沿在 345.75px。320px 下该链接单独换到下一行。
- 两引擎、两种字号各检查 25 个宽度，覆盖 320–550px，包含 350/351、365/366 及 440/441。100 次目录、200 次介绍、1,700 次题页、200 次报告，共 2,200 次检查中，innerWidth、documentElement.scrollWidth、visualViewport.width 与指定宽度一致。文字范围及正文容器未超宽。题页为 A 灵魂动物 10 题、小店 7 题，同一次会话中逐屏改变宽度，每题选 D。
- 四个目录链接均可通过键盘聚焦，400 次焦点记录均有 :focus-visible、目标锚点、完整矩形和上中下命中点。文字保持「MindQuiz 心测」「探索测试」「本机历史」「方法与隐私」。
- 各链接另以 320、375、550px 验证 Enter 后的 URL 锚点和落点。首次复用页面并额外调用 reload，WebKit 曾在加载 320×568、200% 目录时抛出内部错误，未进入该次链接激活步骤。原始记录保留在 follow-webkit.log 和 follow-webkit.json。独立新页的 48 次复测全部通过，记录另存 follow-fresh-*，未验证连续刷新缺陷是否消失。

各引擎与字号的 *-all/cases.jsonl 记录逐项观测，目录保留 nav-320.png、nav-375.png、nav-550.png 及两份构建的第 1 题。脚本使用主工作树的服务校验指定制品。未在托管环境或真实设备上运行。

```bash
source /workspace/work/qa-tools/env
export FONTCONFIG_FILE=/workspace/work/v34/ci/linux.conf
bash run.sh
node follow-fresh.mjs chromium
node follow-fresh.mjs webkit
```

复跑前将脚本放在同级空目录，以免覆盖原有截图或追加到原始日志。
