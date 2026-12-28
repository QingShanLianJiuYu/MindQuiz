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
