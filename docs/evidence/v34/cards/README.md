# MQD-161 · 发出前看清是哪一张卡

[此前两张图同名](../receipt/README.md) · [本次清单](profiles.json) · [托管运行](hosted.json) · [原生 Windows](windows.json) · [本机复建](local.json)

| 在灵魂动物预览页 | 按钮 | 浏览器收到的默认文件名 |
| --- | --- | --- |
| 默认，不附上测试结果 | 下载邀请卡 | `心测-邀请卡-灵魂动物.png` |
| 主动勾选加入角色 | 下载角色卡 | `心测-角色卡-灵魂动物.png` |

<img src="screens/chromium-invite.png" width="256" alt="未勾选角色时的邀请卡和下载按钮"> <img src="screens/chromium-role.png" width="256" alt="勾选后的狐狸插画和下载按钮">

用类别区分文件，比让浏览器追加序号更方便核对。角色名、分数、时间及账号均不进入文件名。同类别再下载仍可能追加序号，图中会有主动勾选的结果，外发前仍需核对。这个变化不能证明分享意愿提高。其他四项与邮亭的文件名保持原样。

## 实际下载和回归

- 产品及工作台 `1969c7f26609d4cea5961bd4abb0d74a7ccfcf72`。脚本 `360e974a8e25d85b5b91f081cb771b5ee517730e`。双人练习单独保留 `be2e3ad`。对比 `2d19c62`，A、B、C 只有 productShare 和 productView 两个模块及清单有差异。两份独立草稿不含分享逻辑，构建字节相同。
- [本机 60 个进程](regression/results.json)与 `MQ_CANDIDATE_PHASE=5 node --experimental-default-type=module tests/ci/product-browser.mjs` 的 [64 条检查](guarded.log)全部成功。含多种单角色、并列报告、图像失败回退、主动存储和跨页重入。Linux 六作业、同源 Windows、固定脚本 Windows 均成功。Windows 回环七入口及本机 Ctrl+C 复用[同一方法](../turn/README.md)。
- 从本机复建的[五项 ZIP](source.digest)另行解压至中文空格目录，以其启动器运行。`node withdraw.mjs <解压目录> chromium` 和 `node withdraw.mjs <解压目录> webkit`。先校验来源、清单和文件数，再由页面合成作答。延迟实际 PNG 编码的回调，取消以及取消后立即重新勾选，均不能触发旧下载。正常下载时比较按钮恢复、文件名、解码后每个像素和前版摘要。
- [Chromium](actual-chromium.jsonl) 与 [WebKit](actual-webkit.jsonl) 的邀请图都是 960 × 904，狐狸角色图都是 960 × 1039。各引擎分别与自己旧版的图片逐字节一致。不同引擎之间的 PNG 编码有差异。最初故障对照见[文件名断言](../receipt/prior.err)。[体验截图](tour/)另由原制品拍摄。
- 退回上一组产品与启动脚本会恢复同名下载。不会改动已经下载的文件或历史摘要。浏览器完成交付后，页面无法替用户撤回文件。真实 Windows 接收方的保存目录、移动相册、读屏和真人选图仍要由授权场景确认。

[接续步骤及最新版本](../../../RC15.md)
