# V3.4 · 从第一题到分享

本页保留历史检查点。[当前验收与待处理项](final/README.md)。

[本机体验步骤](../../RC15.md) · [改动、任务与提交](../../V3.4.review.json) · [清单](profiles.json) · [执行命令与退出码](integration/results.json) · [GitHub Actions](integration/hosted.json)

<img src="screen/390-1-home.png" alt="首页的故事入口" width="215"> <img src="screen/390-5-fox.png" alt="狐狸报告中的五次辅分" width="215"> <img src="screen/390-8-role.png" alt="主动选择角色后的预览" width="215"> <img src="screen/D-report.png" alt="独立故事正式投影的内部结果" width="215">

研发线 `codex/mindquiz-development` 从 `66b44b4effbc7648dfdba96e96d67641d7657328` 开工。产品验收 `7a73c0435a38b11b6406dd7f3d819c1f4c286366`，固定版本启动脚本 `b5ccd8052bc53d49a1f3da362a820adbd67bd22e`。前三图来自该产品源，末图来自相同的独立小店清单 `e7ebf725`。工作台、两份 D 及三个目录保持分离。历史的 V3.3 台账和回退依据继续保留。本轮无正式发布或真实用户数据。

## 证据和边界

- **MQD-136、143**　[并发首测](summary/initial.md)在 A、C 两页同时写入，两个页面都声称成功，只剩一条。独立复核又发现初读失败、另一页删除、替换以及已打开的历史摘要失效。[失败记录](before/)中 transient 对应早期组合样本，storage-event 对应 `701c70c`，reader-red 对应 `071dea0`，各双引擎退出 1。改为初读失败时拒绝覆盖，同源锁内复读，失效时同步列表、状态、历史详情及键盘焦点。当前答卷仍可继续阅读和预览。最终两引擎、两种范围各六项，[实测样例](integration/chromium-product-summary-conflicts-browser-c.log)。锁仅协调使用同一机制的页面，旧页、无 Web Locks 和跨设备没有同等保证。
- **MQD-137、138**　报告 v2 解释实际题目、选项和分值。狐狸合计 7 分可全部来自五次辅分。入口移动到首屏，320×568 实测点按区高 44 像素。分享默认邀请，主动加入角色后才显示角色。不外发答卷。A、C 两引擎各两种尺寸，每程三份向量，见 [WebKit](integration/webkit-product-role-journey-browser-a.log)。[实际同源切换](compat/)用 `beeb059` 及本次 A 双向加载，旧摘要可识别，拒绝静默重算和自动覆盖。
- **MQD-140、144**　旧角色完整稿在新版普通导入时被拒，见 [原导入记录](before/committed-v2.log)。显式迁移仅接受已知来源，取消保留原稿，确认另存。`26763b0` 下已核对 v3 仍会漏掉未导出的 v2，两引擎 migration 均退出 1。改为逐份追踪，可单独导出旧快照，切换或离开时提醒。复测 [迁移与拒绝](integration/chromium-workbench-source-browser-c.log)、[关闭提示](integration/webkit-native.log)。确认文件由编辑者操作，无法验证磁盘日后是否保留该文件。
- **MQD-141**　[从空白创建小店](night-shop/README.md)，两引擎工作台各导出一份相同的 9,009 字节原件。独立按文字映射逐一比较 16,384 份合成答卷的四项分数、全部最高分和选择依据，无差异。四种单独结局各 3,046 次，双并列 1,680 次，三并列 2,520 次。[独立审读](night-shop/internal-review.md)另列既有主题图适配、并列显示顺序和待真人确认处。没有由组合数推算用户偏好。继续仅供 D 单项内部体验。
- **MQD-142**　[旧断言](registry/initial.log)把新构建当成已有历史收据的版本。Linux [48997741719](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/48997741719) 和 [48998331889](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/48998331889) 均失败。固定历史清单测试匹配、篡改与失配，另验新版不继承凭据。见 [带 V3.1 制品的回归](integration/registry.log)。
- **MQD-139、145**　旧脚本 `cb88f8d` 固定到 `701c70c`。当前脚本固定到 `7a73c04`，GitHub API 回读与本机脚本 SHA-256 均为 `16da3066bbd13a005b62dd30ff383993b85429d0d7424de6d74489d29fae7384`。[Windows](owner/windows.json) 中前五行是当前检出打包，后六行才是从固定源复建。目录包、单项和工作台各自检查环回、外部 Host、写请求和越界路径。[Linux PowerShell 7.4.19](owner/local.json) 六个入口与托管摘要一致。以 `pwsh -File tests/ci/rebuild-candidate.ps1 -Scope night-shop` 及 `python3 docs/evidence/v34/owner/ctrl-c.py night-shop` 等六组执行，逐一实测 Ctrl+C 退出、端口关闭。负责人设备、实际接收与读屏仍待独立验收。
- **MQD-146 尚在处理**　独立[短屏实测](short/findings.md)共六程 51 题，另有七题不滚动对照。375×667 时[小店第七题](short/q7-initial.png)可直接点结果，却没见第四项。目录中的角色测试前两题也会部分遮挡。使用本版短屏时先上滑看完全部选项。

## 如何复验

在独立工作树检出上述产品提交，使用 Node 22、锁定的构建依赖和 Playwright 1.56.1。按 [50 项进程记录](integration/results.json)先安装、再构建和校验，制品在仓库外。`previous-d` 对照另一次 `701c70c` 的 resume-task 构建。运行带工作台导出的 Chromium 进程后再运行 `candidate-from-ui`。本地 Node 22.23.5，Chromium 141、WebKit 26。环境显式跳过主机依赖探测，浏览器均实际启动，日志保留提示。核心 234 项和带制品登记 25 项有重叠，分列计数。50 个进程全部退出 0。双引擎运行与 Windows 托管机均不能代替真实 Safari 和用户试用。

[产品 Linux 六项](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/48999405059)、[产品 Windows](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/48999408996)、[六入口 Windows](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/48999739353)通过。产品提交中旧脚本仍固定早期版本，因此六入口须核对单独的脚本提交。后续文档提交不继承为同一源码实跑。
