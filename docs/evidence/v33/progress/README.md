# MQD-128 未完成稿的本机保存与恢复

在 `beeb059dc7858e6e59323870e0602913703f7e42` 的 Git 存档中安装锁定依赖，重建并校验 V3.2 制品。Chromium 141 和 Linux WebKit 26 各自完成两个跨页用例，均退出 0。两套浏览器下载的同一份进度文件逐字节一致。

**首次失败**　在 `adccbd38095fee08bfc29acf820ffe09dc678725` 的 Git 存档中仅加入初版测试。Chromium 已能输入题目、权重和调整顺序，旧工作台缺少保存未完成稿的入口。等待下载 7 秒后超时，退出 1，页面仍显示“草稿 v1 · 有未保存修改”。开发版通过后追加下载状态与手动核对断言，保留超时和原有断言。

## 跨页用例

1. 在空白稿里编辑两道题，把 q2 提到 q1 前面，并调换 q1 的选项顺序。q2 第二项留空，未设权重。另存 v1 进度，读取真实下载件，点击核对文件。关闭旧页，在新页重新导入。核对题文、顺序、各选项权重与留空项，确认历史为空。补齐必填项后导出常规 v1，按新顺序均选首项，手算 3 比 3，页面并列呈现 r1 和 r2。
2. 复制沟通风格并导出 v1。清空标题，另存 v2 进度，原页仍只有 v1 快照。新页导入后标题为空，历史为空。填入新标题再导出常规 v2。题库、来源、结果、计分版本和报告版本保持一致，内容版本更新。实际选择 AAAAAB，四项手算为 7、3、7、7，页面并列呈现 direct、expressive 和 amiable。

## 隔离与边界

- 两份进度稿恢复后分别尝试预览和常规导出。均显示结构错误，未创建答题会话、结果、下载件或额外快照。原页保留完整 v1 时同样阻断未完成的 v2。
- 独立计算进度文件内的摘要，覆盖修订号、草稿字段与结果顺序。两种混选顺序、互换文件后缀、改修订号未更新摘要共五种输入被拒。另有四种输入在重算摘要后仍被拒，分别为负权重、冒称权利批准、冒称发行批准和外部封面。混选被拒后，已打开的草稿正文修改与历史保持原状。
- 将真实进度文件分别用原后缀及普通 JSON 后缀交给 D 构建器。均被拒，且未创建输出目录。全程只观察到本机同源 GET 请求，未访问 API。答题结束后本地存储和会话存储为空，浏览器上下文无 Cookie。
- 仅覆盖手动另存、核对文件、关闭旧标签页和在新标签页导入。未验证跨设备同步或系统崩溃恢复。用例内容仅供工程验收，进度文件不授予候选资格。

[命令、首次失败原文、脚本与下载件摘要、退出码](runs.json) · [浏览器测试](../../../../tests/ci/workbench-progress-browser.mjs)

## 复跑

在受测存档根目录准备 Node.js 22 和 Playwright 1.56.1 的 Chromium、WebKit 运行环境。`QA_BROWSER_DIR` 指向 Playwright 安装目录，`v32` 为本次构建使用的全新临时目录路径。

```sh
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node scripts/build-internal-candidate.mjs --internal-v32 "$v32"
node scripts/build-internal-candidate.mjs --verify-internal-v32 "$v32"
node tests/ci/workbench-progress-browser.mjs "$v32"
MQ_INTERNAL_WEBKIT=1 node tests/ci/workbench-progress-browser.mjs "$v32"
```
