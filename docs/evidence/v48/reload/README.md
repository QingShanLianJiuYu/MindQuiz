# MQD-194 · 单项刷新时显示新介绍

基线 `54e70be3bcaf4eb59b549da9324c4b4e7891318d`，两棵独立检出。Linux 本机，Node 22.24.0、Playwright 1.56.1、Chromium 141.0.7390.37 与 WebKit 26.0。仅虚构答卷。先在旧入口运行新增断言，再修改独立 D 入口。下面的摘要可区分本地补丁与日后的集成版本。

| 改后源码 | SHA-256 |
| --- | --- |
| scripts/content-workbench/start.js | 9cbb2f6b403e78904c0c9aff22bcf18b185f27b82406bc7d541ada29062c5090 |
| tests/ci/workbench-cases-browser.mjs | 626342edf7a6d6332242c5650828e788f177b3323e8fe8f905058ca1c3338896 |

## 复现与影响

320×568 独立雨声单项选 111111。三向并列，用 Tab 到「跳到重新测试」再按 Enter，在[报告底部](actions.png)刷新。答卷已清空，但 Chromium 把旧滚动位置应用到新的介绍。获焦标题位于屏幕上方，用户看不到测试名称和说明。[改前](before.png) y=-381..-325，[改后](after.png) y=93..149。[WebKit](webkit.png) 均为 y=92..148。两端下一次 Tab 都落在可见的开始按钮。见 [原观测](reload-before.jsonl) 和 [复验](reload-after.jsonl)。

独立入口在校验快照前将本页滚动恢复设为手动，让介绍页保留自身标题定位。未动内容、版本、计分、存储、工作台共享运行时及默认产品。逐字节比较三项，只有 internal/start.js 和相应清单变化，详见[差异和新旧摘要](diff.jsonl)。

## 受测边界

原有双引擎回归增加在报告底部刷新和检查标题焦点及可见性。保留加载图片、请求失败、答卷清空及持久化约束。表中是 320×640 触屏模拟刷新完毕后的 scrollY。

| 单项 | 每引擎答卷 | Chromium 改前 | Chromium 改后 | WebKit 改前与改后 |
| --- | ---: | ---: | ---: | ---: |
| rain-radio | 10 | 402 | 0 | 0 |
| resume-task | 6 | 404 | 0 | 0 |
| night-shop | 7 | 354 | 0 | 0 |

[改前](before.jsonl) Chromium 三项均在刷新断言退出 1，已聚焦但不可见，当次未继续模拟缓存分支。WebKit 三项均退出 0。[改后](after.jsonl) 两引擎共 46 份报告全部符合注册预期，6 组刷新和 6 组模拟缓存恢复均聚焦可见的介绍标题。新答卷计数 0，没有选中项或失败请求，6 次退出码均为 0。模拟缓存返回以带 persisted 的 pagehide 和 pageshow 触发，不能证明真实设备命中过页面缓存。未验证真机、个人设备和正式发布。

[工作台及隔离单测](units.txt) 32/32。五项、六项和 v32 的重建清单摘要与基线相同。两引擎实测五项和编辑器进题均未请求 D 入口且保留自动滚动恢复，见[隔离](scopes.jsonl)。五项、编辑器预览、独立雨声单项共 12 组 72 个焦点状态通过，见[复验](shared.jsonl)。

## 复跑

在受测源码根目录，按仓库锁定依赖设置 QA_BROWSER_DIR 与两引擎。E 是本证据目录，B 为对应检出的制品父目录，含已构建的 five 和 v32。OLD 是只含测试变更的旧入口制品父目录，NEW 是同一基线再加启动脚本修改后的制品父目录。两轮用不同外部目录。改前单独记录每条退出码。比较命令仅适用于这组单一入口差异。

```sh
npm ci --prefix scripts/candidate-build --no-audit --no-fund
node --test --test-concurrency=1 tests/ci/workbench-*.test.mjs
for id in rain-radio resume-task night-shop; do
  node scripts/build-workbench-candidate.mjs "scripts/content-workbench/examples/$id.json" "$B/$id"
  node scripts/build-workbench-candidate.mjs --verify "$B/$id"
  for w in 0 1; do
    MQ_INTERNAL_WEBKIT=$w node tests/ci/workbench-cases-browser.mjs --candidate "$B/$id"
  done
done
for w in 0 1; do
  export MQ_INTERNAL_WEBKIT=$w
  node "$E/reload.mjs" "$B/rain-radio" "$B/observations"
  node "$E/scopes.mjs" "$B/five" "$B/v32"
  node tests/ci/product-question-focus-browser.mjs "$B/five" "$B/v32" "$B/rain-radio"
done
node "$E/compare.mjs" "$OLD" "$NEW"
```
