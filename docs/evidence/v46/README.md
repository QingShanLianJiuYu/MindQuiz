# V4.6 · 用固定脚本复建内部体验

[Windows 启动和停止](../../RC15.md) · [八个入口回执](owner-guide.json) · [六套静态清单](profiles.json) · [五项发行条件复核](gates/README.md)

研发分支 `codex/mindquiz-development`。实际产品 `1c2e569fddfe99105e684e51f797c965cda20880`，固定脚本 `c6aa97cd4d0984356826a2ee057f08a398e944df`，指南检出 `35a1175dd32f8dee8bcd277baba1086ca6c6d691`。同屏练习独立为 be2e3ad。下列均使用虚构答卷。正式权重未改，未接触真实账号和交易。没有对外分发。

## 实屏和实际资源

- 默认 five [桌面目录](screenshots/five-catalog-1366.png)、[平板](screenshots/five-catalog-768.png)、[窄屏](screenshots/five-catalog-390.png)、[介绍](screenshots/five-intro-390.png)、[选项与保留](screenshots/five-answer-390.png)、[退出后续答](screenshots/five-resume-390.png)、[狐狸](screenshots/five-report-390.png)、[完整计分](screenshots/five-report-expanded-1366.png)、[历史小行动](screenshots/five-history-390.png)。[邀请下载](screenshots/心测-邀请卡-灵魂动物.png) · [主动加入后的下载](screenshots/心测-角色卡-灵魂动物.png)。
- 实际从固定脚本打开，[Chromium](tour-chromium.jsonl) 和 [WebKit](tour-webkit.jsonl) 修改答案、续答复核两项选择、完成报告、保存两种图片再重开历史。七个关键脚本和样式逐一比对。各用 [12 份固定答卷](reports-chromium.jsonl)核对五项及明细，[WebKit 对照](reports-webkit.jsonl)。[逐题枚举](../v45/content/README.md)在 1c2e569 制品再跑 --complete，除清单摘要外全部字段与 413871c 的制品结果相同。
- 独立干净检出另做[按键、报告和下载复核](independent.json)。每引擎 20 份真实 PNG 文件与预览相同，4 次延迟撤回无下载。见 [Chromium](product-share-revocation-browser-0.jsonl) 与 [WebKit](product-share-revocation-browser-1.jsonl)。报告大字[核查一](report-focus-0.jsonl)与[核查二](report-focus-1.jsonl)。[五项独立检查](gates/r4.json)以全新浏览器和拒绝存储两组分别核实完全免费、免登录、完整报告，逐一对照 45 份公开文件，另有 20 路径返回 404。
- [十二项目录](screenshots/v32-catalog-1366.png)与[续答及资源回执](v32-chromium.jsonl)。[工作台](screenshots/workbench-1366.png)从检查页进入，实测[沟通风格独立副本、改权重、导出、重导与恢复](workbench-chromium.jsonl)。[原创稿制作和实屏](../v45/production/README.md)与[远端固定脚本独立启动后答题、刷新和资源](listen-chromium.jsonl)。工作台、三个 D 与内部目录各自启动。独立稿不得混入默认范围。

## 复建和失败记录

1. 在干净分离检出按 [交接](../../HANDOFF.md)锁定安装。用 build-candidate.mjs 及 --verify，build-internal-candidate.mjs 的 --internal-six、--internal-v32 与对应 --verify-internal-*，build-workbench-candidate.mjs 的三个原件与 --verify 独立复建。核查目录文件集、题库 ID、逐文件摘要及清单自身。首次拿未包含组合键保护的中间版本清单比对，cmp 退出 1，定位到 candidate-entry.js。对齐源和受测目录后相同。V4.3 与当前差异保留在 profiles.json。
2. 在 Linux PowerShell 7.4.19，逐次原样执行指南首段八次，仅改变 scope。每次独立中文空格临时目录、真实下载固定脚本并验证摘要、按固定提交取得源码、启动并请求终端地址、发送 Ctrl+C，确认进程结束且原端口拒绝连接。five、six、v32 另核 ZIP 解包回执的来源和静态文件数，其他入口未生成外发包。浏览器检查限定上节列出的范围。
3. [Windows 托管运行 51888810587](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51888810587) 通过。指南断言、该检出的 v32 打包和本机启动、八个入口复建、五份编辑器与预览文件的真实响应摘要均通过。托管运行使用检出脚本，Linux 才走实际 raw 下载。独立[完整回归](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51888559497)在产品 1c2e569 上六个作业全部通过，含新增原创和回滚，[两次托管明细](hosted.json)。
4. 干净检出运行 `node tests/ci/candidate-deployment-rehearsal.mjs "$OUT"`。[六项工程恢复](recovery.json)涵盖残缺拒收、入口 404 修复、同源重启及仅换图标的 A→B→A。使用临时环回进程，观测摘要和保留记录。没有操作生产环境。回到旧产品时在另一目录使用 RC15 链接的对应整套脚本和清单。
5. 复跑浏览器时设置 QA_BROWSER_DIR。执行 `node tour.mjs "$url" "$preview" "$out" chromium`，preview 指脚本临时目录下含 receipt.json 的 preview，输出另选新目录。five 可改用 webkit。另在脚本下载的 source 目录使用 [工作台驱动](../v43/workbench.mjs)并设置 MQ_EDITOR_URL，或 [原创驱动](../v45/production/listen.mjs) 的第三个参数传当前独立入口网址。其它复跑见 [V4.4](../v44/README.md)。

未取得 MQD-116 负责人电脑、真机、系统读屏、正式发行或控制台授权。后续[实测发现](../v47/README.md)单独记录，固定版本不含后续修复。
