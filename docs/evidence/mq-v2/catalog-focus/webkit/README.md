# 旧版目录访客刷新后的键盘焦点

环境为 Linux Debian 13.7、Playwright 1.56.1、WebKit 26.0 rev 2215，视口 1440×900。页面来自两个提交的新 Git 归档，使用回环地址和合成的访客会话响应。保留真实按钮、原生焦点和可信键盘事件。Safari、真实设备及辅助读屏幕操作未覆盖。

| 检查 | 修复前 cce38ef | 修复后 fbb5324 |
| --- | --- | --- |
| 首个访客状态请求挂起时，后备目录渲染且物理 Tab 可到达非首项的开始按钮 | 30 项，19 次 Tab 到达 `color-personality` | 相同 |
| 释放首个合成 401，按钮 DOM 已替换 | 焦点落到 BODY，需要重新导航 | 焦点落到同一测试 ID 对应的新开始按钮 |
| 真实 Enter 操作后，第一题标题获得焦点 | 是 | 是 |
| 第一题打开时调用真实应用 `refreshUser()`，原入口按钮 DOM 再被替换 | 第一题焦点保留 | 第一题焦点保留 |
| 实际 Esc、Tab、Enter 确认退出 | 返回 BODY | 返回 `legacy-start-color-personality` |

两次运行均只请求两次合成 GET，运行中无未捕获脚本错误，无历史及访客额度写入。包装脚本退出 0 表示同时复现了红灯与绿灯。

## 复跑

在可写临时目录复制本证据文件，设置本机 checkout 及已准备隔离 WebKit 的路径。Playwright 可由 `QA_BROWSER_DIR` 指定，工具目录中应有 `node_modules/playwright`。请沿用环境现有的网络出口和 CA 配置。原回归的两个官方前端 CDN 如需访问，仍使用项目的原有 allowlist。

```bash
mkdir -p before after
git -C "$MQ_CHECKOUT" archive cce38efaca9bd0100a76aab964cd5abd30c93693 | tar -x -C before
git -C "$MQ_CHECKOUT" archive fbb5324ef8e7eace05c71e7b00b28f74b49c7170 | tar -x -C after
NODE_USE_ENV_PROXY=1 "$MQ_WEBKIT_RUNTIME/with-runtime" node legacy-focus-webkit.mjs
```
