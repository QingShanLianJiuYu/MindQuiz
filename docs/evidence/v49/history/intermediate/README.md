# 并列历史摘要的改后独立复验

干净检出 `b557ea3a473f401aec2d73ccf44c54d69c54770d`，five 制品清单 SHA-256 `c785d2484167b73884f6182a737339307d78ce01ba7bbca3db454f0ba57d64e6`。仅复测 320×568，根字号 200% 实测 32px。Chromium 141、WebKit 26 依次使用全新本地上下文完成虚构答卷、保存摘要、退出报告、打开本机历史。在打开记录后不调用聚焦或滚动方法。

| 浏览器 | 团队协作 11111 | 社交恢复 1111111 |
| --- | --- | --- |
| [Chromium](chromium.jsonl) | [滚动 112px，标题 y124–568](chromium-meeting-role-320-200-open.png) | [滚动 176px，标题 y60–568](chromium-ei-person-320-200-open.png) |
| [WebKit](webkit.jsonl) | [滚动 110px，标题 y127–568](webkit-meeting-role-320-200-open.png) | [滚动 173px，标题 y64–568](webkit-ei-person-320-200-open.png) |

四例均通过。焦点保留在标题，标题盒上下边缘命中，横向溢出为零。逐张检查截图，末项「落实交接」和「轻松接触一点新鲜感」能读全。字形度量范围的下界比行框多约 6–7px，实际字形无截断。按 Tab 落到「记录版本」摘要。未签收真机。

在匹配源码根目录运行，设置 d 为本证据目录、dist 为匹配的 five 制品目录并配置独立 QA_BROWSER_DIR。

```sh
set -e
out=$(mktemp -d)
for e in chromium webkit
do
  node "$d/tie-reader.mjs" "$dist" "$out" "$e" green > "$out/$e.jsonl"
done
```
