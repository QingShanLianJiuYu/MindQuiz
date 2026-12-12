# MQD-155 · 旧页会改掉另一页的进度吗

一个标签页停留在「开始答题」，另一页勾选保留进度、答完六题，再退回第四题。回到旧页点击开始，旧版会删除另一页的记录。[原始截图与逐步记录](../before/)保留了这条路径。修补后应显示「已答 6 / 10 题 · 回到第 4 题」，点击继续回到已选 A 的第四题。已答数、当前位置和保存期限分别核验。

## 先后交错的操作

[旧版脚本与四份日志](sequential/)对应 `fa321db633f268429f3724c748eed70d2c4785c0`。A 五项和 C v32 分别用 Chromium 141 与 WebKit 26 跑八个场景。每个进程均退出 1，七项失败，一项正常。另存的[首次键盘复现](sequential/first/)也退出 1，后续将旧页开始改用点击，补查冲突后的进度和提示。

|操作|旧版实测|修补后要求|
|---|---|---|
|旧介绍页点击开始|删除另一页的草稿|重新读取记录，展示已答数和继续位置|
|提交本页答卷，共两项，分别关闭及开启保存|两种状态都会改变另一页记录|仍可读本次报告，保留另一页更新|
|本页改选、后退、前进、取消保存，共四项|四条路径都改变另一页记录|保留本页答题状态，明确提示停止保存，保住另一页原始记录|
|用户明确清除刚查看的进度并重开|当前测试归零，另一测试不变|维持这一行为，另测点击前进度已被更新的情况|

在 `c1fabe2ef4ede1503b24e5f957c0fbbfc37de7cb` 中，每份答卷保留上一次读到或写入的原始字符串。写入、取消和完结前对照同一测试的当前记录。重开按钮也绑定当时看到的版本。发生变化时停止覆盖，仍允许在本页完成答题。[回归脚本](../../../../../tests/ci/product-draft-conflicts-browser.mjs)增加了旧重开按钮不能清掉新记录的第九项。该版与后续 `2d19c625dc8b3ceffcdc3f3860656efd613da653` 的 A、C 双引擎各九项均通过，四个进程分别退出 0。发布浏览器检查也退出 0。原始旧版脚本按同步写入设计，修补后的回归脚本会先等实际保存状态更新。

## 两页几乎同时首次开启保存

两页作答不同选项，再用同一截止时间触发页面现有保存控件。约 220 毫秒后在第三页实际继续，将恢复来源与两页各自声称的保存结果比对。下表为**两页同时声称已保存的组数 / 总组数**。日志中的 0 或 1 分别标记 Chromium 或 WebKit。所有观测脚本退出码均为 0，它只证明每组都取得了可核验的第三页恢复结果。是否误报由逐组的 `claimedBoth`、`settledBoth`、`checkedBoth` 及恢复来源判断。

|A 版本或中间制品清单摘要前缀|Chromium|WebKit|观察|
|---|---|---|---|
|[fa321db](simultaneous/fa321db/)|8 / 8|8 / 8|两页均称成功，实际只能继续一份|
|[drafts · 20c916e6](iterations/drafts/)|0 / 8|2 / 8|排队等独占锁，第 1、3 组仍误报|
|[draft2 · 9fa24dbd](iterations/draft2/)|0 / 12|1 / 12|在写入前后让出执行时间并复读，第 6 组仍误报|
|[draft3 · 70524dc9](iterations/draft3/)|0 / 12|0 / 12|锁被占用时立即停止写入，写后短暂持锁并复核|
|[draft4 · 6847b1e0](iterations/draft4/)|0 / 12|0 / 12|同一答卷在一次写入期间更新到最新快照|
|[c1fabe2](simultaneous/c1fabe2/)|0 / 8|0 / 8|逐组只有实际恢复来源保留勾选和已保存提示|
|[2d19c62](simultaneous/2d19c62/)|0 / 8|0 / 8|逐组只有实际恢复来源保留勾选和已保存提示|

中间制品通过日志首行的清单 SHA-256 标识，没有独立提交。正式提交保留按测试名申请 Web Locks 独占锁、仅在可用时取锁、成功写入后等待 16 毫秒再复核的方案。冲突时当前页停止保存。缺少 Web Locks 的浏览器只比较原记录，无法保证跨页串行。试验使用 Linux 模拟环境和程序触发的 DOM 点击，调用区间可能错开。以上样本不提供任意调度下的原子性保证或真实用户发生率。详见[采样方法与边界](simultaneous/README.md)。

