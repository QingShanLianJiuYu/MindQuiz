# MQD-253 · 准备收起时，新摘要意外出现

V4.31 的修复只挡住回车的重复按下。本次先测不同的输入方式。收起已经展示的结果是隐私操作，替换后的结果不能由同一次操作展示。优先处理可以直接复现的披露问题，再查混合建议的复制提示。

固定入口 7f9d26f、五项 8bd6e330，Chromium 141，375 × 812。第一页面先主动保存狐狸，再作答得海豚，打开核对按钮。按住空格或按下鼠标准备收起狐狸。在松开前，第二页明确确认用狼替换狐狸。两组中原页都收到可信的 storage 事件，先要求重新核对。松开才收到 click，这次点击却在同一个按钮上展开了狼。按键事件、焦点、历史摘要散列和再次主动核对见[改前记录](before/record.jsonl)。跨页次序为有意安排，不能推断用户出现频率。

- 空格 [撤回后](before/space-revoked.png) 和 [松开后](before/space-released.png)。
- 鼠标 [撤回后](before/mouse-revoked.png) 和 [松开后](before/mouse-released.png)。
- [核对按钮轮廓](before/space-focus.png)还向上覆盖了提示行的最后 6 个 CSS 像素。桌面在[实际回退](../v431/rollback/return-released.png)也能看到。
