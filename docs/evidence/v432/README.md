# MQD-251 · 从愿望转到回忆时，正文能看出依据吗

前两轮已区分愿望、回忆辅分、探索与自主。这次查的是连接、推进和安静三个方向。按原始选项次序，121323 和 121221 都是推进、探索各 12 分。推进的前两条可见主分来自相同的愿望题，后者却提示回看一个近期片段。要看见第 6 题「一件事情有了进展」，得先找到并展开加分明细。

优先复核这个可直接验证的解释问题。托管检出曾被取消，但单独重试成功，尚无证据能确定原因。报告可以在不改变题库、排序和权重的情况下直接改善。本阶段隔离开发，不混入 MQD-249 的固定体验。

## 修改前

在 7f9d26f 五项入口上，375 × 812，Chromium 141 键盘实答。对照[只有回忆辅分的 121323](before/121323.png) 和[有回忆主分的 121221](before/121221.png)。两份答卷中推进、探索同为 12 分。推进方向都展示第 2、3 题，均是偏好。后一份要展开明细，才能看到第 6 题是主分。同样检查了[安静 112213](before/112213.png)、[连接 134232](before/134232.png)与其同分对照。[六份完整记录](before/events.jsonl)包含展开后的计分。未保存历史或续答。

[独立矩阵](check.mjs)按题目选项顺序核对全部 [4096 种理论组合](before/choices.jsonl)，其中 2856 种单项、1240 种并列，共 5336 个最高方向。624 份中有一个回看方向的正文缺少对应回忆主分。推进 210、安静 208、连接 206，含并列 44。只涉及第 5 题和只涉及第 6 题各 267，另有 90 份同时涉及两题。均为理论组合，不能推断真实用户比例。

```sh
node docs/evidence/v432/check.mjs "$FIVE"
node docs/evidence/v432/cues.mjs "$FIVE" "$NEW" before
```

## 修改后

回看提示只补一条缺少的回忆主分，已在前两条里的不重复。若第 5、6 题都能佐证，按题序展示第 5 题。探索方向原有的选择提示不变。修改只涉及幸福来源第五版的显示，不改答卷、题库、报告对象或存储格式。

- [推进 121221](after/121221.png)、[安静 112213](after/112213.png)、[连接 134232](after/134232.png) 可直接看见题号、主分和所选原文。[原型](independent/first-layout.png)中分值被单独挤到下一行，改成题号和分值在同一行，选项另起一行。[大字推进](large/121221-cue.png)、[安静](large/112213-cue.png)、[连接](large/134232-cue.png) 均已检查。
- [Chromium 141 五项](after/events.jsonl) 375 × 812 和 [WebKit 26 十二项](large/events.jsonl) 320 × 640、根字号 200%，各完成六份，详情可用回车展开和收起。窄屏题号与分值在同一行，选择不截断。两组无脚本异常、未写存储。
- [另两次键盘实答](after/edges.jsonl)核对并列报告的复制按钮，模拟剪贴板仅收到行动正文。两个真实下载均与各自画布逐字节相同，也与对方相同，文件名 mindquiz-happiness-source.png。返回后主动保存第二份，重新加载本机历史，两个并列方向与通用建议仍可读，摘要没有新增选项，打开两条建议均未改写摘要。
- [独立对照](independent/comparison.jsonl)的 4096 种理论答卷中，624 份正文各补一条，357 次第 5 题、267 次第 6 题。去掉新增引用后全部页面一致，其余 3472 份原样。报告对象不变。另以 15 份答卷分别渲染第一至四版，共 60 次旧版输出未变。
- 初次新增断言在原实现的 121221 上失败。工作台独立测试只提取部分函数，直接套用会在[全部 23 个用例](independent/initial.jsonl)引用未定义函数。投影时严格去掉这一个调用，标记漂移则构建失败。[复核](independent/projected.jsonl)三份独立测试共 23 例与旧版相同。另行构建、校验并逐文件比较三套独立制品，均与 7f9d26f 相同。四套 Node 测试合计 44 通过。

在源码根目录，用 7f9d26f 检出目录作为 OLD，新构建目录作为 FIVE 和 V32，NEW 与 LARGE 使用未创建的新路径。

```sh
node --test --test-concurrency=1 tests/ci/{product-content,workbench-runtime,workbench-build,workbench-isolation}.test.mjs
node docs/evidence/v432/independent/lookback.mjs "$OLD" .
node docs/evidence/v432/independent/projected-check.mjs "$OLD" .
node docs/evidence/v432/cues.mjs "$FIVE" "$NEW" after
node docs/evidence/v432/cues.mjs "$V32" "$LARGE" after webkit
node docs/evidence/v432/edges.mjs "$FIVE"
```

## 托管确认

[e418e06 的六项工作](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52319107354/job/161808976747)均已通过。五项 351d85d8、十二项 87c842c5，两者都与本地实测清单一致。[视图与旧稿](views.json)、[进度并发](hosted.json)、[查找](lookup.json)、[角色预览](preview.json)、[工作台](progress.json)及[历史收起](disclosure.json)由该次托管日志分别核对。该次只覆盖已加入的长按回车断言，松开空格和鼠标的跨页问题另查 MQD-253。
