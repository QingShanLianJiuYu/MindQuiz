# MQD-136 首测 · 两页同时显示成功，但历史只保留一条

任务基线 `66b44b4effbc7648dfdba96e96d67641d7657328`。本轮只读使用 [MQD-135 组合试作](../../v33/combined/README.md) 的五项 A 与十二项 C。各场景独立创建浏览器上下文，甲、乙页同源，通过实际答题和按钮操作写入合成摘要。未替换存储、浏览器锁或业务函数。两引擎均通过清除及替换交错，两次首次保存却均显示成功。该交错受浏览器调度影响，不能据此估计发生概率。

| 场景与日志名 | Chromium 141.0.7390.37 | WebKit 26.0 |
| --- | --- | --- |
| A · initial | 双成功，仅留海豚，退出 1 | 双成功，仅留狐狸，退出 1 |
| C · internal | 双成功，新页只读到狐狸，退出 1 | 双成功，新页只读到狐狸，退出 1 |
| A · held | 持锁仍写入狐狸，退出 1 | 持锁仍写入狐狸，退出 1 |

- 甲先保存海豚，再完成狐狸，在替换确认期间乙页清除或确认保存狼。甲再确定，两页均读到乙的决定，甲被告知历史已有变化且可重试。C 还从新开页面核对了空历史或狼的历史详情。
- 首次保存前两页存储均为空。两页在各自的保存按钮上按住鼠标，再并发松开。甲、乙均未出现确认框，都显示已保存且按钮停用。读取同一存储键仅见一条，无论保留哪个角色都不满足断言。若浏览器按先后执行且后到者出现替换确认，驱动选择取消，仍要求只有一页成功。
- 单独用乙页持有同源 `mindquiz.p02-r01.history` 排他锁，甲仍保存成功。旧版在忙碌拒绝断言处失败，释放后重试尚未运行。锁仅能协调使用同一把锁的写入方。旧版并存、无 Web Locks 的环境和跨设备同步均无此保证。

## 复验

Node 22.23.5、Playwright 1.56.1。原始标准输出和错误按 `{chromium,webkit}-{initial,internal,held}.{jsonl,stderr}` 保存。首行 digest 为实际制品清单的 SHA-256。当前环境已单独加载用户目录的动态库，跳过系统库登记表探测，两引擎均真实启动。以下每条用 `B=0` 和 `B=1` 各跑一次，驱动版本见下表。可将 COMBO 指向 [prepare.sh](../../v33/combined/prepare.sh) 重建的外部空目录。

```sh
COMBO=/workspace/work/studio/combined3
T=tests/ci/product-summary-conflicts-browser.mjs
MQ_INTERNAL_WEBKIT=$B timeout 75s node "$T" "$COMBO/trial" "$COMBO/source"
MQ_INTERNAL_WEBKIT=$B timeout 75s node "$T" "$COMBO/C" "$COMBO/source"
MQ_INTERNAL_WEBKIT=$B timeout 75s node "$T" "$COMBO/trial" "$COMBO/source" --held-lock
```

| 驱动 | SHA-256 | 历史还原方式 |
| --- | --- | --- |
| held | `79ee00660482e980a170e9b695e47d7e46da294a3536b65d110881bc1af74e9f` | [四场景驱动](../../../../tests/ci/product-summary-conflicts-browser.mjs) |
| internal | `c7916989875f0ee74b8898b0143a0c98ad894ec8ee05c0f44c501866ff51a7d8` | 从 held 的外部副本应用 [internal-driver.patch](internal-driver.patch) |
| initial | `c91354d48f2dec62238bc3adbcbcf6824ff0db25f8cd7643aa8762a4c8409015` | 从 internal 的外部副本继续应用 [initial-driver.patch](initial-driver.patch) |

已逐个用 `git apply --check`、`git apply`、`cmp` 核对两次还原，均退出 0。后续回归使用完整驱动。省略外部源码参数时，由当前仓库对应的启动器校验制品。
