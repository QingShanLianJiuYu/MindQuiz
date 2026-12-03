# 本机只读内容检查

从干净检出构建两份独立制品。用 Node.js 22 在仓库根目录运行以下命令，打开终端打印的本机地址。

```sh
work=$(mktemp -d)
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node scripts/build-internal-candidate.mjs --internal-v31 "$work/v31"
node scripts/build-internal-candidate.mjs --internal-v32 "$work/v32"
node scripts/serve-content-inspector.mjs v32 "$work/v32" --compare v31 "$work/v31"
```

界面展示两个实际制品的登记数据、版本、题目及素材记录、只读封面和正式权利状态。对照显示 0 项新增、3 项变更、0 项移除。新增两条相关内容入口，《退潮邮亭》呈现版单独登记。初测出现「0 项变更」，用浏览器复现，再把输出中已有推荐和实际呈现注册纳入对照。旧 V3.1 对 V3 仍为 2 项新增、1 项变更。

完整服务仅绑定 127.0.0.1；运行候选的网站返回 404。独立 HTTP 测试校验目录、请求方法、Host、CSP 及损坏制品拒绝；浏览器执行桌面键盘和 320px 触控。数据来自实际校验。真实内容编辑团队观察继续按外部验收。 [原始失败](original-delta-failure.log) · [桌面对照](desktop-compare.png) · [触屏对照](320-compare.png)
