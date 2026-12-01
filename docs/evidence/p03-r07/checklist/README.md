# P03-R07 · 决策前一问

功能冻结提交为 `55625169d5ee5f495881560b7eb6c5ef2986f016`。候选默认关闭，只在环回开发服务启用。正式产品范围和真实参与者价值仍待评审。

```sh
node scripts/serve-product-candidate.mjs 5513 --decision-checklist
# http://127.0.0.1:5513/candidate/research/decision-checklist/
node --experimental-default-type=module tests/ci/product-decision-checklist-browser.mjs
```

## 可验证的选择与结果

同一个虚构借阅桌场景保留四问的静态清单，可直接展开。互动只在用户选定一个条件后生成该条件的一次核对和停止规则。四个分支分别处理时间、人手与物品、他人使用和恢复原状。清除回到初始选择，刷新或退出离开本次状态。 [内容、四分支及版本](content.md)

| 检验 | 结果 |
| --- | --- |
| 1440×900 键盘，768×1024、390×844、320×780、320×600 触控 | 四项实际分支均经过点选，五个案例均回到干净状态。核心流程无数据 API 请求或本地存储写入。 |
| 320×600 独立加载和短屏故障 | 人为令控制器一次返回 503，原恢复区获得焦点，触控重试取得 200 并恢复正常分支。 |
| 运行开关与既有资源 | 实际检查 64 组开关，每组 6 个普通 URL 字节一致。运行 16 组 CLI 参数，包含全开顺序组合和重复开关校验。仅启用清单时，其余五个独立入口均继续关闭。 |
| 旧测试兼容 | 30 个存量 ID 路由 HTML 与原功能逐字节一致。按 3 组固定答卷复算覆盖旧 30 项，共 90 对结果一致。旧题、计分、历史和收费规则文件无差异。 |

定向实跑使用 Chromium 156。触控通过视口模拟，键盘由浏览器执行。 [短屏和恢复](browser-active.jsonl) · [独立开关](decision-only-active.jsonl) · [路由矩阵](route-matrix.jsonl) · [旧路由](legacy-html-active.jsonl) · [旧计分](legacy-engine-active.jsonl)

[桌面互动输出](desktop-checklist.png) · [窄短屏互动输出](short-checklist.png) · [窄短屏静态清单](short-static.png) · [冻结浏览器原始记录](decision-browser.jsonl)

2026-12-02 上海时间 01:49:19，18 个冻结进程全部退出 0。独立操作了全部 30 条旧访客路径，并核对该次运行的 54 个关键文件与冻结快照逐字节一致。 [全量](final-regression.json) · [退出码](final-exits.jsonl) · [校验记录](verified-manifest.json) · [独立旧路径](legacy-browser-active.log)

## 产品判断

现有结果只证明两种形式能完成各自任务。静态清单呈现四个简短问题，互动另外提供理由、动作和停止条件，验证真实互动贡献时应另设文本等价对照，避免把内容增加误判成交互收益。先在虚构情境观察能否独立说出待核对条件、采取动作并识别停止点，再比较选错、退出和节省时间的情况。无法证明额外价值时优先保留静态清单。两个旧测试继续按既有 ID、历史和权益规则工作。 [旧题重复审计](../decision-audit/README.md) · [内容评审](content.md)

后续隔离对照使用同一原始内容的 26 个字段，把首个交互以外的内容差异移除。桌面键盘、短屏触控和无脚本降级均已真实通过，可以在获准参与者比较时使用。 [同文对照及复现](equivalent-control/README.md)
