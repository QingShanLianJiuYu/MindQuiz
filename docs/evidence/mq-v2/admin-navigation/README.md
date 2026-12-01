# P04-R04 管理侧栏键盘与窄屏退出

基线为 `e8964f7`。实际 Chromium 在 1280×900、390×844、320×780 的 Tab 顺序跳过五个侧栏动作和退出登录。窄屏还隐藏包含退出的整个区块。 [基线浏览器](baseline.jsonl)

提案把五个管理页面动作及退出改为原生按钮。进入当前页面的按钮同步原有视觉选中状态和 `aria-current`，仍通过相同数据读取操作渲染。启用键盘焦点线。窄屏按两行三列展示六个动作，触控高至少 44 像素。桌面的“回到主站”仍为原链接，窄屏沿用原有隐藏范围。

原生禁用状态在退出请求期间拦住重复输入。拒绝退出时保留原提示，关闭提示后复焦退出按钮，以便立即重试。合法退出仍走原有当前浏览器 Cookie 清除和重新加载；重新显示登录时把焦点移到登录表单，随后 Tab 进入账号字段。方案无需额外登录状态、令牌或页面存储。

- 三种实际 Chromium 视口均能顺序 Tab 到六个按钮。Enter 和 Space 每次仅激活一个面板、发出一次现有 GET。两个窄屏视口在全部五个面板里保持操作可见。桌面旧链接仍在键盘顺序中，原地址和新窗口行为属性一致。
- 每个视口的合成退出先挂起并拒绝，再成功重试。等待时键盘和实际模拟鼠标／触摸重复均未产生第二笔并行请求。错误后按钮可重新聚焦，成功后登录表单获得焦点。另测访客和普通账户界面只读取会话状态，未请求任何管理数据。
- 原有管理浏览器检查通过。`auth.js`、`api.js` 以及从 `renderTab` 开始的全部管理数据操作逐字节一致。验证以及受控的两次退出先由环回合成浏览器夹具控制，常规界面测试使用相同的空 CDN 响应。 [提案浏览器](integrated-400a979.jsonl) [原管理浏览器回归](inherited-admin-browser.log) [范围和哈希](summary.json)

源改动只在 `admin.html` 与 `js/admin.js`。正向和反向比较均对齐精确目录。

补丁在正式候选的父提交 `df5a3f7` 归档中应用后，与候选 `400a979` 两份相关文件完全一致。精确候选重复跑三种视口和两种会话门槛，原始观察与提案逐字节一致。 [精确候选复验](integrated-400a979.jsonl)

另从 `400a979` 归档和 `--admin` 的 21 文件制品实测。SQLite 真实迁移，生成两个合成角色，没有触发订单或积分写入。320px 和 1280px 下，管理员登录返回 200，键盘触发一次实际订单列表读取。再用 Space 退出，一次真实请求返回 200，焦点回到登录表单，Tab 到首个输入框。该浏览器后续会话与管理请求均为 401，合成普通账号独立校验为 403。令牌及凭据不进入输出。此次验证只覆盖当前浏览器退出及现有接口授权。 [真实 SQLite 和浏览器](real-api-browser.jsonl)

Chromium 强制颜色初检发现 `400a979` 可见焦点仍在，但已选项离开焦点后失去视觉标记。`6efc834` 只改已选项的小标记。真实本机审计面板中，320px 的浅色、深色环境均有 3px 系统文字色标记，无焦点的已选项与未选项可视觉区分，退出按钮仍有独立焦点边界。 [精确文件与两种色彩](forced-colors.json) · [浅色](active-marker-light-320.png) · [深色](active-marker-dark-320.png)

独立 Linux WebKit 26.0 在 320×600 实际完成合成管理员登录、审计读取、真实触控退出和后续 401。按键后焦点较慢出现的问题已分开测量。`6efc834` 的旧通用过渡使焦点轮廓在 0ms 为 0px，51ms 约 0.27px，300ms 达到 2px。`72cb74f` 将过渡限定到原有视觉效果，同样场景在第一次取样即为 2px，之后保持。稳定状态截图一致。仅 Linux WebKit 模拟窄屏，仍需真实 Safari、设备及读屏。 [独立操作](independent-native.json) · [精确前后取样](focus-onset.json) · [WebKit 实际显示](webkit-focus-320.png)

`400a979` 的完整 22 个进程均通过。`72cb74f` 又分别完成真实合成账号的 WebKit 退出和 Chromium 深浅强制色彩复验。 [400a979 完整进程](../initial-bootstrap/final/final-regression.json) · [72cb74f WebKit](independent-native-final.json) · [72cb74f 强制颜色](forced-colors-final.json)

`72cb74f` 自己的 22 个精确回归进程均退出 0。19 个默认文件与前版字节一致。明确选择管理员的 21 文件中仅 `admin.html` 变化，API 源码字节一致。 [精确全量](final/final-regression.json) · [退出记录](final/final-exits.jsonl) · [校验清单](final/verified-manifest.json) · [管理范围](final/opt-in-admin-diff.json)

复现可创建空目录，将 `400a979` 解包至其中的 `source/`，安装该源码在 `source/server/` 的锁定依赖，再运行下列命令。两个脚本均仅启动短期环回服务，可用 `QA_BROWSER_DIR` 和 `MQ_CHROMIUM_EXECUTABLE` 指定已安装的浏览器工具。 [真实 API 复验脚本](admin-session-browser.mjs) · [失败与按键夹具](admin-nav-browser.mjs)

```sh
node source/scripts/stage-public-site.mjs public --admin
RUST_LOG=error,schema_engine=info node /path/to/admin-session-browser.mjs .
```
