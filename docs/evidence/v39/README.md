# 为什么这次是狼？

**MQD-174、175、176**　[Windows 体验与两组对照](../../RC15.md) · [构建清单](profiles.json) · [本机 77 组命令](regression/results.json) · [专项退出码](exits.json) · [命令原文校验](owner-guide.json) · [Linux 和 Windows 托管运行](hosted.json)

先在故事里核对地图，再向往森林，最后相信一次直觉。这三次选择一共给狼 8 分。只把第 8 题换成理性分析，最高的就变成猫头鹰。[原报告](cases/baseline/ABBBBBCBDA-wolf.jpg)举了照应同伴、兑现约定和陪伴家人的例子，这份答卷没有用这些选择给狼加分。新报告先说本次选了什么，展开可查全部题号、选项和分值。

<img src="tour/chromium-reason.png" width="222" alt="狐狸七分全部来自辅分，展开可核对每个例子"> <img src="live/chromium/chromium-AADBCC-detail.png" width="222" alt="第 2 题聊天给探索一分，给陪伴三分"> <img src="live/chromium/chromium-ADABCC-detail.png" width="222" alt="交换两个选择后，探索只剩七分">

## 先分清选项、分数和含义

- 动物报告 v3。狼与猫头鹰只差一道，狐狸的 7 分全是辅分，三方并列各有完整解释。320×568，两引擎各按 100% 与 200% 字号实答四次，各组 6 个角色条目和 23 笔贡献。对照[原先失败](cases/baseline/chromium.log)、[窄屏](live/chromium/size-100.jsonl)、[两倍字号](live/webkit/size-200.jsonl)和[狐狸第七题](live/chromium/200/chromium-fox-q7.jpg)。大字需要纵向滚动。早期另[枚举](cases/count.mjs)全部 1,048,576 种路径，51 种恰好只用上述三笔得到狼单独最高。[计数](cases/count.log)不代表真实人群占比。
- 沟通报告 v3、幸福来源报告 v2。曾有两份答卷展示相同两条依据，结果却从单独最高变成并列。按稳定选项编号 `AADBCC` 与 `ADABCC`，探索的两笔主分都是第 5、6 题。前者在第 2 题选了聊天，还给探索加了 1 分。展开后能看到这 1 分及同一个选择给连接与陪伴的 3 分。聊天与探索的关联来自原始权重，解释合理性仍待内容负责人复核。未据此修改权重。
- [原权重敏感性检查](content/counts.json)里，1,024 份答卷选过 H-02-A。如果只扣去那 1 分，130 份会从单独最高变成并列。如果把它同时转给安静与舒缓，320 份最高名单会变化。两者是不同的假设，均未写进产品。
- [新旧独立计分](live/basis.json)按稳定选项编号穷举，沟通和幸福各 4,096 份。五项题库只有这三个报告版号变化，原题、权重、旧建议、两条重点依据和最高名单不变。逐项对照题号、原文、主辅和合计。两引擎各在离屏文档渲染全部 8,192 份，另分别走完三次实际触控、展开和收起。[Chromium](live/chromium/display.jsonl) · [WebKit](live/webkit/display.jsonl)。

| 主题 | 最高结果条目，含并列 | 主分笔数 | 辅分笔数 |
| --- | ---: | ---: | ---: |
| 沟通风格 | 5,104 | 13,636 | 6,368 |
| 幸福来源 | 5,336 | 14,124 | 6,514 |
| 合计 | 10,440 | 27,760 | 12,882 |

## 升级时保留原来那份

在同一回环端口先运行 `a9c5c2b`，保存狐狸、幸福并列和沟通三条虚构摘要。停止旧版后启动 `e26d037`。兼容表只提供动物 v2、沟通 v2、幸福 v1 三份原版建议，三种版本标识、标题、结果名与标识逐项匹配，旧建议不能冒充已保存的新报告。两种字号、三个标签页下读取不写入。确认移除狐狸仅写一次，另一页撤回狐狸，第三页的并列建议仍在。[Chromium](live/chromium/prior.jsonl) · [WebKit](live/webkit/prior.jsonl)。

工作台可从动物报告 v1 或 v2、沟通 v2、幸福 v1 显式迁移。完整稿和未完成稿分别核验，确认后递增修订号，原文件保留。未完成稿仍须补齐，未知版本、改动摘要、来源错配、混用进度等均不能借普通导入放行。确认迁移不改变内容授权。[来源迁移](regression/chromium-workbench-source-browser-c.log) · [进度拒绝](regression/webkit-workbench-progress-browser-c.log) · [实答与单项构建](regression/webkit-workbench-cases-browser-c.log)。

## 可复验记录

功能受测 `e26d03798f31329e5cec34cbf91842aeb993db02`，脚本 `97ea3d52f6be67e15b16af5f93871b3470838818`。本机 77 组命令，核心 259 项。七个入口 [Windows](windows.json) 和 [本机 PowerShell](local.json) 均核对。五项包独立解压后在 [Chromium](tour/chromium.jsonl)、[WebKit](tour/webkit.jsonl) 实答、展开、下载、复访和移除。仅合成数据与模拟浏览器，尚无实际收件人、手机、读屏或传播证据。

使用 Node 22.23.5、Playwright 1.56.1、Chromium 141 及 Linux WebKit 26。`QA_BROWSER_DIR` 指安装 Playwright 的工程。`R`、`OLD` 分别为受测与 `a9c5c2b` 的独立目录，各放干净检出于 `source`。`E` 指本证据目录，`OUT` 取新的输出目录，均用绝对路径。

```sh
for root in "$R" "$OLD"; do
  (cd "$root/source" && npm ci --prefix scripts/candidate-build --no-audit --no-fund && node scripts/build-candidate.mjs ../a)
done
bash "$E/extras.sh" "$R" "$OLD" "$OUT"
cd "$R/source"
node scripts/build-internal-candidate.mjs --internal-v32 ../c
node tests/ci/workbench-source-browser.mjs ../c
MQ_INTERNAL_WEBKIT=1 node tests/ci/workbench-source-browser.mjs ../c
```

[最初单元失败](before.log)和旧版浏览器缺口与最终结果分列。初次分析把两种假设等同，[脚本失败](content/counts-first.log)后分开计算。旧页未重载和选择器过宽各使一次[跨版实验](practices/trial-2/chromium.log)退出。工作台两次在并行开发中[拒绝已变动的清单](upgrade/chromium-source-1.log)，干净提交全部重建。[早期大字预检](cases/padded-200/chromium.log)发现加载中页面宽度异常，单列 MQD-177 继续核对。此处的 320 宽验收只覆盖进入报告后的可视区域、文字和滚动。要复现原体验，按[上一版](../v38/README.md)另开独立目录和浏览器环境，不混用新旧草稿。
