# MQD-150 本机隔离试作

基线 0a2c54196ccb82f0324b7c2de95a69e9cec1c3c5。未改仓库、工作流和已登记交付。三份补丁可按顺序在基线的外部副本上应用。已用 git apply 和逐文件 cmp 校对试作源码。Node 22.23.5、Playwright 1.56.1、Chromium 141、Linux WebKit 26 的命令结果、摘要与落点见 summary.json。

1. jump.patch 在并列标题下增加一个跳转按钮。A 提示「跳到分享与保存」，仅会话的内部报告提示「跳到分享预览」，D 显式投影为「跳到重新测试」。复用原有报告 presenter，仅聚焦已存在的首个操作并居中滚动。没有添加分享、存储或测试重启调用。
2. d-heading.patch 使 D 聚焦问题后以 nearest 滚入视口。第一轮快捷键本身在两引擎均正常，但 200% 下点击小店原有重测后首题下沿分别在 676 和 671 px，超出 568 px 高度。两进程均退 1。加此补丁后 16 组常规操作均过。
3. repeat-guard.patch 扩展现有 350 ms 和 6 px 的物理按点防重复逻辑，保留答题阶段独有的触摸判断，同时覆盖并列快捷跳转后的鼠标连按及按住 Enter。第二轮压力对照中，两引擎合计发生 4 次误保存、6 次误开分享预览、6 次误重测。第三轮逐项投放到相同操作，共 16 次全被拦住，实际点击目标均记录在 stress/*jsonl。等 420 ms 再激活原按钮可用。只采纳前两份仍存在上述风险。

## 覆盖范围

- verify.mjs 使用 A 的 AAAAAAAACB 和小店 D 的 AAAAAAA，在 320×568、根字号 16px 与 32px 下实测键盘及触屏。逐项点击三个结局，再按「返回并列结果」。从标题按一次 Tab 或点击首屏链接，到原预览分享或重新测试按钮。核验按钮与焦点完整可见、键盘轮廓、正文、操作集合、地址和存储未变，也未出现下载和站外请求。再激活目标按钮，核验 A 出现邀请卡、D 重开未作答的第一题。第三轮 16 组均过。
- repeat.mjs 的 320×568、200% 触屏同点复按，第二轮 A 原站位误保存，D 丢失焦点。第三轮两产品与两引擎共 4 组通过。
- stress.mjs 保持根字号 32px。A 在 320×568 测落点覆盖保存、分享。D 在 320×522 测落点覆盖重测。两者均在 320×568 测按住 Enter。第三轮 16 组均过，未观察到预览、保存、重测、下载或站外请求。浏览器测试为合成设备输入，未测真实手机与读屏。
- 第三轮 A、C、D 构建和校验通过，64 项 Node 测试通过。原产品答题防重复的 A、C 触屏测试在两引擎均过。未运行托管 CI。第三轮应用补丁时最早的临时校对目录漏拷 quizModal.js，git apply --check 报缺失，补齐基线文件后重新应用并逐字节比较通过。

## 独立复验

设 X 为持有三个补丁与 verify.mjs、repeat.mjs、stress.mjs 的绝对路径，OUT 为已建的空目录，OLD 为仓库位置。浏览器环境按项目锁定版本设置 QA_BROWSER_DIR 及相关变量。在 OUT 内操作。

```bash
set -eo pipefail
mkdir "$OUT/source"
git -C "$OLD" archive 0a2c54196ccb82f0324b7c2de95a69e9cec1c3c5 | tar -x -C "$OUT/source"
cd "$OUT/source"
npm ci --prefix scripts/candidate-build --no-audit --no-fund
for p in jump d-heading repeat-guard; do git apply "$X/$p.patch"; done
node scripts/build-candidate.mjs "$OUT/a"
node scripts/build-candidate.mjs --verify "$OUT/a"
node scripts/build-workbench-candidate.mjs scripts/content-workbench/examples/night-shop.json "$OUT/shop"
node scripts/build-workbench-candidate.mjs --verify "$OUT/shop"
node scripts/build-internal-candidate.mjs --internal-v32 "$OUT/c"
node scripts/build-internal-candidate.mjs --verify-internal-v32 "$OUT/c"
node --test tests/ci/workbench-*.test.mjs tests/ci/candidate-build.test.mjs tests/ci/product-content.test.mjs tests/ci/quiz-attempt-lifecycle.test.mjs
for engine in chromium webkit; do
  node "$X/verify.mjs" "$PWD" "$OUT" "$engine" "$OUT/$engine" --all
  node "$X/repeat.mjs" "$PWD" "$OUT" "$engine" "$OUT/repeat/$engine"
  node "$X/stress.mjs" "$PWD" "$OUT" "$engine" "$OUT/stress/$engine"
done
for flag in 0 1; do
  MQ_INTERNAL_WEBKIT="$flag" node tests/ci/product-candidate-touch-browser.mjs "$OUT/a" five
  MQ_INTERNAL_WEBKIT="$flag" node tests/ci/product-candidate-touch-browser.mjs "$OUT/c" v32
done
```
