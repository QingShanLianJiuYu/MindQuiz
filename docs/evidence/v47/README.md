# V4.7 · 固定版交付后的实际评审

[本机体验](../../RC15.md) · [版本与静态变化](profiles.json) · [启动脚本](owner-guide.json) · [上一版实屏](../v46/README.md)

测试源码 54e70be，脚本 664c37c。固定下载与托管 Windows 已核对，Linux 重跑结果见[托管记录](hosted.json)。下文按实际受测提交区分各次结果。

## 固定下载与浏览器核对

产品 `54e70be3bcaf4eb59b549da9324c4b4e7891318d`，脚本 `664c37c93cdc7a9e173f79623555ac4e9f7be1b5`，指南 `28da0bc0968622b6da3ceb8d48a652d9470834aa`。默认 five，46 文件含清单。五项免费、免登录、完整报告。另七个入口的用途见 [RC15](../../RC15.md)。同屏练习另取 be2e3ad。

- [桌面首页](screenshots/five-catalog-1366.png) · [平板](screenshots/five-catalog-768.png) · [窄屏](screenshots/five-catalog-390.png) · [介绍](screenshots/five-intro-390.png) · [答题](screenshots/five-answer-390.png) · [续答](screenshots/five-resume-390.png) · [狐狸](screenshots/five-report-390.png) · [完整计分](screenshots/five-report-expanded-1366.png) · [历史](screenshots/five-history-390.png) · [默认邀请](screenshots/心测-邀请卡-灵魂动物.png) · [主动加入](screenshots/心测-角色卡-灵魂动物.png)。[原图摘要](screenshots/index.json)。
- Linux PowerShell 7.4.19 按指南对八种 scope 分别在含中文和空格的新目录下载，验脚本、源码与制品、请求入口，发送 Ctrl+C 后进程退出且端口关闭，[八份回执](owner-guide.json)。[托管 Windows](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51890909416) 用检出的脚本执行。两者均不代签 MQD-116。
- 使用实际下载启动的服务。[Chromium](combined/tour-chromium.jsonl) 和 [WebKit](combined/tour-webkit.jsonl) 分别实测选择后修改、两题续答、狐狸五笔辅分、两种图片下载及历史，按响应字节核对样式与脚本。各有 12 份固定答卷，[Chromium](combined/reports-chromium.jsonl)、[WebKit](combined/reports-webkit.jsonl)。[十二项](screenshots/v32-catalog-1366.png)的[回执](combined/v32-tour-chromium.jsonl)、[工作台](screenshots/workbench-1366.png)的[编辑与恢复](combined/workbench-chromium.jsonl)、[独立雨声三向并列](screenshots/tied.png)的[答题实测](combined/rain-radio-listen-chromium.jsonl)单独保留。
- 在固定产品检出运行 `node tests/ci/candidate-deployment-rehearsal.mjs "$OUT"`。使用新目录进行[六项隔离演练](combined/recovery.json)，包含拒绝残缺制品、入口恢复、同源重启和图标对照 A→B→A，虚构摘要保留。未操作生产环境。
- 复验入口时设置 QA_BROWSER_DIR。在下载的 source 中运行 `node "$E/v46/tour.mjs" "$url" "$preview" "$out" chromium "$E/v47/profiles.json"`。E 指指南检出的 docs/evidence 绝对路径，preview 是本次启动生成的 preview 目录，url 取本次终端输出，out 用新目录。五项还可将引擎换成 webkit。固定答卷用 `node "$E/v44/reports.mjs" "$preview/artifact" "$out" "$url"`，WebKit 设置 MQ_INTERNAL_WEBKIT=1。启动器停止后会清理临时目录。

## 上一版的实际问题

从 V4.6 的 1c2e569 五项制品开始，使用虚构答卷和无历史的新浏览器上下文。按用户影响、可复现性、外部依赖和落地成本决定顺序。

1. P1 MQD-187 先保护用户的确认和下载。两个引擎中按住 Enter，完成一个下载再送入重复按下，松开后再按一次，实得三张相同的[已授权角色图](download-before-0.jsonl)。[Chromium](confirm-before-0.jsonl)及 [WebKit](confirm-before-1.jsonl) 在按住 Enter 时另用 Tab 移到确认按钮，再收到 repeat=true，导致虚构历史清空和未完成答卷退出。单纯长按不会自行切到确认。驱动构造按键顺序，实体设备按 Tab 后是否继续重复尚无结论。影响含移除本地数据，修复局限于重复激活，不依赖实机。
2. P2 MQD-188 接着解决报告阅读中断。团队五向并列及社交恢复接近项，分别打开三处后返回分享、浏览推荐介绍后返回、主动保存摘要，已展开内容全部收起。两引擎各六次复现，见[一](sections-before-0.jsonl)和[二](sections-before-1.jsonl)。影响所有想回看依据的读者。按当前完整报告在内存中保留阅读状态，禁写历史。
3. 正式改权重、真人调研和真机签收需要内容依据、知情同意或设备。原任务分别挂起。既有清除并重答在极短按键间隔下的并发提示另需稳定复现。

## 首项复测和优先级调整

