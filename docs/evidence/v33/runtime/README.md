# MQD-122 · 产品答题与草稿快照

开发起点为 `88ad931188ad04a1eaab490e167144fd4a151fbe`。工作台和 D 单项共用 `mountPreview`，挂载时从通过校验的对象生成独立题库。编辑器暂停只隐藏原答卷，新预览与旧答卷分别管理，重做沿用当前快照。退出、换载和离开页面都会取消答题。会话未开放保存、分享、推荐或账户操作。

`runtimeFiles` 沿用产品计分、完整性检查、答题生命周期、触控保护及报告定位模块。静态测试逐字比对共享模块和 `buildCandidateReport`，检查导入闭合与实际插画。构建只从受信产品源码提取介绍、题目、答题依据、近分、并列和结果视图。D 的通用标题和插画采用本地主题映射。编辑输入只作为数据进入同一渲染函数。投影依赖已知源码结构，源模块漂移时需复查。改造公共发行渲染器会扩大 A、B、C 的变更范围，复制整份渲染器则需维护两份业务逻辑。回退时撤下独立工作台入口及 D，无须改变既有历史或迁移数据。

## 复验

使用 Node.js 22、锁定的构建依赖、Playwright 1.56.1 及其 Chromium 和 WebKit。以当前源码构建 V3.2，设置 `v32` 为该制品目录并设置 `QA_BROWSER_DIR` 指向安装 Playwright 的目录。

```sh
node --test tests/ci/workbench-runtime.test.mjs
node tests/ci/workbench-runtime-browser.mjs "$v32"
MQ_INTERNAL_WEBKIT=1 node tests/ci/workbench-runtime-browser.mjs "$v32"
```

独立浏览器用例在工作台的真实环回地址使用专用容器挂载运行模块。以团队协作的五行轮换为固定答案。选项按 1 开始编号，第一题从 2 改为 1，再选 2、2、1、5，预期「明确议题」2 分，三个近分方向各 1 分，另一个方向 0 分。改写调用方的原始草稿，再次测试全部选 1，预期五项各 1 分、并列全显且不列近分。另查缺答、非法索引、文字转义、报告锚点、退出确认与旧清理回调。这里的模块检查与[完整工作台操作](../cases/README.md)分开。移动视口和 Linux WebKit 无法替代真实设备、Safari 和读屏签收。

初次隔离联调使用临时环回测试页加载同一套产品投影，`bash ../work/runtime/isolated.sh` 在 Chromium 退出 0，`MQ_INTERNAL_WEBKIT=1 bash ../work/runtime/isolated.sh` 首次退出 1。[原始日志](initial-webkit.log)显示 WebKit 对按钮的 `innerText` 附加末尾换行。改为精确比较选项文字节点 `span:last-child` 的 `textContent`，保留未产生额外按钮、没有外部请求及正文完全相等的断言。WebKit 隔离复验退出 0。正式复验直接加载工作台服务并使用上述三个命令。

受测提交为 `450000b67958cd290602946c30bdb7d9143cea64`。独立存档、Node.js 22.23.5、Debian 13。Playwright 1.56.1 使用工作目录内补齐的系统库，设置 `LD_LIBRARY_PATH` 及 `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1`，两种浏览器均实际启动。首次并发执行的子进程均报告退出 0，外层 shell 却返回 1，同环境的 `set -euo pipefail; exit 0` 也返回 1。随后分设进程，使用新制品目录依次重跑，锁定安装、构建、核验、静态 2 项和双引擎各 2 轮全部退出 0。详见[命令、退出与实际断言](results.json)。
