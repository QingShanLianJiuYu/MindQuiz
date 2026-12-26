# V4.4 · 从结果读到自己的选择

研发线从 9f20476 继续。V4.3 题库、得分、正式报告版本和历史摘要格式均不变。用虚构答卷按页面位置输入。下表的两个版本在 390 × 844 的 Chromium 中实拍，焦点框来自键盘。

| 答卷 | 9f20476 开发预览 | 104c1df 五项制品 | 核对点 |
| --- | --- | --- | --- |
| 动物 3421422313 | [狐狸](before/fox.png) · [邀请](before/fox-share.png) | [狐狸](after/3421422313.png) · [展开](after/fox-expanded.png) | 5 次辅分合计 7，无主分。默认入口写「预览邀请卡」，用户主动勾选后才带角色 |
| 幸福 214323 | [双向并列](before/happy.png) | [连接与陪伴、探索与选择各 7 分](after/214323.png) | 标题后直接给出分值与定位按钮，每项解释自己的选择 |
| 团队 11111 | [五向并列](before/team.png) | [五向各 1 分](after/11111.png) · [320 宽大字跳至第五项](after/large-tie.png) | 选项按显示顺序轮换。每一题都可回查，14253 得明确议题 5 分 |

[沟通三向并列](after/111112.png) · [社交恢复与接近项](after/1114331.png) · [探索与选择 8 分](after/232323.png)。另验幸福 212323 探索与选择和安静与舒缓各 7 分，动物 1222223241 狼 8 分，只改第八题为第一项后猫头鹰 10 分。行动提前，少重复一遍引文。社交与团队按计次展示，主辅分只适用于有多种权重的题目。证据按题目和选项列出，情境和建议另写，适用边界及全部明细按需展开。

## 独立复核和失败记录

- [改前量测](before/screens.jsonl)及[下载和按键复现](sharing/red.json)。团队有第五项，旧快捷键却只接受 1 至 4。413871c 修正。该提交[分享与大字复核](sharing/share-review.md)有 [默认](sharing/spirit-animal-3421422313-default.png)、[主动加入](sharing/spirit-animal-3421422313-opted.png)、[原图](sharing/spirit-animal-3421422313-role.png)和[九角色并列原图](sharing/spirit-animal-3443422143-role.png)。早期长回归在源码修改时混用构建逻辑失败，另在 413871c 独立检出跑完 product-release-browser 的 32 组检查。
- 413871c 沟通 214234 的第二项依据结尾为中文引号，Chromium 实测 320 像素占用超出 316 像素可用宽度。104c1df 保留标点间距并平衡换行。[Chromium](after/chromium.jsonl) 与 [WebKit](after/webkit.jsonl) 各 12 份，含桌面展开和窄屏根字号 200%。两份日志末尾是实际响应摘要。
- 后续发现收到 Ctrl+5 会改写主动保留的首题并使另一页停止保存。[原始失败](keys/before-0.jsonl)与[集成后](keys/combo-draft-0.jsonl)。1c2e569 对组合键、输入法和已处理事件让行，保留 Tab、Shift+Tab 和数字选择。每引擎 6 个浏览器组合键、4 个临时编辑字段、9 个构造事件。输入法事件为模拟，系统级快捷键不保证传递给网页。
- [集成版本复测](../v46/independent.json)另测 1c2e569，每个引擎 10 份报告、51 条选择依据、80 条明细和 20 张实际下载。没有用早期制品签收新改动。详见[交付](../v46/README.md)。

## 复跑

用 Node 22，从目标源码检出根目录执行，先设置 QA_BROWSER_DIR 指向 Playwright 1.56.1 安装目录。FIVE 是独立复建并验证过的五项制品，OUT 是新的证据目录，E 是包含本文件的绝对目录。

```sh
for engine in 0 1
do
  export MQ_INTERNAL_WEBKIT=$engine
  node "$E/reports.mjs" "$FIVE" "$OUT/$engine"
  node "$E/keys/combo-draft.mjs" "$FIVE" "$OUT/keys"
  node "$E/keys/shortcut-boundaries.mjs" "$FIVE"
  node "$E/sharing/product-share-revocation-browser.mjs" "$FIVE" "$OUT/sharing"
  node "$E/sharing/report-focus.mjs" "$FIVE" "$OUT/reports"
done
```
