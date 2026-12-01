# 人生电影第 5 题文字校对

`life-movie` 第 5 题 B 将「定位问题其根源」校对为「定位问题的根源」。其它题项、选项位置、权重、结果、旧历史和权益按原合同保留。第 2、3 题词义与评分分歧仍待单独审读，保持 MQ-027 开放。 [原题反例](../legacy-followup/README.md#人生电影)

在隔离的 `5562516` 与只改一字的副本中，全部 16,384 份合法合成答卷的完整结果对象一致，并与独立录入的逐题权重一致。2,346 个最高分并列组合也一致。把该字还原后，30 项定义序列化完全相同。 [手算和原引擎](exhaustive-life-copy.json)

真实 Chromium 在 1440×900 桌面、390×844 触控模拟跑了修正前后 4 个完整中文流程。四条路径均核对第 5 题 B 和改答，保存并刷新旧历史，生成真实本地 PNG。四份 PNG 均为 147,118 字节，SHA-256 相同。实际候选代码的题库、计分、历史与分享文件对照通过。现有报告有效性仍沿用 MQ-003 的发行门槛。 [浏览器原始记录](legacy-locale-browser.json) · [修正后题面](after-390-q5.png)

在 Node 22 上执行，参数为冻结源码目录和仅应用此处文字校对后的副本。

```sh
node --experimental-default-type=module docs/evidence/p03-r07/life-copy/verify.mjs /path/to/frozen-5562516 /path/to/copy-with-single-character-fix
```
