# V4.10 · 核对解释与旧稿

[独立审读](before/README.md)使用 e69ed02 的五项，两款引擎各完成 8 份。88f2ebd 中这两份题库与计分同版，历史恢复与重读在[上一阶段](../v49/README.md)单独记录。

优先解决已确认的两处行动用语矛盾，以及 243212 这类只有偏好题加分却要求回想个人经历的问题。范围限于两项报告解释。旧摘要只读取对应版本的既有小行动。工作台旧文件迁移是兼容条件，同步验证。改动权重尚无实证和内容作者确认，继续隔离。设备和发行等待相应持有人。

## MQD-205 · 交付复核

[当前启动指南](../../RC15.md) · [制品与版本](profiles.json) · [下载记录](owner-guide.json) · [上一固定版](../v48/README.md)

产品 e5d580d、脚本 6d94740。六套制品的目录与测试项数不变，五项入口、共用模块和独立测试的实际文件变化见清单。工作台另校验未填入数据的源模板、五个程序与样式的摘要，托管 Windows 已核对填入题库后的实际响应。脚本更新后、改指南前，两项指南断言均按预期失败。个人验收及发行决定未代签。

## MQD-203 · 幸福来源与团队协作

[按屏幕位置实答及逐项解释](reports/after/README.md) · [两版五项逐份复算](compare.json) · [核对脚本](compare.mjs)

e5d580d 与 88f2ebd 的干净 five 比较。幸福来源 4096 种组合含 1240 份并列。只由意愿题贡献的最高方向出现在 24 份独占和 67 份并列中。另有 1378 个最高方向的头两笔都是偏好题，仍有回忆题贡献，均未误标。团队 3125 种组合含 1020 份并列。全部 7221 份答卷的分数、排序、近分、每笔贡献、选项证据和旧版历史小行动一致。以上只表示数学组合。

首版测试在旧代码失败 9 项。修改后旧断言又指出可选回忆应包含过去两周，保留该要求。43b9b48 的行动与限制已统一，独立审读仍发现两段只引导回想过去。e5d580d 补齐四个方向的设想。只在幸福解释 v3、团队解释 v2 更新，题目和评分不变。身边是否发生过某事由读者判断。

## MQD-204 · 来源变化后的工作台恢复

[原件来源](../../../tests/ci/fixtures/workbench-53bcfe4/README.md) · [实际下载](migration/old-ui.jsonl) · [Chromium](migration/upgrade-0.json) · [WebKit](migration/upgrade-1.json) · [准入拒绝](migration/admission.jsonl)

e5d580d 的 v32 独立复建后，两个引擎各跑 12 组完整与未完成稿。取消和确认分开操作。幸福 v1、v2 与团队 v1 的来源必须逐一匹配题面和计分。取消保留原件，确认后重导、再导入，下载摘要逐项相同。迁移只更新来源报告版本、草稿修订号和必要的内容摘要。作者保存的文字和权重未用新报告替换。[准入测试](migration/admission.mjs)按对应版本生成相同字节，两个原件因来源过期拒绝，两份新稿因无准入被拒绝，未产出目录。原有三个 D 登记和内容未变，共用渲染代码的变化已在六套制品清单单列。

## 受测范围

e5d580d 原树、Node 22.24.0，172 项单测通过。构建五项和内部十二项后，分别在受测源码目录执行下列命令。OLD 为 88f2ebd 的五项路径，OUT 为隔离目录。浏览器环境见 [QA](../../QA.md)。旧稿采集用[原件脚本](migration/capture.mjs)在 53bcfe4 运行。

```sh
node --experimental-default-type=module --test tests/ci/product-{content,expansion,storage}.test.mjs tests/ci/content-{contracts,registry}.test.mjs tests/ci/workbench-*.test.mjs tests/ci/candidate-{guide,build,artifact-http}.test.mjs
node --experimental-default-type=module docs/evidence/v410/compare.mjs "$OLD" "$OUT/five"
node tests/ci/product-version-focus-browser.mjs "$OUT/five"
node tests/ci/product-version-focus-browser.mjs --guarded
for w in 0 1
do
  MQ_INTERNAL_WEBKIT=$w node tests/ci/workbench-source-browser.mjs "$OUT/v32"
done
```

准入和工作台实际响应的脚本位于后续证据检出，令 E 为该检出的 docs/evidence/v410 绝对路径，在 e5d580d 根目录运行 `node "$E/migration/admission.mjs" "$OUT"` 与 `node "$E/combined/served.mjs" "$OUT/v32"`。对比[实际响应摘要](combined/served.json)。

## 实际下载与复建

