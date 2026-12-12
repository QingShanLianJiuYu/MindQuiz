# MQD-159 · 用同一条命令进入双人练习

`bb4010969fa841d368becb7e8230dce7199bf31c` 第一次把 `pair-turn` 纳入复建脚本。[托管作业](../pair/hosted.json) · [原生 Windows](windows.json) · [本机 PowerShell](local.json) · [脚本 SHA-256](remotesha.log)

脚本只在明确指定 `-Scope pair-turn` 时取 `be2e3ad0f3bf5b5bc866e0a87c3197d854cfc75b`。既有六项复建入口仍取 `2d19c62`。默认仍为五项。选择双人练习后跳过 npm 和打包，在临时回环端口核验实际 HTML、模块、样式及插图共 15 个响应，按有序的路径、字节数及 SHA-256 清单计算摘要。摘要为 `0ed2d1ae4bb94f9a8f2371b26e25d2b70ccaee77368d768a55efaa1673453d5d`，与候选制品清单分别登记。

复用现有工具检查和隔离检出流程，增加一份资源清单的维护成本。改题、改图或更换脚本时必须重验。直接使用 Node 也能启动，详见[双人练习](../pair/README.md)。回到六入口版本可取 `2fe6fec`。不涉及记录迁移。

复跑时检出本页脚本版本，运行 `pwsh -NoProfile -File tests/ci/rebuild-candidate.ps1 -Scope pair-turn`。在支持伪终端的 Linux 机上把此处的 `ctrl-c.py` 保存到工作树外，从源码根目录运行 `python3 <脚本路径> pair-turn`。另测 five、six、v32、workbench、resume-task、night-shop。托管 Windows 测试包含旧版 Node 拒绝、七个前台入口以及包启动器的中断、占用端口及校验恢复。本机七个前台入口均实际按 Ctrl+C 并确认监听关闭。两者均不能证明负责人已在自己的设备上收到或试过。
