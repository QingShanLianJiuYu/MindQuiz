# 实施计划 —— 登录入口视觉优化（方案 A · 极简低调款）

- [ ] 1. 改造未登录态按钮 DOM 与文案
  - 编辑 `js/userCenter.js` 中 `renderBadge` 函数的未登录分支（第 21 行附近），去掉 `fa-gift` 图标和"登录领 100 积分"文案，替换为纯文字 `登录`
  - 为新按钮添加 `class="login-btn-ghost"`、`aria-label="打开登录窗口"`、`data-action="open-login"` 属性
  - 保留原有的点击事件绑定逻辑，确保点击仍触发 `open-auth-modal` 事件（mode: login）
  - _需求：1.2、1.4、4.3、5.1_

- [ ] 2. 新增 `.login-btn-ghost` 描边按钮样式
  - 在 `css/style.css` 末尾追加 `.login-btn-ghost` 类：白色/透明背景、1px `#a78bfa` 描边、紫色文字 `#7c3aed`、圆角与顶部导航 Tab 协调、字号与现有导航项一致
  - 添加 `:hover` 状态：背景变为 `#f5f3ff`，描边变为 `#7c3aed`，不含阴影放大等促销动效
  - 添加 `:focus-visible` 状态：2px 紫色 outline，保证键盘可达性
  - _需求：1.1、1.3、4.1、4.2_

- [ ] 3. 适配移动端样式
  - 在 `css/style.css` 中为 `.login-btn-ghost` 追加 `@media (max-width: 480px)` 断点规则：字号 13px、内边距 6px 12px
  - 确认 `#points-badge-slot-mobile` 下的按钮样式继承正常，不出现视觉割裂
  - _需求：2.1、2.2、2.3_

- [ ] 4. 登录弹窗内新增福利横条 DOM 结构
  - 在 `js/authModal.js` 渲染弹窗模板的位置，在标题下方、表单上方插入 `<div class="auth-modal__promo-banner" data-promo></div>` 容器
  - 该容器根据当前模式（login/register）动态渲染不同文案：注册模式显示"🎁 新用户注册即送 100 积分"；登录模式显示"还没有账号？注册即送 100 积分"并带切换链接
  - _需求：3.1、3.2_

- [ ] 5. 实现福利横条模式切换联动
  - 在 `js/authModal.js` 的 login/register 模式切换函数中，调用新函数 `updatePromoBanner(mode)` 同步更新横条文案与切换链接
  - 登录模式下横条中的"注册"链接点击后切到注册模式并刷新横条
  - _需求：3.2、3.3_

- [ ] 6. 福利横条样式
  - 在 `css/style.css` 追加 `.auth-modal__promo-banner` 类：淡紫色背景 `#f5f3ff`、紫色文字 `#7c3aed`、小字号非加粗、圆角、内含礼物 emoji
  - 保证不喧宾夺主（避免大号字体、强对比色）
  - _需求：3.4、4.1_

- [ ] 7. 更新冒烟测试文档
  - 编辑 `tests/points-e2e.md`，将第 18 行"登录领 100 积分"改为"登录"（描边按钮），同步校验步骤描述
  - 若有额外断言（如按钮颜色、图标），一并更新
  - _需求：5.5_

- [ ] 8. 本地回归验证
  - 启动 server，浏览器打开首页验证：未登录态右上角渲染"登录"描边按钮；hover/focus 表现正确；点击打开弹窗且顶部横条正确显示
  - 验证登录/登出切换：登录后显示积分徽章，登出后恢复新描边按钮
  - 缩小窗口到 ≤480px，验证移动端按钮尺寸
  - _需求：1.1-1.5、2.1-2.3、3.1-3.4、5.1-5.3_