## 中间失败与修补

以下为原日志行摘录，各自配套的 .exit 均为 1。

|原始路径与行号|失败点|改动|
|---|---|---|
|[drafts/a-0.log](iterations/drafts/a-0.log) 第 2–28、42、56、70、84 行|介绍页通过，但检查写入结果时读到 null 或尚未完成的状态|等另一页真的改写记录或显示已保存，再检查原始字符串与提示|
|[stale/draft3/chromium.err](iterations/stale/draft3/chromium.err) 第 6–17 行|界面退至第四题时存储仍为第五题|连续后退后等 `.mq-draft:not([aria-busy="true"])`，仍须逐项核对题号、六个答案和到期时间|
|[draft3/release.log](iterations/draft3/release.log) 第 12–29 行|取消勾选后立即查存储，仍见沟通风格草稿|等待「已清除本机草稿」，再核对存储为空|
|[draft4/release.log](iterations/draft4/release.log) 第 13–26 行|退出弹窗还在「正在保存」状态，未出现最终提示|写入中暂时禁用确认退出，完成后更新状态并重新启用。回归检查等按钮可用再验提示和焦点|

## 跨版本恢复与到期

[独立脚本与双引擎原始记录](draft-rc/README.md)复用 MQD-154 的验证方法以覆盖本次存储变更。同源 A 在 `beeb059dc7858e6e59323870e0602913703f7e42` 和 `2d19c625d` 间双向切换，灵魂动物的题目和计分版本不变。旧到新从第四题、已答六题继续，完成后是狐狸 v2。新到旧从第八题、已答七题继续，完成后是海豚 v1。点击继续前后记录逐字节相同，完成后两个存储区为空。两引擎首跑均退出 0。模拟时钟另测两方向，最后保存满 24 小时前 1 毫秒仍能继续，到期时再次读入出现提示并清除。未实等 24 小时，也未验证后台定时清理。

## 复跑

以下使用原 Linux 构建目录布局。每个版本用相应检出的 source 及其生成的 a、c，测试只连接本机服务，数据均为自动化合成答卷。请在空的临时目录运行，先把本目录的绝对路径赋给 `EVIDENCE`。原目录的相对路径保留在各子目录 README 中。仓库不附构建制品、依赖或本地环境文件。

```bash
source /workspace/work/qa-tools/env
base=/workspace/work/v34
old="$base/fa321db63"
for profile in a c; do
  for webkit in 0 1; do
    MQ_INTERNAL_WEBKIT=$webkit node "$EVIDENCE/sequential/product-draft-conflicts-browser.mjs" "$old/$profile" "$old/source"
  done
done

for build in fa321db63 c1fabe2ef 2d19c625d; do
  for webkit in 0 1; do
    MQ_INTERNAL_WEBKIT=$webkit node "$EVIDENCE/simultaneous/simultaneous.mjs" "$base/$build/a" "$base/$build/source" 8
  done
done

for build in c1fabe2ef 2d19c625d; do
  for profile in a c; do
    for webkit in 0 1; do
      MQ_INTERNAL_WEBKIT=$webkit node "$base/$build/source/tests/ci/product-draft-conflicts-browser.mjs" "$base/$build/$profile"
    done
  done
  node "$base/$build/source/tests/ci/product-release-browser.mjs" "$base/$build/a"
done

for engine in chromium webkit; do
  node "$EVIDENCE/draft-rc/draft.mjs" /workspace/work/studio/beeb059dc "$base/2d19c625d" "$engine"
done
```

中间构建当次在对应工作树根目录运行以下命令。变量 `d` 指向当时的构建目录，`webkit` 取 0 和 1，`rounds` 在 drafts 为 8，后三版为 12。stale 的报错来自原版脚本。该段仅记录历史调用，需要当时对应的源码与制品。

```bash
MQ_INTERNAL_WEBKIT=$webkit node ../work/v34/simultaneous/simultaneous.mjs "$d/a" "$PWD" "$rounds"
MQ_INTERNAL_WEBKIT=0 node tests/ci/product-draft-conflicts-browser.mjs "$d/a"
(cd ../work/v34/stale && bash run.sh ../draft3 draft3 --require-progress)
node tests/ci/product-release-browser.mjs "$d/a"
```
