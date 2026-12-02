# RC09 · 人生电影与写作观察

旧对照界面要求选一个人物写三句，原观察方案却以两个人物各有三句作为主要完成条件。新试验说明在两个条件中均明确先写读者，再写值班员，各用第一人称写同一声响、一个眼前细节和接下来的动作。场景、人物 ID、所见／未知信息、开头及切换行为来自原型。新说明版本为 `return-box-rc09-task-v1`。 [原型与原观察标准](../../p03-r09/discovery/README.md) · [临时试验补丁](study-task.patch)

旧 `life-movie` 第 2 题 A、C 都可描述愿意行动的人，只换该题即可将旧报告从浪漫切换为冒险。第 2 题 B 记录感受却给悬疑加 3。第 3 题 D 把未解奇案与独立电影放在同一个回答中，程序读不到具体动机。五组固定答卷与旧结果相符。决策风格和思维模式的 24 个位置在映射结果键后同权。相同权重支持范围去重，具体使用任务仍须分开判断。 [旧第 2、3 题证据](../../p03-r07/life-q2q3/README.md) · [当前兼容记录](current-contract.json)

决策前一问给待核实事项、可撤回试做和停下条件。短写作让人用同一虚构事件完成两个第一人称片段，用户在纸上或自己的文档里写。先让静态条件进入获批的真人观察，切换条件用于观察窄屏代价。已有单镜头稿也服务短写作的开头，保留为纸面备选。后续是否进入目录由真实观察和发布签收另行决定。 [决策同文控制](../../p03-r07/checklist/equivalent-control/README.md) · [单镜头纸面备选](../../p03-r07/life-q2q3/README.md)

## 启动与验收

在可信检出中使用已核对的完整提交 SHA。脚本从该提交提取现有原型和所需源码，在临时目录应用补丁，退出后清理。命令需要 Git、Bash、tar、patch 和 Node.js 22。浏览器检查使用 Playwright 1.56.1，`QA_BROWSER_DIR` 指向其安装目录。可按环境设置 `MQ_CHROMIUM_EXECUTABLE`。本轮启动器实测的具体提交、命令与退出码见收据。 [启动器收据](launcher-result.json)

```sh
trusted_commit=0cefa4b59ac6dc07076eeac41e87fca72cbf7a59
bash docs/evidence/rc09/life-writing/run.sh serve "$trusted_commit"
bash docs/evidence/rc09/life-writing/run.sh check "$trusted_commit"
```

`serve` 打印两个本机地址并留在前台，可在另一终端运行 `check`。`/static/` 同时展示两份提示。`/switch/` 初始只展示一份，关闭脚本后仍可读两份。可将 Git 检出目录作为第三个参数。需要复跑实际 WebKit 返回时设置 `MQ_WRITING_WEBKIT=1`，可按环境设置 `MQ_WEBKIT_EXECUTABLE`。

## 观察边界

原写作和新说明分别通过桌面、390×844 触屏、320×600 触屏及无脚本回退四条。320×600 版能在首屏读完整任务，静态读完第二份提示需从顶部滚动约 217px，切换后约需 80px。旧说明为 191px 和 53px。两种浏览器实际返回后重新打开文档，已选视角恢复为读者。原合成 pagehide 断言单独保留。没有真人参与，下笔时间、完成质量和实际偏好继续按原观察方案登记。 [原浏览器记录](writing-before-run.jsonl) · [新说明浏览器记录](study-compact-chromium.jsonl) · [静态 320px](screens/static-320.png) · [切换 320px](screens/switch-320.png) · [完整索引](summary.json)
