# 重试清除后连按空格

默认 five，568×320，根字号 200%（实际 32px）。Linux 无头 Chromium 141.0.7390.37 与 WebKit 26.0，串行使用全新上下文。每次只模拟一次团队协作草稿的 removeItem 被拒，其余浏览器存取正常。使用本地校验通过的制品和虚构答案，不接触用户数据。

| 版本 | 干净检出 | 制品清单 SHA-256 |
| --- | --- | --- |
| 重试后焦点回保留框 | `1601f9bc4db7338065d10c65ecfd1e7ba335f9c5` | `7fa6c2e10966312a6dabcd658ad58d6211ffebf4340037354921d2bec2ec2597` |
| 重试后焦点到回执 | `b9fb90891156a3ffc63c2596e87648ca9784b0e2` | `a886afa258028e0e004d8f4977f2be8c149b75b8588cc7ac2c6108c367e607ff` |

## 同一操作前后对照

团队协作虚构答卷 142。前两题主动保存后取消，第一次移除被拒。保持未勾选，再答第 3 题 B。此时已答三题，本机草稿仍为两题。Tab 到「重试清除进度」，完整按下并抬起空格两次，均为可信事件，非按住产生的重复键。日志记录两次 keydown 真实间隔，数值只用于复现实验。

| 受测组合 | 两次按键间隔 | 第二次空格落点 | 操作后草稿 | 后退、前进、再次进入 |
| --- | --- | --- | --- | --- |
| [改前 Chromium](before/chromium.jsonl) | 199.5 ms | 保留框 | 3 项 | 回第 3 题 B |
| [改前 WebKit](before/webkit.jsonl) | 215 ms | 保留框 | 3 项 | 回第 3 题 B |
| [改后 Chromium](after/chromium.jsonl) | 222.9 ms | 清除回执 | 无 | 第 1 题，已答 0 题 |
| [改后 WebKit](after/webkit.jsonl) | 204 ms | 清除回执 | 无 | 第 1 题，已答 0 题 |

改前首次取消失败后，重试清除生效，第二次空格又开启保存并写入了第 3 题。改后只有初次主动保存一次写入。两次移除请求含最初的一次拒绝。重试后保留框未勾选，清除回执有焦点且完整可见。

[重试前](before/chromium-space-third-third.png) · [改前连按后](before/chromium-space-third-result.png) · [改后连按后](after/chromium-space-third-result.png) · [WebKit 改后](after/webkit-space-third-result.png)

## 补充操作

- 修正后单按 Enter 完成清除。按 Shift+Tab [回到保留框](after/chromium-single-enter-reverse.png)，仍未勾选。再按一次空格才[主动保存三题](after/chromium-single-enter-explicit.png)，浏览器后退、前进、继续答题可实际恢复第 3 题 B。
- 两版都测试重试按钮中心的连续两次轻触。第二次落在段落，未重新保存或切题。[改后触摸结果](after/webkit-touch-third-result.png)。
- 改前还单独记录了直接轻触保留框两次，两次都激活方框或其标签，与重试按钮切换焦点的路径不同。未将这一操作列为改后已修复项。托管触摸模拟不替代真机或读屏测试。

## 复跑

使用对应版本的干净源码、匹配的默认 five 制品、Node 22 与项目配置好的 Playwright 环境。在本说明所在目录运行下列脚本，替换环境变量对应路径。改前脚本记录行为，成功退出代表脚本执行完成，需以日志中的 storedThird 和 confirmed-third 判定。改后脚本断言移除结果、焦点、可见性、存储和实际恢复。

```sh
set -e
out=$(mktemp -d)
mkdir -p "$out/before" "$out/after"
for engine in chromium webkit; do
  node before/interval.mjs "$OLD_SOURCE" "$OLD_FIVE" "$out/before" "$engine" > "$out/before/$engine.jsonl"
  node after/check.mjs "$NEW_SOURCE" "$NEW_FIVE" "$out/after" "$engine" > "$out/after/$engine.jsonl"
done
```
