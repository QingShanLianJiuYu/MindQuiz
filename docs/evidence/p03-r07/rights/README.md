# P03-R07 · 存量品牌、角色与来源定向复核

基线为 `55625169d5ee5f495881560b7eb6c5ef2986f016`。检查 30 项存量目录标题与描述，确认四项直接使用第三方品牌、方法名或角色名的内容，并复核语义相邻的 `ei-person`。P01 的盘点已登记题数、分型、并列分布和候选处置。R07 已有的人生电影与压力应对证据保留。本报告新增冻结源段指纹、官方方法边界、浏览器传播，以及旧内容与候选交付物的隔离缺口。`life-movie` 的五个结果是体裁名称，未发现有名称的第三方电影或角色依赖，仍按前一报告检查题意、素材与原创新玩法。 [30 项盘点](../../../CONTENT.md#7-存量-30-项测试逐项盘点) · [既有两项定向复核](../legacy-followup/README.md) · [人生电影结果定义](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/data.js#L1880)

## 每项内容及处置

严重度按该项拟公开时的影响，在现有 MQ-003、MQ-007、MQ-013、MQ-021 下登记。表中的 P0 表示这项内容依当前形态会阻止该发行范围签收。旧题库仍作为兼容基线。冻结仓库的 `js/data.js` 可追到首次提交 `d87f526`，五个对象都未携带题项、报告作者、来源或许可元数据。已确认品牌或作品归属的公开权利说明不能补齐 MindQuiz 自身的来源证据。

| 稳定 ID | 冻结内容与官方来源差别 | 影响与下一步 |
| --- | --- | --- |
| `mbti-simple` · P0 | 卡片以 MBTI 命名并承诺识别核心人格。6 题给探索者、守护者、梦想家、领航者直接累分，每题 A/B/C/D 固定分别为四类的最高单题权重。基金会的官方工具使用 E/I、S/N、T/F、J/P 四对偏好和 16 种代码。权利方分别规定商标使用和量表复用。冻结库没有可验证的官方改编、授权或题目来源。 [入口](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/data.js#L737) · [6 题及四类](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/data.js#L349) · [官方模型](https://www.myersbriggs.org/my-mbti-personality-type/myers-briggs-overview/) · [官方授权和商标](https://www.myersbriggs.org/using-type-as-a-professional/mbti-permission-trademarks/) | 保持旧测试退出首发候选。若用户需要的是日常情境的自我观察，先比较现有社交恢复、沟通风格和压力反思；有独立任务再用经过原创性验证的场景重做。一处标题改名无法修正题面、规则、核心标签、旧分享或开放包中的内容。任何以官方品牌推出的项目另办许可及测评、用途和培训验收。 |
| `ghibli-character` · P0 | 「最契合」依赖 8 个结果角色和 7 部作品。题面 Q6-C/D 已用移动城堡、温泉旅馆等具出处的组合对具体角色赋分。内置图标由表情字符构成，抽查源结构未发现八个结果引用剧照或独立角色图文件；文字和角色关联仍要逐项审查。吉卜力的官方版权表按作品列出权利；《风之谷》另列 Topcraft 制作与影片版权署名。官网静止画的合理非商业使用范围没有覆盖可商业化的题库、角色报告和用户导出。 [入口](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/data.js#L849) · [角色结果及 Q6](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/data.js#L1182) · [官方作品版权表](https://www.ghibli.jp/copyright/) · [官方授权边界](https://www.ghibli.jp/mail/) · [风之谷作品页](https://www.ghibli.jp/works/nausicaa/) | 申请批准移出所有发行入口、随机推荐和交付资源。保留旧兼容夹具及历史处理待批。故事反馈已有原创旗舰，若新增世界，原创名称、形象、背景和场景独立评审。只替换表情、写免责声明或沿用旧角色分型改名均无法解决内容依赖。 |
| `work-animal` · P1 · 关联 MQ-003 | 介绍明确称基于 Belbin 并输出「最佳定位」。8 道题累加 5 种动物，狮子结果把答卷写成天生领导气质。Belbin 官方说明 9 种团队贡献，其工具包含自评清单及同事观察反馈。官方权利说明另列清单和有关名称使用条件。存量未记录工具适配、权利或用途效度。 [入口](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/data.js#L961) · [五动物报告和题面](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/data.js#L1606) · [官方九种贡献](https://www.belbin.com/about/belbin-team-roles) · [官方权利说明](https://www.belbin.com/about/copyright) | 由候选 `meeting-role` 的实际会议行为与下一步分工承接用户任务，旧动物与新结果分开。拟发布前校验任何合法复用题的来源，去掉未经验证的优势、领导力、团队分配或招聘承诺。 |
| `company-fit` · P1 · 关联 MQ-003 | 入口用 OCAI 给「最匹配的公司」，6 题重复同一 A/B/C/D 的 3＋1 权重阵列。全 A 可直推创新型及「科技、互联网或创业公司」。Cameron Institute 的 OCAI 用六个企业层面维度，对当前和偏好各给四个选项分配 100 点，共同描绘组织文化；官方有 Market/Compete，存量替换为「自主型」。六题表面结构相似，实际对象、选项映射、分数和用途均不同。 [入口](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/data.js#L975) · [报告及六题](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/data.js#L1667) · [官方方法与使用范围](https://cameron.institute/ocai/) | 暂停公司适配候选。若通过独立研究确认任务，做原创工作环境问题清单，让用户主动核对工作节奏、沟通管道和决策空间。活动兴趣候选回答「想先尝试哪些任务」，不能替公司、行业或雇主匹配。正式引入 OCAI 另核许可和适用对象。 |
| `ei-person` · 旧版 P1 · 新版独立核权 | 旧版没有在条目上加 MBTI 品牌，仅使用常见 E/I 标签与二元分法。一项相邻偏好不能识别 16 型。旧报告把电量掉到 10%、20 分钟充电等比喻写成个人事实。候选同 ID 的新内容改为社交恢复安排，有版本，限于本次场景；候选分享白名单只允许 `spirit-animal` 带结果，社交图卡使用通用邀请。 [旧入口和 5 题](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/data.js#L863) · [旧结果](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/data.js#L1246) · [新版本说明](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/productSocialContent.js#L48) · [图卡条件](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/productShare.js#L30) | 保留原稳定 ID，审批后可发布经过签收的候选三版本，旧历史用原结果键、名和时间读取。只用旧标签不能重算。建议维持新版中性的社交恢复报告和通用邀请，并补候选作者、素材及发行权凭据。 |

## 交付物与实跑传播

- **测试入口和源码交付需要分别验收。** 实际 Chromium 在五项候选目录只发现新版 `ei-person`。另外四个 `/candidate/tests/:id` 收到 HTTP 200 的恢复壳，提示没有找到该测试，无开始按钮，但页面仍自动请求 `/js/data.js`。这个文件与遗留公开预备目录的同一路径都返回 200，内容为完全相同的 208,597 字节冻结题库，包含四项所有答案权重和报告。候选 HTML 的继承 SEO 关键词还显示 MBTI。两个结果来自隔离的环回服务，不表明生产已改变。 [号段与恢复壳](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/main.js#L1416) · [候选 allowlist](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/scripts/serve-product-candidate.mjs#L69) · [现有公开预备文件](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/scripts/stage-public-site.mjs#L8) · [继承元信息](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/index.html#L19)
- **作用边界贯穿报告、图卡和历史。** 旧报告的匹配圈以内部权重差距、集中度和作答一致性计算百分数。比例文字又使用另一套本次权重占比，部分报告却声称全体测试者的稀有度。旧 PNG 的绘制范围是测试名、结果名、含原有因果或建议的结果描述前五行、标签和旧站名，不另绘独立的匹配圈和画像。旧历史保存测试 ID、结果键、结果名、图标和时间；点击历史项再开旧介绍。品牌名称、角色名称和推断不能靠处理一个页面完全覆盖。 [匹配规则](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/tests.js#L151) · [报告](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/components.js#L323) · [PNG](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/share.js#L49) · [历史保存](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/history.js#L21) · [历史点击](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/main.js#L1183)
- **额外呈现缺陷。** 旧匹配圈的弹性过渡允许超出最终读数。初跑 `mbti-simple` 全 A，稳定值 81%，运行中读取到 101%。后续使用 MutationObserver 收集动画更新并等动画停止核对最终值。发布候选优先撤下未验证的匹配、百分位和稀有度。如果负责人要求在旧页面保留过渡，最小补救是单调插值或固定显示批准值，再用高低固定向量检查逐帧值和减少动画模式。 [调用](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/main.js#L550) · [未限幅计算](https://github.com/QingShanLianJiuYu/MindQuiz/blob/55625169d5ee5f495881560b7eb6c5ef2986f016/js/whimsy.js#L380)

| 合成答案全 A | 完成的结果与图卡抽查 | 最终匹配圈／观察到的动画峰值 |
| --- | --- | --- |
| `mbti-simple` · 6 题 | 探索者。实际 PNG 有 MBTI 旧测试名和「天生的舒适感」。 | 81%／103% |
| `ghibli-character` · 8 题 | 龙猫。实际 PNG 有宫崎骏旧测试名、〈龙猫〉、结果名和治愈者描述。 | 54%／69% |
| `work-animal` · 8 题 | 狮子型。Belbin 留在介绍，实际 PNG 带「天生具有领导气质」。 | 84%／107% |
| `company-fit` · 6 题 | 创新型公司。OCAI 留在介绍，实际 PNG 带「最适合」及科技、互联网或创业公司的建议。 | 88%／112% |
| `ei-person` · 5 题 | E 人（外向型）。实际 PNG 带个人电量 10% 与 20 分钟等描述。 | 95%／121% |

五条完整游客路径及一组源码交付测试通过。五张图卡实际下载并逐一检查 PNG 签名、绘制字段和文件 SHA-256。浏览器峰值受帧采样影响，仅表示观察到的最大整数，不是对动画全函数求最大值。PNG 没有上传或作为此报告附件保存。

## 正式发行验收顺序

1. **先确认发行范围。** 按稳定 ID 记录候选、暂停或归档。隔离开发可保留完整旧库用于回归。正式选择目录范围后，交付中不发布未签收的题项、模板、结果、图卡素材和带有错误背书的标题。合理参考及教育引用的情形请权利负责人按发行地区、媒介与用途核查。
2. **最小可逆变更。** 单独隔离发布版入口和可交付数据，保持同一评分实现和既有稳定键，避免在正式交付打包历史题库。候选文档的关键词和站点图用认可的内容生成。过滤目录或改样式成本最低，但依然会送出全量 JS。重写引擎不能提供来源和许可，也无必要。对发布构建扫描网络加载、直接请求、搜索元信息、推荐、随机入口、错误恢复、存储和 PNG，要求未授权字段不可新展示／导出。以旧预备版的 30 项回归检查兼容性，在批准发行版独立验收。
3. **签收权利。** 建立每一题项、报告段、规则、角色、名称、图像、字体、品牌引用的来源链。证据须包括作者、确切版本、明确许可或原创确认、地域、媒介、语言／改编、商业范围、下载／再传播、期限和撤回方案。MBTI 工具使用和商标是两个检查项。吉卜力逐作品和角色查证权利人。Belbin、OCAI 的授权或可用引用与是否能支持产品承诺分别签收。原始题项对照只通过获准渠道交给审查人员。
4. **保护现存记录和用户权益。** 保留历史键、名称、时间、兼容测试，以及产品、数据和权利负责人批准的只读历史方案。没有原题版本及答卷时不迁移类型；存量报告中的高风险名称或图像按批准的访问范围处理。验证书签回退、旧报告可读、按需清除、已获权益、旧索引、广告及回滚。正式发布范围、对外下架和收费规则须分别批准。

只访问了官方公开说明和冻结代码的环回仿真，未使用真实用户资料、付款或发送分享。官方规则核查日期 2026-12-01。文本来源与版控由脚本复核，缺失权利凭据保持待处理。本轮没有修改代码、旧测试上线状态或版权台账。 [结构化清单](source-inventory.json) · [新实跑日志](browser.jsonl)

## 复核命令

从指定提交准备的源码目录，以及以 `stage-public-site.mjs` 生成的公开文件目录，运行以下命令。浏览器使用与主回归相同的本机 Playwright 工具目录。

```sh
node source-inventory.mjs /path/to/source-5562516
QA_BROWSER_DIR=/path/to/qa-tools NODE_USE_ENV_PROXY=1 \
  node verify.mjs /path/to/source-5562516 /path/to/staged-legacy
```
