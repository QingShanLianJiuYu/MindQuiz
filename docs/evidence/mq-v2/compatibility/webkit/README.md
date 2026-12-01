# MindQuiz WebKit 验证

验证环境为 Debian 13.7 x86_64、Node.js 24.22.3、Playwright 1.56.1 和官方下载的 WebKit 26.0 rev 2215。测试使用 Linux 无头 WebKit 和 390×844 模拟触屏。Safari、真实设备、操作系统级缩放及系统高对比主题需要单独验收。

## 验证对象

- 功能冒烟使用 `c5fdc5a3a1dad511e5e3fdef5180641b196d1435` 的 `git archive`。桌面使用鼠标输入，触屏使用 Playwright `tap`，两组分别覆盖旧站和隔离候选目录，以及六个候选研究入口。
- 来源说明焦点回归使用 `fc8a0c77bcac479fbb460986348a371664ec676a` 的 `git archive`。大五与职业兴趣分别覆盖桌面、640×700 且 CSS `zoom=2`、640×700 且 CSS `zoom=2` 加 Playwright 强制色模拟。以 computed zoom 和 `matchMedia('(forced-colors: active)')` 确认设置生效。每次核对收起时的顺序和逆向 Tab、展开后的全部来源链接（大五四个、职业兴趣两个）、返回按钮、逆向到末尾链接及 Esc 回目录。
- 旧站走本地只读静态页面和合成访客身份。冒烟覆盖完整的 10 题灵魂动物与一条访客历史，同时检查目录仍含 30 项。候选普通目录仍含同序五项，并从首项实际作答到下一题。
- 大五完成 50 题并核对五个 30 分，职业兴趣完成 18 题并核对六个 9 分。逻辑完成 16 题，校验每题都能在报告定位，打开一条题解。记忆完成五轮，核对各位置结果及回顾。双人完成两个同机席位、两次共同确认和一条输出。决策打开一个检查表并清除。六个研究入口均验证无额外请求错误及站外或写入请求，流程结束时本地存储、会话存储和 Cookie 为空。该冒烟记录使用合成选择。
- WebKit 小探针与实际路径记录均捕获可信的 `touchstart` 及 `pointerdown(pointerType='touch')`。其 `navigator.maxTouchPoints` 在这套 Linux 无头运行时返回 0，作为环境观测保留。该数值不作为实际触屏事件断言。

## 环境和可复跑证据

运行时仅落地在工作目录。官方 Playwright CLI 下载 Debian 13 构建。系统 APT 无可用索引，`apt-get download` 返回 100；改用 Debian 官方签名 Trixie 索引。使用已安装的 Debian 归档钥匙验证 InRelease，核对签名索引 SHA-256，再核对各包的大小与 SHA-256。用 `dpkg-deb -x` 解出 11 个库包，以临时符号链接提供给官方 GTK / WPE bundle 的本地 lib 路径。没有安装系统包或修改机器、项目、代理和权限设置。

Playwright 默认主机检查仍经由系统 `ldconfig -p` 报告 `libGLESv2.so.2`，该系统缓存未索引工作目录。该库本身、浏览器和子进程的文件链接均通过 `ldd` 本地解析检查。调用 Playwright 公开 `executablePath` 入口，显式指向同一个官方下载的 `pw_run.sh` 后，真实执行、页面导航和 WebKit 输入均成功。入口脚本的 SHA-256、平台和源代码树标识见 `reproducibility.txt`。软件包原始取证见 `debian/signature.log`、`debian/*manifest.jsonl`；启动日志见 `playwright-install.log`、`launch-stock-final.log`、`launch-explicit.log` 和 `loader-runtime.log`。

复跑从本目录执行。脚本默认沿用本环境已有的 Playwright 1.56.1，也可以设置 `QA_BROWSER_DIR` 指向自己的 Playwright 1.56.1 安装目录。

