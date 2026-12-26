# MQD-201 重新保留进度的独立对照

对照相应干净检出的默认 five。每例使用全新浏览器上下文、回环同源和虚构作答。制品清单的 SHA-256、源码完整 SHA 与引擎版本见各 JSONL 首行。

- 改前 `736f02e115893876c4f9ff725f5cfd08565a231e`，制品清单 `52935bce72070cad15bf3e6c2fa8c0bbe70c7d52724a8db45094a2e3a5f8791d`。
- 改后 `e69ed029027afae4a80ce89dec2ea1fba42925a6`，制品清单 `0ad98c4af8474ed20f6a42b2567311154e203868ed2e448f9b8c6b0ffd24bd8d`。

## 320×568 同页关闭再开启

[驱动](save-again.mjs) 通过真实键盘事件作答团队协作。第 1 题选首项，勾选保留，确认存储有一题。取消勾选后读回空值。进入第 2 题选择第二项，确认仍无保存，再按空格勾选。先记录未手动滚动的状态，再统一滚至答题面板底部查看所有回执。

| 引擎 | 改前 | 改后 | 重新打开并刷新介绍 | 恢复 |
| --- | --- | --- | --- | --- |
| Chromium 141 | [两条相反回执](red/chromium-receipt.png) | [单条](green/chromium-receipt.png) | [第 2 题](green/chromium-refreshed.png) | [保留第二项](green/chromium-resumed.png) |
| WebKit 26 | [两条相反回执](red/webkit-receipt.png) | [单条](green/webkit-receipt.png) | [第 2 题](green/webkit-refreshed.png) | [保留第二项](green/webkit-resumed.png) |

改前「本机已保存进度」与「已清除本机草稿」同时存在。改后重开即仅一条已保存消息，焦点保留于复选框，未见横向溢出。退出、重新打开、刷新介绍、继续作答的真实存储保持原字节，两个版本均验证保存了第 1 和第 2 题所选内容。第 2 题恢复时复选框已选中，返回第 1 题再次核对原选项。改前问题在显示，未观察到实际丢失。

## 改后退出弹窗

在 `e69ed02` 用同一份 open-exit.mjs 复验 390×844。A 页已聚焦「确定退出」，B 从介绍恢复后清除或改答。收到实际 storage 事件时提示已改成「无法确认本机进度与本页一致。本页未保存的选择会在退出后丢失。」首次 Enter 保持原作答、弹窗和警告，焦点回到「继续答题」，另一个按钮变为「放弃并退出」。再次 Tab、Enter 后退出，B 的存储不变。Chromium 用完整浏览器，关闭测试框架焦点仿真，记录实际隐藏及前台事件。WebKit 用常规测试配置。

- [Chromium 记录](dialog/chromium.jsonl) · [收到清除事件](dialog/chromium-clear-before-press.png) · [按一次 Enter](dialog/chromium-clear-first-press.png)
- [WebKit 记录](dialog/webkit.jsonl) · [收到改答事件](dialog/webkit-edit-before-press.png) · [按一次 Enter](dialog/webkit-edit-first-press.png)

## 复跑

在对应检出根目录提供 QA_BROWSER_DIR，d 为本目录，dist 为对应 five。改前将 mode 设为 red，改后用 green。退出复测只在改后执行。

```sh
set -e
out=$(mktemp -d)
for e in chromium webkit
do
  node "$d/save-again.mjs" "$dist" "$out" "$e" "$mode" > "$out/$e.jsonl"
done
chrome=$(node --input-type=module -e "import {createRequire} from 'node:module';import {resolve} from 'node:path'; console.log(createRequire(resolve(process.env.QA_BROWSER_DIR,'package.json'))('playwright').chromium.executablePath())")
MQ_CHROMIUM_EXECUTABLE="$chrome" node --import "$d/../natural.mjs" "$d/../open-exit.mjs" "$dist" "$out/dialog" chromium > "$out/dialog-chromium.jsonl"
node "$d/../open-exit.mjs" "$dist" "$out/dialog" webkit > "$out/dialog-webkit.jsonl"
```

## 视口边界

第 2 题主动重新开启后、尚未手动滚动时，新回执在 Chromium 为 y484–549，在 WebKit 为 y484–548，两者均在 568px 视口内。第 1 题首次勾选时，回执背景框底部在 y576 和 y575，分别超出 8px 和 7px。此处记录的是边框位置，未据此判定字形截断。复选框焦点可见。
