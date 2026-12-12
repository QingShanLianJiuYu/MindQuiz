# 小屏大字与转屏复核

本机 Linux，Playwright Chromium 141.0.7390.37 与 WebKit 26.0。320×568、375×667 及其宽高对调的横屏。A 为灵魂动物 10 题，小店为 night-shop 7 题。四种尺寸均按 CSS 像素记录。页面开启移动视口与触摸能力，设备像素比设为 1。运行中没有修改构建目录或仓库。这些记录不能代替实机、读屏软件、系统全局字体、浏览器手势缩放或外部验收。

## 核心结果

|对象和放大方法|输入方式|到达预期报告|选项实测|
|---|---|---:|---|
|805130e3e，根字号 150% / 200%|Chromium 触摸|16/16|16px / 16px|
|805130e3e，根字号 150% / 200%|Chromium 与 WebKit 键盘|32/32|16px / 16px|
|recovery，根字号 200%|Chromium 触摸|8/8|32px|
|recovery，根字号 200%|Chromium 与 WebKit 键盘|16/16|32px|
|recovery，Chromium 标准字号 32px，无 CSS 覆盖|Chromium 键盘|8/8|32px|

- 初始构建为 805130e3e2ae0baf2eacf203d2581c5bd60dce89。两份构建的 css/product-candidate.css 第 17 行将字号设为 16px。320×568 和 375×667 下根字号设为 200% 后，题干 36px、下一题 29.76px、选项 16px。触摸的 588 次滑动里有 192 次从选项上开始，未发生误答或跳转。
- recovery 通过清单 SHA-256 标识，独立于上述提交。字号改为 1rem 后，32 条完整流程共 272 次作答，选项逐题实测都为 32px。8 条触摸流程共 144 次点击，点击时目标都完整可见。482 次滑动中有 167 次从选项上开始，未发生误答或跳转。8 份报告均可滑到底。三批键盘流程在介绍及答题阶段共检查 1,224 次焦点，没有记录到遮挡。未发现文字超出横向视区，或内容需要横向滚动。
- 大字模式常需要纵向滚动。以 recovery 小店 320×568 三结果并列报告为例，从顶部到底部可滚动 12,823 CSS 像素。脚本用 37 次短滑抵达末尾。手势长短、速度及惯性都会影响次数。
- 在原始构建另做的临时字号对照仅用于定位原因。body 模式临时令 body 为 1rem，A 的选项变为 24px / 32px，小店的挂载点是 #player，选项仍为 16px。product 模式将 .mq-product 临时设为 1rem，两者都能以 24px / 32px 作答。对照记录单列，不计入上表。

## 转屏与失败留痕

原始构建用 Chromium 模拟 8 条答题中途的视口方向切换。第 1 题选 D 后切横屏，第 2 题选 D 后切回竖屏。全部 16 次切换保留题号与选项。竖转横后，7/8 次焦点中心移到视口下方，另一次焦点下沿超出视口。下一次 Tab 都会将「下一题」带到可见位置，未阻断作答。横转竖后 8 次焦点中心都在视口内。另核对了介绍、第 1 和第 2 题及横竖屏报告的 PageDown、End、Home 键。该专项仅在原始构建执行。

首次脚本用固定 320ms / 260ms 等待滚动结束，8 条中有 2 条在检查 End / Home 时尚未到达边界。见 rotate.log、rotate.exit 和 rotate/。复核改为等待实际滚动边界，保留原来的结束位置断言，8 条均完成。见 rotate-verified.log、rotate-verified.exit 和 rotate-verified/。首次启动 recovery 时引用了旧归档的校验服务，服务因小店清单与原始源码不一致拒绝启动。mismatch/ 保存该次非零日志。换用构建对应工作树的服务后正常通过，没有关闭制品校验。

## 核对方法

- 根字号通过 document.documentElement.style.setProperty 施加 150% 或 200%。standard 通过 CDP Page.setFontSizes 将 standard 设置为 32，未修改页面样式。每题读取选项正文计算字号。
- Chromium 触摸用 CDP Input.dispatchTouchEvent 合成划动、页面坐标点击。每次滑动前后比较题号和所选项。点击前检查目标矩形及其中心、上下内侧是否能命中。全选 D 得到熊或小店三家并列。键盘以 Tab 和 Enter 输入 CDBADBBCAC 或 ACBDADC，核对狐狸与夜班面馆，最后 Tab 至重新测试。未穷举所有答案组合。
- summary.json 记录清单摘要、脚本摘要、分组计数和每项原始记录路径。evidence/ 为原构建及临时对照，recovery/ 为新构建。每个子目录均含 results.json 与截图，建议对照两个目录的 shop-320x568-200-root-touch-chromium/Q1-D.png，以及 recovery/shop-568x320-200-root-touch-chromium/Q1-next.png。
- 复跑需保留原制品、对应源码和同一浏览器环境。先复制本目录的脚本到同级空目录，避免覆盖原始记录。完整活动执行命令如下，输出和退出码已分别留存在当前证据目录。

```bash
source /workspace/work/qa-tools/env
mkdir -p tmp
export TMPDIR="$PWD/tmp"
bash launch.sh
bash contrast.sh
node audit.mjs keyboard root webkit all
node rotate.mjs
node rotate-verified.mjs
bash recovery.sh
node recovery.mjs keyboard standard chromium all
python3 summarize.py
```
