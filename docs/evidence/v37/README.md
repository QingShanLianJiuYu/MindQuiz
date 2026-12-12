# 删哪一条，留下什么

**MQD-170、171**　[体验步骤](../../RC15.md) · [五个清单](profiles.json) · [本机检查](regression/results.json) · [退出状态](exits.json) · [命令原文校验](owner-guide.json) · [Linux 和 Windows 托管运行](hosted.json)

在 `bd982d5dcd1cb4a9a9d597dcb2bdc0134b41a5e0` 完成五项、保存五条结果，再单独留一份答到第 2 题的进度。同一地址重开，按 Tab 先到最近一条。多条时可只移除一条，或到列表末尾选清除全部。核对标题或数量后，焦点先到取消。按 Esc 或取消回到原按钮。移除后无法撤销。只剩一条时，唯一的清除操作也须确认。

<img src="discovery/full-chromium/100-first-tab.png" width="208" alt="焦点在最新的团队协作摘要上"> <img src="discovery/full-chromium/100-confirm.png" width="208" alt="五条全部清除前先选中取消"> <img src="discovery/full-chromium/100-receipt.png" width="208" alt="回执说明仍保留进度"> <img src="discovery/one-chromium/200-single.png" width="208" alt="两倍字号的单条确认">

## 复现与修正

- [旧版](../v36/discovery/first-chromium/results.jsonl)的首个操作可能一次清除全部摘要。[把新测试用于旧制品](cases/baseline-final-0-a.log)找不到单条操作。原有数据格式、数量限制和锁名保留。修改前在锁内重读并比对显示时的原始内容。换序、重名、相同时间、局部不可读、拒绝写入都要重新核对，不能自行覆盖。
- 中间试作在其他页动作后把[第二行的移除焦点送到了第一行](cases/passive-0.log)。现只按内容找回同一条，无法唯一确认时退出该操作。另一轮删除成功却报告取消，[Chromium](clear/trial-a-receipt/chromium.jsonl) 和 [WebKit](clear/trial-a-receipt/webkit.jsonl) 各错 6/26。修正回执时序后，A 和 C 在两个引擎各通过 26/26，每组 6 次按范围删除，20 次没有误写。[A](clear/live-a/chromium.jsonl) · [C](clear/live-c/webkit.jsonl)。
- 320×568 两倍字号下，单条长标题曾使[取消越出屏底](discovery/one-trial/chromium/200-single.png)，接着出现[问句开头不可见](discovery/one-revised/chromium/200-single.png)。[另一处回执已进 DOM 但屏幕落在页尾](discovery/revised/webkit/200-receipt.png)。减少重复信息，并把真实焦点滚入视口。[两倍字号回执](discovery/full-webkit/200-receipt.png)。
- 回执和隐私说明区分结果摘要和续答。[五项跨页实测](discovery/full-webkit/results.jsonl)中清空后仍可续答、返回第一题看到原先选择，再单独清除进度。只有题库匹配时提示可看小行动。[旧版示例](discovery/full-chromium/100-old.png)与部分可读记录另测。
- 初次十二项投影因续答文字未匹配退出，保留原句并补充字段说明。两次中间检查拒绝已变化的工作区，最终从完整受测提交干净检出。旧版和中间失败独立保存，均不计入最终通过数。

## 复跑

Node 22.23.5，Playwright 1.56.1，Chromium 141、Linux WebKit 26。令 `R` 为独立测试目录，内有该提交的干净检出 `source`，`E` 指本证据目录绝对路径，`QA_BROWSER_DIR` 指安装 Playwright 的项目目录，`OUT` 取新的输出目录。

```sh
cd "$R/source"
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node scripts/build-candidate.mjs ../a
node scripts/build-internal-candidate.mjs --internal-v32 ../c
mkdir -p "$OUT"
for engine in chromium webkit; do
  for scope in a c; do
    if [ "$engine" = webkit ]; then export MQ_INTERNAL_WEBKIT=1; else unset MQ_INTERNAL_WEBKIT; fi
    node tests/ci/product-history-remove-browser.mjs "../$scope"
  done
  for check in full one; do
    node "$E/discovery/$check.mjs" "$R" "$engine" "$OUT/$check-$engine"
  done
done
bash "$E/clear/run.sh" "$R" "$OUT/clear-a" a
bash "$E/clear/run.sh" "$R" "$OUT/clear-c" c
```

[完整本地命令](regression/results.json)共 73 项，核心 250 个测试。Windows 脚本 `3447a7a8790c1ed6a5e61d1ee2c2bb1a05182131`。[托管 Windows](windows.json) 核对七个启动方式，本机逐项 [PowerShell 复建、Ctrl+C 和端口退出](local.json)。五项独立解压后复测 [Chromium](tour/chromium.jsonl) 与 [WebKit](tour/webkit.jsonl)，实际下载两类卡片并跨页撤回摘要。

只使用虚构记录。未验证真实 Safari、读屏、用户反应或负责人收件。缺少 Web Locks 时多页同时写入仍有竞争风险。恢复旧版体验可按[上次清单](../v36/profiles.json)在另一个干净目录和独立浏览器环境复建，旧版没有本轮确认保护，不能找回已删除的内容。
