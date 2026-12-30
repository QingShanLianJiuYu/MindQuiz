# MQD-264 · 换题后的连续输入

[找回的四组旧日志](recovered.json)各十条，包括键盘、触屏和鼠标。摘要取自暂停现场。原记录没有逐次退出码、真实响应和完整目标，不作为通过证据。此前 Chromium 续答曾出现 B 失选，未记两次事件，不能归因。旧补丁还会在约 200 ms 间隔的第三次触摸选择 D，见[初测](initial.jsonl)。部分返回上一题的布局第二下命中禁用按钮，没有 click，不算覆盖。

鼠标使用浏览器报告的连续点击次数。触摸沿用 350 ms，按相邻输入计时，距离始终相对首次位置，6 px 内保护。拦截后恢复题目标题焦点，保留主动输入。精确边界与坐标漂移用 node --experimental-default-type=module --test tests/ci/quiz-attempt-lifecycle.test.mjs，修前三连点断言失败，修后 10/10。

使用独立制品，在对应源码目录运行下式。修前使用 b099ba6 的制品及服务模块，复制同一份新测试。保留各组完整退出码和失败场景。脚本会继续收集后续场景，任意失败最终均返回非零。

```sh
MQ_INTERNAL_WEBKIT="$engine" node tests/ci/product-candidate-touch-browser.mjs "$artifact" "$profile"
```

0 为 Chromium，1 为 WebKit。profile 为 five 或 v32。首行记录实载 quizModal.js、测试文件、清单摘要和内核版本。触屏用 Playwright 模拟。鼠标换题前用键盘开始及答第一题的步骤属于混合输入，续答另有纯鼠标与触摸建稿。回车仅用于检查返回焦点。脚本没有替代真机或签收。

## 首轮与额外输入顺序

[修前](initial-before.json)和[首轮修后](initial-after.json)保留每组退出码、命令、原日志摘要和脱敏事件。外层循环即使退出 0 也不代表内层通过。five Chromium 修后 14 项通过。五项 WebKit 的数字键路径出现一次页面加载超时，若干触摸间隔超界。v32 两核开始实际打到 A，并非 five 的 D。390 宽 WebKit 下一题中心落在间隙，保留该中心测试并加按钮上缘命中 D。按入口断言精确选项，用单独进程串行复核，时间窗不变。

额外压力测试曾同时发送两次 tap。[指针顺序](pointer-order.jsonl)显示 Chromium 的两个 pointerup 都发生在第一个 click 之前，后一个按下覆盖了前一个，最终误选 D。15、35、80 ms 三个样本未复现。该序列单列 MQD-265，不能算作顺序连点，也无法据此还原最早缺少时间戳的 Chromium 触摸失败。

## MQD-265 · 两个点击延后分发

Chromium 141 中两个不同编号的 pointerdown 和 pointerup 可以都先于首次 click。原代码只留最后一个按下点，导致首次点击与按下编号不符，再来一次点击已经没有按下记录。改为按指针编号取一次坐标，取消时删除对应编号，键盘中断清空。只保留最多 16 个坐标记录，避免未生成点击的按下长期积累。WebKit 兼容鼠标点击仍用最近位置核对。

在相应源码目录执行 `node docs/evidence/v439/queued-resume.mjs "$FIVE"`。旧版可指定新探针的绝对路径，服务从当前源码目录加载。[八次实测](queued-resume.json)含两轮首次样本和预先确定的三对补测。cf05fc5 四次均出现交错并实际改写草稿。修后首样本为普通顺序，退出 1，未算覆盖。三次补测分别出现交错，两次点击确实指向续答和 A-02-A，A-02-B 和整条草稿均未变。

[开始复验](pointer-after.jsonl)与[分享前](share-before.jsonl)、[分享后](share-after.jsonl)的记录只涉及模拟输入。分享探针复用 product-role-journey-browser.mjs 里的位置测量法，用同一坐标同时请求两次原生 tap。两版均出现两次抬起后才分发两次点击，目标分别为勾选框和下载。原版勾选并在另一份答卷上下载了图片。修后未附加角色、下载数为零。没有对外发送。两项编号单测先失败，修后 quiz-attempt-lifecycle.test.mjs 共 12 项通过。
