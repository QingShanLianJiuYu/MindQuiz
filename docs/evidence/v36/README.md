# 下次打开，还能找到狐狸的办法

[在 Windows 上体验](../../RC15.md) · [看看画面](../../../README.md) · [复现](../../HANDOFF.md) · [下一项](../../TASK_QUEUE.json)

用同一浏览器和原地址打开保存过的狐狸，展开「小行动 · 狐狸」。如果上一次的建议是去找另一个人确认，现在可以直接读到那句话。这里读的是题库原文。没有重算当时的得分，也不包含当时的选择。内部体验使用虚构答卷。

<img src="tour/chromium-closed.png" width="215" alt="收起时的小行动"> <img src="screen/after/chromium-A-fox-375-100-open.png" width="215" alt="展开后的狐狸建议"> <img src="screen/after/webkit-A-tied-320-100-open.png" width="183" alt="三个并列方向可分别查看"> <img src="screen/after/webkit-C-long-320-200-open.png" width="183" alt="大字下的社交建议">

## 版本和验证范围

2026-12-13 上海时间。从 `a9bfbe239abc235f4ce8cd31285d37f2303efcd1` 继续，对照 `f66d917`。`92a2640` 加入回访和重复行保护。实际完整受测源 `4fb8c05b466bfe81656b43ae177090b3899dcebf`，Windows 脚本 `e3c91b157217f4b346bf4616dff4a543eeb7c290`。独立同屏练习仍为 `be2e3ad`。文档归档另计。

- [五种制品清单](profiles.json) · [69 个本机进程](regression/results.json) · [七入口本机复建](local.json) · [Windows 验证](windows.json) · [命令原文校验](owner-guide.json) · [Linux 和 Windows 托管运行](hosted.json)
- A/B/C 的五个文件改变，两个单项只改共享样式。内容、计分和存储格式没变。核心 248 项通过，工作台实际导出后重建与单项逐文件一致。脚本从固定 GitHub 提交读回，[文件摘要](remotesha.log)与本地相同，改动脚本会在安装前退出。
- 将[本机 ZIP](source.digest)独立解压，从 `start.mjs` 启动。实答狐狸，临时撤回两次下载，另两次落盘 PNG 与预览逐像素一致。主动保存、关页、同源重开、展开、刷新、另一页清除均在这份解压目录完成。[Chromium](tour/chromium.jsonl) · [WebKit](tour/webkit.jsonl)。只留校验信息和合成截图，未分发 ZIP。
- 以下测试限于 Linux 浏览器、模拟触屏、合成记录与托管 Windows。负责人收件、手机、真实 Safari、读屏及获准参与者的自发复访仍未验收。重启服务后如果地址或端口变了，先前的存储不会出现在新地址下。

## 发现与修正

| 任务 | 原现场 | 对照结果 |
| --- | --- | --- |
| MQD-167 回访 | [旧版四组均缺入口](before/)。[开发中截图](screen/before/chromium-A-fox-375-100-open.png)出现焦点线压字。 | [四组各 29 条](boundaries/after/)都与原文一致，11 或 13 种异常输入均无入口，点击时读故障会撤下摘要。读页存储写入为零。[双引擎 16 个场景](screen/after/)共 72 次开合与切换，按钮最低 50px。默认字号首字到焦点框由 −3px 改为 5px。 |
| MQD-168 错读和覆盖 | [点狼打开狐狸](boundaries/before/conflicting.jsonl)。[两引擎各 4/5 项失败](boundaries/before-replace/)，包括一次确认覆盖两条。 | [点狼打开狼](boundaries/after/conflicting-chromium.jsonl)。[两引擎各 5/5 通过](boundaries/after-replace/)。变更后需要重选，不同测试仅换序时仍可直接打开。 |
| MQD-169 清除和写入 | [旧版各 6/7 项误删](clear/before/)。[92a2640 的存储实验](storage-old.jsonl)复现无法识别行丢失、满额截断和坏结果覆盖。 | [两个引擎各 7/7 通过](clear/after/)。清除前核对显示列表的原始字符串。[6 个风险样例](storage-new.jsonl)均无存储改动。无 Web Locks 时无法保证同时写入完全互斥。 |

[逐项退出码](exits.json)保留原失败和复验。开发中的焦点截图来自未提交构建，日志首行记录清单摘要。其他旧版浏览器对照均为 `f66d917`。执行准备中一次 Python 同名脚本冲突、一次缺少日志父目录均在对应测试前退出，调整临时工具后从头实跑。该两次不计作产品测试。

## 仍需改善的清除体验

[Chromium](discovery/first-chromium/results.jsonl) 和 [WebKit](discovery/first-webkit/results.jsonl) 均在 320 × 568 打开五条已保存结果，只能看到四条，首个 Tab 却落在[清除按钮](discovery/first-chromium/first-tab.png)。当前清除会一次移除全部摘要。[回执](discovery/first-chromium/after-clear.png)未提及[可继续的草稿](discovery/first-chromium/resume.png)。[混合不兼容行](discovery/first-chromium/partial.png)时隐私区的「可随时清除」也不准确。操作均在临时浏览器中完成，脚本退出 0 说明复现成功。下一轮跟踪 MQD-170、171。

## 专项复验

按[交接](../../HANDOFF.md)准备 Node 22.23.5、Playwright 1.56.1 及两个浏览器。`QA_BROWSER_DIR` 是 Playwright 安装目录。`E` 是本目录的绝对路径，`R` 下放匹配的干净 `source`、五项 `a` 和十二项 `c`。`OUT` 是新的临时目录。`BUNDLE` 为本机另行解压的五项目录。`tour.mjs` 仅匹配本次受测提交。

```sh
node "$E/storage-probe.mjs" "$R/source"
for engine in chromium webkit
do
  node "$E/boundaries/check.mjs" "$R" "$engine" a
  node "$E/boundaries/check.mjs" "$R" "$engine" c
  node "$E/boundaries/conflicting.mjs" "$R" "$engine"
  node "$E/boundaries/ambiguity.mjs" "$R" "$engine"
  node "$E/clear/check.mjs" "$R" "$engine"
  node "$E/screen/read.mjs" "$R" "$OUT" "$engine"
  node "$E/tour.mjs" "$BUNDLE" "$engine"
  node "$E/discovery/check.mjs" "$R" "$engine" "$OUT/$engine"
done
```

回退时先导出需要保留的工作台草稿，停止当前服务，在新目录按[旧清单](../v35/anchor/profiles.json)重建。旧版无法展开小行动，且可能误删未显示的摘要。不要让两个版本同时改写同源数据。