5927266 在原有键盘监听中拦截按钮重复激活，未改存储协议。真实回归脚本 product-candidate-touch-browser 的新增跨确认断言在 1c2e569 先失败。修复后 [Chromium](held-0.jsonl) 和 [WebKit](held-1.jsonl) 各 7 项通过，独立[下载](repeat-0.jsonl)和[退出、移除](confirm-1.jsonl)同样通过。以相同测试目录运行 repeat-download.mjs、repeat-into-confirm.mjs，参数为复建的五项目录。

复审新增 P1 MQD-189。团队协作横屏 568×320、根字号 200% 时，第二题聚焦标题从 y=320 才开始，选择为空前进后按钮移到视口外。影响题目可读性和校验，优先并行于阅读状态修复。独立检出从 5927266 开始。

## MQD-188 · 保持阅读状态

通过 b7e8686。完整报告对象仍然存在时，在 WeakMap 中保留已展开的区域名和方向。报告重建后先还原，再聚焦原控件。主动折叠也被记住。新答卷不继承，摘要不增加字段，分享每次仍以不含结果的邀请图开始。[修改前](reading/red.png) · [修改后](reading/green.png)。

- 同一组团队和社交答卷，各六次操作，见 [Chromium](reading/sections-0.jsonl) 和 [WebKit](reading/sections-1.jsonl)。推荐介绍的返回、前进、开始、刷新和短屏走查见 [一](reading/links-0.jsonl)、[二](reading/links-1.jsonl)。
- [独立复核](reading/summary.json)每个引擎分别一组 11 项、4 项、6 项。用 reading 目录的 tied-reading.mjs、saved-reading.mjs、return-visibility.mjs，分别传入 five、v32 和 five 制品路径，再传新输出目录。三向及九向并列、主动加入和撤回角色、浏览器后退、另页清除后重存、横屏大字焦点均通过。Linux WebKit 连续导航再刷新时仍可崩溃，[不含产品代码的静态对照](reading/static-page.jsonl)亦复现。独立页面刷新通过，保留 MQD-119。
- 另一次并发测试中 WebKit 连点首题出现误选。原日志无事件间隔，不能判定是否处于 350 毫秒拦截范围。增加对两次触摸的实际目标、位置和时差记录，保留原误选断言，改在页面内捕获第二次命中，避免两次触摸之间往返读页面。

## MQD-190 · 另一项制作障碍

工作台上移灵魂动物第 7 题后选中了第 6 题，焦点却落回第 1 题。两引擎将选项上移后再找到它需 30 次 Tab。另见 WebKit 320 宽双倍根字号横溢。此问题影响连续编辑，制作工具与答题页面文件独立，隔离修复并复核导出。

触控补测在 b7e8686 制品另跑[间隔对照](reading/touch-probe.jsonl)。未加等待时点击间隔 16 至 38 毫秒，另有 156 毫秒，均未误选。372 毫秒的第二次操作落在阈值外，确会选中第四项。无法由此倒推首次失败原因。更新记录方式后，首题间隔约 65 毫秒及 104 毫秒，两引擎各 7 项全部通过。

## 复评 · MQD-191

[横屏与漏答焦点](question-focus/README.md)在 78d5748 通过。复查同一版本主动保留进度后快速重答，两个浏览器分别出现清除已完成、却回到介绍并提示进度变化。首次确认和第二次激活之间相隔不足 10 毫秒，在[Chromium](restart/before-0.jsonl)和[WebKit](restart/before-1.jsonl)分别用两个完整按下和松开周期重现。单击及普通双击对照通过。两次同步程序点击也能触发。这是极端输入时序，不能推算真实发生率。未越过删除授权，但会显示错误状态，应在更改任何存储语义前先消除重复请求。

## MQD-190 至 192 · 集成后复核

- [工作台编辑、排序与导出](editor/README.md)及[回归](editor/ci-results.json)。移动后所需的重新定位从 30 次 Tab 降为 0。320 宽双倍字号 Chromium 收起的原生菜单只能显示长标题开头，展开可看选项。
- 54e70be 清除时暂时禁用本轮已核对的重答和继续按钮。针对同一题重复请求的测试在 78d5748 先失败。两引擎各[五种操作](restart/after-0.jsonl)和[对照](restart/after-1.jsonl)都进入空白第一题。包括模拟同步双激活以及驱动按两次 Enter。独立执行 product-draft-conflicts-browser，各 16 个场景通过，[Chromium](combined/drafts-0.jsonl)、[WebKit](combined/drafts-1.jsonl)。
- [五项及存储拒绝](combined/five.json)与[横屏焦点](combined/focus-0.jsonl)、[WebKit 对照](combined/focus-1.jsonl)来自 54e70be 干净检出。已复核新增三份 D、编辑器、目录版本差异。
- 托管 Linux [51890670126](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51890670126) 检出 54e70be。product-candidate-touch-browser 在单独制品的 heldActivation 读到空历史，退出 1。原脚本误把保存按钮禁用当成写入成功，因异步保存中也会禁用。5082c49 等待“已保存摘要”，再校验记录 ID 和数量，保留删除后字节断言。本机[两引擎](combined/keys-0.jsonl)[复测](combined/keys-1.jsonl)各七项通过。另发起 51891089192，检查源码与制品不混记。

[51891089192](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51891089192) 对应 5082c49。首次独立制品作业在安装浏览器依赖时达到 22 分钟上限，只重跑受影响作业，160440046809 成功。最终 6 项均通过。固定 Windows 指南对应 28da0bc，产品仍为 54e70be。
