# MQD-208 复核与退出警告可见区

`179dba232ab28bda72f3d06ec329593f5ac91762` 干净检出。five 清单 SHA-256 为 `88a11697a3aab30b6769e995bb3d9e685ab588cb44fc400c5213b8f6475787e5`，内部 v32 为 `c1469c27c90dda903f3715a77ca1255c31748e8b64a0ab2113d6b94d946f58aa`。以 `e5d580d3c296a6d2968cac67678e548d2b79450e` 的 five 对照。Linux 无头 Chromium 141 和 WebKit 26，Playwright 键盘操作，每条用例独立浏览器上下文，只访问已校验的本地制品。200% 指 CSS 根字号增至 32px，非真机、系统级字体或读屏验证。

## 退出警告被焦点滚动截去

用 568×320、200% 打开灵魂动物。第 1 题选 1，第 2 题选 2，Tab 到保留进度，空格勾选后等真实保存。仅在这个页面对这个测试的草稿键模拟写入抛出 QuotaExceededError，数字键 1 改选第 2 题，保持焦点在保留框。按 Escape，随后 Tab 到「确定退出」。记录每一步实际文字、焦点位置和视口裁切。截图均未先滚动定位目标。

- [改选失败](evidence/webkit-five-failure-failed.png)后，保留框取消勾选，状态明确本次不能保存，但只有 37/102px 可见。[退出时](evidence/webkit-five-failure-exit.png)正文 260px 只露出最后 83px，唯一完整一行是「看。」。[Tab 到确定退出](evidence/webkit-five-failure-confirm.png)仍看不到丢失警告。[按 Home](evidence/webkit-five-failure-home.png)能看到丢失警告，却把仍有焦点的确定按钮滚出了视口。此时 Enter 仍会退出。
- [旧版同路径](baseline/webkit-five-failure-exit.png)正文 208px，同样仅尾部 83px 可见，唯一完整一行「绍页查看。」。原有滚动问题被新增长度加重。[Chromium 现版](evidence/chromium-five-failure-exit.png)正文可见 83/264px。
- 不论哪一版，数据层保留了改选前的原始草稿。前进并继续答题，实际回第 2 题，选中旧选项 2。失败改选的选项 1 没有写入。上文模拟只作用于写入，未伪造读回值。

布局上可在短横屏适当放宽确认框宽度上限，减小内边距和行间距，在保留放大文本和必要触控区域的同时显示最关键的丢失后果及当前按钮。保持默认安全焦点和第二次确认。

## 已保存进度被另一页清空

320×568、200%，团队协作答完前两道，Tab 到保留框后按空格。[旋转到横屏](evidence/webkit-five-clear-rotate-draft.png)，保留框仍有焦点。按 Escape 再 Tab 到确定退出。另一页面实际从介绍继续该答卷并取消勾选。首个页面收到真实同源 storage 事件后，[已不再承诺可继续](evidence/webkit-five-clear-changed.png)，但丢失警告在短横屏也只有末尾可见。第一次 Enter [回到继续答题并显示放弃并退出](evidence/webkit-five-clear-second-decision.png)，第二次 Enter 取消退出，复查保留框焦点、原选择和停存提示。重新退出再前进，开始新答卷，草稿保持为空。

## 复跑与记录

[完整驱动](check.mjs) · [汇总](verify.py)

以下均使用新目录，设置 E 为本页目录，SRC 为 179dba2 的干净源码，DIST 为五项和十二项的构建输出父目录，设置 QA_BROWSER_DIR。将 OLD 设为 e5d580d 的干净源码，OLD_DIST 为其构建输出父目录。实跑使用 旧版检出目录名 combined，驱动现按 SHA 识别。日志记录全程，本页仅收录关键截图。

```sh
set -e
out=$(mktemp -d)
mkdir "$out/evidence" "$out/baseline"
for engine in chromium webkit; do
  for profile in five v32; do
    node "$E/check.mjs" "$SRC" "$DIST/$profile" "$out/evidence" "$engine" > "$out/evidence/$engine-$profile.jsonl"
  done
  node "$E/check.mjs" "$OLD" "$OLD_DIST/five" "$out/baseline" "$engine" failure > "$out/baseline/$engine-five.jsonl"
done
python3 "$E/verify.py" "$out/evidence"
python3 "$E/verify.py" "$out/baseline"
```

各 JSONL 的 `x` 为文档、答题层、弹窗额外横宽像素，`shown` 为按视口和最近滚动容器裁切后的高度，`hit` 为可视部分中心命中该元素。弹窗后的背景元素不应命中。

[Chromium five](evidence/chromium-five.jsonl) · [WebKit five](evidence/webkit-five.jsonl) · [Chromium v32](evidence/chromium-v32.jsonl) · [WebKit v32](evidence/webkit-v32.jsonl)

## 介绍页、答题与禁用保存的对照

- 默认五项与 v32 共用的团队协作、灵魂动物均按产品路径进入。[大字开始答题按钮](evidence/webkit-five-clear-start.png)获焦时，关于主动保存、浏览器后退和刷新丢失选择的提示可见。第 2 题由题干获焦，新提示与选项组的描述关系在 DOM 中成立。题干较长时[初始视口](evidence/webkit-five-clear-q2.png)放不下题干以下说明，需向下滚动。普通字号[横屏第 2 题](evidence/webkit-five-plain-q2.png)可读到「用『上一题』修改」和浏览器后退后果。
- [v32 关系场景介绍](evidence/webkit-v32-private-start.png)只在当前页面使用，没有本机进度控件和写入。[场景第 2 题](evidence/webkit-v32-private-q2.png)专属提示仍为「你可以返回修改」，未区分「上一题」和浏览器后退。这个入口和[车站故事](evidence/webkit-v32-twilight-exit.png)的[通用退出框](evidence/webkit-v32-private-exit.png)都写了「如有已保存的进度，可在测试介绍页查看」。两项都无法创建草稿，后退再前进确实从零开始。改进方向是保留禁存边界，去掉这两项不适用的续答条件句。
- 本次抽测限定上述共用组件及两项内部对照，未替代其他测试各自的验收。
