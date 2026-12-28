# MQD-253 · 准备收起时，新摘要意外出现

V4.31 的修复只挡住回车的重复按下。本次先测不同的输入方式。收起已经展示的结果是隐私操作，替换后的结果不能由同一次操作展示。优先处理可以直接复现的披露问题，再查混合建议的复制提示。

固定入口 7f9d26f、五项 8bd6e330，Chromium 141，375 × 812。第一页面先主动保存狐狸，再作答得海豚，打开核对按钮。按住空格或按下鼠标准备收起狐狸。在松开前，第二页明确确认用狼替换狐狸。两组中原页都收到可信的 storage 事件，先要求重新核对。松开才收到 click，这次点击却在同一个按钮上展开了狼。按键事件、焦点、历史摘要散列和再次主动核对见[改前记录](before/record.jsonl)。跨页次序为有意安排，不能推断用户出现频率。

- 空格 [撤回后](before/space-revoked.png) 和 [松开后](before/space-released.png)。
- 鼠标 [撤回后](before/mouse-revoked.png) 和 [松开后](before/mouse-released.png)。
- [核对按钮轮廓](before/space-focus.png)还向上覆盖了提示行的最后 6 个 CSS 像素。桌面在[实际回退](../v431/rollback/return-released.png)也能看到。

## 两个入口，三次实现

- 报告摘要和首页进度的查找都要主动打开。首页从灵魂动物进度开始，另一页勾选保存沟通风格进度。原版[松键](draft-before/space-released.png)和[触摸结束](draft-before/touch-released.png)都意外出现两个测试名。见[按键和鼠标](draft-before/record.jsonl)、[模拟触摸](local/touch-baseline.jsonl)。
- 首稿记录收起意图，但中间敲一次 Shift 就丢失。[松空格又出现狼](local/modifier-before.jsonl)。
- 二稿五项 e14d3668 记住了原按钮，[同节点](local/second-same-button.jsonl)正常。独立复核在另一页再完整作答幸福来源并主动保存摘要。本机历史刷新，原按钮脱离页面，焦点移到新按钮。普通松键没事，但同一次按压发生重复按键后，[松键又出现两个名称](draft-before/repeat-released.png)。[顺序记录](local/rebuilt-before.jsonl)含两次存储事件、节点身份和焦点。将条件移入 320 × 568、大字 200% 的回归，测得读取次数从 26 增至 31。
- 三稿在每个查找入口保留本次空格的收起意图。键盘松开时若已经收起，取消此次默认激活。指针按下时单独记住按钮，取消时解除。没有全局延时，也不拦截独立键盘点击。提示与核对按钮之间加 8 px。

## 最终复验

在 2efd8c2 上改动 productHistory.js、product-candidate.css 和两套浏览器测试，文件列表见 MQD-253。五项清单 2b5a4694，十二项 6e81b67e。Node 22.24 下 110 项通过。下面的脚本在源码根目录运行，FIVE、V32 指向相应制品，输出参数均用独立新路径。模拟触摸通过 Chromium 输入接口派发。没有访问真实设备。

```sh
node --test --test-concurrency=1 tests/ci/{product-storage,quiz-attempt-lifecycle,product-content,workbench-runtime}.test.mjs
node tests/ci/product-history-remove-browser.mjs "$FIVE" .
MQ_INTERNAL_WEBKIT=1 node tests/ci/product-history-remove-browser.mjs "$V32" .
node docs/evidence/v434/release.mjs "$FIVE" . "$OUT1" verify
MQ_HOLD_MODIFIER=1 node docs/evidence/v434/release.mjs "$FIVE" . "$OUT2" verify
node docs/evidence/v434/draft-release.mjs "$FIVE" . "$OUT3" verify
MQ_TEST_TOUCH=1 node docs/evidence/v434/draft-release.mjs "$FIVE" . "$OUT4" verify
node docs/evidence/v434/replacement.mjs "$FIVE" . "$OUT5" verify
```

| Chromium 141 的核对场景 | 结果 |
| --- | --- |
| [报告](after/record.jsonl)和[中途敲 Shift](local/modifier.jsonl) | [焦点轮廓](after/space-focus.png)距提示行 2 px。[松键](after/space-released.png)和[鼠标松开](after/mouse-released.png)都仍要求核对，再按空格可展开狼。 |
| [首页进度](draft-after/record.jsonl) | [松键保持收起](draft-after/space-released.png)，[再次主动打开](draft-after/space-fresh.png)才出现新名称。 |
| [模拟触屏、移出和重复](local/touch.jsonl) | [松手](draft-after/touch-released.png)有原生 click，列表仍隐藏。取消触摸、鼠标移出、空格重复均未展开，再次点按有效。 |
| [重建按钮](local/rebuilt.jsonl) | [重复后松键](draft-after/repeat-released.png)仍收起，[主动重开](draft-after/repeat-fresh.png)正常。两页读取存储原文与写入后一致。 |
| [大字读数](local/five-history.jsonl) | 额外读取 0，查找写入 0。保留取消删除、同页过期、刷新和主动续答断言。 |

[十二项 WebKit 26](local/v32-history.jsonl)的历史删除和大字进度查找也通过，重建后的松键同样未多读。五项 WebKit 两页实答与正式 CI 分列核对。

[55efe6d](https://github.com/QingShanLianJiuYu/MindQuiz/commit/55efe6d248207dd26f07143f3dcd2b761c880d20) 的五项 2b5a4694 在 WebKit 设置 MQ_INTERNAL_WEBKIT=1，复验[报告](local/webkit-release.jsonl)和[进度](local/webkit-draft-release.jsonl)。空格松开和鼠标释放都未展示新记录。该内核两例鼠标都有 pointerup，但未产生最终 click。Chromium 的鼠标及触摸记录另证实收到原生 click 时仍保持收起。
