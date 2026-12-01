# 内容与引擎合同

离线核对从仓库实际注册读取 30 项旧测试、5 项精品候选、6 项独立研究，共 41 项。`scope/id` 处理五个重复裸 slug。旧库只报告 199 个题位、802 个选项和已有结果键。独立研究分别保留稳定题项、记忆的轮次及词符、双席位的提示与 `selection` 版本、决策的单个条件与 `interaction` 版本。工具确认权利来源与验收夹具实际存在，权利状态保留待审和仅隔离候选。 [生成器](../../../../scripts/inspect-content-contracts.mjs) · [夹具](../../../../tests/ci/content-contracts.test.mjs)

合同作为只读开发核对。前端继续使用原题库、运行器与独立控制器。存量和精品共用加权答题生命周期，各自的真值及报告策略独立。正误口径和量表口径分开。双席位及决策只有本次选择提示，不形成分数或历史。任何未来放行继续核验发布包、旧历史处理及正式内容许可。

冻结 `c5fdc5a` 生成 64,846 字节，SHA-256 `07b50e4b97e4000f2f5dce3686ed98d183d3b52866f223ab8707cc97873ee4ed`，与早期隔离生成一致。五项定向检查覆盖重复基础键、题项键、正误键、词符及独立版本形状。临时移除已知夹具时退出 1 并指出缺失文件。 [通过](content-contracts.tap) · [夹具缺失](missing-reference.stderr)

```sh
node --experimental-default-type=module scripts/inspect-content-contracts.mjs
node --experimental-default-type=module --test tests/ci/content-contracts.test.mjs
```
