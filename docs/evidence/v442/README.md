# MQD-269 · 按住退出键时读完确认内容

答题时首次 Escape 打开确认并聚焦「继续答题」。此前同一次按住产生的第二个 keydown 触发了取消，松开后再按反而重新打开。未发生草稿删除。现在只在产品答题确认框中忽略这次重复，用户松开再按可以回到原选项。

[两版原始事件](held.json) 取自 `MQ_INTERNAL_WEBKIT=0 node docs/evidence/v442/escape.mjs "$FIVE" before` 和内核 1，修后使用新制品与 after。均从触摸保存 C、B 开始，核对两次按下、松开后新按、初始焦点、真实下载的 candidate-entry.js 摘要及锁下草稿全文。早期 WebKit 探针未指定运行环境使用的启动路径，缺库未能启动。按现有环境匹配可执行文件后才计入覆盖。

同一份 product-draft-conflicts-browser.mjs 以另两题选择 C、D 验证键盘取消，再主动退出并在另一页撤回草稿。修前 five Chromium 46/47，仅 exit-continue 失败。修后 47/47。存储、生命周期和构建测试共 99 项通过。