产品 `e5d580d3c296a6d2968cac67678e548d2b79450e`，脚本 `6d94740494fab310017cc71cecf8665bae001116`，指南 `3476b6dff7839e6bcff9c27d8c395bb07cdbe579`。默认 five，46 文件含清单。五项免费、免登录、完整报告。另七个入口的用途见 [RC15](../../RC15.md)。同屏练习另取 be2e3ad。

- [桌面首页](screenshots/five-catalog-1366.png) · [平板](screenshots/five-catalog-768.png) · [窄屏](screenshots/five-catalog-390.png) · [介绍](screenshots/five-intro-390.png) · [答题](screenshots/five-answer-390.png) · [续答](screenshots/five-resume-390.png) · [狐狸](screenshots/five-report-390.png) · [完整计分](screenshots/five-report-expanded-1366.png) · [历史](screenshots/five-history-390.png) · [默认邀请](screenshots/心测-邀请卡-灵魂动物.png) · [主动加入](screenshots/心测-角色卡-灵魂动物.png)。[原图摘要](screenshots/index.json)。
- Linux PowerShell 7.4.19 按指南对八种 scope 分别在含中文和空格的新目录下载，验脚本、源码与制品、请求入口，发送 Ctrl+C 后进程退出且端口关闭，[八份回执](owner-guide.json)。[托管 Windows](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51896770642) 用检出的脚本执行。两者均不代签 MQD-116。
- 使用实际下载启动的服务。[Chromium](combined/tour-chromium.jsonl) 和 [WebKit](combined/tour-webkit.jsonl) 分别实测选择后修改、两题续答、狐狸五笔辅分、两种图片下载及历史，按响应字节核对样式与脚本。各有 12 份固定答卷，[Chromium](combined/reports-chromium.jsonl)、[WebKit](combined/reports-webkit.jsonl)。[十二项](screenshots/v32-catalog-1366.png)的[回执](combined/v32-tour-chromium.jsonl)、[工作台](screenshots/workbench-1366.png)的[编辑与恢复](combined/workbench-chromium.jsonl)、[独立雨声三向并列](screenshots/tied.png)的[答题实测](combined/rain-radio-listen-chromium.jsonl)单独保留。
- 在固定产品检出运行 `node tests/ci/candidate-deployment-rehearsal.mjs "$OUT"`。使用新目录进行[六项隔离演练](combined/recovery.json)，包含拒绝残缺制品、入口恢复、同源重启和图标对照 A→B→A，虚构摘要保留。未操作生产环境。
- 复验入口时设置 QA_BROWSER_DIR。在下载的 source 中运行 `node "$E/v46/tour.mjs" "$url" "$preview" "$out" chromium "$E/v410/profiles.json"`。E 指指南检出的 docs/evidence 绝对路径，preview 是本次启动生成的 preview 目录，url 取本次终端输出，out 用新目录。五项还可将引擎换成 webkit。固定答卷用 `node "$E/v44/reports.mjs" "$preview/artifact" "$out" "$url"`，WebKit 设置 MQ_INTERNAL_WEBKIT=1。停止后需自行清理。移出所需文件，确认路径仅属于本次启动，再按 RC15 处理。

- 干净源码运行 [五项工程核验](../v46/gates/check.mjs)，[回执](combined/gates.json)显示正常和拒绝存储两组各核对 45 份有效资源。用 [分享复核驱动](../v44/sharing/product-share-revocation-browser.mjs) 在 [Chromium](combined/revoke-0.jsonl)、[WebKit](combined/revoke-1.jsonl) 各落盘 20 份 PNG，预览和文件字节匹配，各 4 次撤回后阻止延迟下载。命令均传本次 five 目录，分享脚本第二参数为外部新目录。未取得真机和发行签收。

[离线实屏册核验](combined/gallery.json)包含 34 张本版实屏和两张标明历史版本的对照，双引擎断网检查 8 组，未发现外部请求。

[托管回执](hosted.json)记录 [Linux 六组](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/51896538546) 在产品 e5d580d 通过，Windows 一组在指南 3476b6d 通过。独立从仅 main 的克隆获取研发历史并检出，指南两项通过，按固定源重建的 five 清单摘要与上方一致。main 尚无本轮交接，开发恢复请读取研发分支。

[从只有 main 的远端克隆恢复](remote-recovery.json)。独立复验本版 five 与 workbench，回退按 [4045238 的旧指南](https://github.com/QingShanLianJiuYu/MindQuiz/blob/4045238/docs/RC15.md)重新下载旧脚本和旧产品。本版与旧版的 five 各核对 45 个响应文件。停止后三个下载目录仍在，按对应指南确认再手动清理。
