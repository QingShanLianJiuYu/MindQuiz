# 实施计划 · 微信/支付宝双收款码切换

> 基于 [requirements.md](./requirements.md) 共 5 项需求拆分。全程纯编码任务，预计 8 步完成。

---

- [ ] 1. 新增可复用的支付渠道 Tab 样式组件
   - 在 `css/style.css` 末尾追加 `.pay-channel-tabs`、`.pay-channel-tab`、`.pay-channel-tab.active`、`.pay-qr-wrapper`、`.pay-qr-img` 等样式类
   - 选中态：微信 Tab 底边框 + 柔和背景用 `#07C160`；支付宝 Tab 用 `#1677FF`；未选中用灰色
   - 响应式：`@media (max-width: 480px)` 下两个 Tab 各占 50% 宽度
   - 加入 150ms hover 过渡和 200ms 图片淡入动画
   - _需求：5.1, 5.2, 5.3, 5.4, 5.5_

- [ ] 2. 实现共享的支付渠道切换脚本模块
   - 新建 `js/payChannel.js`，导出 `renderPayChannelTabs(container, amount, onChange)` 和 `getCurrentPayChannel()`、`setPayChannel(ch)` 三个函数
   - 内部维护两套图片：`wechat` → `assets/wechat_pay.jpg`，`alipay` → `assets/pay.jpg`
   - 读写 `localStorage.pay_channel_preference`，无偏好时默认 `wechat`
   - 图片 `onerror` 时显示"收款码加载失败，请刷新或联系客服"占位 + 自动回退到 alipay
   - 渲染底部小字"请使用对应 App 扫码付款（金额：¥{amount}）"
   - _需求：1.1, 1.2, 1.3, 1.4, 1.5, 1.7, 5.6_

- [ ] 3. 改造充值页接入双码切换
   - 修改 `recharge.html`：在收款码展示区插入 Tab 容器 DOM，并引入 `js/payChannel.js`
   - 修改 `js/recharge.js`：在选中档位后调用 `renderPayChannelTabs`，"我已付款"提交 `/api/orders/create` 时追加 `pay_channel: getCurrentPayChannel()` 参数
   - 移除原有的"假 Tab"占位代码
   - _需求：1.1, 1.6, 2.4_

- [ ] 4. 改造付费墙弹窗接入双码切换
   - 修改 `js/paywall.js`：弹窗渲染收款码区块时改用 `renderPayChannelTabs` 复用组件
   - 提交订单（`/api/orders/create`）时同样携带 `pay_channel` 字段
   - 确保切换 Tab 不触发页面滚动、不丢失已填写的订单号/截图凭证
   - _需求：2.1, 2.2, 2.3, 2.4_

- [ ] 5. 扩展订单数据库模型
   - 修改 `server/prisma/schema.prisma` 的 `Order` 模型，新增 `payChannel String @default("alipay")` 字段（映射列名 `pay_channel`）
   - 在 `server/db/migrate.js` 追加 `ALTER TABLE orders ADD COLUMN pay_channel TEXT DEFAULT 'alipay'` 的幂等迁移
   - _需求：3.1_

- [ ] 6. 更新订单创建与查询接口
   - 修改 `server/routes/orders.js` 的 `POST /api/orders/create`：从请求体读 `pay_channel`，校验必须为 `wechat` 或 `alipay`，缺失时默认 `alipay`，并写入数据库
   - 修改 `server/routes/admin.js` 的 `GET /api/admin/orders`：返回字段包含 `payChannel`
   - _需求：3.2, 3.3, 3.4_

- [ ] 7. 管理后台订单列表展示支付渠道标签
   - 修改 `admin.html` 订单审核表格，在"金额"列后插入"支付方式"表头
   - 修改 `js/admin.js` 渲染订单行时根据 `payChannel` 值输出对应标签：`wechat`→💚 绿底"微信"；`alipay`→💙 蓝底"支付宝"；空值→灰底"未知"
   - 在 `css/style.css` 追加 `.pay-tag-wechat`、`.pay-tag-alipay`、`.pay-tag-unknown` 三个标签样式
   - _需求：4.1, 4.2, 4.3, 4.4_

- [ ] 8. 本地联调与降级兜底验证
   - 本地启动 `server` 并打开充值页：验证 Tab 默认选中微信、切换后图片正确、刷新后偏好记忆生效
   - 人为破坏 `wechat_pay.jpg` 路径验证降级占位文案与 alipay 回落逻辑
   - 使用真实/模拟订单走完"下单 → 上传凭证 → 管理后台审核"全链路，确认 `pay_channel` 字段在三端（前端、DB、后台）一致
   - _需求：1.7, 3.3, 4.1-4.4, 非功能性要求全部_

---

## 完成标准
- 上述 8 项全部 ✅
- 双码切换在 recharge.html 和 paywall 弹窗两处表现一致
- 管理后台能按支付渠道区分订单，便于对账
