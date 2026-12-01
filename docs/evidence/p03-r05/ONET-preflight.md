# P03-R05 · 职业兴趣资料预检

2026-12-01（UTC）。本阶段通过网页搜索连接器打开公开的官方许可、工具页面、题本、技术手册、API 文档和职业数据字典。没有使用 API 帐号或提交答卷，未收录或翻译题库。

## 可用范围与条件

| 对象 | 已核实的具体条件 |
| --- | --- |
| Interest Profiler 原工具 | 官方提供两条路线。CC BY-ND 4.0 允许符合署名及许可链接条件的原样再分发，包括商业使用。提供方规定不再分发修改或扩展版。纯技术格式转换与文本翻译的权利不同。 [工具许可](https://www.onetcenter.org/license_tools.html) [CC BY-ND 法律文本](https://creativecommons.org/licenses/by-nd/4.0/legalcode.en) |
| 翻译、节选、改题等改编 | Tools Developer License §1 将翻译列入改编。§2 的知识产权许可限提供方有权授予的材料。§3(b) 对改用途及改内容分别规定验证研究。用部分材料和修改题目均在 §3(b)(2) 范围，要求在推出新产品之前验证预期用途、受众与终端用户。仅软件集成的豁免不涵盖翻译。按条款保留原告示以及许可和归因，并在产品、适用用户手册、README 和适用启动屏显示显著的修改与非背书声明。启动屏链接至少指明「修改与免责声明」，提供变更详情。工具页开发者登记为可选。 [开发者许可 §§1–3](https://www.onetcenter.org/license_toolsdev.html) |
| 职业数据库下载 | 当前官方页面标识 31.0，下载资料适用 CC BY 4.0 的范围由数据库许可页界定。署名具体数据库版本及 USDOL/ETA、链接许可、标注改动。职业兴趣数据含 O*NET-SOC 岗位键、数值兴趣分及数据来源，许可与问卷分别适用。 [数据库许可](https://www.onetcenter.org/license_db.html) [31.0 职业兴趣字段字典](https://www.onetcenter.org/dictionary/31.0/excel/career_interest_types.html) |
| API、外部数据、品牌和代码 | Web Services 独立受条款及数据许可约束。第 8(c) 条涉及带收费或注册的产品及免费公开可访问例外。BLS 工资／预测、CareerOneStop 视频等不由 Web Services 数据许可覆盖，需按相应提供方核对。开发者许可不授予商标、专利或暗示背书的权利。官方图形页对特定可下载图标说明用途。本次未核实当前官方 Web 应用存在可采用的开源代码许可，也未核实第三方中文译文获得可再利用授权。 [服务条款](https://services.onetcenter.org/terms) [服务数据许可](https://services.onetcenter.org/help/license_data) [例外清单](https://services.onetcenter.org/help/datasources) [图形用途](https://www.onetcenter.org/graphics.html) |

## 题本、分数及解释

六维是 Realistic、Investigative、Artistic、Social、Enterprising、Conventional（RIASEC），各维单独相加。官方手册第 3 章区别纸笔和电脑计分。API 文档的数字 1–5 是响应编码，官方手册的题项计分单位是 0–4。 [官方手册表 1](https://www.onetcenter.org/dl_files/IP_Manual.pdf#page=15) [手册第 31–32 页](https://www.onetcenter.org/dl_files/IP_Manual.pdf#page=31)

| 题本 | 实际格式 | 六维中的每维 |
| --- | --- | --- |
| Short Form 纸笔版 | 60 项，2018 年引入纸笔自计分。当前官方下载问卷 PDF 标 v1。勾选喜欢的工作活动后按组数勾。 [官方纸笔题本](https://www.onetcenter.org/dl_tools/ipsf/Interest_Profiler.pdf) | 10 项，每项按勾／未勾贡献 1／0，原始 0–10。纸版的三项最高兴趣遇并列时由作答者选择更符合的活动。 |
| Short Form 电脑版 | 同为 60 项。现行 API 文档继续列该题本。使用五级喜好响应。 [Short Form API 文档](https://services.onetcenter.org/reference/mnm/ip/ip_questions) | 10 项，五级贡献各为 0–4，原始 0–40。 |
| Mini-IP 电脑／手机 | 30 项，2016 年研究。官方 2025-10-07 发布 Mini-IP 2.0 Web 体验，并明确当时既有 API 的计分继续沿用。官方产品资料列英语和西语。 [Mini-IP 研究](https://www.onetcenter.org/reports/Mini-IP.html) [发布说明](https://services.onetcenter.org/whatsnew) [官方工具](https://www.onetcenter.org/IP.html) | 5 项，五级贡献各为 0–4，原始 0–20。 |

API 页面有一处需核实的内部差异。Mini-IP 题目页明确为 30 项，又写要构造 60 字符答案。Results 页链接回题本，未单独区分这两个长度。当前有独立一致证据支持技术手册的计分合同和 30 项题数，尚未调用 API 核对实际参数。 [Mini-IP API 文档](https://services.onetcenter.org/reference/mnm/ip/ip_questions_30) [Results 文档](https://services.onetcenter.org/reference/mnm/ip/ip_results)

职业探索、教育规划和职业辅导是目标。手册列高中、大学及转职成人等使用人群，约 14 岁的建议是官方原版条件，开发目标约为美国八年级阅读水准。本地区语言、工作经历和岗位想象会影响理解。MindQuiz 可以先研究简体成人如何理解工作活动偏好。分数体现活动喜好，不能用于估计能力、资质、绩效、录取或就业前景。 [手册第 30 页](https://www.onetcenter.org/dl_files/IP_Manual.pdf#page=30) [用途说明](https://www.onetcenter.org/reports/IP_Manual.html)

## 中文与后续决策

官方产品页当前列 Mini-IP Web 英语／西语及纸笔 Short Form 英语。API 文档还列电脑 Short Form 英语与西语。英语原版研究与西语适配不提供简体版的等价证据。通过官方页面与英中检索未找到官方发行的简体或繁体题本，也没有验证到精确题本、译文权利及中文受众证据均可追溯的第三方版本。第三方页面有汉化、自写题或互相矛盾的许可声明，只当线索。手册第 8 章建议由专家团队进行翻译和回译。 [当前格式](https://www.onetcenter.org/IP.html) [西语服务](https://services.onetcenter.org/ip) [手册第 136–137 页](https://www.onetcenter.org/dl_files/IP_Manual.pdf#page=136)

建议下一候选独立编写职业活动探索内容，使用六维作为研究框架并另定版本、归因和验证门槛，外链官方英西语作为参考。若决定采用官方英文，可优先链接原工具或明确审查原样使用路径。若决定推出中文衍生工具，先批准权利与验证方案，再冻结英文基线、完成双语专家翻译与回译、文化适配记录、认知访谈、目标人群验证和许可声明复核。

候选优先给六维活动喜好与可尝试的探索动作。官方职业返回根据个人兴趣形状和美国岗位兴趣形状的相关程度计算，无法直接推及胜任、收入或晋升。美国 O*NET-SOC 可作为标明来源与地区的参考。本地岗位映射还需核查分类版本、语义、地区和解释边界；首个候选可以只给原创活动类别。 [官方职业对应方法](https://www.onetcenter.org/reports/IP_Career_Returns.html) [美国分类体系](https://www.onetcenter.org/taxonomy.html)
