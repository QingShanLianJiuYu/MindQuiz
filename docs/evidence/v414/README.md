# V4.14 · 回忆和愿望分别贡献了什么

[改前独立核验](review/README.md) · [并列中的连接](review/before/chromium-344134-relational-example.png) · [同一答卷的安静](review/before/chromium-344134-serenity-example.png)

在 e49c9ff 逐份核对五项的合法组合，未发现误计分或引用未选选项。1b5d9db 与 e49c9ff 的 five 制品逐字节一致。344134 有两个 8 分，原来同样提示「回看一个近期片段」。连接的主分都来自愿望和打动人的话，安静的主分都来自回忆。回忆只给连接辅分，不能据此假定近期有过相处的经历。原例子已经允许想象下一次，仍缺题目如何支持这个结果的说明。

优先处理报告阅读。544 份理论答卷中至少一个最高方向的回忆只有辅分，可直接用题号和现有分值复核。另有 516 份的某个最高方向只有意愿辅分，有回忆主分，继续以回忆为例。两组有交集，共 889 种组合。以上不表示实际用户比例。H-01-D 等关联分依据由内容负责人复核，权重保留。工作台长按已修，真机和发行另需外部条件。

## MQD-221 · 解释与恢复

初稿基于 1c22032。产品 [6 个失败到 63 项通过](unit.json)，完整产品单测 195 项通过。按每个方向查阅全部贡献，包括最上面两项没有显示的辅分。回忆没有贡献时保留 v3 的愿望说明。回忆只有辅分时，另行提示主分来自愿望或打动你的话，示例改用「想象一个你期待的片段」。若有回忆主分仍可回顾片段。按旧报告版本重建不会得到新增提示。

[比较程序](compare.mjs)用两份受测制品逐份核对 [4,096 种组合](comparison.json)。5,336 个最高方向中，544 个仅有回忆辅分，含 405 个并列方向。91 个纯愿望方向继续使用原提示。所有题目、选项、分值、排序、示例正文、建议、历史可读取的行动均一致。

[同地址切换](transition.mjs)在 [Chromium](transition/chromium-switch.log) 和 [WebKit](transition/webkit-switch.log) 从 v3 实答 344134，保存并列摘要，再答两题保留进度。关闭本次服务，沿用同一个本机地址换成 v4。读取[两条原建议](transition/chromium-v3-history-2.png)，第 2 题原选择仍在。继续交卷清掉进度，取消替换保留原始摘要，确认才替换为新版。回退时[旧版只显示摘要](transition/webkit-v4-history-0.png)，换回新版又能[分别展开两条小行动](transition/webkit-v4-history-2.png)。使用浏览器实际存储，测试程序不直接写入。此检查刻意保持端口，Windows 再次启动时端口可能变化。

[工作台实测](migration/README.md)使用 1b5d9db 两份原始导出，迁移和普通导入分开。两个引擎各 14 条，包含旧来源、进度稿、新快照、另存和恢复。独立准入不变。

[独立双引擎](initial/README.md)逐引擎 11 份实答和 14 个最高方向。三份并列每次仅更改其中一侧。初稿 [Chromium 五项回归](initial/browser.jsonl)通过，工作台和固定指南另有 34 项通过。独立复核发现并列跳转后 320×568 根字号 200% 时说明下沿超出屏幕 141 至 151 像素。单独加入可见范围回归，再缩短提示。此页上半部分仅为初稿的测量。

## 320 宽并列实屏

9feebf5 的五项制品在新增的 product-report-return-browser 断言上退出 1。根字号 200%，标题上沿 14.28，说明下沿 718.84，视口高 568。保留主分来自愿望或打动你的话、回忆按规则加辅分两点，删去重复的解释。并列跳转和正文顺序保持不变。仅更改了[视图和测试](final/working.json)，[全部答卷和摘要再核](final/comparison.json)。

