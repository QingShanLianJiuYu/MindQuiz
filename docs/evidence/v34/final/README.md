# 从答题到续答的实测记录

[Windows 快速体验](../../../RC15.md) · [渲染实屏](../../../../README.md) · [本机命令与退出码](regression/results.json) · [制品清单](profiles.json) · [托管作业](hosted.json)

| 复核对象 | 固定版本 | 托管记录 |
| --- | --- | --- |
| 产品及工作台 | `fa321db633f268429f3724c748eed70d2c4785c0` | [Linux 六项](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/49004004285) · [Windows 产品](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/49004006918) |
| 固定到该产品的复建脚本 | `9d3696e8a93eddee452d56487f9818238e387994` | [Windows 六个入口](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/49004383407) |

## 如何复验

1. 在独立目录检出产品，按 [results.json](regression/results.json) 的命令安装锁定依赖、构建与校验五、六、十二项和两份单项。Node 22.23.5、Playwright 1.56.1、Chromium 141、Linux WebKit 26。56 个进程退出 0，其中核心测试 235 项。目录外用 QA_BROWSER_DIR 指定 Playwright。实屏及下载见 [tour](tour/tour.jsonl)。实际选择后生成的狐狸角色卡为 1,069,958 字节，默认邀请不带角色。
2. 在脚本提交执行 `pwsh -File tests/ci/rebuild-candidate.ps1 -Scope five` 和 `python3 docs/evidence/v34/final/ctrl-c.py five`，另测 six、v32、night-shop、resume-task、workbench。[Windows 作业](windows.json)前五条来自该检出本身，后六条从产品提交复建。六条清单与 [Linux](local.json) 一致。入口 200、其他主机 403、写请求 405、私有文件 404。Linux 六次 Ctrl+C 均停止监听、关闭后返回 0。脚本 GitHub [回读摘要](remotesha.log)与 RC15 一致。未验证负责人设备。
3. 由源码执行 `node tests/ci/product-short-screen-browser.mjs ../a` 与 `node tests/ci/product-short-screen-browser.mjs --candidate ../shop`，以 `MQ_INTERNAL_WEBKIT=1` 切换引擎。文泉驿单独复测[四次](nav/final-wqy/)。额外交互的 [14 个退出码](interactions/exits.json)及逐次输出与产品构建分开保存。verify、stress、repeat 在 [trial](../access/trial/)，调用见 [extra.sh](interactions/extra.sh)。matrix 依次接收构建目录、输出目录、different、引擎名。session 按稳定 ID 实答十二项中的两个会话测试。测试脚本保留原工作路径，换机器时替换外部构建和工具目录。

## 发现、取舍与回退

- **MQD-146 至 149**　[短屏](../mobile/README.md)和[回退、字号](../verified/README.md)的断言已重跑。按钮随题目排列，连触判断使用原始触点。允许大字时纵向滚动。相隔 350 毫秒内、半径 6 像素内的刻意同点改答可能需再点一次。原始不通过的托管记录仍可查阅。
- **MQD-150**　[三轮对照](../access/README.md)。并列结果通过原报告按钮跳转，不复制分享或计分逻辑。两引擎合计 16 次正常、4 次同点复按、16 次刻意压到目标或长按，36 组都通过。C 另用关系安排、暮色车站各选四项并列，两引擎仅出现「跳到分享预览」，未写入存储、下载或发送外部请求。
- **MQD-151、152**　方向变化时只让被挡住的键盘焦点滚入可视区。A、小店与工作台核实单次注册和滚动。320、375 宽与 150%、200% 字号各对照两引擎的 [WebKit](interactions/matrix-webkit.jsonl) 和 [Chromium](interactions/matrix-chromium.jsonl)，16 组均通过。回退时先恢复位置再检查矩形与实际命中。保留初版延迟与小数像素超界记录，不承诺真实设备的响应上限。
- **MQD-153**　导航按空间换行。文泉驿环境 25 个宽度、两档字号、两引擎合计 2,200 次宽度检测、400 次焦点与 48 次独立链接激活通过，见[尺寸及限制](nav/findings.md)。复用页面时 [WebKit 内部错误](nav/follow-webkit.log) 单列，未当作已解决。MQD-119 继续待独立浏览器验证。
- **MQD-154**　[跨报告版本实答](draft/README.md)保留 6 个或 7 个原选项。新旧版本均能继续，完成后清除草稿。仅适用于同源、相同题库与计分。模拟时钟到 24 小时时重开失效。多标签页同时答题的存储冲突另列 MQD-155，本版本请一次只用一页。
- 这些改动不增设服务或持久化字段。保留 [805130e](../mobile/README.md) 与 [0a2c541](../verified/README.md) 供隔离比较。恢复时用对应版本的源、构建和启动脚本成套复现，不给旧签收自动换版。未启用生产、支付、公开分享或正式发行。首发仍需 MQ-001 至 MQ-005、真机、观察和负责人签收。