```bash
NODE_USE_ENV_PROXY=1 ./with-runtime node exact-smoke.mjs
./with-runtime node focus-webkit.mjs
./with-runtime node touch-probe.mjs
```

首轮证据保留在 `exact-smoke-first.jsonl`，其中存在桌面旧站一次点击超时以及两个脚本断言问题。后续串行复测观察到桌面旧站实际完成，改用可信触摸事件验证触摸，逐题解析使用直属 `summary` 避免选到题图说明的内嵌 `summary`。没有为解决这些脚本问题更改任何产品源代码。最终串行全量重跑 `exact-smoke-clean.jsonl` 16/16、进程退出 0。之前的原始日志及定向结果也在本包中。校验汇总保留每个模式与场景的一条证据。

## 从零准备临时目录

为本包选择可写临时目录，将包复制进去，以其作为命令的当前目录。需要 Git、Node.js、已装好的 Playwright 1.56.1、Debian 钥匙、sqv、curl、dpkg-deb 和 Python。两个 Git 对象须已存在于本机 MindQuiz checkout。以下步骤只读源仓库，无系统安装权限要求。

```bash
export MQ_CHECKOUT=/path/to/MindQuiz
export QA_BROWSER_DIR=/path/to/playwright-install
bundle="$PWD"
mkdir -p source focus-source browsers debian debs lib-root runtime xdg-cache xdg-config
chmod 700 runtime
git -C "$MQ_CHECKOUT" archive c5fdc5a3a1dad511e5e3fdef5180641b196d1435 | tar -x -C source
git -C "$MQ_CHECKOUT" archive fc8a0c77bcac479fbb460986348a371664ec676a | tar -x -C focus-source
PLAYWRIGHT_BROWSERS_PATH="$bundle/browsers" "$QA_BROWSER_DIR/node_modules/.bin/playwright" install webkit
curl -fSsL 'https://deb.debian.org/debian/dists/trixie/InRelease' -o debian/InRelease
curl -fSsL 'https://deb.debian.org/debian/dists/trixie/main/binary-amd64/Packages.xz' -o debian/Packages.xz
sqv --keyring /usr/share/keyrings/debian-archive-keyring.gpg \
  --output debian/Release.authenticated --cleartext debian/InRelease
python fetch-debs.py gstreamer1.0-libav libgles2 libgtk-4-1 libharfbuzz-icu0 \
  libhyphen0 libmanette-0.2-0 libwoff1 libgraphene-1.0-0 libcairo-script-interpreter2 \
  libhidapi-hidraw0 liblzo2-2
python link-libs.py
NODE_USE_ENV_PROXY=1 ./with-runtime node exact-smoke.mjs
./with-runtime node focus-webkit.mjs
./with-runtime node touch-probe.mjs
```

`QA_BROWSER_DIR` 是含 `node_modules/playwright` 的目录。首次下载 CLI 可在下载成功后打印缺少宿主库的提示。Debian stable 索引会随点版本更新，复跑使用当时签名的索引，原始版本及 SHA-256 以本包清单为准。若需要逐字节复用本次运行时，请先校验取得的官方包符合清单。当前包内无 WebKit 和 Debian 包二进制，无源代码归档。截图只保留名称、尺寸和哈希，重跑会重新生成截图。

```bash
python verify-artifacts.py > revalidated-summary.tmp
diff -u verified-summary.json revalidated-summary.tmp
```

上面的校验读取原始通过记录和截图摘要。出现较早尝试中的测试脚本失败时，仍可定位原始日志。脚本合并按桌面、触屏和场景去重。

## 额外触屏边界

精确代码 `c5fdc5a3a1dad511e5e3fdef5180641b196d1435` 的 768×1024 视口，第一次触摸点按「同意」，再在同一坐标点按。第二次点按前记录到视口重排后的实际命中元素。两次点击都由真实模拟触摸派生，WebKit 为两次 click 均报告 `detail=1`。原有按 `detail>1` 守卫未阻止第二次默认动作。