| 同一份 344134 | 初稿 | 缩短后 | 提示下沿 |
| --- | --- | --- | --- |
| Chromium | [实屏](initial/jump/v4-chromium-320-200.png) | [实屏](final/jump/v4-chromium-320-200.png) | 560.45 |
| WebKit | [实屏](initial/jump/v4-webkit-320-200.png) | [实屏](final/jump/v4-webkit-320-200.png) | 553 |

[六个视图的测量](final/jump-checked.json)与原始 v3 对照，只有连接增加提示。可在 320 宽看到标题、主辅分和完整说明，继续向下仍需滚动查看依据、例子与行动。此处为模拟屏幕与根字号，系统字体需真机另验。

9ec39e5 新检出完成 229 项自动检查，五项和十二项与受测目录逐字节相同。两引擎各跑 11 份实答并[复核 14 个结果](final/checked.json)，再做同地址的[升级](final/chromium-switch.jsonl)和[回退](final/webkit-switch.jsonl)，每个引擎均实际切换两个方向。新版标题、主辅分和说明在并列跳转时可见。报告返回检查在[五项 Chromium](final/report-five-0.jsonl)、[五项 WebKit](final/report-five-1.jsonl)、[内部 Chromium](final/report-v32-0.jsonl)、[内部 WebKit](final/report-v32-1.jsonl)各 8 项通过。

## MQD-222 · 过期后保留本次选择

[复现、实现与验证](expiry/README.md) · [时钟和双页独立验证](expiry/RESULT.md)。从退出弹窗返回，可以继续之前的选择。只有重新勾选且未出现另一页的更改时，才重新保留进度。

## MQD-223 · 本机体验

