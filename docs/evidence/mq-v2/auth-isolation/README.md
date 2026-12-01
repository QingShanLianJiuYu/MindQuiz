# 研究页与账户同步的边界

`fbb5324` 的入口静态引用共用账户模块。大五研究初次进入没有账户请求，但四种独立的受控信号可各触发一次 `GET /api/user/me`，包括持久化页面恢复事件、广播、存储事件和账户不匹配通知。Chromium 从当前 `no-store` 调研页面自然返回时加载了新文档，`pageshow.persisted=false` 且无 API 请求。持久化事件的红绿验证来自同一受控夹具。答卷内容在检测中没有发送。 [四项前测](auth-resync-browser-baseline.jsonl) · [自然返回](auth-bfcache-baseline.jsonl) · [实跑断言失败](before.log)

`659f25d` 让会话同步只适用于已启动或已经初始化的账户流。原进行中的登录、注册或退出仍使用既有串行处理。实际 Chromium 在四种信号下均为零请求；在同一夹具显式初始化时，初始读取和随后恢复各发一个同源请求。初次初始化未完成、已初始化、退出期间信号合并的原程序对照逐项一致。隔离真实账号及原隐私六项均通过。 [现行 QA 五条](after.jsonl) · [独立后测](auth-resync-browser-auth-only.jsonl) · [状态差异核对](auth-resync-state-auth-only.jsonl) · [账号](auth-guard-account.log) · [隐私](auth-guard-privacy.tap)

```sh
node --experimental-default-type=module tests/ci/product-auth-isolation-browser.mjs
```
