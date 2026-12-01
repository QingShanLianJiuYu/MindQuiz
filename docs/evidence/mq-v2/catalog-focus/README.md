# 游客目录刷新与键盘焦点

`6ecf3bd` 完整归档的旧键盘首项在对话框开始按钮等待超时。其余 20 进程通过，保留原非零退出。对冻结 `b6bb64e` 与 `6ecf3bd` 分别延迟返回本机合成游客 401，可稳定看到已聚焦的开始按钮被重新渲染，焦点落回 BODY，可信 Enter 无法打开测试。第二项独立证据先打开介绍，在模态框期间刷新，焦点仍留在标题，但 Escape 关闭后返回旧 DOM 引用并最终落回 BODY。正常时序的六次重复通过，说明缺陷依赖刷新时机。 [首次完整运行](../../p03-r07/full-report/inherited-initial/exits.jsonl) · [目录前测](reproduction.jsonl) · [返回前测](return-focus-reproduction.jsonl) · [原样短重跑](unchanged-retry-exits.jsonl)

`8adbf7f` 给旧开始按钮稳定 ID。重新生成目录时若它原本有焦点，则在对应新按钮恢复。对话框仍有焦点时重生成不抢焦点，关闭时如果旧打开控件已移除，则按稳定 ID 找到同一控件。两项无变更精确归档实测通过。活动质量门在一次合成访客流程验证两次真实匿名刷新，并检查键盘照常进入、退出及无历史或额度写入。 [精确目录](card-focus.jsonl) · [精确返回](modal-return.jsonl) · [新增固定测试旧版失败](before.jsonl) · [修订通过](after.jsonl)

WebKit 在 `cce38ef` 和 `fbb5324` 的两个独立归档实测，相同原生 Tab 到非首项卡片、两次合成游客请求、打开及返回。两种失焦精确复现，修订归档显示相应原生焦点。没有网络写入。 [WebKit 原始证据和复现](webkit/README.md)
