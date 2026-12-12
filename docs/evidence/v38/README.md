# 只看一张图，也能开口聊一题

**MQD-172、173**　[体验](../../RC15.md) · [五个清单](profiles.json) · [本机回归](regression/results.json) · [退出状态](exits.json) · [命令原文校验](owner-guide.json) · [Linux 和 Windows 托管运行](hosted.json)

两个人先各猜一次，再说出自己的想法。选项用来开个头，欢迎给出第三个答案。五项都能这样玩。卡片不判断对错、不收集答案，也不会自动发送。下面是虚构答卷在 320×568 下的实屏。

<img src="cards/screen-live/chromium-spirit-animal-320-first.png" width="208" alt="森林里迷路，先找地标还是喊齐同伴"> <img src="cards/screen-live/chromium-meeting-role-320-first.png" width="208" alt="办旧书交换会，画摊位图还是排班"> <img src="nav/live/chromium/100-tie.png" width="208" alt="主动勾选后，三个角色的名字都在下载按钮上方">

## 两处决定

1. [旧邀请图](cards/baseline/320-share.png)里，邀请句用 960 像素宽原图上的 31 像素字号。本机预览宽 258，折算约 8.3 像素。[初版](cards/screen-trial/chromium-spirit-animal-320-first.png)放大字后，森林问题的末行却落在屏底之外，[20 组有两组失败](cards/screen-trial/screen.jsonl)。保留图片与 44 像素触控目标，缩短短屏上方的留白。按 320 宽看下载图，问题、选项、玩法约为 17.3、15.3、14 像素。网页预览还有可跟随字号变化的文字说明。
2. [试作](nav/revised-gate/chromium/100-tie.png)勾选一次会同时加入三位角色。两个控件都没有提前说明具体范围。[失败](nav/revised-gate/chromium/results.jsonl)之后，把数量和名字放到下载之前，勾选框和下载按钮都关联这段说明。只在勾选之后读取角色。取消或再次进入时清空说明并恢复邀请图。[两倍字号](nav/live/chromium/200-tie.png) · [修正后的控件及实际文件](nav/live/chromium/results.jsonl)。

## 受测版本

- 产品 `1a58182572f446300b0aebc161a0847348e54dbc`。A、B、C 只改分享绘制、视图和样式。两个 D 只改共享样式。角色卡和并列卡保留原先的图片内容，扩展题没有套用新邀请。旧版问题在 `bd982d5`，中间试作各有清单摘要，不能算作受测提交验收。
- [Chromium](cards/live/chromium.jsonl) 和 [WebKit](cards/live/webkit.jsonl) 从真实答题到落盘共 20 次，文件与预览画布逐字节相同。每种引擎、每个主题各比较两份结果，十对默认邀请的图像摘要分别相同。只绘制对应公开封面。检查画布内文字、图注与可访问名称，以及[首屏与大字滚动](cards/screen-live/screen.jsonl)。[并列撤回与重开](nav/live/webkit/results.jsonl)另测两个字号。无障碍树检查只在 Chromium 执行。
- 固定脚本 `a97ee08dde4941f3d0d78d6b23f19c1ba0de2236`。[Windows 复建](windows.json) · [本机 PowerShell 和 Ctrl+C](local.json)。核对七个入口、脚本原文与校验失败停止。独立解压后用 [Chromium](tour/chromium.jsonl) 和 [WebKit](tour/webkit.jsonl) 触控，检查下载取消、截留旧请求、切换卡片、同址回访、跨页移除和键盘恢复。

## 托管检查发现的独立回归

首版 `a9c5c2b` 的[本机 73 组](initial/results.json)和[两次 Windows 构建](initial/hosted.json)通过，但 Linux 回归停在 [V3.1 的《退潮邮亭》](initial/failure.log)。这 73 组本机命令遗漏了那条路径。旧故事图片的可访问名称原来用中文逗号分隔，首版改成了换行。原测试按名称找图，30 秒后退出。没有将首版记为完成。

`1a58182` 只让五张新邀请使用分行文本。保留扩展故事和角色卡的原名称及现有断言。增加 V3.1 与 V3.2 双引擎实测，分别运行 `product-tide-story-browser.mjs`、`product-story-experience-browser.mjs`。实际命令和退出码在[校验记录](regression/results.json)。脚本随源码和清单重新固定，两个单项清单不变。更换来源前后的 Windows 证据分开放置。

## 复跑

Node 22.23.5，Playwright 1.56.1，Chromium 141 和 Linux WebKit 26。设置 `R` 为内含干净受测检出 `source` 的独立目录，`QA_BROWSER_DIR` 为安装 Playwright 的工程，`E` 为本证据目录，`OUT` 为新输出目录，均取绝对路径。

```sh
cd "$R/source"
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node scripts/build-candidate.mjs ../a
node tests/ci/product-release-browser.mjs ../a
mkdir -p "$OUT/downloads"
for engine in chromium webkit; do
  node "$E/cards/check.mjs" "$R" "$OUT/downloads" "$engine"
  node "$E/nav/verify.mjs" "$R" "$engine" "$OUT/$engine"
done
node "$E/cards/screen.mjs" "$R" "$OUT/screens"
```

本机 77 组命令，核心 252 项测试。屏幕尺寸、触摸与字号为模拟。没有收件人、真实手机、Safari、读屏或自发分享证据。原稿、权限和用户理解仍须审核。回退时另开目录按[上一份清单](../v37/profiles.json)复建，旧版没有本轮新增的角色范围说明。不要混用两个固定版本的脚本和清单。