[当时的 Windows 命令](https://github.com/QingShanLianJiuYu/MindQuiz/blob/8e9de2c5de0bd049167e8a829b36f52648a2a815/docs/RC15.md) · [各范围清单](profiles.json) · [下载记录](owner-guide.json)。固定产品 012b97b，脚本 df7f69b。干净检出重建并校验六套，五项和十二项与修复后实测目录逐文件一致。对比 1b5d9db，五项、六项和十二项各改变入口、内容、存储、视图四个脚本。三份独立测试更新了打包的内容及视图脚本，目录未变化。工作台另核对模板、五份静态文件及填入题库后的入口响应。更换启动脚本后，旧指南的两项检查均失败，同步命令和验收记录后再测。仅用虚构答卷。

[草稿四组回归](expiry/matrix.json)均对应 012b97b 干净复建的清单，各 28 个场景。恢复现场后逐项复核两个制品的所有文件。另有关系练习两组各 2 项通过。此版的到期清理仍有跨页误删风险，后续单独[复现与修正](../v415/README.md)。

| 研发源码 | Linux | Windows | 当时 Windows 命令实际重建 |
| --- | --- | --- | --- |
| 9ec39e5 | [六组通过](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51905913741) | [通过](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51905912352) | 1b5d9db |
| 012b97b | [六组通过](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51906876935) | [通过](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51906875624/job/160482876828) | 1b5d9db |

从中断时保留的 df7f69b 继续。当时指南引用的脚本摘要为 5d33467d…，脚本实际为 e5bd33b0…，MQD-116 仍指向 1b5d9db。同步 RC15、复建版本和验收记录后，重新运行 `node --test tests/ci/product-storage.test.mjs tests/ci/internal-candidate.test.mjs tests/ci/candidate-guide.test.mjs`。初次通过 43 项、失败 2 项，修正后 45 项全部通过。

### 8e9de2c 的实测命令与范围

以下为历史对照，使用单页和虚构答卷。原文取自[固定指南](https://github.com/QingShanLianJiuYu/MindQuiz/blob/8e9de2c5de0bd049167e8a829b36f52648a2a815/docs/RC15.md)的首个命令块。另外七个入口仅更换 `$scope`。八个范围和结果见[启动与停止回执](owner-guide.json)。命令块摘要按 UTF-8、LF 及末尾换行计算。

```powershell
& {
    $scope = 'five'
    $scriptFile = Join-Path ([IO.Path]::GetTempPath()) ("MindQuiz-" + [guid]::NewGuid() + ".ps1")
    $url = 'https://raw.githubusercontent.com/QingShanLianJiuYu/MindQuiz/df7f69bd5c7ce19506f1e2eb7462d0fb3d530884/scripts/candidate-delivery/Rebuild-MindQuiz.ps1'
    $expected = 'e5bd33b0a0709d2ffde4b00dc03c099c0f39d8822d89e8d23a0ffd443a3e72fa'
    Write-Host "本次临时脚本 $scriptFile"
    Invoke-WebRequest -Uri $url -OutFile $scriptFile -ErrorAction Stop
    if ((Get-FileHash -LiteralPath $scriptFile -Algorithm SHA256).Hash -ine $expected) {
        throw '复建脚本摘要不一致，已停止。'
    }
    & $scriptFile -Scope $scope
}
```

在 Linux 伪终端使用 PowerShell 7.4.19，为每次运行新建含中文和空格的目录，核验脚本摘要、来源、制品和实际入口。八个入口最终均返回 HTTP 200，发送 Ctrl+C 后 PowerShell 退出码为 0，原端口不能再连接。临时目录由外层测试工具清理。同屏练习单独固定 be2e3ad，回执中的摘要对应 15 个响应文件。工作台与十二项共用底座，另核对[工作台实际响应](combined/served.json)。

[失败与重试](combined/launch-attempts.json)保留三次 200 秒启动超时。五项停在构建，工作台和雨声停在下载。将外层等待上限改为 900 秒后复验。工作台第二次完成[编辑、计分、导出、重导和恢复](combined/workbench-chromium.jsonl)，6 秒内未确认停止。第三次重新下载启动，复核页面和摘要，停止等待上限延至 120 秒，未重复编辑。各次沿用同一脚本和摘要校验。

[托管 Windows 任务](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52264420818/job/161625872639)在 8e9de2c 使用检出的启动脚本。[八个范围](windows.json)中的七个重建 012b97b，同屏练习为 be2e3ad。负责人 Windows 实机、手机、Safari、读屏、MQD-116 及发行批准仍待单独验收。

### 浏览器核对与限制

- 五项在 [Chromium](combined/tour-chromium.jsonl) 与 [WebKit](combined/tour-webkit.jsonl) 修改首题、保存两题、重开续答，核对两项原选择，交卷后查看狐狸的五笔辅分、两种下载图及历史。两组各比对 7 个实际脚本与样式。另有 [Chromium](combined/reports-chromium.jsonl) 和 [WebKit](combined/reports-webkit.jsonl) 各 12 份答卷，覆盖五个主题及并列、接近分。344134 的回忆与愿望核验见上文 MQD-221。
- 相同清单上的[资源与隔离](combined/gates.json)在普通和拒绝存储两种条件下分别核对 45 个资源，20 条隔离路径均不能访问。分享与撤回在 [Chromium](combined/revoke-0.jsonl) 和 [WebKit](combined/revoke-1.jsonl) 共下载 40 次，拦截 8 次失效下载。撤回和重开后的邀请图与默认图摘要一致。另有[六项本地故障恢复演练](combined/recovery.json)，以图标区分原件和对照副本，验证修复、同址重启和切回原件。
- [十二项](combined/v32-tour-chromium.jsonl)在 Chromium 核对目录、五个练习入口、改答和续答。[雨声](combined/rain-radio-listen-chromium.jsonl)另验接近分、三向并列和刷新。六项、接续任务、小店及同屏练习此次按命令检查启动、响应和停止，未另跑完整浏览器答卷。

[实屏与下载图摘要](screenshots/index.json) · [目录](screenshots/five-catalog-390.png) · [续答](screenshots/five-resume-390.png) · [完整计分](screenshots/five-report-expanded-1366.png) · [邀请](screenshots/心测-邀请卡-灵魂动物.png) · [角色](screenshots/心测-角色卡-灵魂动物.png) · [历史](screenshots/five-history-390.png) · [十二项](screenshots/v32-catalog-1366.png) · [工作台](screenshots/workbench-1366.png) · [雨声](screenshots/tied.png)
