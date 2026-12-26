# V4.13 工作台与雨声独立复核

受测源码 `e49c9ff6cd392f608345354d53cecbe3d1413767`，干净检出。v32 清单 SHA-256 为 `c42d11bd46daea9c329173f193eab1cef0e5b23a0ca2b425ac99f834876f1397`，rain-radio 清单为 `a0f2dd4260542283b40b2b568a31e3c9b0fd3751228fd949f4fd8811e96f6564`。真实工作台由同版源码附加到本机 v32 检查服务，源码与实际响应核对了 editor.js、runtime.js 和 tests.js。工作台资源没有计入 v32 制品本身。三份 D 另起本机服务。Chromium 141.0.7390.37、WebKit 26.0 串行，虚构草稿与答卷。没有真实输入法、真机或发行签收。

## 可复现的操作问题

用鼠标点「开始预览」，让首次 Enter 从预览中的按钮起按。第一题选 2，把焦点放在「暂回编辑，保留本次答卷」，按下 Enter 不松手。首次按下回到编辑器，焦点在「继续旧预览」。重复按键又打开刚才的预览。介绍页的「退出预览」也能在一次长按内先退出、再打开。两个引擎两条路径均复现。暂回时所选 q1-o2 和未导出的草稿 v2 都还在。现有按住 Enter 的保护只从编辑区内记录按键起点，预览区与编辑区是同级元素。

[复现驱动](repeat.mjs) 分别发两次 keyboard.down 再一次 keyboard.up，记录两次按下之间的焦点、可见页面和答卷。日志见 [Chromium](chromium-repeat.jsonl)、[WebKit](webkit-repeat.jsonl)，[重开后的画面](chromium-pause-repeat.png)。可用「松开前停在编辑器，松开后再次按下才继续，文本框连续换行仍可用」作为回归条件。

## 计分和工作台

[独立核验](review.mjs) 按原审读表手录六行映射 312 / 123 / 231 / 213 / 132 / 321。逐份对照 729 种理论答卷的引擎三项总分、报告并列及近分方向。三方向各独占 193 次，每组两向并列 20 次，三向并列 90 次，出现近分共 360 次。没有据此推断实际用户分布。

| 固定答卷 | 地图、接力、节拍预期分 | 双引擎实屏依据 |
| --- | --- | --- |
| 211111 | 3、2、1 | [地图及接力近分](listen-0/near.png)。地图显示第 1、2 题，接力显示第 3、4 题 |
| 111111 | 2、2、2 | [三向并列](listen-0/tied.png)。地图第 2、5 题，接力第 3、4 题，节拍第 1、6 题 |

表中分数来自独立矩阵与引擎核对。D 页面呈现方向、选项依据和行动，没有完整分数明细。独立版的实际响应与清单逐字节核对见 [Chromium](listen-0.jsonl) 与 [WebKit](listen-1.jsonl)。独立版截图由 Chromium 采集。

1. 在真实工作台导入登记的 rain-radio v1，改标题和地图行动，未导出便开始 v2 预览。在第 2 题用退格键回第 1 题改选，再经「上一题」检查修改留存。[第 2 题](webkit-corrected.png)保留原选项和已答数。模拟合成输入、229、已消费的退格、重复数字和修饰键均未误选或退出。
2. 取消退出保留选择。暂回编辑后在标题里输入 123、左移、退格，文本变成 13，[v3 编辑中保留 v2 预览](chromium-pending.png)。旧答卷的两组报告都出现[未导出的新行动](chromium-edited-action.png)。开始新预览时取消清除，原三向并列仍能继续。确认退出新预览只清答卷，标题、行动和待核对的 v2、v3 都保留。
3. 浏览器真实刷新触发 beforeunload。取消后 v3 和第 1 题第 3 项仍在，确认后回欢迎页，本页未导出的快照与答卷消失。没有下载、Cookie、本地或会话存储。请在关闭或刷新前导出并核对需要的版本。

工作台实测日志见 [Chromium](chromium.jsonl)、[WebKit](webkit.jsonl)。初跑时 Chromium 等待已取消的刷新超时，WebKit 在异步校验完成前读取了确认次数。驱动已改为仅在收到被拒绝的 beforeunload 时允许导航中止，并等待编辑区解除 inert 后核对确认次数。以上结果取自修改驱动后的双引擎重跑。

## 预览外的三份独立候选

[独立退出核验](leave.mjs) 在 360 × 740 下分别核对 rain-radio、night-shop、resume-task。首题提示选一项和浏览器后退风险，第二题出现「用『上一题』修改」的说明。[回首题](chromium-d-returned.png)保留修改，已答数为 2。取消退出答卷不变，确认离开回介绍，重开空白。独立版中途刷新直接回介绍，没有未导出草稿保护。详见 [Chromium](chromium-leave.jsonl) 和 [WebKit](webkit-leave.jsonl)。日志 selected 为从 0 开始的选项下标。

## 复验方法

从受测源码根目录运行。按现有浏览器脚本配置 QA_BROWSER_DIR、MQ_CHROMIUM_EXECUTABLE、MQ_WEBKIT_EXECUTABLE。E 指向本证据目录，D 指向四份已建制品的父目录，OUT 指向新建的空输出目录。三份脚本仅读取源码和制品。

```sh
set -e
for webkit in 0 1; do
  MQ_INTERNAL_WEBKIT=$webkit node docs/evidence/v45/production/listen.mjs "$D/rain-radio" "$OUT/listen-$webkit" > "$OUT/listen-$webkit.jsonl"
done
for engine in chromium webkit; do
  node "$E/review.mjs" "$D/v32" "$D/rain-radio" "$OUT" "$engine" > "$OUT/$engine.jsonl"
  node "$E/leave.mjs" "$D" "$OUT" "$engine" > "$OUT/$engine-leave.jsonl"
  node "$E/repeat.mjs" "$D/v32" "$OUT" "$engine" > "$OUT/$engine-repeat.jsonl"
done
```
