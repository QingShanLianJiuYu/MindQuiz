# MQD-260 · 减少启动时的临时文件

[原始失败和测量](../v436/README.md)发生在本地验源第二次解包。8d2ccf1 仍从指定提交独立复建，临时 tar 只包含构建用的 assets、css、js、构建器和 candidate-build。原提交与工作树、构建锁和生成字节的核对均保留。[打包实测](packages.json)记录 sourceArchiveBytes，三包共 190 个文件与 9132d66 相同。仅未压缩归档就少写 334581760 字节。实际所需空间还包括原检出、安装和解包。

在 8d2ccf1 的干净检出运行以下命令，OUT 指向仓库外已有的空目录。另验 [六套清单](profiles.json)和工作台七响应，与 9132d66 逐字节一致。浏览器端没有变更，[已知多级后退风险](../v436/webkit/README.md)仍在。

```sh
node --test tests/ci/candidate-provenance.test.mjs
for scope in five six v32; do
  node scripts/package-candidate.mjs "$scope" "$(git rev-parse HEAD)" "$OUT/$scope"
done
```
