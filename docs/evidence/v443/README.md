# MQD-271 · 旋屏后看清即将执行的操作

在 320×568 的灵魂动物第一题选择 D，Tab 到下一题或本机进度复选框，改为 568×320。原本只保护选项的旋屏监听器没有覆盖这两个操作。Chromium 和 WebKit 均保留键盘焦点却看不到控件。现在沿用原监听器，仅在答题区键盘焦点越界时滚动，复选框与所属标签一起显示。

| 键盘焦点 | 39f9bf0 | 651ff4e |
| --- | --- | --- |
| 下一题 | [屏外](next-question-before.png) | [焦点可见](next-question-after.png) |
| 保留进度 | [屏外](candidate-draft-before.png) | [带说明的复选框](candidate-draft-after.png) |

两套制品分别设置 MQ_INTERNAL_WEBKIT=0、1，运行 node tests/ci/product-short-screen-browser.mjs "$FIVE" 或 node tests/ci/product-short-screen-browser.mjs --v32 "$V32"。按制品源码版本提供校验器，使用同一份 651ff4e 测试文件。每次确认实际加载的 quizModal.js 与磁盘字节一致。各组常规与两倍字号分别来回旋转，检查原焦点、控件上下边缘及中心命中、已选答案和未授权时无写入。回到竖屏后按空格验证保存 D，或 Enter 进入未选的下一题。

六套清单中仅 js/quizModal.js 内容改变。V4.42 与新版本同址升降级后，进度、期限、两条历史均保留，四次下载图片成对一致。回退预检起初仍引用 V4.41 主程序摘要，在启动前拦截。两版 main.js 均经核实为 5edb713 开头，更新旧版期望后通过。
