# MQD-119 · 连续返回与刷新

开工 `88ad931188ad04a1eaab490e167144fd4a151fbe`。历史试作对象 `4badf89` 本地不可读，使用[归档补丁](../../v32/layout/mqd119/candidate-only.patch)。`c43418c` 至开工版本只变更文档，适用文件的 Git 对象均为 `e17d27264edf28ce7097e08ef8554cec92c6f83d`。原补丁通过 `git apply --check` 后原样纳入 `8e0038e`。包含浏览器断言的精确受测版本为 `cafe356347ac5fd4afbd5f37ed499ceb89abdea9`。本节只记录本机测试。

## 产品路径

旧 V3.1 / V3.2 各在 Chromium 141 和 Linux WebKit 26 复现窄屏焦点停在主题标题。旧 V3.2 桌面两引擎也失败，原卡在屏内但无焦点。关闭未结束时，历史前进重新打开了详情，弹窗把暂时获焦的主题标题记成了新的返回位置。

保留原弹窗和计时器。仅当历史正在重开同一测试、先前的触发按钮仍在文档中且旧弹窗正在退出时，保留原按钮。回到主题卡若有部分裁切，滚动至视口中央。直接进入、另选卡片、主动续答继续走既有路径。无需改动全站历史或另存答卷。

| 精确 V3.2 | 默认 6 条 | 前进后刷新，再清除并刷新 | 重开后刷新，再清除并刷新 |
| --- | --- | --- | --- |
| Chromium 141 / Playwright 1.56.1 | 6 通过 | 通过 | 通过 |
| Linux WebKit 26.0 / 1.56.1 | 6 通过 | 第一次刷新进程崩溃 | 第二次刷新进程崩溃 |
| Linux WebKit 27.2 / 1.66.0 独立对照 | 6 通过 | 通过 | 通过 |

默认用 320×600 触控与 1280×800 键盘分别进行 Back → Forward → Back。原生事件记录证明前进时仍在旧动画内。第二题已有一答，前进后开始新答卷，旧关闭计时到期后仍在第一题且零答，可继续选择。再返回检查原卡焦点、完整可见、面板内容和退出确认清空、滚动解锁。另验灵魂动物切换幸福来源、直达详情刷新后回目录标题、主动保留后单次刷新续答、主动清除后单次刷新重开。每次检查无 API 或外域请求、无残留本地和会话存储。原启动测试另在两种锁定引擎各通过 6 条。

重新构建五项、六项和 V3.1，分别与开工版本的同范围目录逐文件相同。V3.2 只有 `js/quizModal.js`、`js/candidate-entry.js` 及清单变化，精确清单 SHA-256 为 `81dff9e3cc4b3bdd547eaf973dd290d63dc358a5518bb9f4dfefba02d54bec8a`。回滚可从开工提交复建原 V3.2，无数据迁移，回滚会重新引入焦点缺陷。

## 环境对照与恢复条件

两种多步刷新仍在冻结产品及修复后产品的 Linux WebKit 26.0 报 `page.reload: Page crashed`。原[最小夹具](../../v32/layout/mqd119/webkit-minimal.mjs)只提供环回 HTML、按钮、合成存储与原生历史。即使省去 Back 和 Forward，只做 pushState、刷新、清除合成值、再刷新，仍在第二次崩溃。[两个取差对照](reload-controls.diff)逐段相对原夹具，均不改原件。三种夹具在独立的 27.2 上都通过。对照改变了 Playwright 和浏览器构建，不能精确归因至某一引擎提交。

保留锁定 CI、所有断言和两个组合命令，未在产品中拦截前进或刷新。产品焦点修正已纳入内部十二项，MQD-119 保持开放。待锁定运行环境修复或明确变更受支持引擎后，用同一脚本重验两种组合和独立夹具。实体设备、真实 Safari 和完整读屏另按 MQD-017 验收。

## 复核

使用干净源码、锁定构建依赖和已准备好对应 Playwright 的 `QA_BROWSER_DIR`。下列命令分别保留退出码，WebKit 26.0 上两种组合及最小夹具预期仍会报错。

```sh
out="$(mktemp -d)/v32"
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node scripts/build-internal-candidate.mjs --internal-v32 "$out"
node scripts/build-internal-candidate.mjs --verify-internal-v32 "$out"
node tests/ci/product-history-focus-browser.mjs "$out"
node tests/ci/product-history-focus-browser.mjs "$out" --forward-reload
node tests/ci/product-history-focus-browser.mjs "$out" --reopen-reload
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-history-focus-browser.mjs "$out"
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-history-focus-browser.mjs "$out" --forward-reload
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-history-focus-browser.mjs "$out" --reopen-reload
node docs/evidence/v32/layout/mqd119/webkit-minimal.mjs
```

[进程、原始错误、坐标与摘要](processes.json)中 `frozen` 为开工源码，原先仅导出运行目录漏掉登记所需文档，两次构建失败后换完整存档。首次 Chromium 探针错误依赖 hashchange，下一版监听页面注册过晚。事件记录定位后在加载前监听 popstate，由浏览器直接执行前进。早期探针为 Node 24，精确验收及补充对照为 Node 22.23.5。WebKit 首次启动时 ldconfig 未列出用户目录的 libGLESv2，验证动态加载后使用相同的 Playwright 浏览器和用户目录库。多步失败的原断言作为独立入口保留，单次刷新分别用全新上下文复核。桌面对照仅交换默认前两条用例顺序，避免首条失败遮挡后一条。

`exact-*` 为精确源码实跑，`verified` 和前期 `current` 整个目录逐文件相同。新版对照单独安装，输入清单及测试脚本 SHA-256 均与精确受测版本一致。
