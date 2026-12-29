# MQD-260 · 减少启动时的临时文件

[原始失败和测量](../v436/README.md)发生在本地验源第二次解包。8d2ccf1 仍从指定提交独立复建，临时 tar 只包含构建用的 assets、css、js、构建器和 candidate-build。原提交与工作树、构建锁和生成字节的核对均保留。[打包实测](packages.json)记录 sourceArchiveBytes，三包共 190 个文件与 9132d66 相同。仅未压缩归档就少写 334581760 字节。实际所需空间还包括原检出、安装和解包。

在 8d2ccf1 的干净检出运行以下命令，OUT 指向仓库外已有的空目录。另验 [六套清单](profiles.json)和工作台七响应，与 9132d66 逐字节一致。浏览器端没有变更，[已知多级后退风险](../v436/webkit/README.md)仍在。

```sh
node --test tests/ci/candidate-provenance.test.mjs
for scope in five six v32; do
  node scripts/package-candidate.mjs "$scope" "$(git rev-parse HEAD)" "$OUT/$scope"
done
```

脚本 09d78c7 在远端逐字节读回，指南 8fa27a8。运行 [52570129081](windows.json) 验证 Windows 八入口，含独立 be2e3ad。产品提交的 Windows 运行 52569507672 构建了本次验源逻辑，当时的固定入口仍指向 9132d66，两次验收分别记录。

跨文档补测用狐狸 3421422313，附加角色后在同一标签访问幸福来源，再后退。Chromium 141 和 WebKit 26 都重新加载介绍，未显示报告或角色，未写入存储。两者 pageshow.persisted 均为 false，无法覆盖页面缓存恢复。Firefox 额外启动未能建立会话，无产品结论。

Linux PowerShell 7.4.19 逐一运行指南原命令。[启动核验](owner-guide.json)的三项均有浏览器 200、Ctrl+C、进程退出码 0、监听关闭及临时目录清理记录。探针见[清单](launch/plan.json)、[五项](launch/five/tour-chromium.jsonl)、[十二项](launch/v32/tour-chromium.jsonl)和[工作台](launch/workbench/workbench-v5-chromium.jsonl)。node docs/evidence/v437/assert.mjs 仅离线核对两版记录。本人 Windows 体验、真机和正式批准仍未签收。
两版复用[同一份焦点探针](../v435/launch/focus.mjs)，实跑文件末尾多一个换行。核验时补回该字节，比对计划中的 SHA-256。
