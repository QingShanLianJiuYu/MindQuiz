# 预览生成中点击下载

MQD-245，P2。默认邀请卡不含结果，主动加入后可以保存角色卡。此前测过预览就绪、插画加载失败、编码失败和离开预览。本次补两件事同时发生的路径。用户在插画还没画好时下载，结果有可能和随后显示的预览不同。已有真实文件，风险高于单纯润色。范围限于同一分享视图内的绘图与下载，不引入持久缓存。

[0fcd48d](https://github.com/QingShanLianJiuYu/MindQuiz/commit/0fcd48d78d82debf7073eaaa824b8e966c83016c) 五项 cff588e6。Chromium 实答灵魂动物 1231422122，明确勾选加入狐狸。仅把第一次狐狸图片原生解码的完成结果延迟后改为失败。其他解码、画布、点击、下载均实际执行。这是可控的异常条件，不能推断日常出现概率。

- [生成中](before/01-pending.png)可以点下载。此时查不到预览画布，导出又请求一次绘制，先交给浏览器[完整插画](before/03-downloaded.png) 1,069,958 字节。[预览最终显示图符](before/04-complete.png)，[对应 PNG](before/02-preview.png) 90,335 字节。两张都是 960 × 1039。
- [原始回执](before/events.jsonl)中第二次等预览就绪再下即一致。撤回、返回重开和关闭都没有迟到下载，新邀请卡正常。未发现未经授权的结果外发。

复测使用已锁定的 Playwright，输出目录须不存在。

```sh
node docs/evidence/v428/explore.mjs "$FIVE" . "$OUTPUT" before
```

## 并列和整张封面失败

[独立复核](before/edges/events.jsonl)另用 1111111132，猫头鹰、海豚、狮子各 8 分。控制首张猫头鹰的解码先后，[当前预览](before/edges/tie.png)只有猫头鹰变为图符，[预览图](before/edges/tie-preview.png)和[实际文件](before/edges/tie-download.png)不同。撤回后邀请与原始邀请相符。另一组控制邀请封面第一次失败，第二次解码成功后下载到了原邀请，界面却[同时显示成功下载和预览不可用](before/edges/cover-retry.png)。返回重开没有迟到下载。

```sh
node docs/evidence/v428/boundaries.mjs "$FIVE" . "$OTHER_OUTPUT" before
```

## 同一个预览只绘制一次

每次打开分享或切换是否加入结果都会建立新视图。点击下载等待当前视图首次绘图完成，使用同一画布。单个图符回退视为成功。整张失败后再次点击才重绘，页面和文件一起更新。离开过该视图，即使重新打开也会丢弃旧请求。

新增的自动回归用 3421422313 纯辅分狐狸，经键盘加入、下载、放行解码，再比对浏览器保存的文件。用旧制品单独执行新断言，文件 e960ac1f 与可见图 caede9b5 不符。修复后 Node 十文件 184 项通过。两次完整角色流程含 320 触摸及桌面键盘，以下摘要均指同次对照，跨内核绘图不要求相同。

| 制品与引擎 | 狐狸预览与下载 | 三方并列 | 封面重试 | 完整流程 |
|---|---|---|---|---|
| five c4687253 Chromium | [caede9b5](five/04-complete.png) · [PNG](five/03-downloaded.png) | [dbed4616](five/edges/tie.png) | [邀请预览](five/edges/cover-retry.png) | [回执](five/journey.jsonl) |
| v32 06e52fc3 WebKit | [408ddd42](v32/04-complete.png) · [PNG](v32/03-downloaded.png) | [3843dc48](v32/edges/tie.png) | [邀请预览](v32/edges/cover-retry.png) | [回执](v32/journey.jsonl) |

两次独立探针均无提前下载，撤回、重开、关闭各无迟到下载。角色与邀请文件名相符，邀请内容与初始一致，历史和草稿均为空。WebKit 第一次执行 explore.mjs 在 open-intro 等待可点击时 8000 ms [超时](v32/first-timeout.png)，同机另有浏览器运行。独立重跑加 DEBUG=pw:api，原限时通过，原因未定。

```sh
node docs/evidence/v428/assert.mjs
node docs/evidence/v428/explore.mjs "$FIVE" . "$OUT1" after
node docs/evidence/v428/boundaries.mjs "$FIVE" . "$OUT2" after
node tests/ci/product-role-journey-browser.mjs "$FIVE" .
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-role-journey-browser.mjs "$V32" .
```

两个探针同样可设 MQ_INTERNAL_WEBKIT=1，改用 V32 和新目录复放。

## 托管首次运行

[52304794179](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52304794179) 对应 d2dd111，首次五组通过。独立制品任务 161760311770 安装浏览器依赖用时 21 分 23 秒，其中系统包 222 MB 下载占 17 分 23 秒。首个浏览器步骤在 22 分钟任务期限附近被取消，未运行后续分享断言。仅重试该任务，保留原限制。

[单项重跑 161778018066](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52304794179/job/161778018066) 完成，六组通过。[五项狐狸下载](preview.json)在 Chromium 和 WebKit 分别与同页预览逐字节相符。两组实际 PNG 摘要与本地实跑不同，未把跨环境像素完全相同列为通过条件。托管工作流这条分享断言只跑五项，内部目录结果见前面的本地实跑。两个目录在两内核还核对了[冲突](hosted.json)、[报告和迁移](views.json)及[查找和历史](lookup.json)。
