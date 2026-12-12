# 反向连触与本机进度实验

使用 Playwright 触摸模拟在 Linux 的 Chromium 141 和 WebKit 26 各自独立的浏览器上下文中运行。尺寸为 320×568、375×667、390×844。没有操作实体设备、主仓库或线上环境。

灵魂动物依次点选 CDBADBBCAC，小店依次点选 ACBDADC。另分别全选 A 做对照。先选到最后一题，保持未提交。每题返回时先确认按钮中心可命中，再用真实浏览器触摸事件在同一个坐标连续点两次，中间读取题号和选项。两次连触之间间隔至少 390 毫秒。如果退了两题，单击下一题回到预期位置。最后只用 Enter 激活下一题，核对全部已选答案，没有补选或重答。两组各 180 次连触，双击完成窗口在修复版中最长 166 毫秒。样本计数用于复验，不能解释为用户发生率。

|版本|连触组数|意外改答|连续退两题|意外开启保留进度|全卷回读中变化的答案|
|---|---:|---:|---:|---:|---:|
|805130e|180|17|46|2|17|
|修复版|180|0|0|0|0|

## 复现与保存

- 375×667 灵魂动物只需选 AAA。第 3 题返回键中心 Chromium (55,438.89) 或 WebKit (55,437) 连触两次，第 2 题 A 被改为 D。
- 375×667 WebKit 灵魂动物填完 CDBADBBCAC 保持未提交。第 10 题 (55,437) 连触会退到 8。
- 320×568 Chromium 灵魂动物填完 CDBADBBCAC 保持未提交，第 10 题 (55,484.80) 连触，原未开启进度时会开启并写入全部 10 题，刷新后可续答第 9 题。原已开启时同样动作会删除本机草稿，刷新后没有续答按钮。
- 修复后对每个独立用例重测。两个引擎的独立存储报告在 storage/，检测前后和刷新后的本地存储。未开启时记录始终为空。开启时全部 10 个选项 ID 与固定向量一致，刷新后从第 9 题续答且答案为 A。计数表仅含完整反向旅程，以上独立用例不计入表内。

## 文件

- first.mjs 与 first-* 是首跑。Chromium 在全部九次回退后的单独正向回读阶段遇到题号 2 与期望 3 不同而退出 1，WebKit 退出 0。后续仅将回读改用键盘。保留原错误文件内的初始脚本路径 reverse.mjs。
- measured-*、all-a-* 是原版完整触摸记录。fixed-*、fixed-a-* 是修复版完整记录。后缀 0 为 Chromium，1 为 WebKit。退出 0 表明跑完，风险计数看 summary.json。evaluate.py 对修复版零变化做断言。
- minimal/ 首次重载后立即检查续答，页面尚未挂载。以等待 .mq-intro-main 完成后的 verified/ 和 repaired/ 为准，含操作前后截图及实测 JSON。storage/ 额外逐项断言。所有读写均在独立本地会话中。
- 重建修复版时 recovered-* 是拒绝小店软链接路径的日志，repaired-*.err 是原版源码比对新制品时查出的差异。两次均在启动前拦截。fixed/ 使用 805130e 源副本换上修复后的 js/quizModal.js、css/product-candidate.css，在本目录复制 ../recovery/{a,shop} 通过清单校验后重试。两份产物的清单 SHA-256 详见 summary.json。
- 原件路径 ../../805130e3e，修复版路径 fixed。可在本目录执行下述命令。新前缀可保留原始记录。

```bash
source /workspace/work/qa-tools/env
python3 evaluate.py
bash run.sh fixed repeat
bash all-a.sh fixed repeat-a
mkdir repeat-storage
for engine in 0 1
do
  MQ_INTERNAL_WEBKIT=$engine node storage.mjs fixed repeat-storage >repeat-storage/$engine.jsonl 2>repeat-storage/$engine.err
  echo $? >repeat-storage/$engine.exit
done
python3 summary.py repeat
```
