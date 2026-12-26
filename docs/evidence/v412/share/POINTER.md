# 键盘与指针混用、延迟下载

进入报告后用键盘打开分享，按 Tab 聚焦勾选框。对比鼠标点击和 Playwright 触控模拟，在勾选框中心、说明文字分别原坐标连按两次。两个坐标只在第一次操作前测量，第二次直接复用，不会按新布局重新定位。两次点击之间读取同一位置命中的元素。只记录受控 Chromium 与 WebKit 的浏览器行为，WebKit 的触控模拟可转成带 mouse 类型的点击事件。没有使用手机真机。

虚构答卷为狐狸 `3421422313` 与九并列 `3443422143`，根字号 200%，视口 568×320 和 320×568。脚本采集的 `clicks` 各列依次是动作或标签名、浏览器是否信任、指针类型、是否匹配 :focus-visible、点击 detail。下载通过浏览器 download 事件确认，意外下载另记文件名、失败原因及实际字节数。应用内部程序触发的下载链接点击会另记为非用户点击。延迟场景仅推迟真实 PNG 编码回调，在按钮禁用期间按一或两次 Shift+Tab 移到勾选框或返回按钮后放行，核对焦点、控件位置、面板及窗口滚动量。

## 初稿

制品清单 SHA-256 为 `4e38b7208f36e746a83d23fce992e9e60bda0dd537d5a0b044fb9609b1d98e37`。16 组勾选框中心的连按全部偏离预期，12 次意外下载角色卡，另外 4 次为 WebKit 竖屏命中空白，未撤回勾选。16 组按说明文字的对照全部正常。16 次主动下载在焦点已移走的情况下，完成时都保持原焦点与位置。Chromium 横屏实例如 `draft/chromium/568-nine-touch-checkbox-twice.png`，日志为 `draft-0.log` 与 `draft-1.log`。每个组合的主动下载固定为 2 次，其余为非预期文件。均为本机浏览器下载，未对外发送。

Chromium 横屏在 (40,311) 按下勾选框时，先前的 Tab 让它仍匹配 :focus-visible，第一次按下后滚动把按钮移到原坐标下，第二次按下触发角色卡下载。WebKit 横屏在 (38,311) 也会发生。点击说明文字时，转发到勾选框的 click 可带 detail 0，不能单独据此判断键盘操作。

## 复跑

从项目根目录运行。预设 QA_BROWSER_DIR 与浏览器路径，BUILD 指向候选制品，D 指向本段脚本目录。设置 MQ_POINTER_HOLD=1 时额外测试在空格键按下、尚未松开时指针介入，记录第二次点击后、松开空格前的状态。复核初稿时以 MQ_POINTER_HOLD=0 运行。发现混合输入或异步位置问题时，程序在输出所有样本后以状态 1 结束。

```sh
for i in 0 1; do
  MQ_POINTER_HOLD=1 MQ_INTERNAL_WEBKIT=$i node "$D/pointer-transfer.mjs" "$BUILD" "$D/retest" > "$D/retest-$i.log" || exit 1
done
node "$D/pointer-results.mjs" "$D/retest-0.log" "$D/retest-1.log"
```

## 修订稿复测

制品清单 SHA-256 为 `be7c1e36c6db783fb9a72e0d93665d7d53afab771da34d11ea70647654ed8d44`。Chromium 141.0.7390.37 与 WebKit 26.0 依次执行，在原 32 组基础上增加 16 组按住空格再介入鼠标或触控。全部 48 组原位勾选再撤回，未产生意外下载。两种位置的焦点转移各 8 次，16 次主动下载均完成，未抢焦点、未挪动页面。日志为 `revised-0.log` 与 `revised-1.log`。可对照 `revised/chromium/568-nine-touch-checkbox-twice.png` 与 `revised/webkit/568-nine-share-back-{waiting,complete}.png`。

指针操作下保留原位置，用户可能需要继续滚动查看范围，这是为避免控件移到同点连按位置而采取的取舍。纯键盘操作的范围可见性独立检查。
