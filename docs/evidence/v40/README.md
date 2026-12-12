# 等待时也能看见刷新入口

**MQD-177**　[体验步骤](../../RC15.md) · [五个清单](profiles.json) · [完整命令](regression/results.json) · [退出状态](exits.json) · [命令原文校验](owner-guide.json) · [Linux 和 Windows 托管运行](hosted.json)

在 320×568 设为两倍字号，先把测试入口模块的响应留住 15 秒。旧版英文名会越过屏幕右边，禁用脚本后也一直提示正在加载。下面左图是旧版，另外两张是同一大小的新页面。

<img src="layout/original/wqy/chromium-nojs-disabled-viewport.png" width="202" alt="旧版标题越界，还在等无法运行的脚本"> <img src="layout/live/wqy/chromium-nojs-disabled-viewport.png" width="202" alt="脚本禁用时仅显示启用和刷新建议"> <img src="layout/live/wqy/chromium-slow-held.png" width="202" alt="等待时可读完整标题与刷新按钮">

## 定位和复验

- 上轮放大预检记录的 332 像素发生在加载中，此时还没有介绍按钮。旧版 `e26d037` 的 Chromium 默认字体读到[332 像素](layout/original/default/chromium.jsonl)，文泉驿下 [Chromium](layout/original/wqy/chromium.jsonl) 和 [WebKit](layout/original/wqy/webkit.jsonl) 为 358。三组均在等待、禁用脚本及禁用后刷新时越界。失败标题和正式介绍的宽度正常。两份旧制品的[新断言](before-0.log)及[WebKit 对照](before-1.log)也失败。
- 只允许换行会把英文名拦腰折断。现为标题及页边距预留宽度，说明文字仍可跟随浏览器放大。刷新操作明确可见，禁用脚本时不再同时显示等待状态。保留同地址、无额外资源请求。连续拒绝两次入口请求，焦点到[失败说明](layout/live/wqy/chromium-retry-failed.png)。恢复后点刷新回到[原测试介绍](layout/live/wqy/chromium-retry-intro.png)。
- [默认字体](layout/live/default/chromium.jsonl) · [文泉驿 Chromium](layout/live/wqy/chromium.jsonl) · [文泉驿 WebKit](layout/live/wqy/webkit.jsonl)三组通过。禁用脚本时记录中的 status 为源文案，textEdges 取实际排版文字。CI 另查该状态隐藏、启动后焦点、直达锚点和浏览历史。[十二项 Chromium](regression/chromium-product-stable-boot-browser-c.log) · [十二项 WebKit](regression/webkit-product-stable-boot-browser-c.log)。
- 五、六、十二项分别只有 8、9、17 个文件变化，均为入口 HTML 和启动样式。独立单项制品清单未变。受测源 `75f82bd775e215bd125bffe5ff4d0448f8cee853`，Windows 脚本 `24b3de2695faab8c77ce1f3005ab75e53eb7cb36`。本机 79 组命令，核心 259 项。另有[Windows](windows.json)、[逐项重建与中断](local.json)、[独立解压触控](tour/chromium.jsonl)及 [WebKit](tour/webkit.jsonl)。均用模拟环境，不能代替真机与收件人签收。

## 复跑

Node 22.23.5、Playwright 1.56.1、Chromium 141、Linux WebKit 26。`R` 下含干净受测检出 `source`，`E` 是本目录，`QA_BROWSER_DIR` 指安装 Playwright 的项目，`OUT` 指新目录。均用绝对路径。复查字体时切换系统默认和文泉驿配置，原日志只保留字体代号。

```sh
cd "$R/source"
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node scripts/build-candidate.mjs ../a
node scripts/build-internal-candidate.mjs --internal-v32 ../c
mkdir -p "$OUT"
for engine in chromium webkit; do
  MQ_HOLD_MS=15000 node "$E/layout/scenarios.mjs" "$R" "$engine" "$OUT"
done
node tests/ci/product-stable-boot-browser.mjs ../c
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-stable-boot-browser.mjs ../c
```

**已知问题**　测试中另发现原位连点「开始答题」「继续答题」或「重新测试」可能替用户选中答案，续答时可能改写本机选择。用虚构答卷，只点一次并核对选项。这一问题从上一版就存在，另按 MQD-178 跟踪。复建[上一版](../v39/README.md)请另选目录和浏览器环境。回退不能修复这个问题。
