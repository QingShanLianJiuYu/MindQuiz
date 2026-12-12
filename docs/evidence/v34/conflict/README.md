# MQD-155 · 两页答题时保住已保存的进度

当一页已答六题并回看第四题，另一页仍可能停在「开始答题」。旧版点击开始就删除了六题记录。现在旧页会重新显示记录，明确区分已答数和要回到的题号。手里的答卷仍可以继续完成。遇到冲突时停止覆盖，并提示另一页记录已保留。

- [旧页实测](before/)与[新页复核](after/)。[先后操作、同时开始、中间失败及跨版本](reproduction/checks.md)可分别复跑。首次开启保存的同步观测从旧版 16 组中 16 组两页都报成功，到修补版与下一版各 16 组均无此现象。测试是合成时序，无法推断真实发生率。
- 在 `c1fabe2ef4ede1503b24e5f957c0fbbfc37de7cb` 以 [A、C 双引擎回归](regression/)核对 9 个场景。本机 60 个进程退出 0，含 240 项核心断言。使用 Node 22.23.5、Playwright 1.56.1。外层目录建 `source` 工作树与制品兄弟目录，进入 source 后按 [results.json](regression/results.json) 顺序执行构建、校验和测试。`node tests/ci/product-draft-conflicts-browser.mjs ../a`，另测 ../c，设 `MQ_INTERNAL_WEBKIT=1` 测 WebKit。
- [托管](hosted.json)核对产品 Linux 六项与 Windows，脚本 `eefdaeaf0c2acd7db1501ffb6146af6ff7285269` 另验六个入口。[Windows](windows.json)和[本机回环及停止](local.json)的范围与[清单](profiles.json)一致。

## 保留的边界

只加一次读取无法解决两页同时开启的问题。等待锁后再写仍可能读到旧缓存。修订复用同一测试的记录，不引入跨页账号、服务端草稿或新的存储格式。按页面持有的原记录核对，浏览器提供 Web Locks 时抢占失败即停写。同一页快速更新合并到同一批。拒绝抢占可能要求用户先返回再继续保存。无锁时只有快照比较，无法保证并发原子性。旧版也不遵守新版的锁。不要在新旧两版同时编辑同一份答卷。

[后续字号与计分](../score/README.md) · [早期证据](../final/README.md)。回退保留原题库和草稿格式，仍须提醒旧版多页风险。真实 Safari、实体手机及隐私签收另验。
