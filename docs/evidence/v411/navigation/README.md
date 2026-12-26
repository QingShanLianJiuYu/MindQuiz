# 目录进入后怎样返回

内部实包 `five`，干净源码 `e5d580d3c296a6d2968cac67678e548d2b79450e`，`artifact-manifest.json` SHA-256 为 `678b16a8c05f96d9f0ab2146e4115a8cf661d52c37a043d685e9da061f06d035`。Linux 无头 Chromium 141.0.7390.37 与 WebKit 26.0，320×568 CSS 像素，中文界面，键盘答题。每条路径用独立空上下文和虚构答案，隔离外部请求。

## 可单独处理的缺口

[介绍](before/webkit-intro.png)说明主动保存，未说明浏览器后退的后果。五项的第 2 题和各路径末题都写「选中一项后继续。你可以返回修改。」并用这句话描述选项组。[第 2 题](before/chromium-q2-hint.png)同屏有「上一题」，未说明原生后退会退出。[第 10 题滚到底部](before/chromium-native-before.png)未勾选仍直接写「下次可从测试介绍继续。」无草稿时[退出弹窗](before/webkit-app-prompt.png)虽明确警告丢失，后面又说「已有进度可在测试介绍页查看」。

建议前置说明浏览器后退会离开答题、未保存的选择会丢失，指定用「上一题」修改，续答提示明确以主动成功保存为前提。不要自动写入、额外压入历史或劫持后退。此处记录实际后果与文案差距，无法据此推断有多少人误解。

## 实际操作与核对

| 题库与输入 | 同一答卷的操作 | 所见结果 |
| --- | --- | --- |
| 灵魂动物 3421422313 | 第 10 题选完未提交。「上一题」再「下一题」，浏览器后退再前进 | 前两步仍为 10 题已答，第 9、10 题选中不变。原生后退无确认，[回目录焦点在原卡](before/chromium-native-back.png)，前进显示「开始答题」，[新答卷为 0 题已答](before/chromium-fresh-after-forward.png)。 |
| 团队协作 1425 | 第 4 题应用内退出，默认焦点按回车取消，再次退出用 Tab 和回车确认 | 确认前提示未保存会丢失，取消后仍 4 题已答。确认后回目录，前进再开始为 0 题已答。 |
| 幸福来源 21432 | 第 5 题勾选保存，[收到保存回执](before/chromium-saved-before.png)，浏览器后退再前进 | 同一草稿原文未变，继续回第 5 题，已答 5 题，第 5、4 题选中不变。 |
| 沟通风格 121 | 已保存，应用退出确认打开时直接浏览器后退 | 旧确认框移除，焦点回原卡，前进无残留，继续回第 3 题，已答 3 题。 |
| 社交恢复 111111 | 未保存离开文档，关闭后同一浏览器上下文新建页从目录重进 | 未收到浏览器确认，重开只有「开始答题」，答卷从 0 题开始。两引擎的离开方式有差异，见下。 |

每次返回目录都检查原卡获焦且在视口、旧弹窗清空、页面解除滚动锁和真实 `popstate`。从介绍到末次选择不增加历史条目。未勾选时两类 Web Storage 为空，主动勾选后实际读取草稿内的选项标识，返回和前进均检查原文不变。

Chromium 关页用 `page.close({runBeforeUnload:true})` 并等待关闭事件。WebKit 同样命令在[首轮](before/webkit-direct-partial.jsonl)等待关闭达 18 秒超时。[空白页对照](before/webkit-control.jsonl)中与实测相同的独立上下文（context.newPage）两次都未观察到关闭，单页托管上下文（browser.newPage，即主脚本日志中 control 行）则收到关闭。差异与创建方式有关。保留[实测脚本原版](initial.mjs)。该引擎另用正常导航到 `about:blank` 触发离开后关闭，单列为离开文档对照，不作为 WebKit 原生关页、真机手势、系统杀进程、历史标签页恢复或 Safari 证据。

现有 `tests/ci/product-release-browser.mjs` 的 `checkUnfinishedNavigation` 和 `checkExitPromptHistory` 已明确规定未主动保存重新开始、主动保存可恢复和后退移除旧确认。MQ-061 对应退出框残留。MQD-119 的连续导航刷新组合及环境问题见 `docs/evidence/v33/navigation/README.md`，本组没有重验刷新崩溃，也不改变任何既有断言或外部验收状态。

## 复跑

先将 E 设为包含此脚本的研发检出 docs/evidence 绝对路径。使用受测版本根目录、匹配的已构建 five、Node 22 和已安装项目 Playwright 的 `QA_BROWSER_DIR`，沿用本机浏览器路径配置。单线程执行下列命令，输出到新目录。最后一个参数 `before` 对旧指引作基线断言，`after` 保留同一功能检查、检查新文案和助读说明，另查实屏可见区。

```sh
set -e
d="$E/v411/navigation"
out=$(mktemp -d)
node "$d/control.mjs" > "$out/webkit-control.jsonl"
for engine in chromium webkit; do
  node "$d/route.mjs" ../dist/five "$out" "$engine" before > "$out/$engine.jsonl"
done
```

[复跑脚本](route.mjs) · [Chromium 日志](before/chromium.jsonl) · [WebKit 日志](before/webkit.jsonl)

## 复验 179dba232ab28bda72f3d06ec329593f5ac91762

旧版用 after 断言时，介绍只说本机主动保存，未提后退与刷新，退出 1。4da6ff3 通过默认构建，v32 生成器仍匹配旧介绍，构建退出 1。修正匹配文字，保留关系练习的独立说明、禁写策略和唯一匹配检查。five、v32、雨声单项重新构建通过。默认清单摘要为 `88a11697a3aab30b6769e995bb3d9e685ab588cb44fc400c5213b8f6475787e5`。

复跑上方相同命令，末尾参数换成 after。两引擎五条路径均保留选择、丢失选择或恢复原文，结果与上表逐一相同。[Chromium](after/chromium.jsonl) · [WebKit](after/webkit.jsonl)。[介绍](after/webkit-intro.png)明确未保存风险，[第二题](after/chromium-q2-hint.png)区分两种返回，[保存提示](after/webkit-saved-before.png)注明成功后才可恢复，[本页退出](after/chromium-app-prompt.png)改为条件说明。首题不指向不存在的上一题。

[正式制品浏览器检查](after/release.json)列出 32 条通过的检查名，已省略临时服务地址等运行细节。[两引擎与两套制品的触摸验证](after/touch.jsonl)共 28 条。均使用本地虚构数据，未做设备签收。横屏大字下的确认提示另作风险复核。