| 视口与目标 | 实际观测 |
| --- | --- |
| 768×1024，同意按钮中心 (93, 454) | 98 ms 和 59 ms 两次独立复现。首次点击只进入答题，第二次点击命中重排后的 DPA-01-defer 标签，原生 radio click 的 detail 为 0，随后产生可信 change。 |
| 768×1024，按钮与另一选项的相交位置 (93, 435) | 46 ms 复现，DPA-01-pattern 被选中并产生可信 change。 |
| 320×600，同意按钮中心 (73, 566) | 75 ms 和 63 ms 两次点击落在无选项的 SPAN，答题页无选项被选中。该视口本次按钮区域与选项标签没有交集。 |
| 两个触屏视口，记忆练习同一点连续点数字 1 | 两轮测试各自观察到 `1`、`11`、`111`，三次可信触摸和按钮点击均保留，首次练习的三个不匹配位置均正确标记。 |

双人练习误选为单独确认缺陷。以上证据覆盖功能与事件序列，未观察到外发行为。用于浏览器输入的所有选项均为合成测试数据。

原始轨迹为 `touch-edges.jsonl` 和 `touch-edges-confirmation.jsonl`，含坐标、几何命中、事件时间、可信标志、点击计数、选中状态、change 和刻意点击的正向对照。旧代码上运行以下命令，768×1024 的针对性断言预期返回非零。

```bash
./with-runtime node touch-edges.mjs
```

隔离复测在 `fc8a0c77bcac479fbb460986348a371664ec676a` 的只读归档中，单独换入父任务提供的 Pair 控制器补丁。该源文件校验 SHA-256 为 `10d3c80fbe62ef3570b79cc763b6559aeee9000013b4d0a846c2f51225ea22f1`。严谨复测保留原始红灯 3 例和补丁绿灯 8 例，见 `touch-edges-strict-before.jsonl` 和 `touch-edges-strict-patched.jsonl`。两处真正命中重排单选项的快速二次触摸均无选中、无 change。随即选择不同坐标在 49 ms、22 ms 被正常接受。同坐标在此前快速触摸之后 445 ms 被正常接受。两个视口均通过键盘 Tab 后 Space 选择原生 radio、记忆练习三次重复数字输入。320×600 行的命中限制照旧。

可在工作目录运行后续冻结对象，且依据日志的 `sourceMode` 区分原始归档与控制器工作补丁。

```bash
MQ_WEBKIT_SOURCE_DIR=/path/to/exact-archive \
  MQ_WEBKIT_SOURCE_SHA='<40 位十六进制 commit>' \
  ./with-runtime node touch-edges.mjs
```

工作补丁验证可额外设置 `MQ_WEBKIT_PATCH_SHA256`，脚本会比较源文件哈希并将对照标注为归档基线加补丁。归档目录保留原始 runner 相对资源结构即可。

冻结提交 `602489d15127e38ce00400e3b47afb3d0daef26b` 从新 Git 归档复跑，未载入工作补丁。8 项通过，进程退出 0。两个 768×1024 相交点的二次快速点击分别隔 130 ms 和 155 ms，被取消且无原生 change。不同坐标的主动点击在 71 ms 和 87 ms 后被接受，同坐标在 489 ms 后被接受。两个视口的键盘选择和记忆数字三连输入仍通过。完整事件为 `touch-edges-strict-exact.jsonl`；可复核的摘要为 `touch-edges-verified.json`。

```bash
mkdir -p fixed-source
git -C "$MQ_CHECKOUT" archive 602489d15127e38ce00400e3b47afb3d0daef26b | tar -x -C fixed-source
MQ_WEBKIT_SOURCE_DIR="$PWD/fixed-source" \
  MQ_WEBKIT_SOURCE_SHA=602489d15127e38ce00400e3b47afb3d0daef26b \
  ./with-runtime node touch-edges.mjs
python verify-edges.py
```
