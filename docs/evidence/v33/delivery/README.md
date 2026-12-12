# MQD-125 · 负责人主动复建

[Windows 使用说明](../../../RC15.md) · [五项首发决策](../../../RC21-RELEASE-DECISIONS.md)

开工与目标内容固定为 `88ad931188ad04a1eaab490e167144fd4a151fbe`。脚本和测试独立演进。脚本始终核对三份 [V3.2 清单](../../v32/final/profiles.json)中的所选摘要。原 Windows 作业仍另外构建其当次 HEAD 的十二项。导航修复使当次 HEAD 的十二项清单不同于固定内容。

## 故障与修复

- [本机首测、修复和精确回归](first-attempts.jsonl)记录实际命令及退出码。初次默认 npm 缓存写入失败，改到本次独立目录。测试脚本初次把响应赋给只读的 `$HOME`，改为独立变量。Linux 上 `80990fc` 的三种范围均能启动。
- [Windows 48990962753](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/48990962753/job/150685131552) 在 `80990fc` 上完成原有五条验证。新增负责人路径退出 1。[原日志节选](48990962753.log)保留了系统临时目录的短文件名与真实路径差异。CLI 获取日志时重定向被拒，使用 GitHub 连接器按 job ID 读取。改用 Node 的 `fs.realpathSync.native` 解析临时目录，与打包程序使用的原生路径一致。外置新目录与真实路径断言均保留。

## 复验方法

受测脚本及用例来自 `65811a7c0f022968c8ff182dd7208201424fcebb` 的 `git archive`，只解出脚本、用例和对照清单。另用 GitHub Contents API 读取同一版本原始脚本，与本地逐字节 `cmp` 退出 0，SHA-256 为 `eec06dc90858ee40878f774c60696b044b419491e0c25bff335e29c31d2423bf`。触发脚本时，验证所需的干净完整源码由脚本再次从 GitHub 取回。

Linux 使用 PowerShell 7.4.19、Node.js 24.22.3、Git 2.56.1，临时目录含中文和空格。以下命令从项目根目录复现。最后一项在 Linux 伪终端中发送 Ctrl+C，检查环回端口关闭，并确认仅测试临时目录清理成功。负责人脚本自身不删文件。

```sh
pwsh -NoLogo -NoProfile -NonInteractive -File tests/ci/rebuild-candidate.ps1 -Scope five
pwsh -NoLogo -NoProfile -NonInteractive -File tests/ci/rebuild-candidate.ps1 -Scope six
pwsh -NoLogo -NoProfile -NonInteractive -File tests/ci/rebuild-candidate.ps1 -Scope v32
python3 docs/evidence/v33/delivery/ctrl-c.py five
```

[Linux 实测输出](linux-final.jsonl)四项均退出 0。三份清单分别核验 46、52 和 92 个文件。三种范围均拒绝无效范围、重定向工作树、生产环境和缺失的 Git。实包首页 200，错误 Host 403，POST 405，收据、启动脚本和复建脚本均 404。五项实包另验终端 Ctrl+C 和临时目录回收。

[Windows 48991344177](https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/48991344177/job/150686378250) 在 `65811a7` 上完成。命令 `gh run watch 48991344177 --exit-status --interval 12` 退出 0。[六条实测](48991344177.jsonl)来自 Windows Server 2022、Node.js 22.23.5。前五条由原有 Windows 脚本覆盖 HEAD 的十二项，包括真实 CMD、损坏拒绝、恢复、并行端口与 Ctrl+C。第六条用 PowerShell 7.6.10 执行 `tests/ci/rebuild-candidate.ps1 -OldNodeDirectory $env:MQ_WINDOWS_OLD_NODE_DIR`，覆盖旧版 Node 拒绝、拉取固定内容并真实启动五项。GitHub Actions 两次运行的 artifacts 数均为 0。保留上游 checkout/setup-node v4 的 Node 20 运行时弃用警告。

## 反向评审

- 手工按多条命令构建容易取错分支或范围。复用原打包、静态清单和环回启动，在同一脚本锁定源码、依赖、范围及字节。没有新增业务、计分或数据库依赖。若以后更新受测内容，应同时复核这些固定值，不能自动跟随分支。
- 复建需要 GitHub 与 npm 网络、磁盘空间及允许本地脚本的系统策略。临时目录保留复建文件，用户需自行核对并删除。旧项目、账号及历史不迁移。撤回时停止服务，仅清理该次工作目录和测试用浏览器资料。
- 当前只验证受控主机。下一步由负责人在获准电脑依 RC15 复建、体验、停止并记录结果，或明确私有渠道的接收人、指定制品和目的地。MQD-116、真机、读屏及五项 P0 仍开放。
