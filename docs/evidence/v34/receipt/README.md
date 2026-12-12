# MQD-160 · 图片尚未交给浏览器时改变主意

从 [七入口脚本](../turn/README.md) 取得 `2d19c62` 的五项包。对照[实际 ZIP 摘要](source.digest)与[本机记录](../turn/local.json)中的 five 项，重新解压至独立中文空格目录。使用包内 `start.mjs --check` 校验 46 个文件，再由同一启动器实际启动。没有把安装目录、ZIP、下载图片或个人答案放入此处。

[Chromium](ready-chromium.jsonl) 和 [WebKit](ready-webkit.jsonl) 从五项目录进入灵魂动物，触摸作答十题。延迟真实 PNG 编码完成的回调，下载角色卡后、交给浏览器前撤回，再重复一次并立即勾回。两次旧图都没有触发下载。再次有意下载邀请和角色各一次，将浏览器下载的 PNG 解码，与当时画布逐像素核对，每次都相同。返回再进入默认是普通邀请，两种存储均为空。页面只发起本机 GET。浏览器已经接收的文件需要自行管理，无法由页面撤销。

首次脚本在页面加载事件后马上统计入口，[两端都读到 0](first-chromium.err)。保留[修改](initial-fix.patch)，改为等第一个真实入口可见后仍要求正好五项。使用 `node withdraw.mjs <解压目录> chromium` 和 `node withdraw.mjs <解压目录> webkit` 重跑，Playwright 1.56.1 从 QA_BROWSER_DIR 读取。

**实际发现**　两类图片的默认名均为 `mindquiz-spirit-animal.png`。把断言改成要求区分卡片类别后，[旧版失败](prior.err)。暂时只按图片内容核对。MQD-161 的后续版本单独改名，保留同一图形渲染、撤回条件和文件内容。
