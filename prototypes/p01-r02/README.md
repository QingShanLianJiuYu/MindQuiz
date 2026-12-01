# MindQuiz P01-R02 隔离样板

三套候选共用内容、计分和功能，适合在同一作答条件下比较。运行范围为该目录。样板使用静态页面，浏览器拒写时仍可在当次内存会话作答。

## 打开

在仓库根目录启动环回服务。

```bash
python3 -m http.server 8774 --bind 127.0.0.1 --directory prototypes/p01-r02
```

- [A 暖页](http://127.0.0.1:8774/?direction=a#home)
- [B 清晰记录](http://127.0.0.1:8774/?direction=b#home)
- [C 角色图鉴](http://127.0.0.1:8774/?direction=c#home)

浏览器页脚也可切换风格。三个测试的公共链接是同一个本机服务的 `#test/{slug}` 地址。

## 行为与资产

- 题面及权重是 `75c0ff9` 上 `js/data.js` 的三个冻结样板，见 [内容规格](../../docs/CONTENT.md)。显示结合本轮新写的原创解释。三套均展示全部最高分并列结果；最后一题提交时校验全部答卷。
- 可在答题期间选择 24 小时本机草稿，最后一次写入起算。草稿过期读取时移除，浏览器拒绝读写、解析错误或版本不符时给可继续路径。报告仅在当前页面内存。
- 预览默认不带私人结果；只有灵魂动物可以选择在卡片上显示结果角色。复制使用公共介绍地址，下载调用 Canvas PNG。复制／生成失败可重试，复制拒绝时还可手动复制。
- 三幅定向生成作品由本轮分别制作并以 WebP 压缩。暖页为手记纸本摄影，清晰记录为玻璃层静物，角色图鉴为原创版画式封面。是品牌设计候选。正式权利说明、独立商标检索和正式源文件交接见 [DESIGN.md](../../docs/DESIGN.md)。
- 各设备权限、真实手机、读屏、用户偏好和正式发布环境按 [QA.md](../../docs/QA.md) 记录。页面静态响应带 noindex 元信息，服务只绑定环回。

## 屏幕证据

每个链接为一次当前实现的 Chromium 截图。各方向使用同一个灵魂动物答卷。

| 方向与视口 | 首页 | 详情 | 答题 | 报告 | 分享 |
|---|---|---|---|---|---|
| 暖页 · 桌面 1440×900 | [首页](evidence/a-desktop-01-home.webp) | [详情](evidence/a-desktop-02-detail.webp) | [答题](evidence/a-desktop-03-quiz.webp) | [报告](evidence/a-desktop-04-report.webp) | [预览](evidence/a-desktop-05-share.webp) |
| 暖页 · 移动视口 390×844 | [首页](evidence/a-mobile-01-home.webp) | [详情](evidence/a-mobile-02-detail.webp) | [答题](evidence/a-mobile-03-quiz.webp) | [报告](evidence/a-mobile-04-report.webp) | [预览](evidence/a-mobile-05-share.webp) |
| 清晰记录 · 桌面 1440×900 | [首页](evidence/b-desktop-01-home.webp) | [详情](evidence/b-desktop-02-detail.webp) | [答题](evidence/b-desktop-03-quiz.webp) | [报告](evidence/b-desktop-04-report.webp) | [预览](evidence/b-desktop-05-share.webp) |
| 清晰记录 · 移动视口 390×844 | [首页](evidence/b-mobile-01-home.webp) | [详情](evidence/b-mobile-02-detail.webp) | [答题](evidence/b-mobile-03-quiz.webp) | [报告](evidence/b-mobile-04-report.webp) | [预览](evidence/b-mobile-05-share.webp) |
| 角色图鉴 · 桌面 1440×900 | [首页](evidence/c-desktop-01-home.webp) | [详情](evidence/c-desktop-02-detail.webp) | [答题](evidence/c-desktop-03-quiz.webp) | [报告](evidence/c-desktop-04-report.webp) | [预览](evidence/c-desktop-05-share.webp) |
| 角色图鉴 · 移动视口 390×844 | [首页](evidence/c-mobile-01-home.webp) | [详情](evidence/c-mobile-02-detail.webp) | [答题](evidence/c-mobile-03-quiz.webp) | [报告](evidence/c-mobile-04-report.webp) | [预览](evidence/c-mobile-05-share.webp) |

[18 条主链检查](evidence/core-paths.json) · [独立边界检查](evidence/edge-checks.json) · [六次 PNG 导出校验](evidence/download-checks.json) · [七维评审](../../docs/DECISIONS.md)

## 重跑

需要 Node、Playwright 1.56.1 和 Chromium。启动上文服务后，从仓库根执行。输出目录可替换为其他临时路径。

```bash
PLAYWRIGHT_PACKAGE=/path/to/playwright \
CHROMIUM_PATH=/usr/bin/chromium \
MINDQUIZ_EVIDENCE_DIR=/tmp/mindquiz-p01-r02 \
node prototypes/p01-r02/verify.mjs
```

同样可把 `MINDQUIZ_PROTO_URL` 设为另一个已启动的隔离服务。截图记录浏览器视口，不代表真机。脚本的图片与下载产物写指定目录。
