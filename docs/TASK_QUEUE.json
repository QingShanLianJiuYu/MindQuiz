{
  "schema_version": 1,
  "updated_on": "2026-12-30",
  "timezone": "Asia/Shanghai",
  "branch": "codex/mindquiz-development",
  "status_values": [
    "READY",
    "RUNNING",
    "FAILED",
    "BLOCKED",
    "NEEDS_APPROVAL",
    "VERIFIED",
    "DEFERRED"
  ],
  "ordering_note": "V3.3 按 A 可靠性、B 生产、C 交付、D 产品分别跟踪。发行 A/B/C/D 范围另见 RC26，独立于任务分工。",
  "tasks": [
    {
      "id": "MQD-001",
      "stage": "V2",
      "title": "接管真实基线并建立仓库检查点",
      "user_value": "下次会话可恢复开发和版本判断",
      "priority": "P0",
      "depends_on": [],
      "status": "VERIFIED",
      "acceptance": [
        "核对远端 main、最新候选及 PR #2／#3 祖先",
        "统一状态、队列、恢复说明可互相定位"
      ],
      "files": [
        "AGENTS.md",
        "docs/PROJECT_STATE.md",
        "docs/TASK_QUEUE.json",
        "docs/HANDOFF.md"
      ],
      "tested_code": "07a1718c66cdcfe9ecd838131a0604b03060ce11",
      "evidence": [
        "docs/PROJECT_STATE.md",
        "docs/HANDOFF.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "复跑固定基线并启动首项挑战。"
    },
    {
      "id": "MQD-002",
      "stage": "V2",
      "title": "复跑 P03-R02 固定基线",
      "user_value": "为新能力提供存量回归对照",
      "priority": "P0",
      "depends_on": [
        "MQD-001"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "复跑锁依赖、全部单测、API、存量/产品/目录/量表浏览器、账号与管理员",
        "保留退出码、覆盖面和 SHA"
      ],
      "files": [
        ".github/workflows/quality.yml",
        "docs/QA.md"
      ],
      "tested_code": "07a1718c66cdcfe9ecd838131a0604b03060ce11",
      "evidence": [
        "docs/evidence/mq-v2/takeover/07a1718-verification.json",
        "docs/evidence/mq-v2/takeover/07a1718-exits.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "以同一门槛复跑逻辑挑战的冻结提交。"
    },
    {
      "id": "MQD-003",
      "stage": "P03-R03",
      "title": "原创逻辑题库与盲审",
      "user_value": "给用户可解和可理解的图形、序列、空间与条件题",
      "priority": "P2",
      "depends_on": [
        "MQD-001"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "准备 12–16 道原创、明确、稳定编号的题",
        "独立推出每题唯一正确项并核对错误选项",
        "文字与图形条件等价或公开限制"
      ],
      "files": [
        "js/productLogic.js",
        "docs/evidence/p03-r03/independent-key.json"
      ],
      "tested_code": "56a468b",
      "evidence": [
        "docs/evidence/p03-r03/independent-key.json",
        "docs/evidence/p03-r03/item-review.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "正式内容审核和未经实测的难度另行签收。"
    },
    {
      "id": "MQD-004",
      "stage": "P03-R03",
      "title": "独立正误评分",
      "user_value": "全卷得分、分类和逐题反馈可信并可复算",
      "priority": "P1",
      "depends_on": [
        "MQD-001"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "完整性、重复、跨题和非法答案检查",
        "每类实答对数、整体百分比和逐题状态以独立输入核对"
      ],
      "files": [
        "js/productCorrectness.js",
        "tests/ci/product-correctness.test.mjs"
      ],
      "tested_code": "a0d07cab18a13d72635250efcd2356f1b177f122",
      "evidence": [
        "tests/ci/product-correctness.test.mjs",
        "docs/evidence/p03-r03/independent-key.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "完整工程回归沿用现有类型与五维计分。"
    },
    {
      "id": "MQD-005",
      "stage": "P03-R03",
      "title": "共享答题、挑战界面和隔离入口",
      "user_value": "用户能作答、改答、查看解析与安全退出",
      "priority": "P2",
      "depends_on": [
        "MQD-001"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "默认目录五项，研究入口须独立显式启用",
        "复用共享流程，图形与文字可读，结果只留当次"
      ],
      "files": [
        "js/main.js",
        "js/productView.js",
        "js/productLogicView.js",
        "css/product-logic.css",
        "scripts/serve-product-candidate.mjs"
      ],
      "tested_code": "a0d07cab18a13d72635250efcd2356f1b177f122",
      "evidence": [
        "docs/evidence/p03-r03/logic-browser.jsonl",
        "docs/evidence/p03-r03/independent-wiring.log"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "冻结快照继续验证存量的浏览器、目录和量表。"
    },
    {
      "id": "MQD-006",
      "stage": "P03-R03",
      "title": "五视口实测与精确回归",
      "user_value": "证明第三种评分模式和存量兼容可交付",
      "priority": "P1",
      "depends_on": [
        "MQD-002",
        "MQD-003",
        "MQD-004",
        "MQD-005",
        "MQD-020"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "五个视口完整答题、改答、缺答、重复及退出",
        "测试局部资源失败、隔离和既有全部质量门",
        "复核结论归档到精确 SHA"
      ],
      "files": [
        "tests/ci/product-logic-browser.mjs",
        ".github/workflows/quality.yml",
        "docs/P03-R03.review.json"
      ],
      "tested_code": "a0f7579e3e1fecdb781dc9a2c620cafe7ad7d859",
      "evidence": [
        "docs/evidence/p03-r03/final-regression.json",
        "docs/evidence/p03-r03/final-exits.jsonl",
        "docs/evidence/p03-r03/logic-browser.jsonl"
      ],
      "attempts": 5,
      "blocker": null,
      "unblock_when": null,
      "next": "P03-R04 数字顺序练习已启动，沿用既有质量门。"
    },
    {
      "id": "MQD-007",
      "stage": "P05",
      "title": "候选发布文件范围演练",
      "user_value": "确认可公开发布内容和仓库历史资产各有明确边界",
      "priority": "P0",
      "depends_on": [
        "MQD-001"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "核对现有部署文件范围措施与实际候选文件",
        "必要时补最小离线打包或可执行白名单校验",
        "本地演练不改变现有部署"
      ],
      "files": [
        "deploy/",
        "docs/ISSUES.md",
        "docs/QA.md"
      ],
      "tested_code": "5a0371fdb1502e453ce2bec5c5cfb6a810dd2740",
      "evidence": [
        "docs/evidence/mq-v2/public-staging/summary.json",
        "docs/evidence/mq-v2/public-staging/units.tap"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "正式范围获准后依照新的实际发布配置逐项核对。"
    },
    {
      "id": "MQD-008",
      "stage": "P03-R04",
      "title": "一个无计时记忆练习候选",
      "user_value": "提供一次能练习并理解的顺序记忆任务",
      "priority": "P2",
      "depends_on": [
        "MQD-006"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "先完成一个清晰且跨输入方式的练习",
        "前后台切换、重新开始、资源失败和当次评分可重演",
        "保留默认目录及隐私边界"
      ],
      "files": [
        "docs/ROADMAP.md",
        "js/",
        "tests/ci/"
      ],
      "tested_code": "1f4a111f0f8019699897e0bf467bb235dd2fc8b9",
      "evidence": [
        "docs/evidence/p03-r04/final-regression.json",
        "docs/evidence/p03-r04/final-exits.jsonl",
        "docs/evidence/p03-r04/memory-browser.jsonl"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "已进入 P03-R05，另保留真实手机与前后台验证。"
    },
    {
      "id": "MQD-009",
      "stage": "P03-R05",
      "title": "职业兴趣开放来源及适配",
      "user_value": "兴趣探索结果有可靠且合法的来源",
      "priority": "P2",
      "depends_on": [
        "MQD-008"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "官方来源和许可可核对",
        "题键、人群及中文适配差异登记",
        "按当次兴趣解释，职业资料另行核权"
      ],
      "files": [
        "docs/CONTENT.md",
        "docs/ROADMAP.md"
      ],
      "tested_code": "3486afec94d31be516e6a651b311bee30ff85b41",
      "evidence": [
        "docs/evidence/p03-r05/ONET-preflight.md",
        "docs/evidence/p03-r05/onet-evidence.json",
        "docs/evidence/p03-r05/independent-language-verified.json",
        "docs/evidence/p03-r05/interest-browser.jsonl",
        "docs/evidence/p03-r05/final-regression.json",
        "docs/evidence/p03-r05/final-exits.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "已启动双人活动安排；正式工具改编和验证单列。"
    },
    {
      "id": "MQD-010",
      "stage": "P03-R07",
      "title": "存量决策与思维题机械重复审计",
      "user_value": "减少两个近似题目对用户的重复承诺",
      "priority": "P2",
      "depends_on": [
        "MQD-003"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "对照题目、权重和报告的实际产出",
        "用独立加总和真实引擎枚举每种合法答卷",
        "记录可逆替代和旧记录合同"
      ],
      "files": [
        "docs/CONTENT.md",
        "docs/ROADMAP.md",
        "js/tests.js"
      ],
      "tested_code": "a0f7579e3e1fecdb781dc9a2c620cafe7ad7d859",
      "evidence": [
        "docs/evidence/p03-r07/decision-audit/mechanical-evidence.json",
        "docs/evidence/p03-r07/decision-audit/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "建立单个有动作产出的极小候选，并与静态清单比对，推迟正式采纳。"
    },
    {
      "id": "MQD-011",
      "stage": "P05",
      "title": "隔离 SQLite 备份与恢复演练",
      "user_value": "提高发布回滚和数据恢复的可验证性",
      "priority": "P0",
      "depends_on": [
        "MQD-001"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "用临时库、合成已有记录和本地恢复命令",
        "核对恢复前后 schema、余额、订单和历史",
        "记录失败或异常边界及删除临时夹具"
      ],
      "files": [
        "deploy/",
        "server/prisma/",
        "docs/ISSUES.md"
      ],
      "tested_code": "5a0371fdb1502e453ce2bec5c5cfb6a810dd2740",
      "evidence": [
        "docs/evidence/mq-v2/restore/exact-5a0371f.json",
        "docs/evidence/mq-v2/restore/result.json"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "在获准预发布环境中单列恢复目标、真实保留与职责验收。"
    },
    {
      "id": "MQD-012",
      "stage": "P05",
      "title": "发布安全和历史资产签收",
      "user_value": "明确真正对外可用的范围与正式环境保护",
      "priority": "P0",
      "depends_on": [
        "MQD-007",
        "MQD-011"
      ],
      "status": "NEEDS_APPROVAL",
      "acceptance": [
        "仅在获准环境确认 TLS、域名反代及资产与凭据处置"
      ],
      "files": [
        "deploy/",
        "docs/ISSUES.md"
      ],
      "tested_code": null,
      "evidence": [
        "docs/ISSUES.md"
      ],
      "attempts": 0,
      "blocker": "正式环境与历史资产处置需安全及部署负责人签收。",
      "unblock_when": "批准正式拓扑、数据范围和安全处置。",
      "next": "沿用本地技术演练并保留差异。"
    },
    {
      "id": "MQD-013",
      "stage": "P05",
      "title": "正式候选工程放行",
      "user_value": "验证准确发布版本而不是历史候选",
      "priority": "P0",
      "depends_on": [
        "MQD-006",
        "MQD-007",
        "MQD-011"
      ],
      "status": "NEEDS_APPROVAL",
      "acceptance": [
        "明确正式候选 SHA、运行主线质量门和设备验收",
        "核对可审查的集成及回退路线"
      ],
      "files": [
        "docs/QA.md",
        "docs/ISSUES.md"
      ],
      "tested_code": null,
      "evidence": [
        "docs/ISSUES.md"
      ],
      "attempts": 0,
      "blocker": "正式集成和发行版本尚未批准，真机仍待。",
      "unblock_when": "正式范围、版本与目标设备获批。",
      "next": "保留独立候选回归，待签收时选取精确提交。"
    },
    {
      "id": "MQD-014",
      "stage": "P05",
      "title": "内容可信度及发行权签收",
      "user_value": "对外主张与使用权可核对",
      "priority": "P0",
      "depends_on": [
        "MQD-003"
      ],
      "status": "NEEDS_APPROVAL",
      "acceptance": [
        "逐项签收首发题库、图形、图标、字体及报告主张",
        "简体人格适用性另交专业复核"
      ],
      "files": [
        "docs/CONTENT.md",
        "docs/ISSUES.md"
      ],
      "tested_code": null,
      "evidence": [
        "docs/ISSUES.md",
        "docs/P03-R02.review.json"
      ],
      "attempts": 0,
      "blocker": "正式资产权及专业验证需负责人签收。",
      "unblock_when": "批准首发内容集合及权利、口径证据。",
      "next": "完善候选来源与逐题说明，继续签收追踪。"
    },
    {
      "id": "MQD-015",
      "stage": "P05",
      "title": "收费及既有权益正式决定",
      "user_value": "保护余额、历史订单及已购权益",
      "priority": "P0",
      "depends_on": [
        "MQD-013"
      ],
      "status": "NEEDS_APPROVAL",
      "acceptance": [
        "批准收费范围并按批准规则完成支付、退款、对账和旧权益验证"
      ],
      "files": [
        "docs/ISSUES.md",
        "docs/ROADMAP.md"
      ],
      "tested_code": null,
      "evidence": [
        "docs/ISSUES.md"
      ],
      "attempts": 0,
      "blocker": "真实支付、退款和权益变更须商业负责人授权。",
      "unblock_when": "批准明确的收费、退款及存量权益方案。",
      "next": "继续隔离合成账户验证。"
    },
    {
      "id": "MQD-016",
      "stage": "P05",
      "title": "隐私保留政策及新版数据处理",
      "user_value": "保护游客、账户和共享设备中的私密信息",
      "priority": "P0",
      "depends_on": [
        "MQD-013"
      ],
      "status": "NEEDS_APPROVAL",
      "acceptance": [
        "签收数据用途、范围、归属、删除、保留和日志政策"
      ],
      "files": [
        "docs/ISSUES.md",
        "docs/PRODUCT.md"
      ],
      "tested_code": null,
      "evidence": [
        "docs/ISSUES.md"
      ],
      "attempts": 0,
      "blocker": "正式隐私及保留期限待负责人批准。",
      "unblock_when": "处理依据、保留计划和用户告知获批。",
      "next": "保持研究不持久化，持续做隔离验证。"
    },
    {
      "id": "MQD-017",
      "stage": "P04-R06",
      "title": "WebKit、设备和完整读屏验证",
      "user_value": "覆盖 Chromium 模拟无法发现的交互缺陷",
      "priority": "P3",
      "depends_on": [
        "MQD-006"
      ],
      "status": "BLOCKED",
      "acceptance": [
        "分别记录 WebKit、真实 Safari、实际手机和读屏结果",
        "每类证据注明环境、过程和缺陷"
      ],
      "files": [
        "docs/QA.md",
        "docs/ISSUES.md"
      ],
      "tested_code": "fc8a0c77bcac479fbb460986348a371664ec676a",
      "evidence": [
        "docs/evidence/mq-v2/compatibility/availability.log",
        "docs/evidence/mq-v2/compatibility/dependency-inventory.jsonl",
        "docs/evidence/mq-v2/compatibility/webkit/verified-summary.json"
      ],
      "attempts": 2,
      "blocker": "当前 Cloud 环境为 Debian Linux。真实 Safari、实体 iOS/Android 设备及完整读屏试验未接入。",
      "unblock_when": "具备实体设备或实际 Safari 及完整读屏操作的授权环境后分别验证。",
      "next": "隔离 WebKit 与其局限已独立记录。保留实际设备及读屏验收。"
    },
    {
      "id": "MQD-018",
      "stage": "P04-R01",
      "title": "目录发现条件观察",
      "user_value": "只有实际找题问题出现时才扩充发现功能",
      "priority": "P3",
      "depends_on": [
        "MQD-006"
      ],
      "status": "DEFERRED",
      "acceptance": [
        "有代表性用户任务的找题时间、错误及导航问题证据",
        "按真实数目对照标签或搜索的影响"
      ],
      "files": [
        "docs/PRODUCT.md",
        "docs/ROADMAP.md"
      ],
      "tested_code": null,
      "evidence": [
        "docs/ROADMAP.md",
        "docs/evidence/rc11/discovery/README.md"
      ],
      "attempts": 0,
      "blocker": "五项首发候选仍为现行目录，缺真人找题证据。",
      "unblock_when": "获准真实参与者、知情同意和同一任务观察条件。",
      "next": "用同内容样本比较九项平铺和主题锚点，记录找题成功、键盘成本和任务反馈。"
    },
    {
      "id": "MQD-019",
      "stage": "V2",
      "title": "MindQuiz 评审控制台映射",
      "user_value": "将仓库证据如实回填到项目",
      "priority": "P4",
      "depends_on": [
        "MQD-001"
      ],
      "status": "BLOCKED",
      "acceptance": [
        "实际存在 MindQuiz 项目及入库权限",
        "提交后读回结构化评审"
      ],
      "files": [
        "docs/P03-R02.review.json"
      ],
      "tested_code": null,
      "evidence": [
        "docs/P03-R02.review.json"
      ],
      "attempts": 0,
      "blocker": "现有控制台仅 navigation 与 newtab。",
      "unblock_when": "控制台提供 MindQuiz 明确映射和写入权限。",
      "next": "所有轮次继续按实际证据保存仓库。"
    },
    {
      "id": "MQD-020",
      "stage": "P03-R03",
      "title": "候选模块失败时提供首屏恢复",
      "user_value": "短屏看到失败原因和可执行恢复入口",
      "priority": "P1",
      "depends_on": [
        "MQD-005"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "320×600 和普通手机宽度的故障提示、焦点和操作可见",
        "实际返回五项及刷新后恢复第 1 题",
        "无遗留旧控件"
      ],
      "files": [
        "js/main.js",
        "css/product-candidate.css",
        "tests/ci/product-logic-browser.mjs"
      ],
      "tested_code": "a0f7579e3e1fecdb781dc9a2c620cafe7ad7d859",
      "evidence": [
        "docs/evidence/p03-r03/bootstrap-before-after.json",
        "docs/evidence/p03-r03/logic-browser.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "保留在继承全量门及浏览器兼容验收。"
    },
    {
      "id": "MQD-021",
      "stage": "P03-R07",
      "title": "验证决策前一问可逆候选",
      "user_value": "帮助人在低风险决定前找到一个会改变选项的待核对条件",
      "priority": "P2",
      "depends_on": [
        "MQD-008",
        "MQD-010",
        "MQD-023"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "实际候选每个分支产生一个现实核对动作和停止条件",
        "同一情境的静态清单可独立使用，明确结构差异及真实使用研究后续门槛",
        "两个旧 ID、报告历史及权益仍按原合同，继承完整回归通过"
      ],
      "files": [
        "js/productDecisionChecklist.js",
        "js/productDecisionChecklistContent.js",
        "scripts/serve-product-candidate.mjs",
        "tests/ci/product-decision-checklist-browser.mjs"
      ],
      "tested_code": "55625169d5ee5f495881560b7eb6c5ef2986f016",
      "evidence": [
        "docs/evidence/p03-r07/decision-audit/README.md",
        "docs/evidence/p03-r07/checklist/README.md",
        "docs/evidence/p03-r07/checklist/final-regression.json",
        "docs/evidence/p03-r07/checklist/final-exits.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "冻结版 18 项全绿；以后以文本等价的真实使用观察核对四分支的实际任务价值。"
    },
    {
      "id": "MQD-022",
      "stage": "P03-R04",
      "title": "保留合法的快速重复数字",
      "user_value": "观察切换后，三个有意触控应填三个位置，又不应误记点击下一阶段后的同点连击",
      "priority": "P1",
      "depends_on": [
        "MQD-006"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "768×1024 与 320×600 复现旧 1/111 并严格对照点击坐标",
        "终版同点误触不进答案",
        "同一数字三次及 86624 可输入"
      ],
      "files": [
        "js/productMemoryController.js",
        "tests/ci/product-memory-browser.mjs"
      ],
      "tested_code": "1f4a111f0f8019699897e0bf467bb235dd2fc8b9",
      "evidence": [
        "docs/evidence/p03-r04/repeat-before.jsonl",
        "docs/evidence/p03-r04/repeat-after.jsonl",
        "docs/evidence/p03-r04/exact-trusted-touch.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "在正式移动浏览器范围单独复验，保留程序回归。"
    },
    {
      "id": "MQD-023",
      "stage": "P03-R06",
      "title": "同机双人共同活动安排",
      "user_value": "各自在短流程想清偏好，双方确认后只看到一项共同话题或可行的协商动作",
      "priority": "P2",
      "depends_on": [
        "MQD-009",
        "MQD-024"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "两次主动同意、分别作答、暂存清除与二次确认",
        "没有双方确认时隐藏共享提示",
        "撤回、过期、退出和重复操作确实失效",
        "交集和中立方式各有可验收输出"
      ],
      "files": [
        "docs/ROADMAP.md",
        "js/",
        "tests/ci/"
      ],
      "tested_code": "e30423eb4fb01301fb0715b9926c9e2c93344109",
      "evidence": [
        "docs/evidence/p03-r06/pair-plan-browser.jsonl",
        "docs/evidence/p03-r06/independent-review.json",
        "docs/evidence/p03-r06/final-regression.json",
        "docs/evidence/p03-r06/final-exits.jsonl"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "已开始存量决策方向的一步核对对照。"
    },
    {
      "id": "MQD-024",
      "stage": "P03-R06",
      "title": "阻止同意连触跨入原生单选题",
      "user_value": "两位参与者不会因合法同意动作的重复点按而产生未作出的选择",
      "priority": "P1",
      "depends_on": [
        "MQD-009"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "真实同坐标在旧版意外选中",
        "修复版捕获阶段阻断原生默认激活",
        "有意的第二次操作、触控和鼠标输入仍有效"
      ],
      "files": [
        "js/productPairPlanController.js",
        "tests/ci/product-pair-plan-browser.mjs"
      ],
      "tested_code": "e30423eb4fb01301fb0715b9926c9e2c93344109",
      "evidence": [
        "docs/evidence/p03-r06/exact-prior-native-red.log",
        "docs/evidence/p03-r06/exact-final-touch.jsonl",
        "docs/evidence/p03-r06/exact-final-mouse.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "保持默认路径和正式设备另验。"
    },
    {
      "id": "MQD-025",
      "stage": "P03-R07",
      "title": "核实人生电影及压力报告的实际反例",
      "user_value": "避免把相近选择或短暂休息误读为人格类型，识别旧图卡泄露推断的范围",
      "priority": "P1",
      "depends_on": [
        "MQD-001"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "手算及实际旧引擎复算八个定向向量",
        "真实 Chromium 只用合成答案绘制旧压力图卡",
        "记录每个旧 ID 的稳定合同及候选边界"
      ],
      "files": [
        "docs/ISSUES.md",
        "docs/evidence/p03-r07/legacy-followup/README.md"
      ],
      "tested_code": "2744b424c98702fa154281c31cfd04faca1cee83",
      "evidence": [
        "docs/evidence/p03-r07/legacy-followup/fixed-source-audit.json",
        "docs/evidence/p03-r07/legacy-followup/stress-synthetic-legacy-share.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "单点文字校对与人生电影叙事研究分开。压力主题依隐私与内容批准决定范围。"
    },
    {
      "id": "MQD-026",
      "stage": "P03-R07",
      "title": "校对人生电影选项中的明确错字",
      "user_value": "单一选项更易读，原来选择对应的任何结果不会重算",
      "priority": "P2",
      "depends_on": [
        "MQD-021",
        "MQD-025"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "严格限制为 Q5-B 一字校对",
        "比较全部 16,384 个原有作答及独立权重预期",
        "实际旧版显示、历史和分享兼容"
      ],
      "files": [
        "js/data.js",
        "docs/ISSUES.md"
      ],
      "tested_code": "ce877f6a00beb8b58a00f0ea77cec4167589f6b3",
      "evidence": [
        "docs/evidence/p03-r07/life-copy/exhaustive-life-copy.json",
        "docs/evidence/p03-r07/life-copy/legacy-locale-browser.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "MQ-027 的第 2、3 题语义和权重保持开放，旧报告口径另审。"
    },
    {
      "id": "MQD-027",
      "stage": "P03-R08",
      "title": "复用三个独立研究入口的加载与恢复",
      "user_value": "研究入口共用已验证的故障提示与重试能力，同时继续按需加载",
      "priority": "P2",
      "depends_on": [
        "MQD-021"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "真实三种流程对照及短屏故障恢复一致",
        "每个独立入口只下载获准的模块",
        "各研究和普通目录保持各自路由与访问范围"
      ],
      "files": [
        "js/main.js",
        "tests/ci/"
      ],
      "tested_code": "c5fdc5a3a1dad511e5e3fdef5180641b196d1435",
      "evidence": [
        "docs/evidence/p03-r08/bootstrap/README.md",
        "docs/evidence/p03-r08/bootstrap/verified-comparison.json",
        "docs/evidence/p03-r08/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "冻结版 20 项全通过。正式发布、内容口径和设备验收仍按既有问题签收。"
    },
    {
      "id": "MQD-028",
      "stage": "P03-R08",
      "title": "校验主动保存报告的测试身份与版本",
      "user_value": "历史中的五项精品摘要只保存同一测试同一版本的结果，旧摘要仍可读",
      "priority": "P1",
      "depends_on": [
        "MQD-021"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "另一目录测试和同 slug 旧测试不能写入错误摘要",
        "量表报告不会触发保存或抛异常",
        "三个版本分别复验，历史已有旧版本摘要仍能读且有效新结果能显式更新"
      ],
      "files": [
        "js/productStorage.js",
        "tests/ci/product-storage.test.mjs"
      ],
      "tested_code": "c5fdc5a3a1dad511e5e3fdef5180641b196d1435",
      "evidence": [
        "docs/evidence/p03-r08/storage/README.md",
        "docs/evidence/p03-r08/storage/before.tap",
        "docs/evidence/p03-r08/storage/after.tap",
        "docs/evidence/p03-r08/final/final-regression.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "冻结版 20 项全通过。正式发布、内容口径和设备验收仍按既有问题签收。"
    },
    {
      "id": "MQD-029",
      "stage": "P03-R08",
      "title": "从实际题库生成离线内容合同",
      "user_value": "让各题型的键、版本、存储、来源和验收可独立查验",
      "priority": "P2",
      "depends_on": [
        "MQD-021"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "30 旧项、5 精品、6 研究共 41 个作用域键",
        "五同名 slug 区分、版本和输入策略不混用",
        "来源及夹具存在，重复键等错误及时退出"
      ],
      "files": [
        "scripts/inspect-content-contracts.mjs",
        "tests/ci/content-contracts.test.mjs"
      ],
      "tested_code": "c5fdc5a3a1dad511e5e3fdef5180641b196d1435",
      "evidence": [
        "docs/evidence/p03-r08/content-contracts/README.md",
        "docs/evidence/p03-r08/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "冻结版 20 项全通过。正式发布、内容口径和设备验收仍按既有问题签收。"
    },
    {
      "id": "MQD-030",
      "stage": "P05",
      "title": "核实未签收的旧内容实际会被交付",
      "user_value": "发布前控制文件、搜索信息及旧题权限范围",
      "priority": "P0",
      "depends_on": [
        "MQD-007"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "默认 17 文件真实暂存并对照旧数据字节",
        "普通浏览器切换筛选及完成合成旧角色报告",
        "登记四类有明确出处的品牌或方法和权利缺口"
      ],
      "files": [
        "scripts/stage-public-site.mjs",
        "docs/ISSUES.md"
      ],
      "tested_code": "55625169d5ee5f495881560b7eb6c5ef2986f016",
      "evidence": [
        "docs/evidence/mq-v2/staged-legacy-audit/README.md",
        "docs/evidence/mq-v2/staged-legacy-audit/raw-browser-audit.json",
        "docs/evidence/p03-r07/rights/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "正式释放继续开放。并行在环回验证精确的单独制品。"
    },
    {
      "id": "MQD-031",
      "stage": "P03-R07",
      "title": "移除候选页面继承的旧关键词",
      "user_value": "候选页面搜索元信息与实际范围相符",
      "priority": "P2",
      "depends_on": [
        "MQD-021",
        "MQD-030"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "43 条候选 HTML 及其浏览器后置 DOM 不含旧标签",
        "所有已核资源及普通首页字节相同",
        "不把此改动当作题库权利签收"
      ],
      "files": [
        "scripts/serve-product-candidate.mjs"
      ],
      "tested_code": "c5fdc5a3a1dad511e5e3fdef5180641b196d1435",
      "evidence": [
        "docs/evidence/p03-r07/metadata/README.md",
        "docs/evidence/p03-r08/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "冻结版 20 项全通过。正式发布、内容口径和设备验收仍按既有问题签收。"
    },
    {
      "id": "MQD-032",
      "stage": "P03-R07",
      "title": "限制旧模板算出的结果显示范围",
      "user_value": "避免在旧报告短暂显示负数或超过 100%",
      "priority": "P1",
      "depends_on": [
        "MQD-001"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "实际浏览器重现旧超出最终值",
        "55 个合法目标确定帧单调且不越界",
        "桌面、触屏、锁定视图、历史及实际分享图合同相同"
      ],
      "files": [
        "js/whimsy.js",
        "tests/ci/legacy-match-display.test.mjs"
      ],
      "tested_code": "c5fdc5a3a1dad511e5e3fdef5180641b196d1435",
      "evidence": [
        "docs/evidence/p03-r07/animation/README.md",
        "docs/evidence/p03-r08/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "冻结版 20 项全通过。正式发布、内容口径和设备验收仍按既有问题签收。"
    },
    {
      "id": "MQD-033",
      "stage": "P05",
      "title": "验证仅精品的本地静态制品",
      "user_value": "可精确排除未签收旧题库及管理、充值资源",
      "priority": "P0",
      "depends_on": [
        "MQD-030"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "独立环回入口保留五项稳定键的实际体验",
        "静态响应和浏览器网络均排除旧题库及管理充值",
        "旧默认 17 文件给出字节和行为回归"
      ],
      "files": [
        "scripts/stage-public-site.mjs",
        "docs/ROADMAP.md"
      ],
      "tested_code": "ce877f6a00beb8b58a00f0ea77cec4167589f6b3",
      "evidence": [
        "docs/evidence/mq-v2/candidate-closure/README.md",
        "docs/evidence/mq-v2/candidate-closure/spike-summary.json",
        "docs/evidence/mq-v2/candidate-architecture/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "原型及 70 个 HTTP、10 次独立、62 条适配继承浏览器通过。正式结构从共享模块做最小抽取。"
    },
    {
      "id": "MQD-034",
      "stage": "P03-R09",
      "title": "检验双视角原创故事开头的独立价值",
      "user_value": "用一个虚构事件写三句，区别于人格归类和决策核对",
      "priority": "P3",
      "depends_on": [
        "MQD-021"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "同一场景的静态与交互有明确可比内容",
        "实际键盘、窄屏验证，完全会话内",
        "用户价值证据不足时只留最小原型"
      ],
      "files": [
        "docs/CONTENT.md",
        "docs/ROADMAP.md"
      ],
      "tested_code": "c5fdc5a3a1dad511e5e3fdef5180641b196d1435",
      "evidence": [
        "docs/evidence/p03-r09/discovery/README.md",
        "docs/evidence/p03-r09/discovery/browser.jsonl",
        "docs/evidence/p03-r09/discovery/actual-existing.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "保留静态研究原型和互动对照。真实创作价值比较需参与者，当前不扩大默认目录。"
    },
    {
      "id": "MQD-035",
      "stage": "P03-R07",
      "title": "核对30项旧测试的实际选项位置和复用权重",
      "user_value": "按真实权重和浏览器呈现决定下一步审核优先级",
      "priority": "P1",
      "depends_on": [
        "MQD-025"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "199 条原 HTML 题行与 802 个权重验证",
        "按 121 固定位置答卷和独立统计复算",
        "全 30 ID 补充已知限制和具体处置"
      ],
      "files": [
        "docs/CONTENT.md",
        "docs/ISSUES.md"
      ],
      "tested_code": "c5fdc5a3a1dad511e5e3fdef5180641b196d1435",
      "evidence": [
        "docs/evidence/p03-r07/position-audit/README.md",
        "docs/evidence/p03-r07/position-audit/position-audit.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "按来源、用途、权重和报告单独审核，四套重复权重的旧测试留在历史兼容范围。"
    },
    {
      "id": "MQD-036",
      "stage": "P04-R06",
      "title": "保持折叠的量表来源说明在模态焦点顺序内",
      "user_value": "键盘用户不必离开开放的对话框找回操作焦点",
      "priority": "P1",
      "depends_on": [
        "MQD-027"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "冻结旧版实测泄漏",
        "两量表、两视口验证正反循环、出处链接与退出",
        "独立的完整继承及 WebKit 能力确认"
      ],
      "files": [
        "js/main.js",
        "tests/ci/product-research-focus-browser.mjs"
      ],
      "tested_code": "fc8a0c77bcac479fbb460986348a371664ec676a",
      "evidence": [
        "docs/evidence/mq-v2/research-focus/README.md",
        "docs/evidence/mq-v2/research-focus/exact-focus.jsonl",
        "docs/evidence/mq-v2/research-focus/final/final-regression.json",
        "docs/evidence/mq-v2/compatibility/webkit/focus-webkit.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "冻结 21 项及 WebKit 六条通过。保留 Safari、真实设备和完整读屏独立门槛。"
    },
    {
      "id": "MQD-037",
      "stage": "P05",
      "title": "抽取一处既有候选与旧版共用的控制器职责",
      "user_value": "为独立制品复用真实生命周期，不维护复制的引擎",
      "priority": "P1",
      "depends_on": [
        "MQD-033"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "旧版与候选真实既有调用共用一处职责",
        "范围受控、可单独回滚、沿用原 30 项及候选验证",
        "旧版暂存如需增加公共文件，逐项核实"
      ],
      "files": [
        "js/main.js",
        "scripts/stage-public-site.mjs"
      ],
      "tested_code": "b6bb64e7fa42d4e4448b6a67d81d30169d97cc93",
      "evidence": [
        "docs/evidence/mq-v2/candidate-architecture/README.md",
        "docs/evidence/mq-v2/modal-slice/README.md",
        "docs/evidence/mq-v2/modal-slice/edge-traces.json",
        "docs/evidence/mq-v2/modal-slice/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "精确 21 项全部通过。继续独立制品后的用户意义、授权与实际设备验收。"
    },
    {
      "id": "MQD-038",
      "stage": "P04-R06",
      "title": "在隔离 WebKit 运行代表性产品路径",
      "user_value": "发现不同浏览器对键盘和真实触摸事件的差异",
      "priority": "P2",
      "depends_on": [
        "MQD-027"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "仅临时目录准备浏览器与官方库",
        "16 条真实代表性路径及六条焦点通过",
        "记录 WebKit、Safari、真实设备的差别"
      ],
      "files": [
        "docs/QA.md"
      ],
      "tested_code": "fc8a0c77bcac479fbb460986348a371664ec676a",
      "evidence": [
        "docs/evidence/mq-v2/compatibility/webkit/README.md",
        "docs/evidence/mq-v2/compatibility/webkit/verified-summary.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "复现了 WebKit 不同的点击计数，后续兼容回归保留实际触控。"
    },
    {
      "id": "MQD-039",
      "stage": "P03-R06",
      "title": "阻止 WebKit 快速同点接替双人同意",
      "user_value": "用户主动同意不会替他选择任何回答",
      "priority": "P1",
      "depends_on": [
        "MQD-024",
        "MQD-038"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "原快点真实激活两个不同原生标签",
        "精确 WebKit 八条与 Chromium 七条真实验证",
        "主动不同位置、延迟同位置与键盘继续有效"
      ],
      "files": [
        "js/productPairPlanController.js",
        "tests/ci/product-pair-plan-browser.mjs"
      ],
      "tested_code": "b6bb64e7fa42d4e4448b6a67d81d30169d97cc93",
      "evidence": [
        "docs/evidence/p03-r06/webkit-consent/README.md",
        "docs/evidence/mq-v2/compatibility/webkit/touch-edges-verified.json",
        "docs/evidence/mq-v2/modal-slice/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "精确 21 项全部通过。继续独立制品后的用户意义、授权与实际设备验收。"
    },
    {
      "id": "MQD-040",
      "stage": "P03-R07",
      "title": "替换旧锁定预览的随机人群排名和占位数字",
      "user_value": "减少错误的排名和内容期望，维持旧权限与收费合同",
      "priority": "P0",
      "depends_on": [
        "MQD-025"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "真实旧锁定视图复现虚构排名和预览",
        "清理显示后价格、已购、额度与账户规则保持",
        "使用合成数据复验且零真实交易"
      ],
      "files": [
        "js/paywall.js",
        "css/style.css"
      ],
      "tested_code": "fbb5324ef8e7eace05c71e7b00b28f74b49c7170",
      "evidence": [
        "docs/evidence/p03-r07/locked-preview/README.md",
        "docs/evidence/p03-r07/locked-preview/reliability-after.jsonl",
        "docs/evidence/p03-r07/locked-preview/verified-manifest.json",
        "docs/evidence/mq-v2/attempt-slice/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "组合冻结 21 个进程全部通过；正式发布和真实用户、设备范围分别保留。"
    },
    {
      "id": "MQD-041",
      "stage": "P03-R07",
      "title": "用本次得分事实替换旧完整报告通用画像",
      "user_value": "结果说明反映真实计分与并列，避免从分差推断身份和人群稀有度",
      "priority": "P1",
      "depends_on": [
        "MQD-025"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "以实际分值和全部并列最高名为依据",
        "旧键、计分、算法、已购访问、PNG 沿用既有合同",
        "固定、并列、各种分值关系与真实旧报告可访问树复验"
      ],
      "files": [
        "js/tests.js",
        "js/components.js"
      ],
      "tested_code": "fbb5324ef8e7eace05c71e7b00b28f74b49c7170",
      "evidence": [
        "docs/evidence/p03-r07/full-report/README.md",
        "docs/evidence/p03-r07/full-report/score-contract.json",
        "docs/evidence/p03-r07/full-report/after-browser.jsonl",
        "docs/evidence/p03-r07/full-report/exact-browser.jsonl",
        "docs/evidence/p03-r07/full-report/inherited-initial/exits.jsonl",
        "docs/evidence/mq-v2/attempt-slice/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "组合冻结 21 个进程全部通过；正式发布和真实用户、设备范围分别保留。"
    },
    {
      "id": "MQD-042",
      "stage": "P05",
      "title": "证明独立精品制品复用真实共用模态模块",
      "user_value": "同一用户交互只有一份模态实现",
      "priority": "P1",
      "depends_on": [
        "MQD-033",
        "MQD-037"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "真实 33 文件封闭依赖，旧 18 文件独立",
        "70 HTTP、10 浏览器路径、两视口时序",
        "构建可重，原实验保持独立"
      ],
      "files": [
        "docs/evidence/mq-v2/candidate-closure-modal/"
      ],
      "tested_code": "b6bb64e7fa42d4e4448b6a67d81d30169d97cc93",
      "evidence": [
        "docs/evidence/mq-v2/candidate-closure-modal/README.md",
        "docs/evidence/mq-v2/candidate-closure-modal/focus-timing.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "共享尝试与当前题作废为下一小步，保留真实控制器后逐步移除临时投影。"
    },
    {
      "id": "MQD-043",
      "stage": "P05",
      "title": "验证共享尝试与旧自动推进的最小提取",
      "user_value": "避免取消后旧题推进或旧回调影响新答卷",
      "priority": "P1",
      "depends_on": [
        "MQD-042"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "共享尝试只有一个所有者",
        "原 600ms 和手动前进契约",
        "过期视图、账户、回调、重复输入以及授权回归"
      ],
      "files": [
        "js/main.js",
        "scripts/stage-public-site.mjs"
      ],
      "tested_code": "fbb5324ef8e7eace05c71e7b00b28f74b49c7170",
      "evidence": [
        "docs/evidence/mq-v2/candidate-closure-modal/README.md",
        "docs/evidence/mq-v2/attempt-slice/README.md",
        "docs/evidence/mq-v2/attempt-slice/outcomes-race.json",
        "docs/evidence/mq-v2/attempt-slice/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "组合冻结 21 个进程全部通过；正式发布和真实用户、设备范围分别保留。"
    },
    {
      "id": "MQD-044",
      "stage": "P03-R07",
      "title": "核实旧匹配度圆环和相对分显示",
      "user_value": "呈现可解释的本次得分并减少被误读为准确率",
      "priority": "P1",
      "depends_on": [
        "MQD-041"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "区分规则内部指标、可复算相对分和人群比较",
        "真实锁定及完整报告窄宽视口比较",
        "保留评分及权限合同"
      ],
      "files": [
        "js/components.js",
        "js/paywall.js"
      ],
      "tested_code": "fbb5324ef8e7eace05c71e7b00b28f74b49c7170",
      "evidence": [
        "docs/evidence/p03-r07/raw-points/README.md",
        "docs/evidence/p03-r07/raw-points/score-audit.jsonl",
        "docs/evidence/p03-r07/raw-points/after.jsonl",
        "docs/evidence/p03-r07/raw-points/exact-browser.jsonl",
        "docs/evidence/mq-v2/attempt-slice/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "组合冻结 21 个进程全部通过；正式发布和真实用户、设备范围分别保留。"
    },
    {
      "id": "MQD-045",
      "stage": "P04-R06",
      "title": "保持游客重绘中的目录和返回焦点",
      "user_value": "用键盘可从目录进入并返回原测试",
      "priority": "P1",
      "depends_on": [
        "MQD-036"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "两精确旧归档受控复现真实 BODY 失焦",
        "独立精确修复的两条路径通过",
        "组合候选 13 可靠性全部通过"
      ],
      "files": [
        "js/components.js",
        "js/quizModal.js",
        "tests/ci/reliability-browser.mjs"
      ],
      "tested_code": "fbb5324ef8e7eace05c71e7b00b28f74b49c7170",
      "evidence": [
        "docs/evidence/mq-v2/catalog-focus/README.md",
        "docs/evidence/mq-v2/catalog-focus/modal-return.jsonl",
        "docs/evidence/mq-v2/catalog-focus/webkit/legacy-focus-webkit.jsonl",
        "docs/evidence/mq-v2/attempt-slice/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "组合冻结 21 个进程全部通过；正式发布和真实用户、设备范围分别保留。"
    },
    {
      "id": "MQD-046",
      "stage": "P05",
      "title": "验证独立精品与旧版实际共用作答模块",
      "user_value": "独立精品制品逐步复用真实控制器工作",
      "priority": "P1",
      "depends_on": [
        "MQD-042",
        "MQD-043"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "封闭精品 JavaScript 依赖复用两个共用模块",
        "原版默认暂存另行验收",
        "70 HTTP、10 真实浏览器及焦点与竞态"
      ],
      "files": [
        "docs/evidence/mq-v2/candidate-closure-modal/"
      ],
      "tested_code": "fbb5324ef8e7eace05c71e7b00b28f74b49c7170",
      "evidence": [
        "docs/evidence/mq-v2/candidate-closure-modal/README.md",
        "docs/evidence/mq-v2/candidate-closure-attempt/README.md",
        "docs/evidence/mq-v2/candidate-closure-attempt/observations.json",
        "docs/evidence/mq-v2/attempt-slice/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "组合冻结 21 个进程全部通过；正式发布和真实用户、设备范围分别保留。"
    },
    {
      "id": "MQD-047",
      "stage": "P05",
      "title": "验证两种候选入口的共享路线处理",
      "user_value": "精品详情和历史导航可共用真实入口逻辑，保持研究独立与退出清除",
      "priority": "P1",
      "depends_on": [
        "MQD-046",
        "MQD-049"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "同一候选路由模块可供预览与封闭候选调用",
        "旧默认文件与权限保持",
        "未注册路由、实际前进后退和允许研究的清除检查"
      ],
      "files": [
        "js/main.js",
        "scripts/serve-product-candidate.mjs"
      ],
      "tested_code": "0ee77fa63ffa1c72d8b9ba72c57309a17ecc2bc3",
      "evidence": [
        "docs/evidence/mq-v2/candidate-route/README.md",
        "docs/evidence/mq-v2/candidate-route/results/proposal-routes.jsonl",
        "docs/evidence/mq-v2/candidate-route/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "精确 22 个进程全部退出 0。35 文件独立制品和 19 文件旧暂存分别验证。"
    },
    {
      "id": "MQD-048",
      "stage": "P03-R07",
      "title": "穷举复验旧题库与新计分说明的兼容边界",
      "user_value": "保留每种合法答卷的旧结果与得分，报告文字依据真实得分",
      "priority": "P1",
      "depends_on": [
        "MQD-041",
        "MQD-044"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "用两个精确源码真实引擎比对所有 30 个旧题组",
        "结果解释以全部实际最高项为依据",
        "源及每个题组的输出摘要独立校核"
      ],
      "files": [
        "js/data.js",
        "js/tests.js",
        "docs/QA.md"
      ],
      "tested_code": "fbb5324ef8e7eace05c71e7b00b28f74b49c7170",
      "evidence": [
        "docs/evidence/p03-r07/exhaustive-compatibility/README.md",
        "docs/evidence/p03-r07/exhaustive-compatibility/coverage.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "所有 1,943,817 组备份结果同值。内容适用性与真实发布仍按现有审核。"
    },
    {
      "id": "MQD-049",
      "stage": "P05",
      "title": "避免未启动账户的研究页面触发自动同步",
      "user_value": "独立研究在导航恢复及同源事件时也保持会话内体验",
      "priority": "P1",
      "depends_on": [
        "MQD-038"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "四种受控信号实际复现及修复后零请求",
        "已初始化和初始化期间的旧账户行为一致",
        "区分自然回退、持久化事件和旧隐私回归"
      ],
      "files": [
        "js/auth.js",
        "tests/ci/product-auth-isolation-browser.mjs"
      ],
      "tested_code": "0ee77fa63ffa1c72d8b9ba72c57309a17ecc2bc3",
      "evidence": [
        "docs/evidence/mq-v2/auth-isolation/README.md",
        "docs/evidence/mq-v2/auth-isolation/after.jsonl",
        "docs/evidence/mq-v2/candidate-route/final/final-regression.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "独立正反两版、真实账号及组合冻结 22 个进程均通过。MQ-005 正式隐私仍保持开放。"
    },
    {
      "id": "MQD-050",
      "stage": "P05",
      "title": "检验下一处可共用的精品本机历史流程",
      "user_value": "保护主动保存的行为，减少独立制品复制现有控制器",
      "priority": "P1",
      "depends_on": [
        "MQD-047"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "同一真正功能用于守卫与独立候选",
        "实际保存、重开、清除和拒写",
        "不扩大存储范围和旧文件发布范围"
      ],
      "files": [
        "js/main.js",
        "js/productHistory.js"
      ],
      "tested_code": "1b55a5dbbd2480826417d80f39887b079dbd6c01",
      "evidence": [
        "docs/evidence/mq-v2/candidate-history/README.md",
        "docs/evidence/mq-v2/candidate-history/results/integrated-history.jsonl",
        "docs/evidence/mq-v2/candidate-history/results/integrated-research.jsonl",
        "docs/evidence/mq-v2/candidate-history/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "精确 22 个进程全部退出 0，独立 36 文件制品继续仅限本地。"
    },
    {
      "id": "MQD-051",
      "stage": "P03-R07",
      "title": "让决策练习的静态对照和互动使用完全相同的内容",
      "user_value": "判断交互是否真正帮助用户找到同一条核对动作和停止条件",
      "priority": "P1",
      "depends_on": [
        "MQD-021"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "两种呈现逐字段使用同一冻结题面和四条完整建议",
        "真实键盘、触控及无脚本可取得同一条内容",
        "记录滚动距离，同时区分布局复验和真实使用价值"
      ],
      "files": [
        "docs/evidence/p03-r07/checklist/equivalent-control/"
      ],
      "tested_code": "0ee77fa63ffa1c72d8b9ba72c57309a17ecc2bc3",
      "evidence": [
        "docs/evidence/p03-r07/checklist/equivalent-control/README.md",
        "docs/evidence/p03-r07/checklist/equivalent-control/browser.jsonl",
        "docs/evidence/p03-r07/checklist/equivalent-control/replay.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "三次浏览器条件及其复跑一致。经批准的真实观察另按原问题执行。"
    },
    {
      "id": "MQD-052",
      "stage": "P04-R03",
      "title": "隔离返回重开分享时的复制和下载完成状态",
      "user_value": "已离开的异步动作不能打断当前邀请图片或移动焦点",
      "priority": "P1",
      "depends_on": [
        "MQD-047"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "旧复制在重开分享后不变更提示和焦点",
        "旧角色 PNG 不导出且不阻挡重开的默认邀请",
        "真实 PNG 输出、复制限制及失败重试兼容",
        "同一次预览里的复制和下载均有真实独立反馈，下载不会抢走复制焦点"
      ],
      "files": [
        "js/main.js",
        "js/productShareActions.js",
        "js/productView.js",
        "scripts/serve-product-candidate.mjs",
        "tests/ci/product-browser.mjs"
      ],
      "tested_code": "a1cfb5e9bdbf57d76a2b970a3620ad06a733a582",
      "evidence": [
        "docs/evidence/mq-v2/share-visit/README.md",
        "docs/evidence/mq-v2/share-visit/baseline.json",
        "docs/evidence/mq-v2/share-visit/fixed/overlap-corrected.jsonl",
        "docs/evidence/mq-v2/share-visit/fixed/permanent-browser.jsonl",
        "docs/evidence/mq-v2/share-visit/isolated/summary.json",
        "docs/evidence/mq-v2/share-visit/final/final-regression.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "精确 22 个进程全部退出 0。独立两引擎与两种候选范围一并保留。"
    },
    {
      "id": "MQD-053",
      "stage": "P03-R07",
      "title": "复核人生电影第二、三题是否可在兼容范围内修订",
      "user_value": "保持历史答卷和输出可解释，不用一字校对掩盖题意错配",
      "priority": "P2",
      "depends_on": [
        "MQD-026",
        "MQD-048"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "读取精确旧题的八个映射",
        "五组固定答卷单独相加并运行真引擎",
        "记录版本代价和纸面备选，保留实际旧路径"
      ],
      "files": [
        "docs/evidence/p03-r07/life-q2q3/"
      ],
      "tested_code": "1b55a5dbbd2480826417d80f39887b079dbd6c01",
      "evidence": [
        "docs/evidence/p03-r07/life-q2q3/README.md",
        "docs/evidence/p03-r07/life-q2q3/frozen-check.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "旧题项和权重保留。MQ-027 有意版本变更与真实参与者观察仍待签收。"
    },
    {
      "id": "MQD-054",
      "stage": "P04-R05",
      "title": "修正管理端台账名称与服务器日说明",
      "user_value": "运营查看扣积分行和订单时明确当前口径",
      "priority": "P2",
      "depends_on": [
        "MQD-011"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "实际合成积分和审批核对两个当前字段的口径",
        "真正管理端显示精确标签及服务器本地零点",
        "八个聚合值、权限、去重原样复验",
        "新增说明可在窄屏读取且文本颜色满足对比"
      ],
      "files": [
        "js/admin.js",
        "admin.html"
      ],
      "tested_code": "489d546290f0563a76c0e70c677dfe5309916573",
      "evidence": [
        "docs/evidence/mq-v2/ops-metrics/README.md",
        "docs/evidence/mq-v2/ops-metrics/integrated.jsonl",
        "docs/evidence/mq-v2/ops-metrics/mobile-contrast.json",
        "docs/evidence/mq-v2/ops-metrics/card-contrast.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "精确聚合和权限、上海零点、两窄屏及背景像素对比均通过。漏斗和真实支付仍按原边界。"
    },
    {
      "id": "MQD-055",
      "stage": "P04-R06",
      "title": "在首屏依赖未取得时提供实际候选恢复",
      "user_value": "手机和桌面可以从静态脚本或样式故障恢复，等待时只见当前候选入口",
      "priority": "P1",
      "depends_on": [
        "MQD-038",
        "MQD-047"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "真实脚本或关键 CSS 失败和延迟时提供原生恢复",
        "候选样式到位后才打开直接介绍",
        "Chromium 与 WebKit 实跑，旧标记移除及白名单保持"
      ],
      "files": [
        "js/productCandidateBoot.js",
        "scripts/serve-product-candidate.mjs",
        "tests/ci/product-standalone-bootstrap-browser.mjs"
      ],
      "tested_code": "400a979eb97c6a08e66eb030122e8e4e825847c2",
      "evidence": [
        "docs/evidence/mq-v2/initial-bootstrap/README.md",
        "docs/evidence/mq-v2/initial-bootstrap/chromium-observations.json",
        "docs/evidence/mq-v2/initial-bootstrap/webkit.json",
        "docs/evidence/mq-v2/initial-bootstrap/inherited-bootstrap.jsonl",
        "docs/evidence/mq-v2/initial-bootstrap/final/final-regression.json"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "独立浏览器、默认 19 文件和精确 22 个进程全部通过；正式发行仍按 P0。"
    },
    {
      "id": "MQD-056",
      "stage": "P04-R04",
      "title": "恢复管理端的键盘导航和窄屏退出",
      "user_value": "管理者无需鼠标可访问各面板，并能在共享设备结束当前浏览器会话",
      "priority": "P1",
      "depends_on": [
        "MQD-054"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "窄屏与桌面原生键盘和触控可达",
        "面板只触发一次当前读取并指出选中项",
        "退出并发、错误重试及焦点恢复",
        "真实隔离账号及权限复验"
      ],
      "files": [
        "admin.html",
        "js/admin.js"
      ],
      "tested_code": "72cb74f0df385bf463461520d927e8eb4f19891f",
      "evidence": [
        "docs/evidence/mq-v2/admin-navigation/README.md",
        "docs/evidence/mq-v2/admin-navigation/integrated-400a979.jsonl",
        "docs/evidence/mq-v2/admin-navigation/real-api-browser.jsonl",
        "docs/evidence/mq-v2/initial-bootstrap/final/final-regression.json",
        "docs/evidence/mq-v2/admin-navigation/focus-onset.json",
        "docs/evidence/mq-v2/admin-navigation/forced-colors-final.json",
        "docs/evidence/mq-v2/admin-navigation/independent-native-final.json",
        "docs/evidence/mq-v2/admin-navigation/final/final-regression.json"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "两引擎的最终定向和精确 22 个进程全部通过；真实手机、Safari 与读屏继续保留。"
    },
    {
      "id": "MQD-057",
      "stage": "P05",
      "title": "验证独立精品包的报告呈现能否复用真实模块",
      "user_value": "降低独立入口复制报告代码的维护差异，保持报告焦点及完整计分分离",
      "priority": "P1",
      "depends_on": [
        "MQD-050",
        "MQD-052"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "只抽取完整报告呈现及组内跳转",
        "真实普通和并列报告在桌面和短屏可操作",
        "分享返回、保存反馈及历史边界一致",
        "旧默认文件和独立闭包保留"
      ],
      "files": [
        "js/main.js",
        "js/productReportPresentation.js",
        "scripts/serve-product-candidate.mjs"
      ],
      "tested_code": "c3bb1dbdd4ff2a70805f05cdfbddd0511bdd1ba7",
      "evidence": [
        "docs/evidence/mq-v2/candidate-report/README.md",
        "docs/evidence/mq-v2/candidate-report/results/webkit-independent.json",
        "docs/evidence/mq-v2/candidate-report/results/summary.json",
        "docs/evidence/mq-v2/candidate-report/native-entry/proof.json",
        "docs/evidence/mq-v2/candidate-report/final/final-regression.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "精确 22 个进程全过。独立制品已复建。涉及原生入口的下一步需先确认交付范围及开题、题步、事件绑定责任。"
    },
    {
      "id": "MQD-058",
      "stage": "P05",
      "title": "从干净 Git 克隆复建 38 文件独立工程制品",
      "user_value": "临时环境更换后仍可重新取得和验证独立候选",
      "priority": "P1",
      "depends_on": [
        "MQD-046",
        "MQD-050",
        "MQD-052"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "只从 Git 读真实源码与六个构建补丁",
        "验收实跑 70 HTTP、十个答题流程和旧白名单",
        "可重建，保留旧脚本入口与精确 SHA 不一致的失败证据"
      ],
      "files": [
        "docs/evidence/mq-v2/candidate-report/reproduce.sh"
      ],
      "tested_code": "c3bb1dbdd4ff2a70805f05cdfbddd0511bdd1ba7",
      "evidence": [
        "docs/evidence/mq-v2/candidate-report/README.md",
        "docs/evidence/mq-v2/candidate-report/reproduction/wrapper-replay.stdout",
        "docs/evidence/mq-v2/candidate-report/reproduction/archive-script-replay.stdout"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "清洁克隆和主代理分别运行，均通过。制品用途仍为本地验证。"
    },
    {
      "id": "MQD-059",
      "stage": "P05",
      "title": "让旧站 CI 浏览器回归使用真实公开文件白名单",
      "user_value": "发现制品漏装依赖，避免整目录夹具掩盖 404",
      "priority": "P1",
      "depends_on": [
        "MQD-007",
        "MQD-055"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "实际 CI 同一旧站命令通过真实 21 文件及显式管理端",
        "未选候选模块、样式、充值入口返回 404",
        "候选代码和已有权限无变化"
      ],
      "files": [
        ".github/workflows/quality.yml"
      ],
      "tested_code": "1991daf502a93a1401e8ed3375582880baa9036c",
      "evidence": [
        "docs/evidence/mq-v2/ci-public-stage/artifact-scope.json",
        "docs/evidence/mq-v2/ci-public-stage/extracted-browser-step.sh",
        "docs/evidence/mq-v2/ci-public-stage/exact-admin-smoke.log",
        "docs/evidence/mq-v2/ci-public-stage/result.json",
        "docs/evidence/mq-v2/ci-public-stage/workflow-browser.log",
        "docs/evidence/rc01/legacy-workflow/verified.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "原 1991daf 断言留存，890faad 的同一 Bash 步骤本地复跑外层退出 0。托管验收跟踪 MQD-063。"
    },
    {
      "id": "MQD-060",
      "stage": "RC01-R01",
      "title": "工程化独立精品构建",
      "user_value": "以当前检出构建可单独托管的精品制品",
      "priority": "P1",
      "depends_on": [
        "MQD-057",
        "MQD-058"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "当前源码及锁定 Node 依赖一键构建",
        "干净检出双构建一致并有 SHA-256 清单",
        "错误退出非零且保留原历史复现"
      ],
      "files": [
        "scripts/build-candidate.mjs",
        "scripts/candidate-build/project-entry.mjs",
        "scripts/candidate-build/package-lock.json"
      ],
      "tested_code": "6ca3d1fe150cd4d0ce93694ebc40c32c57612a6e",
      "evidence": [
        "docs/evidence/rc01/build/reproducibility.json",
        "docs/evidence/rc01/build/artifact-manifest.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "两份远端干净克隆共 46 个文件逐字节一致。"
    },
    {
      "id": "MQD-061",
      "stage": "RC01-R02",
      "title": "固定五项发行闭包",
      "user_value": "从物理制品排除旧题、未批准研究与业务资源",
      "priority": "P1",
      "depends_on": [
        "MQD-060"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "恰好五个指定测试 ID",
        "实际文件、解析闭包、HTTP 和请求都受控",
        "引入禁止依赖、篡改或额外文件时可复现地失败"
      ],
      "files": [
        "scripts/candidate-build/policy.mjs",
        "scripts/serve-candidate-artifact.mjs",
        "tests/ci/candidate-build.test.mjs",
        "tests/ci/candidate-artifact-http.test.mjs"
      ],
      "tested_code": "6ca3d1fe150cd4d0ce93694ebc40c32c57612a6e",
      "evidence": [
        "docs/evidence/rc01/build/packaging-tests.tap",
        "docs/evidence/rc01/build/packaging-tests.exit",
        "docs/evidence/rc01/browser/browser-evidence-summary.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "闭包、HTTP、篡改等测试 11 项通过。浏览器只访问有限制品路径。"
    },
    {
      "id": "MQD-062",
      "stage": "RC01-R03",
      "title": "执行实际独立制品浏览器验收",
      "user_value": "用实际新制品验证访客完整体验及异常恢复",
      "priority": "P1",
      "depends_on": [
        "MQD-060",
        "MQD-061"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "五项在桌面和手机均完整执行",
        "修改答案、缺答、连点、报告和实际 PNG",
        "分享、本机历史、导航、键盘和资源失效恢复留截图"
      ],
      "files": [
        "scripts/candidate-build/boot.js",
        "tests/ci/product-release-browser.mjs",
        "tests/ci/product-browser.mjs"
      ],
      "tested_code": "6ca3d1fe150cd4d0ce93694ebc40c32c57612a6e",
      "evidence": [
        "docs/evidence/rc01/browser/browser-evidence-summary.json",
        "docs/evidence/rc01/browser/paint-before-after.json",
        "docs/evidence/rc01/browser/standalone/exit.txt",
        "docs/evidence/rc01/browser/guarded/exit.txt"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "独立 23 条、守卫 64 条，两个进程退出 0。"
    },
    {
      "id": "MQD-063",
      "stage": "RC01-R04",
      "title": "补齐旧站退出码及精品 CI",
      "user_value": "证实当前受测代码和实际工作流结果",
      "priority": "P1",
      "depends_on": [
        "MQD-059",
        "MQD-061"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "21 文件旧站三套命令的完整退出证据",
        "拆分独立构建、隔离和真实浏览器质量门",
        "按实际权限验证远程且分开报告"
      ],
      "files": [
        ".github/workflows/quality.yml",
        "tests/ci/product-release-browser.mjs"
      ],
      "tested_code": "0b520de109478db22a74b3a06831c1fa829c048f",
      "evidence": [
        "docs/evidence/rc01/legacy-workflow/verified.json",
        "docs/evidence/rc01/remote-ci/46795549979-observed.json",
        "docs/evidence/rc01/remote-ci/46795549979-completed.json",
        "docs/evidence/rc01/remote-ci/46795549979-legacy-timing.json",
        "docs/evidence/rc01/remote-ci/46797887166-completed.json",
        "docs/evidence/rc01/remote-ci/46798506918-completed.json",
        "docs/evidence/rc01/remote-ci/46800086384-completed.json"
      ],
      "attempts": 4,
      "blocker": null,
      "unblock_when": null,
      "next": "原组合超时及三轮分拆通过均已归档。最终 0b520de 的六项托管作业全过，监控退出 0。"
    },
    {
      "id": "MQD-064",
      "stage": "RC01-R05",
      "title": "独立制品隐私和既有权益兼容",
      "user_value": "保护匿名邀请、本机数据及原账号订单流程",
      "priority": "P1",
      "depends_on": [
        "MQD-061"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "实际请求不进入账号积分和订单服务",
        "历史草稿明示存储及清理，链接无私人数据",
        "合成账号和内容来源证据保留正式审批边界"
      ],
      "files": [
        "scripts/serve-candidate-artifact.mjs",
        "tests/ci/product-release-browser.mjs"
      ],
      "tested_code": "6ca3d1fe150cd4d0ce93694ebc40c32c57612a6e",
      "evidence": [
        "docs/evidence/rc01/privacy/source-binding.json",
        "docs/evidence/rc01/privacy/privacy.jsonl",
        "docs/evidence/rc01/privacy/content-provenance.json",
        "docs/evidence/rc01/privacy/legacy-stage-parity.exit",
        "docs/evidence/rc01/privacy/existing-account-browser.exit"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "隔离访客完整报告、合成账号和存量制品已复验。五项 P0 保持开放。"
    },
    {
      "id": "MQD-065",
      "stage": "RC01-R06",
      "title": "独立静态制品模拟发布、恢复和回滚",
      "user_value": "验证可切换版本并恢复已有体验",
      "priority": "P1",
      "depends_on": [
        "MQD-060",
        "MQD-061"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "独立普通静态服务直达、刷新及资源失败",
        "实际服务重启及候选版本切换回退",
        "验证回退字节、候选行为和本机摘要兼容"
      ],
      "files": [
        "scripts/build-candidate.mjs",
        "scripts/serve-candidate-artifact.mjs",
        "tests/ci/candidate-deployment-rehearsal.mjs"
      ],
      "tested_code": "6ca3d1fe150cd4d0ce93694ebc40c32c57612a6e",
      "evidence": [
        "docs/evidence/rc01/mock-deploy/mock-deploy-summary.json",
        "docs/evidence/rc01/mock-deploy/exits.jsonl",
        "docs/evidence/rc01/mock-deploy/portable-264428e.jsonl",
        "docs/evidence/rc01/mock-deploy/portable-264428e-process.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "模拟发布在 6ca3d1f 验证，常设演练在含 d94ce92 的 264428e 实跑六条，外层退出 0。"
    },
    {
      "id": "MQD-066",
      "stage": "RC02",
      "title": "恢复报告及本机历史版本控件的反向键盘焦点",
      "user_value": "把发布验证接续为可观察的产品改进",
      "priority": "P1",
      "depends_on": [
        "MQD-062",
        "MQD-064",
        "MQD-065"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "用实际新制品进行桌面和窄屏用户任务审查",
        "优先真实复现的交互、无障碍、文案或性能缺陷",
        "从复现到修复回归和独立评审留证"
      ],
      "files": [
        "js/main.js",
        "scripts/candidate-build/project-entry.mjs",
        "tests/ci/product-version-focus-browser.mjs",
        ".github/workflows/quality.yml"
      ],
      "tested_code": "c5ea6e40385557809f7f16f45d4e1e18bd849c72",
      "evidence": [
        "docs/evidence/rc02/report-version-focus/processes.json",
        "docs/evidence/rc02/report-version-focus/standalone.jsonl",
        "docs/evidence/rc02/report-version-focus/webkit.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "真实反向焦点已恢复。继续审查报告解释、保存告知、资源合同和导航。"
    },
    {
      "id": "MQD-067",
      "stage": "RC02",
      "title": "准确解释沟通辅分与本机摘要",
      "user_value": "让报告依据和实际数据处理可理解",
      "priority": "P1",
      "depends_on": [
        "MQD-062",
        "MQD-064"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "同一个真实选项在不同结果中主辅解释准确",
        "前后分值、选项和存量摘要可读",
        "保存前提示覆盖实际字段并重放完整制品路径"
      ],
      "files": [
        "js/productContent.js",
        "js/productView.js",
        "tests/ci/product-browser.mjs",
        "tests/ci/product-content.test.mjs"
      ],
      "tested_code": "264428e7e93db167459ada8db4bda78a983d7947",
      "evidence": [
        "docs/evidence/rc02/report-evidence/processes.json",
        "docs/evidence/rc02/report-evidence/independent-compare.json",
        "docs/evidence/rc02/report-evidence/full-release.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "沟通解释版本升级为 v2，题目和计分版本沿用。实际独立报告全量和存量兼容已通过。"
    },
    {
      "id": "MQD-068",
      "stage": "RC02",
      "title": "捕获静态候选 ID 与插画实际引用漂移",
      "user_value": "防止可以构建但无法访问或渲染的制品",
      "priority": "P1",
      "depends_on": [
        "MQD-061"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "按实际定义验证五个注册 ID",
        "按运行时配置验证封面和角色资源",
        "拒绝截断的 WebP，正常制品字节一致"
      ],
      "files": [
        "scripts/candidate-build/policy.mjs",
        "tests/ci/candidate-build.test.mjs"
      ],
      "tested_code": "e8311921e0d52cd1e653558e7643536b014ff9ed",
      "evidence": [
        "docs/evidence/rc02/build-contract/processes.json",
        "docs/evidence/rc02/build-contract/tests.tap",
        "docs/evidence/rc02/build-contract/independent-before.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "五个负例在构建与校验均失败，原发布文件和当前有效负载逐字节一致。"
    },
    {
      "id": "MQD-069",
      "stage": "RC02",
      "title": "修复候选直达与返回目录的落点",
      "user_value": "让分享直达和本机历史有可见及可接续的导航",
      "priority": "P1",
      "depends_on": [
        "MQD-062",
        "MQD-066"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "直达详情键盘返回目录有可见焦点和合理下一步",
        "冷启动片段定位与在页点击一致",
        "保留答题草稿和既有返回前进"
      ],
      "files": [
        "js/main.js",
        "js/quizModal.js",
        "scripts/candidate-build/boot.js",
        "tests/ci/product-release-browser.mjs"
      ],
      "tested_code": "b4f58cfd57574114b2caf0141156983ff4c5650c",
      "evidence": [
        "docs/evidence/rc02/detail-navigation/processes.json",
        "docs/evidence/rc02/detail-navigation/return-focus-proof.json",
        "docs/evidence/rc02/detail-navigation/exact-browser.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "直达关闭回到目录标题，冷启动片段保留，原生返前及草稿意愿通过。继续处理重复历史记录。"
    },
    {
      "id": "MQD-070",
      "stage": "RC02",
      "title": "消除显式返回后的重复目录记录",
      "user_value": "浏览器返回到真实上一处页面",
      "priority": "P1",
      "depends_on": [
        "MQD-062",
        "MQD-069"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "从目录打开再显式返回只遍历一个目录记录",
        "直接分享详情、研究、答题草稿及前进继续按原语义运行",
        "精确制品从真实历史栈实测"
      ],
      "files": [
        "js/main.js",
        "js/productRoutes.js",
        "scripts/candidate-build/project-entry.mjs",
        "tests/ci/product-release-browser.mjs"
      ],
      "tested_code": "457c075ea29b600bf00a789b8c055068a58e731d",
      "evidence": [
        "docs/evidence/rc02/browser-history/receipt.json",
        "docs/evidence/rc02/browser-history/before.stderr",
        "docs/evidence/rc02/integrated-457c075/processes.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "实际目录和锚点栈复用原条目，一次 Back 回上一处，Forward 可打开详情。已复验待续草稿、相关测试及刷新后焦点。"
    },
    {
      "id": "MQD-071",
      "stage": "RC02",
      "title": "保持窄屏加载页品牌可读",
      "user_value": "资源慢时能在首屏识别产品并刷新",
      "priority": "P2",
      "depends_on": [
        "MQD-062"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "在 320×600 实际扣留关键 CSS 并检查品牌单行可见",
        "失败恢复和同一入口路径继续通过"
      ],
      "files": [
        "scripts/candidate-build/shell.html",
        "scripts/candidate-build/shell.css",
        "tests/ci/product-release-browser.mjs"
      ],
      "tested_code": "b4236e605724ea49c5086981e7c18393ece970d2",
      "evidence": [
        "docs/evidence/rc02/boot-wordmark/processes.json",
        "docs/evidence/rc02/boot-wordmark/before-mobile.png",
        "docs/evidence/rc02/boot-wordmark/after-mobile.png"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "原窄屏可见分字，修订保持 320px 单行和恢复按钮。独立全量 26 条通过。"
    },
    {
      "id": "MQD-072",
      "stage": "RC02",
      "title": "显示逻辑挑战现有结果使用范围",
      "user_value": "让研究练习评分有明确使用语境",
      "priority": "P1",
      "depends_on": [
        "MQD-062",
        "MQD-064"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "开始前和 16 题报告显示已审查用途说明",
        "题目、分数和版本沿用",
        "逻辑入口及资源仍在五项精品发行之外"
      ],
      "files": [
        "js/productLogicView.js",
        "tests/ci/product-logic-browser.mjs"
      ],
      "tested_code": "adfe54887211ddc7e355e547ed643ad6234cec44",
      "evidence": [
        "docs/evidence/rc02/logic-use-boundary/actual-trace.jsonl",
        "docs/evidence/rc02/logic-use-boundary/release-boundary.json",
        "docs/evidence/rc02/delivery-adfe548/processes.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "准确显示已存在的用途说明。七条研究浏览器与十二条正确性通过，独立制品 SHA 与无研究改动版一致。"
    },
    {
      "id": "MQD-073",
      "stage": "RC02",
      "title": "恢复 WebKit 的真实启动样式重试",
      "user_value": "网络恢复后仍能从现有刷新入口打开产品",
      "priority": "P1",
      "depends_on": [
        "MQD-061",
        "MQD-062",
        "MQD-063",
        "MQD-071"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "旧制品在真实 503 后复现第二份文档无法加载样式",
        "相同静态链接使用真实触控重试后取到 200，呈现五项",
        "保留首屏淡入、有限公开文件、HTTP 首次恢复及 Chromium 完整流程",
        "WebKit 用例进入托管独立制品作业"
      ],
      "files": [
        "scripts/candidate-build/boot.js",
        "scripts/candidate-build/shell.html",
        "tests/ci/candidate-recovery-http-browser.mjs",
        ".github/workflows/quality.yml"
      ],
      "tested_code": "0b520de109478db22a74b3a06831c1fa829c048f",
      "evidence": [
        "docs/evidence/rc02/webkit-retry/baseline.stderr",
        "docs/evidence/rc02/webkit-retry/exact-webkit.jsonl",
        "docs/evidence/rc02/webkit-retry/independent-receipt.json",
        "docs/evidence/rc02/delivery-0b520de/processes.json",
        "docs/evidence/rc01/remote-ci/46800086384-completed.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "本机与同 SHA 托管的真实 WebKit 503→200 均通过，保留原复现与普通静态演练。"
    },
    {
      "id": "MQD-074",
      "stage": "RC03-R01",
      "title": "修复邀请链接和图片分享边界",
      "user_value": "分享时只在获准地址中提供可打开的详情链接",
      "priority": "P1",
      "depends_on": [
        "MQD-073"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "复现环回复制缺陷并记录",
        "区分预览、验收与配置后的地址",
        "覆盖 PNG、手动复制和异步重开"
      ],
      "files": [
        "js/productRoutes.js",
        "js/productShare.js",
        "js/productShareActions.js",
        "js/productView.js",
        "scripts/build-candidate.mjs",
        "scripts/candidate-build/policy.mjs",
        "scripts/candidate-build/shell.html",
        "scripts/serve-candidate-artifact.mjs",
        "tests/ci/candidate-build.test.mjs",
        "tests/ci/product-browser.mjs",
        "tests/ci/product-release-browser.mjs"
      ],
      "tested_code": "8d665acfbf3c23c3f0e585a1b0095d0662fe78f5",
      "evidence": [
        "docs/evidence/rc03/share/baseline-loopback.json",
        "docs/evidence/rc03/share/processes.json",
        "docs/evidence/rc03/hosted/46872806262.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "精确本机验证通过，同提交的六个托管作业成功。"
    },
    {
      "id": "MQD-075",
      "stage": "RC03-R02",
      "title": "独立复验指定提交的交付制品",
      "user_value": "确认交给体验者的是与 CI 同源的五项制品",
      "priority": "P1",
      "depends_on": [
        "MQD-074"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "从指定可信提交重新构建并逐文件比对",
        "验证错误提交、缺失文件和篡改",
        "提供可重现体验包"
      ],
      "files": [
        "scripts/provenance/candidate.mjs",
        "tests/ci/candidate-provenance.test.mjs",
        ".github/workflows/quality.yml"
      ],
      "tested_code": "d8b31843dfd9fa8ef89c2afc96bc049f71fc20ca",
      "evidence": [
        "docs/evidence/rc03/provenance/processes.json",
        "docs/evidence/rc03/provenance/tests.tap",
        "docs/evidence/rc03/provenance/d8b3184-hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "独立干净克隆、46 字节文件比对和本机压缩包解压复验已通过。托管运行 46873332792 单独记录。"
    },
    {
      "id": "MQD-076",
      "stage": "RC03-R03",
      "title": "验证静态部署响应与资源边界",
      "user_value": "真实静态部署也保持发行边界和恢复能力",
      "priority": "P1",
      "depends_on": [
        "MQD-074",
        "MQD-075"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "隔离静态服务器验证 CSP、安全头和缓存",
        "验证详情直达、未知路由、资源失败及恢复"
      ],
      "files": [
        "deploy/candidate-nginx.conf",
        "scripts/prepare-candidate-nginx.mjs",
        "tests/ci/candidate-nginx-browser.mjs",
        ".github/workflows/quality.yml"
      ],
      "tested_code": "782a0ec240a00601922f4f5f103c3a7f7eeb22ea",
      "evidence": [
        "docs/evidence/rc03/nginx/default.jsonl",
        "docs/evidence/rc03/nginx/configured.jsonl",
        "docs/evidence/rc03/nginx/processes.json",
        "docs/evidence/rc03/hosted/46873690745.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "精确源码的本机 HTTP 和合成 TLS 均退出 0。托管运行 46873690745 独立记录。"
    },
    {
      "id": "MQD-077",
      "stage": "RC04",
      "title": "产品化逻辑挑战与数字顺序练习",
      "user_value": "在独立七项版本中完整体验两个已有研究成果",
      "priority": "P1",
      "depends_on": [
        "MQD-076"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "完善任务说明、答题、评分、解析和重试",
        "验证手机、键盘、隐私和七项边界",
        "保留五项制品及回退"
      ],
      "files": [
        "css/product-logic.css",
        "js/productLogicView.js",
        "js/productMemoryView.js",
        "tests/ci/product-logic-browser.mjs",
        "tests/ci/product-memory-browser.mjs",
        "scripts/build-internal-candidate.mjs",
        "scripts/serve-internal-candidate.mjs",
        "scripts/internal-candidate/logic-entry.js",
        "tests/ci/internal-candidate.test.mjs",
        "tests/ci/product-internal-browser.mjs"
      ],
      "tested_code": "9b30eefb5afa4d9eddda0d854087664eb502e4ef",
      "evidence": [
        "docs/evidence/rc04/practice/comparison.json",
        "docs/evidence/rc04/seven/processes.json",
        "docs/evidence/rc03/hosted/46874802965.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "七项分离制品以两种真实引擎复跑，正式准入条件沿用。"
    },
    {
      "id": "MQD-078",
      "stage": "RC05",
      "title": "复核旧题库并选择原创升级",
      "user_value": "以明确用途改善旧题问题并保持兼容",
      "priority": "P2",
      "depends_on": [
        "MQD-077"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "逐类复核旧题和结果依据",
        "保留旧 ID、记录和权益",
        "提交独立新候选和浏览器证据"
      ],
      "files": [
        "js/productDailyReset.js",
        "js/productDailyResetContent.js",
        "js/productStudyRecall.js",
        "js/productStudyRecallContent.js",
        "css/product-daily-reset.css",
        "css/product-study-recall.css",
        "scripts/content-practice/shell.html",
        "scripts/serve-content-practice.mjs",
        "tests/ci/product-content-practice-browser.mjs"
      ],
      "tested_code": "431e25b93f80fb71cb201cff3f5cbf44eb024642",
      "evidence": [
        "docs/evidence/rc05/legacy-bank/audit.json",
        "docs/evidence/rc05/practice/browser.jsonl",
        "docs/evidence/rc05/practice/profiles-boundary.jsonl",
        "docs/evidence/v28/final/authored-practice.jsonl",
        "docs/evidence/v28/final/ceffbde-hosted-research-failure.log",
        "docs/evidence/v28/final/1b9c86a-hosted-practice.log"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "已完成旧库全量复核、压力与学习两个隔离练习。原人生电影与决策同文对照留待真实任务验证。"
    },
    {
      "id": "MQD-079",
      "stage": "RC06",
      "title": "持续实际体验与验证",
      "user_value": "按真实发现改善发现、答题、报告及维护",
      "priority": "P2",
      "depends_on": [
        "MQD-077",
        "MQD-078"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "执行实际路径审计",
        "对可复现的问题修复和回归",
        "延续安全、隐私、可访问性检查"
      ],
      "files": [
        "js/main.js",
        "js/productRoutes.js",
        "tests/ci/product-release-browser.mjs"
      ],
      "tested_code": "ceffbde434048b3d212fe3919ec4b8b1c5a9591e",
      "evidence": [
        "docs/evidence/rc06/base-chromium.json",
        "docs/evidence/rc06/fixed-webkit.json",
        "docs/evidence/rc06/exact-ceffbde.json",
        "docs/evidence/v28/final/processes.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "精确本机和独立双引擎通过。后续测试修订已托管验证研究。目录实际键盘任务可达，未添搜索；新增目录语义改善归 MQD-080。"
    },
    {
      "id": "MQD-080",
      "stage": "RC06",
      "title": "为候选目录开场区域提供可定位的语义",
      "user_value": "辅助技术可使用原有标题定位开场内容，键盘跳转维持原顺序",
      "priority": "P2",
      "depends_on": [
        "MQD-079"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "基线实际缺少命名区域，修订后能以现有主标题定位",
        "首个 Tab 保留跳到测试，桌面与 320px 外观一致",
        "五项和七项制品保持独立范围"
      ],
      "files": [
        "js/productView.js",
        "tests/ci/product-release-browser.mjs"
      ],
      "tested_code": "44306456cd5f063fb28fd729fff316eeef5bbd1d",
      "evidence": [
        "docs/evidence/rc06/landmark/baseline.log",
        "docs/evidence/rc06/landmark/paired-catalog.jsonl",
        "docs/evidence/rc06/landmark/paired-visual.json",
        "docs/evidence/rc06/landmark/candidate-axe.json",
        "docs/evidence/v28/final/46877543760.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "本机精确源码和同提交六个托管作业均通过。继续等 MQD-017 的实体测试与完整辅助技术验证。"
    },
    {
      "id": "MQD-081",
      "stage": "RC07-R01",
      "title": "七项内部产品实跑与体验审计",
      "user_value": "核对七章完整流程和产品差异",
      "priority": "P1",
      "depends_on": [
        "MQD-080"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "桌面及移动视口实际答题与报告",
        "核对分享、历史及认知练习边界",
        "保存页面证据与可复现发现"
      ],
      "files": [
        "scripts/build-internal-candidate.mjs",
        "tests/ci/product-internal-browser.mjs",
        "tests/ci/product-browser.mjs"
      ],
      "tested_code": "36333e405f22356d65837f6b42a6f4a8af2f94ed",
      "evidence": [
        "docs/evidence/rc07/baseline/processes.json",
        "docs/evidence/rc07/baseline/catalog.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "已实跑，进入目录、返回和报告改进。"
    },
    {
      "id": "MQD-082",
      "stage": "RC07-R02",
      "title": "统一内部目录卡片和原创主题",
      "user_value": "同一目录中辨认测试内容和认知练习",
      "priority": "P1",
      "depends_on": [
        "MQD-081"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "共享可扫描的卡片结构与主题标签",
        "原创逻辑和记忆封面及来源",
        "七项与扩展规模可读且保持五项发行边界"
      ],
      "files": [
        "scripts/build-internal-candidate.mjs",
        "scripts/internal-candidate/catalog.mjs",
        "tests/ci/product-internal-browser.mjs"
      ],
      "tested_code": "e1a6de07dd6fa86f91436aecc16686a9075fdb25",
      "evidence": [
        "docs/evidence/rc07/catalog/responsive.jsonl",
        "docs/evidence/rc07/catalog/artwork.json",
        "docs/evidence/rc07/catalog/chromium.jsonl",
        "docs/evidence/rc07/catalog/webkit.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "真实九项目录复核归 MQD-086，找题观察继续用 MQD-018。"
    },
    {
      "id": "MQD-083",
      "stage": "RC07-R03",
      "title": "统一候选基本交互",
      "user_value": "在不同流程中得到一致的退出和返回反馈",
      "priority": "P1",
      "depends_on": [
        "MQD-081",
        "MQD-082"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "通过实际场景核对标题、退出和焦点",
        "保留各引擎状态和评分规则"
      ],
      "files": [
        "js/productView.js",
        "js/productMemoryController.js",
        "scripts/internal-candidate/logic-entry.js",
        "scripts/build-internal-candidate.mjs",
        "tests/ci/product-browser.mjs",
        "tests/ci/product-internal-browser.mjs"
      ],
      "tested_code": "0cefa4b59ac6dc07076eeac41e87fca72cbf7a59",
      "evidence": [
        "docs/evidence/rc07/navigation/baseline-return.json",
        "docs/evidence/rc07/navigation/focused-chromium.jsonl",
        "docs/evidence/rc07/navigation/focused-webkit.jsonl",
        "docs/evidence/rc07/navigation/five-browser-confirmed.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "保留浏览器与原流程合同，外部辅助技术由 MQD-017 验收。"
    },
    {
      "id": "MQD-084",
      "stage": "RC07-R04",
      "title": "认知练习报告与行动",
      "user_value": "让使用者理解本次表现并复练",
      "priority": "P2",
      "depends_on": [
        "MQD-081",
        "MQD-083"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "独立复核逻辑答案及记忆流程",
        "核对练习建议、重复数字和重新开始"
      ],
      "files": [
        "js/productLogicView.js",
        "js/productMemoryView.js",
        "tests/ci/product-logic-browser.mjs",
        "tests/ci/product-memory-browser.mjs"
      ],
      "tested_code": "95f38db16f038dae493b6ed67a230926732797f0",
      "evidence": [
        "docs/evidence/rc07/cognition/content-audit.json",
        "docs/evidence/rc07/cognition/logic-chromium.jsonl",
        "docs/evidence/rc07/cognition/memory-chromium.jsonl",
        "docs/evidence/rc07/cognition/keypad-webkit.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "冻结原题和评分，后续从实际解释与复练任务观察收益。"
    },
    {
      "id": "MQD-085",
      "stage": "RC08-R01",
      "title": "两个原创练习准入",
      "user_value": "依据真实任务区别独立项与关联练习",
      "priority": "P2",
      "depends_on": [
        "MQD-082",
        "MQD-083"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "实际运行旧练习并明确准入处置",
        "通过候选有可运行入口与独立边界"
      ],
      "files": [
        "js/productStudyRecall.js",
        "js/productDailyReset.js",
        "scripts/build-internal-candidate.mjs",
        "scripts/internal-candidate/original-practices-extension.mjs",
        "tests/ci/product-internal-extension-browser.mjs"
      ],
      "tested_code": "1e134eee15c3b6a97172a9ded9c38915d13cf83f",
      "evidence": [
        "docs/evidence/rc08/original-practices/chromium.jsonl",
        "docs/evidence/rc08/original-practices/webkit.jsonl",
        "docs/evidence/rc08/original-practices/standalone.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "学习进入扩展目录，日常应对从社交恢复当前报告打开。"
    },
    {
      "id": "MQD-086",
      "stage": "RC08-R02",
      "title": "原创关系测试",
      "user_value": "在低敏情境了解亲密关系的相处需求",
      "priority": "P1",
      "depends_on": [
        "MQD-082",
        "MQD-085"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "原创题目、固定答卷、可解释报告和主题封面",
        "独立候选全程验证分享和隐私"
      ],
      "files": [
        "js/productRelationshipContent.js",
        "scripts/internal-candidate/relationship-extension.mjs",
        "tests/ci/product-relationship.test.mjs",
        "tests/ci/product-relationship-browser.mjs",
        "assets/internal-candidate/relationship-plans.webp"
      ],
      "tested_code": "88f773093d2f8a687f4b09c8be4c91c36c53b2e4",
      "evidence": [
        "docs/evidence/rc08/relationship/spec.md",
        "docs/evidence/rc08/relationship/crosswalk.json",
        "docs/evidence/rc08/relationship/chromium.tap",
        "docs/evidence/rc08/relationship/webkit.tap",
        "docs/evidence/rc08/relationship/directory-nine.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "仅内部扩展，获准真人任务和正式内容权利分别签收。"
    },
    {
      "id": "MQD-087",
      "stage": "RC08-R03",
      "title": "职业及个人探索",
      "user_value": "从现有职业活动研究得到可行动信息",
      "priority": "P2",
      "depends_on": [
        "MQD-081"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "实际复核职业研究并保留专业准入",
        "验证结果解释与行动价值"
      ],
      "files": [
        "js/productCareerInterests.js",
        "tests/ci/product-interest-browser.mjs",
        "tests/ci/product-interest.test.mjs"
      ],
      "tested_code": "5140bc8caa5e4fce4adf1da4dfc38e5de7be7949",
      "evidence": [
        "docs/evidence/rc08/career/browser.jsonl",
        "docs/evidence/rc08/career/units.tap",
        "docs/evidence/rc08/career/contract-parity.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "继续独立研究，保留专业准入。"
    },
    {
      "id": "MQD-088",
      "stage": "RC09",
      "title": "存量题库兼容与内容扩展",
      "user_value": "以独立候选改善已知内容错配",
      "priority": "P2",
      "depends_on": [
        "MQD-081"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "继承人生电影与决策同文控制",
        "对有证据的改动核对原始权重或版本隔离"
      ],
      "files": [
        "docs/evidence/rc09/life-writing/run.sh",
        "docs/evidence/rc09/life-writing/study-task.patch",
        "docs/evidence/rc09/life-writing/native-navigation.mjs"
      ],
      "tested_code": "49de24cbfd432ed43883125c2090657e7a1360ee",
      "evidence": [
        "docs/evidence/rc09/life-writing/launcher-result.json",
        "docs/evidence/rc09/life-writing/current-check.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "等获同意的观察，再按真实使用决定旧题用途和上线范围。"
    },
    {
      "id": "MQD-089",
      "stage": "RC10",
      "title": "综合精确验收与发布准备",
      "user_value": "提供可复验的候选和外部签收资料",
      "priority": "P1",
      "depends_on": [
        "MQD-082",
        "MQD-083",
        "MQD-084",
        "MQD-085",
        "MQD-086",
        "MQD-087",
        "MQD-088"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "精确五项、七项和扩展范围的回归",
        "保留真机、读屏、真人与发行签收分界"
      ],
      "files": [
        ".github/workflows/quality.yml",
        "docs/RC10-EXTERNAL-ACCEPTANCE.md"
      ],
      "tested_code": "1d4fb3497f2acd126cdf3b097e21d2feeb862b6b",
      "evidence": [
        "docs/evidence/rc10/independent/http-boundaries.json",
        "docs/RC10-EXTERNAL-ACCEPTANCE.md",
        "docs/evidence/v29/final/processes.json",
        "docs/evidence/v29/final/profiles.json",
        "docs/evidence/v29/final/hosted-attempt1.json",
        "docs/evidence/v29/final/hosted-final.json",
        "docs/evidence/v29/final/hosted-processes.json",
        "docs/evidence/v29/final/provenance-hosted-retry.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "精确本机和同提交六项托管通过。真实设备、辅助技术、参与者和正式签收各自推进。"
    },
    {
      "id": "MQD-090",
      "stage": "RC11-R01",
      "title": "测量九项目录的实际找题流程",
      "user_value": "测量九项目录的实际找题流程",
      "priority": "P1",
      "depends_on": [
        "MQD-089"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "用同一组件比较平铺、快捷导航、筛选和搜索",
        "核对触控、键盘、滚动与报告后的去向"
      ],
      "files": [
        "docs/evidence/rc11/discovery/compare.mjs"
      ],
      "tested_code": "0f4f2581087ac178024afec0a3104b6990b04808",
      "evidence": [
        "docs/evidence/rc11/discovery/tasks.jsonl",
        "docs/evidence/rc11/discovery/process.json",
        "docs/evidence/rc11/discovery/first-run.log"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "主题导航进入内部组合；真人效率按 MQD-018 观察。"
    },
    {
      "id": "MQD-091",
      "stage": "RC11-R02",
      "title": "基于实测改进分类与相关入口",
      "user_value": "基于实测改进分类与相关入口",
      "priority": "P1",
      "depends_on": [
        "MQD-090"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "保持同一批内容与旧制品",
        "实测焦点、前进后退及有效相关入口"
      ],
      "files": [
        "js/productCatalogDiscovery.js",
        "scripts/internal-candidate/catalog-discovery-extension.mjs",
        "scripts/build-internal-candidate.mjs",
        "scripts/serve-internal-candidate.mjs",
        "tests/ci/product-v3-browser.mjs"
      ],
      "tested_code": "0a3c96fc5756210c356f36777d5dbabb79e1e3e6",
      "evidence": [
        "docs/evidence/rc11/navigation/chromium.jsonl",
        "docs/evidence/rc11/navigation/webkit.jsonl",
        "docs/evidence/rc11/navigation/old-profile-byte-comparison.txt"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "保留分类可逆组合及平铺对照。未知锚点保留全部卡片。"
    },
    {
      "id": "MQD-092",
      "stage": "RC12-R01",
      "title": "增加明确区分的记忆材料和复练",
      "user_value": "增加明确区分的记忆材料和复练",
      "priority": "P1",
      "depends_on": [
        "MQD-090"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "原五轮与评分冻结",
        "新材料、同组重试与隐私均实测"
      ],
      "files": [
        "js/productMemoryMaterials.js",
        "js/productMemoryController.js",
        "js/productMemoryView.js",
        "scripts/internal-candidate/memory-materials-extension.mjs",
        "tests/ci/product-memory.test.mjs",
        "tests/ci/product-memory-materials-browser.mjs"
      ],
      "tested_code": "78a94a01ef4de05d2e98e3e1a762ef482ceb23c9",
      "evidence": [
        "docs/evidence/rc12/memory-materials/README.md",
        "docs/evidence/rc12/memory-materials/answer-key.json",
        "docs/evidence/rc12/memory-materials/overbroad-touch-guard.log",
        "docs/evidence/rc12/memory-materials/chromium.jsonl",
        "docs/evidence/rc12/memory-materials/webkit.jsonl"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "固定原材料及原得分合同，材料使用标记限当前页；不据此推断跨组等值。"
    },
    {
      "id": "MQD-093",
      "stage": "RC12-R02",
      "title": "原创第二套逻辑挑战",
      "user_value": "原创第二套逻辑挑战",
      "priority": "P1",
      "depends_on": [
        "MQD-090"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "独立推导并保持原 16 题",
        "浏览器练习及题组切换"
      ],
      "files": [
        "js/productLogicSecondSet.js",
        "scripts/internal-candidate/logic-sets-extension.mjs",
        "tests/ci/product-logic-second-set.test.mjs",
        "tests/ci/product-logic-second-set-browser.mjs"
      ],
      "tested_code": "9ceb150fec4d69c8446061bfa252b8ec16fb8434",
      "evidence": [
        "docs/evidence/rc12/logic-sets/README.md",
        "docs/evidence/rc12/logic-sets/independent-review.md",
        "docs/evidence/rc12/logic-sets/blind-worksheet-revised.md",
        "docs/evidence/rc12/logic-sets/units.tap",
        "docs/evidence/rc12/logic-sets/chromium.jsonl",
        "docs/evidence/rc12/logic-sets/webkit.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "各组报告按当次题组解释，无 IQ、常模或组间换算。"
    },
    {
      "id": "MQD-094",
      "stage": "RC13-R01",
      "title": "制作独立原创趣味关系故事",
      "user_value": "制作独立原创趣味关系故事",
      "priority": "P1",
      "depends_on": [
        "MQD-091"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "固定答卷验证与原创题图",
        "真实分享与零隐私写入"
      ],
      "files": [
        "js/productTwilightStoryContent.js",
        "scripts/internal-candidate/twilight-story-extension.mjs",
        "assets/internal-candidate/twilight-station-story.webp",
        "tests/ci/product-twilight-story.test.mjs",
        "tests/ci/product-twilight-story-browser.mjs",
        "tests/ci/internal-candidate.test.mjs"
      ],
      "tested_code": "5aa2aa39125a48c977f934fc5116dc5fbcf30458",
      "evidence": [
        "docs/evidence/rc13/twilight-story/spec.md",
        "docs/evidence/rc13/twilight-story/independent-story-review.md",
        "docs/evidence/rc13/twilight-story/units.tap",
        "docs/evidence/rc13/twilight-story/chromium.tap",
        "docs/evidence/rc13/twilight-story/webkit.tap",
        "docs/evidence/rc13/twilight-story/first-verifier-assertion.tap",
        "docs/evidence/rc13/twilight-story/four-profile-boundary.tap"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "只内部体验；故事理解、主动分享和正式素材签收仍按各自验收。"
    },
    {
      "id": "MQD-095",
      "stage": "RC13-R02",
      "title": "评估职业活动和同设备双人计划准入",
      "user_value": "评估职业活动和同设备双人计划准入",
      "priority": "P2",
      "depends_on": [
        "MQD-090"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "分别实际跑通原研究",
        "用真实价值和隐私决定处置"
      ],
      "files": [
        "js/productCareerInterests.js",
        "js/productPairPlanContent.js",
        "js/productPairPlanView.js",
        "tests/ci/product-interest-browser.mjs",
        "tests/ci/product-pair-plan-browser.mjs"
      ],
      "tested_code": "335089b1f783485578389b824b488b9363b33a75",
      "evidence": [
        "docs/evidence/rc13/guarded/README.md",
        "docs/evidence/rc13/guarded/career-chromium.jsonl",
        "docs/evidence/rc13/guarded/pair-chromium.jsonl",
        "docs/evidence/rc13/guarded/team-comparison.jsonl",
        "docs/evidence/rc13/guarded/relationship-comparison.tap"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "两个守卫入口继续独立研究；候选目录纳入须有真人任务与知情同意证据。"
    },
    {
      "id": "MQD-096",
      "stage": "RC14",
      "title": "推进精品内容及多类型目录",
      "user_value": "推进精品内容及多类型目录",
      "priority": "P2",
      "depends_on": [
        "MQD-091",
        "MQD-092",
        "MQD-093",
        "MQD-094",
        "MQD-095"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "实跑组合候选并验证内容差异",
        "保持旧题、权益、版本和独立制品"
      ],
      "files": [
        "scripts/internal-candidate/catalog-discovery-extension.mjs",
        "tests/ci/product-v3-browser.mjs",
        "tests/ci/product-memory-materials-browser.mjs"
      ],
      "tested_code": "1d01eebbaafa7fd5217d615a5f31e5508cb5c613",
      "evidence": [
        "docs/evidence/rc14/product-v3-browser-chromium/stdout",
        "docs/evidence/rc14/product-v3-browser-webkit/stdout",
        "docs/evidence/rc14/product-memory-materials-browser-chromium/stdout",
        "docs/evidence/rc14/product-memory-materials-browser-webkit/stdout",
        "docs/evidence/rc14/touch-feedback.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "保持可逆的 V3 制品、原五／七／九项及独立研究边界；RC15 交付和 RC16 整体验证单独记录。"
    },
    {
      "id": "MQD-097",
      "stage": "RC15",
      "title": "验证可交付的内部体验与发布边界",
      "user_value": "验证可交付的内部体验与发布边界",
      "priority": "P1",
      "depends_on": [
        "MQD-096"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "精确制品具备普通用户启动方式",
        "真机、参与者及正式签收保持各自条件"
      ],
      "files": [
        "scripts/package-candidate.mjs",
        "scripts/candidate-delivery/start.mjs",
        "scripts/candidate-delivery/loopback.mjs",
        "scripts/serve-internal-candidate.mjs",
        "tests/ci/candidate-delivery.test.mjs",
        "docs/RC15.md"
      ],
      "tested_code": "3c4ff0f76b47a219784c4a9740080a2425819e53",
      "evidence": [
        "docs/evidence/v30/final/delivery/producer.json",
        "docs/evidence/v30/final/delivery/independent-rebuild.json",
        "docs/evidence/v30/final/delivery/browser.jsonl",
        "docs/evidence/v30/final/delivery/keyboard-green.jsonl"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "按现有 RC10 验收步骤签收正式范围；私有对外传输依赖获准渠道。"
    },
    {
      "id": "MQD-098",
      "stage": "RC16",
      "title": "综合回归与实测问题修订",
      "user_value": "综合回归与实测问题修订",
      "priority": "P1",
      "depends_on": [
        "MQD-096",
        "MQD-097"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "使用六项托管质量门",
        "核对所有制品和新增点的实际回归"
      ],
      "files": [
        "js/productScaleView.js",
        "tests/ci/product-interest-browser.mjs",
        ".github/workflows/quality.yml",
        "scripts/internal-candidate/catalog-discovery-extension.mjs",
        "tests/ci/product-v3-browser.mjs"
      ],
      "tested_code": "3c4ff0f76b47a219784c4a9740080a2425819e53",
      "evidence": [
        "docs/evidence/rc16/scale-touch/touch-baseline.jsonl",
        "docs/evidence/rc16/scale-touch/touch-fixed.jsonl",
        "docs/evidence/rc16/scale-touch/guard-interest-webkit.jsonl",
        "docs/evidence/rc16/scale-touch/guard-ipip-webkit.jsonl",
        "docs/evidence/rc16/return-focus/exact-red.jsonl",
        "docs/evidence/rc16/return-focus/skip.jsonl",
        "docs/evidence/rc16/return-focus/final-chromium.jsonl",
        "docs/evidence/rc16/return-focus/final-webkit.jsonl",
        "docs/evidence/v30/final/accessibility.json",
        "docs/evidence/v30/final/processes.json",
        "docs/evidence/v30/final/hosted.json",
        "docs/evidence/v30/final/hosted-source.json"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-017 的实体手机、真实 Safari 和完整读屏清单验收，真实参与者与正式审批各按现有条件。"
    },
    {
      "id": "MQD-099",
      "stage": "RC17-R01",
      "title": "十项 V3 真实体验与弱网基线",
      "user_value": "十项 V3 真实体验与弱网基线",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "acceptance": [
        "独立制品十条完整路径及窄屏、前进后退、历史",
        "重复冷加载并口径对齐"
      ],
      "files": [
        "scripts/build-internal-candidate.mjs"
      ],
      "tested_code": "c60f849a982e06f91a2735e6f08f7fa65fd116b3",
      "evidence": [
        "docs/evidence/v31/baseline/README.md",
        "docs/evidence/v31/baseline/trips.jsonl",
        "docs/evidence/v31/baseline/resources.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "相关真机、真人、发布权利和业务审批继续保持各自条件。"
    },
    {
      "id": "MQD-100",
      "stage": "RC17-R02",
      "title": "优先可见目录插画并按需加载",
      "user_value": "优先可见目录插画并按需加载",
      "priority": "P1",
      "depends_on": [
        "MQD-099"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "同制品同条件多轮对照和可见插画验证",
        "故障回退、滚动与布局稳定保留"
      ],
      "files": [
        "scripts/internal-candidate/directory-images-extension.mjs",
        "tests/ci/directory-images-browser.mjs"
      ],
      "tested_code": "fb396c2d4b7bcafbe05ce4e63d31afe762bcce2f",
      "evidence": [
        "docs/evidence/v31/directory-images/summary.json",
        "docs/evidence/v31/directory-images/pixels.json",
        "docs/evidence/v31/final/directory-images-browser-chromium.jsonl",
        "docs/evidence/v31/final/directory-images-browser-webkit.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "相关真机、真人、发布权利和业务审批继续保持各自条件。"
    },
    {
      "id": "MQD-101",
      "stage": "RC18-R01",
      "title": "原创有意义分支的短篇故事",
      "user_value": "原创有意义分支的短篇故事",
      "priority": "P1",
      "depends_on": [
        "MQD-099"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "比较固定、受限分支、自由引擎",
        "完整可达路径、退回、重启和重复点击实测"
      ],
      "files": [
        "js/productTideStoryContent.js",
        "js/productTideStoryState.js",
        "js/productTideStory.js",
        "scripts/internal-candidate/branching-story-extension.mjs",
        "tests/ci/product-tide-story.test.mjs"
      ],
      "tested_code": "fb396c2d4b7bcafbe05ce4e63d31afe762bcce2f",
      "evidence": [
        "docs/evidence/rc18/tide-letter-story/README.md",
        "docs/evidence/rc18/tide-letter-story/route-key.json",
        "docs/evidence/rc18/tide-letter-story/independent-review.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "相关真机、真人、发布权利和业务审批继续保持各自条件。"
    },
    {
      "id": "MQD-102",
      "stage": "RC18-R02",
      "title": "原创故事插画、结局和复玩体验",
      "user_value": "原创故事插画、结局和复玩体验",
      "priority": "P1",
      "depends_on": [
        "MQD-101"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "可识别而不同于旧故事、素材留出处",
        "真实双引擎、结局与隐私"
      ],
      "files": [
        "assets/internal-candidate/tide-letter-story.webp",
        "css/product-tide-story.css",
        "tests/ci/product-tide-story-browser.mjs"
      ],
      "tested_code": "fb396c2d4b7bcafbe05ce4e63d31afe762bcce2f",
      "evidence": [
        "docs/evidence/rc18/tide-letter-story/asset.json",
        "docs/evidence/v31/final/product-tide-story-browser-chromium.jsonl",
        "docs/evidence/v31/final/product-tide-story-browser-webkit.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "相关真机、真人、发布权利和业务审批继续保持各自条件。"
    },
    {
      "id": "MQD-103",
      "stage": "RC19-R01",
      "title": "候选内容登记和准入校验",
      "user_value": "候选内容登记和准入校验",
      "priority": "P1",
      "depends_on": [
        "MQD-099"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "从实际候选核对元数据、版本和权利",
        "重复、错误范围、失效资源及推荐反例"
      ],
      "files": [
        "scripts/content-registry/registrations.mjs",
        "scripts/content-registry/validate.mjs",
        "tests/ci/content-registry.test.mjs",
        "scripts/build-internal-candidate.mjs"
      ],
      "tested_code": "fb396c2d4b7bcafbe05ce4e63d31afe762bcce2f",
      "evidence": [
        "docs/evidence/v31/registry/units-v31.tap",
        "docs/evidence/v31/registry/final-inspection.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "相关真机、真人、发布权利和业务审批继续保持各自条件。"
    },
    {
      "id": "MQD-104",
      "stage": "RC19-R02",
      "title": "本机内容检查和版本差异",
      "user_value": "本机内容检查和版本差异",
      "priority": "P2",
      "depends_on": [
        "MQD-103"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "比较文档、只读工具和 CMS",
        "只读检查实际站点、候选差异及缺项"
      ],
      "files": [
        "scripts/inspect-content-registry.mjs"
      ],
      "tested_code": "fb396c2d4b7bcafbe05ce4e63d31afe762bcce2f",
      "evidence": [
        "docs/evidence/v31/registry/README.md",
        "docs/evidence/v31/registry/http-boundaries.jsonl",
        "docs/evidence/v31/registry/final-inspection.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "相关真机、真人、发布权利和业务审批继续保持各自条件。"
    },
    {
      "id": "MQD-105",
      "stage": "RC20-R01",
      "title": "数字记忆复练与可复核新材料",
      "user_value": "数字记忆复练与可复核新材料",
      "priority": "P2",
      "depends_on": [
        "MQD-099"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "对比已有固定材料与受约束生成",
        "原组和计分保护、固定种子与会话清理"
      ],
      "files": [
        "js/productMemoryContinuation.js",
        "scripts/internal-candidate/continued-memory-extension.mjs",
        "tests/ci/product-memory-continuation.test.mjs",
        "tests/ci/product-memory-continuation-browser.mjs"
      ],
      "tested_code": "fb396c2d4b7bcafbe05ce4e63d31afe762bcce2f",
      "evidence": [
        "docs/evidence/rc20/memory/assessment.md",
        "docs/evidence/rc20/memory/independent-seeds.json",
        "docs/evidence/v31/final/product-memory-continuation-browser-chromium.jsonl",
        "docs/evidence/v31/final/product-memory-continuation-browser-webkit.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "相关真机、真人、发布权利和业务审批继续保持各自条件。"
    },
    {
      "id": "MQD-106",
      "stage": "RC20-R02",
      "title": "精品原创观察挑战",
      "user_value": "精品原创观察挑战",
      "priority": "P2",
      "depends_on": [
        "MQD-099"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "证据证明与现有逻辑、记忆和故事用途不同",
        "原画、固定答案、键盘、真浏览器和隐私"
      ],
      "files": [
        "js/productObservationContent.js",
        "js/productObservationView.js",
        "css/product-observation.css",
        "assets/internal-candidate/observation-challenge.webp",
        "scripts/internal-candidate/observation-challenge-extension.mjs",
        "tests/ci/product-observation.test.mjs",
        "tests/ci/product-observation-browser.mjs"
      ],
      "tested_code": "fb396c2d4b7bcafbe05ce4e63d31afe762bcce2f",
      "evidence": [
        "docs/evidence/rc20/observation/asset.json",
        "docs/evidence/rc20/observation/blind-verdict.json",
        "docs/evidence/v31/final/product-observation-browser-chromium.jsonl",
        "docs/evidence/v31/final/product-observation-browser-webkit.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "相关真机、真人、发布权利和业务审批继续保持各自条件。"
    },
    {
      "id": "MQD-107",
      "stage": "RC21",
      "title": "Windows 启动方式和可追溯体验交付",
      "user_value": "Windows 启动方式和可追溯体验交付",
      "priority": "P1",
      "depends_on": [
        "MQD-100",
        "MQD-102",
        "MQD-104",
        "MQD-105",
        "MQD-106"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "准确源码的 ZIP 及独立校验、真实浏览器解包启动",
        "Windows 入口及未测条件、五项 P0 签收清单"
      ],
      "files": [
        "scripts/package-candidate.mjs",
        "scripts/candidate-delivery/Open-MindQuiz.cmd",
        "tests/ci/candidate-delivery.test.mjs",
        "docs/RC21-RELEASE-DECISIONS.md"
      ],
      "tested_code": "fb396c2d4b7bcafbe05ce4e63d31afe762bcce2f",
      "evidence": [
        "docs/evidence/v31/final/delivery/producer.json",
        "docs/evidence/v31/final/delivery/receipt.json",
        "docs/evidence/v31/final/delivery/browser.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "相关真机、真人、发布权利和业务审批继续保持各自条件。"
    },
    {
      "id": "MQD-108",
      "stage": "RC22",
      "title": "综合真实运行及回归修订",
      "user_value": "综合真实运行及回归修订",
      "priority": "P1",
      "depends_on": [
        "MQD-099"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "继续独立体验和有效缺陷修订",
        "实际精确本机与托管质量门"
      ],
      "files": [
        "js/quizModal.js",
        "js/productView.js",
        "js/productScaleView.js",
        "scripts/internal-candidate/short-intro-extension.mjs",
        "tests/ci/product-candidate-touch-browser.mjs",
        "tests/ci/product-short-intro-browser.mjs",
        ".github/workflows/quality.yml"
      ],
      "tested_code": "fb396c2d4b7bcafbe05ce4e63d31afe762bcce2f",
      "evidence": [
        "docs/evidence/v31/weighted-touch/new-regression-on-baseline.stderr",
        "docs/evidence/v31/final/weighted-touch-chromium.jsonl",
        "docs/evidence/v31/final/weighted-touch-webkit.jsonl",
        "docs/evidence/v31/short-intro/comparison.json",
        "docs/evidence/v31/final/accessibility-settled.json",
        "docs/evidence/v31/final/processes.json",
        "docs/evidence/v31/final/hosted.json",
        "docs/evidence/v31/final/hosted-source.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-017 执行真实手机、Safari 和完整读屏。Windows 实机、私有交付以及获准参与者分别验收。"
    },
    {
      "id": "MQD-109",
      "stage": "RC23-R01",
      "title": "十二项产品与报告关联练习完整审计",
      "user_value": "十二项产品与报告关联练习完整审计",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "acceptance": [
        "实跑全部十二项及日常应对",
        "保留介绍、得分、分享与恢复证据"
      ],
      "files": [
        "docs/RC26-CANDIDATE-SCOPES.md"
      ],
      "tested_code": "d5b7f69e486119c148f9bfcd005a33698978fdae",
      "evidence": [
        "docs/evidence/v32/baseline-audit/README.md",
        "docs/evidence/v32/baseline-audit/trips-chromium.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "十二项与关联练习基线已验证。"
    },
    {
      "id": "MQD-110",
      "stage": "RC23-R02",
      "title": "目录首屏布局稳定性",
      "user_value": "目录首屏布局稳定性",
      "priority": "P1",
      "depends_on": [
        "MQD-109"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "来源定位与标准 CLS 分开",
        "同候选多轮对照并保留失败恢复"
      ],
      "files": [
        "scripts/internal-candidate/stable-boot-extension.mjs",
        "tests/ci/product-stable-boot-browser.mjs"
      ],
      "tested_code": "c43418cad4ea7b05b8f0207129012478ddbf9097",
      "evidence": [
        "docs/evidence/v32/layout/README.md",
        "docs/evidence/v32/final/product-stable-boot-browser-chromium.jsonl",
        "docs/evidence/v32/final/product-stable-boot-browser-webkit.jsonl"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "保留真实网络、设备及快速历史焦点验收。"
    },
    {
      "id": "MQD-111",
      "stage": "RC24-R01",
      "title": "原创故事因果与重新选择",
      "user_value": "原创故事因果与重新选择",
      "priority": "P1",
      "depends_on": [
        "MQD-109"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "真实骨干四条路径",
        "两部作品和全部题库、剧情版本保留"
      ],
      "files": [
        "js/productTideStoryExperience.js",
        "scripts/internal-candidate/story-experience-extension.mjs",
        "tests/ci/product-story-experience-browser.mjs"
      ],
      "tested_code": "c43418cad4ea7b05b8f0207129012478ddbf9097",
      "evidence": [
        "docs/evidence/v32/final/product-story-experience-browser-chromium.jsonl",
        "docs/evidence/v32/final/product-story-experience-browser-webkit.jsonl",
        "docs/evidence/rc24/tide-story/README.md"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "真实阅读体验和版权由既有独立方式签收。"
    },
    {
      "id": "MQD-112",
      "stage": "RC24-R02",
      "title": "多类型介绍、作答与结束体验",
      "user_value": "多类型介绍、作答与结束体验",
      "priority": "P1",
      "depends_on": [
        "MQD-109"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "目录与真实产出一致",
        "故事、练习和普通结果保有各自操作"
      ],
      "files": [
        "scripts/internal-candidate/mixed-content-extension.mjs",
        "tests/ci/product-mixed-content-browser.mjs"
      ],
      "tested_code": "c43418cad4ea7b05b8f0207129012478ddbf9097",
      "evidence": [
        "docs/evidence/v32/final/original-mixed-language-failure.log",
        "docs/evidence/v32/final/product-mixed-content-browser-chromium.jsonl",
        "docs/evidence/v32/final/product-mixed-content-browser-webkit.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按内容类别维护现有报告、练习核对及故事尾声。"
    },
    {
      "id": "MQD-113",
      "stage": "RC25-R01",
      "title": "本机可视化内容检查",
      "user_value": "本机可视化内容检查",
      "priority": "P1",
      "depends_on": [
        "MQD-114"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "从真实已验证的登记读入",
        "浏览器验证只读操作及公开制品隔离"
      ],
      "files": [
        "scripts/serve-content-inspector.mjs",
        "scripts/content-inspector/inspector.js",
        "scripts/content-registry/inspect.mjs",
        "tests/ci/content-inspector-browser.mjs"
      ],
      "tested_code": "c43418cad4ea7b05b8f0207129012478ddbf9097",
      "evidence": [
        "docs/evidence/v32/inspector/README.md",
        "docs/evidence/v32/final/content-inspector-browser-chromium.jsonl",
        "docs/evidence/v32/final/content-inspector-browser-webkit.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "真实编辑人员在获准后观察。"
    },
    {
      "id": "MQD-114",
      "stage": "RC25-R02",
      "title": "版本来源与准入状态",
      "user_value": "版本来源与准入状态",
      "priority": "P1",
      "depends_on": [
        "MQD-109"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "内容、工程、体验、来源、专业和正式法务分别说明",
        "负向数据、权利和范围校验"
      ],
      "files": [
        "scripts/content-registry/registrations.mjs",
        "scripts/content-registry/validate.mjs",
        "scripts/content-registry/readiness.mjs",
        "tests/ci/content-registry.test.mjs"
      ],
      "tested_code": "c43418cad4ea7b05b8f0207129012478ddbf9097",
      "evidence": [
        "docs/evidence/v32/final/profiles.json",
        "docs/evidence/v32/final/processes.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "正式权利、专业适用性、隐私和发行范围独立签收。"
    },
    {
      "id": "MQD-115",
      "stage": "RC26-R01",
      "title": "五项、扩展与完整内部候选收敛",
      "user_value": "五项、扩展与完整内部候选收敛",
      "priority": "P1",
      "depends_on": [
        "MQD-109",
        "MQD-114"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "十二项逐项评估",
        "三个候选范围、实际构建/证据与回退"
      ],
      "files": [
        "scripts/build-internal-candidate.mjs",
        "tests/ci/product-expansion-scope-browser.mjs",
        "docs/RC26-CANDIDATE-SCOPES.md"
      ],
      "tested_code": "c43418cad4ea7b05b8f0207129012478ddbf9097",
      "evidence": [
        "docs/evidence/v32/final/profiles.json",
        "docs/evidence/v32/final/product-expansion-scope-browser-chromium.jsonl",
        "docs/RC26-CANDIDATE-SCOPES.md"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "建议签收五项；六项与十二项继续受控。"
    },
    {
      "id": "MQD-116",
      "stage": "RC26-R02",
      "title": "私有交付与 Windows 实际验证",
      "user_value": "私有交付与 Windows 实际验证",
      "priority": "P1",
      "depends_on": [
        "MQD-110",
        "MQD-111",
        "MQD-112",
        "MQD-113",
        "MQD-115"
      ],
      "status": "BLOCKED",
      "acceptance": [
        "精确 ZIP 实测下载、解压和启动",
        "仅在实际条件具备时开展 Windows 或负责人交付"
      ],
      "files": [
        "scripts/package-candidate.mjs",
        "scripts/provenance/candidate.mjs",
        ".github/workflows/windows-delivery.yml",
        "tests/ci/candidate-delivery-windows.ps1",
        "docs/RC15.md"
      ],
      "tested_code": "85d3dc2114ae4a22fcbbe7b1a88c0798506a47e8",
      "evidence": [
        "docs/evidence/v32/final/delivery.json",
        "docs/evidence/v32/final/private-delivery-status.json",
        "docs/evidence/v32/final/windows-hosted-summary.json",
        "docs/evidence/v32/final/v32-browser-download.jsonl",
        "docs/evidence/v33/delivery/README.md",
        "docs/evidence/v34/notice/owner-guide.json",
        "docs/evidence/v34/notice/windows.json",
        "docs/evidence/v43/owner-guide.json",
        "docs/evidence/v43/hosted.json",
        "docs/evidence/v46/owner-guide.json",
        "docs/evidence/v47/owner-guide.json",
        "docs/evidence/v48/owner-guide.json",
        "docs/evidence/v410/owner-guide.json",
        "docs/evidence/v411/owner-guide.json",
        "docs/evidence/v413/owner-guide.json",
        "docs/evidence/v414/owner-guide.json",
        "docs/evidence/v415/owner-guide.json",
        "docs/evidence/v416/owner-guide.json",
        "docs/evidence/v418/owner-guide.json",
        "docs/evidence/v420/owner-guide.json",
        "docs/evidence/v423/owner-guide.json",
        "docs/evidence/v427/owner-guide.json",
        "docs/evidence/v431/owner-guide.json",
        "docs/evidence/v435/owner-guide.json",
        "docs/evidence/v436/owner-guide.json",
        "docs/evidence/v437/owner-guide.json",
        "docs/evidence/v438/owner-guide.json",
        "docs/evidence/v439/owner-guide.json",
        "docs/evidence/v440/owner-guide.json",
        "docs/evidence/v441/owner-guide.json",
        "docs/evidence/v442/owner-guide.json",
        "docs/evidence/v443/owner-guide.json",
        "docs/evidence/v444/owner-guide.json"
      ],
      "attempts": 4,
      "blocker": "尚无负责人在本人 Windows 设备复建、启动与停止的实测记录。未授权向外传送 ZIP。",
      "unblock_when": "本人在获准设备按固定脚本复建，核对清单并反馈启动与停止，或明确指定内部制品、收件人和私有目的地后执行交付、核对摘要与接收。两条路径分别记录。",
      "next": "按 docs/RC15.md 首段运行 five 并依 RC10 核对本人反馈。运行反馈与外部 ZIP 接收分别记录。",
      "current_rebuild": {
        "script": "431cb32de415b3c52b3e6e59038657c5f7c54ee5",
        "source": "85d3dc2114ae4a22fcbbe7b1a88c0798506a47e8",
        "checks": "docs/evidence/v444/owner-guide.json",
        "owner_received": false
      }
    },
    {
      "id": "MQD-117",
      "stage": "RC27",
      "title": "P0 发布缺口及合并祖先",
      "user_value": "P0 发布缺口及合并祖先",
      "priority": "P1",
      "depends_on": [
        "MQD-115"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "只更新既有签收清单",
        "实际祖先、审批边界及回滚"
      ],
      "files": [
        "docs/RC21-RELEASE-DECISIONS.md",
        "docs/RC26-CANDIDATE-SCOPES.md"
      ],
      "tested_code": "c43418cad4ea7b05b8f0207129012478ddbf9097",
      "evidence": [
        "docs/RC21-RELEASE-DECISIONS.md",
        "docs/evidence/v32/final/ancestry.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "正式主线、产品与运维签收继续由对应责任人办理。"
    },
    {
      "id": "MQD-118",
      "stage": "RC28",
      "title": "集成体验与精确质量门",
      "user_value": "集成体验与精确质量门",
      "priority": "P1",
      "depends_on": [
        "MQD-110",
        "MQD-111",
        "MQD-112",
        "MQD-113",
        "MQD-114",
        "MQD-115"
      ],
      "status": "VERIFIED",
      "acceptance": [
        "针对真实问题并完成精确本机和托管回归",
        "保留历史范围和真实失败"
      ],
      "files": [
        ".github/workflows/quality.yml",
        "scripts/internal-candidate/stable-boot-extension.mjs",
        "tests/ci/product-v3-browser.mjs",
        "tests/ci/product-stable-boot-browser.mjs"
      ],
      "tested_code": "c43418cad4ea7b05b8f0207129012478ddbf9097",
      "evidence": [
        "docs/evidence/v32/final/hosted.json",
        "docs/evidence/v32/final/processes.json",
        "docs/evidence/v32/layout/exact-official.stderr"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "续做 MQD-119 历史焦点，保留冻结的旧制品。"
    },
    {
      "id": "MQD-119",
      "stage": "RC28",
      "title": "连续历史导航的第二次回退恢复原卡焦点",
      "user_value": "手机和键盘用户在快速前进、回退时继续从原内容卡导航",
      "priority": "P1",
      "depends_on": [
        "MQD-118"
      ],
      "status": "BLOCKED",
      "acceptance": [
        "复现旧 V3.1 与当前窄屏实例及独立桌面对照",
        "真实 Back→Forward→Back 后焦点与滚动回到原触发卡",
        "重开保持新答卷，保持真实点击和直达回退"
      ],
      "files": [
        "scripts/internal-candidate/stable-boot-extension.mjs",
        "tests/ci/product-history-focus-browser.mjs",
        ".github/workflows/quality.yml",
        "tests/ci/product-relationship-browser.mjs"
      ],
      "tested_code": "cafe356347ac5fd4afbd5f37ed499ceb89abdea9",
      "evidence": [
        "docs/evidence/v32/layout/rapid-native-focus/",
        "docs/evidence/v32/layout/mqd119/README.md",
        "docs/evidence/v33/navigation/README.md",
        "docs/evidence/v412/webkit-control.json",
        "docs/evidence/v436/webkit/README.md",
        "docs/evidence/v438/webkit，2019c6e 上 WebKit 26 与 27.2 对照，保留阻塞。"
      ],
      "attempts": 4,
      "blocker": "Linux WebKit 26 多级同文档后退后刷新崩溃。关系练习、原始静态夹具和不加载产品的三按钮页面均复现。真实 Safari 待验。",
      "unblock_when": "锁定浏览器环境修正或确认支持版本后重验两个刷新组合及三组夹具。设备单列 MQD-017。",
      "next": "node docs/evidence/v436/webkit/related.mjs \"$FIVE\" 复验 Linux WebKit 26 在第二份报告分享后退再刷新崩溃。另验设备 Safari。关系练习已恢复连续操作。",
      "resumed_from": "88ad931188ad04a1eaab490e167144fd4a151fbe",
      "track": "A"
    },
    {
      "id": "MQD-120",
      "stage": "V3.3",
      "track": "B",
      "title": "加权草稿合同与独立验证",
      "user_value": "用同一题库完成校验和真实计分",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "88ad931188ad04a1eaab490e167144fd4a151fbe",
      "acceptance": [
        "拒绝未知字段、非法引用及伪造批准",
        "独立验证固定向量、边界与可达性"
      ],
      "files": [
        "scripts/content-workbench/contract.js",
        "tests/ci/workbench-contract.test.mjs"
      ],
      "tested_code": "968fe4247355a953007d3103291c5db5aae1b9ad",
      "evidence": [
        "docs/evidence/v33/contract/README.md"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "在修改引擎或格式时复验独立计分和可达性边界。"
    },
    {
      "id": "MQD-121",
      "stage": "V3.3",
      "track": "B",
      "title": "本机编辑、文件恢复和版本差异",
      "user_value": "编辑题、选项、结果和主辅分，保留历史",
      "priority": "P1",
      "depends_on": [
        "MQD-120"
      ],
      "status": "VERIFIED",
      "started_from": "88ad931188ad04a1eaab490e167144fd4a151fbe",
      "acceptance": [
        "五项可复制与修订，空白可新建",
        "文件往返、冲突和回退不改原件"
      ],
      "files": [
        "scripts/content-workbench/",
        "scripts/serve-content-inspector.mjs"
      ],
      "tested_code": "968fe4247355a953007d3103291c5db5aae1b9ad",
      "evidence": [
        "docs/evidence/v33/cases/README.md",
        "docs/evidence/v33/contract/README.md",
        "docs/evidence/v33/integration/keyboard.jsonl"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "已支持单稿回读和页内回退。跨会话多个快照的恢复由 MQD-127 跟进。"
    },
    {
      "id": "MQD-122",
      "stage": "V3.3",
      "track": "B",
      "title": "独立快照真实预览",
      "user_value": "直接答题检查修改，不保存答案",
      "priority": "P1",
      "depends_on": [
        "MQD-120"
      ],
      "status": "VERIFIED",
      "started_from": "88ad931188ad04a1eaab490e167144fd4a151fbe",
      "acceptance": [
        "复用生命周期、引擎与报告",
        "换版、旧答卷、重做、缺答和非法选择"
      ],
      "files": [
        "scripts/content-workbench/runtime.js"
      ],
      "tested_code": "968fe4247355a953007d3103291c5db5aae1b9ad",
      "evidence": [
        "docs/evidence/v33/runtime/README.md",
        "docs/evidence/v33/cases/reviewed-runs.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "保持预览与 D 同一投影。真实设备与读屏按 MQD-017。"
    },
    {
      "id": "MQD-123",
      "stage": "V3.3",
      "track": "B",
      "title": "单项内部候选构建与准入",
      "user_value": "把已复核的 JSON 变成可验证的内部体验",
      "priority": "P1",
      "depends_on": [
        "MQD-120",
        "MQD-122"
      ],
      "status": "VERIFIED",
      "started_from": "88ad931188ad04a1eaab490e167144fd4a151fbe",
      "acceptance": [
        "限定来源、摘要与批准范围，拒绝篡改",
        "A/B/C、普通制品和编辑器隔离"
      ],
      "files": [
        "scripts/build-workbench-candidate.mjs",
        "scripts/candidate-build/policy.mjs",
        "scripts/content-workbench/start.js",
        "scripts/content-workbench/candidate.html"
      ],
      "tested_code": "968fe4247355a953007d3103291c5db5aae1b9ad",
      "evidence": [
        "docs/evidence/v33/cases/README.md",
        "docs/evidence/v33/cases/admissions.json",
        "docs/evidence/v33/cases/internal-review.md"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "固定单项 D。替换文件需新摘要、独立预期与审读。"
    },
    {
      "id": "MQD-124",
      "stage": "V3.3",
      "track": "D",
      "title": "沟通修订与中断后接续的原创内容",
      "user_value": "验证两个真实生产流程并提供可尝试的接续方法",
      "priority": "P1",
      "depends_on": [
        "MQD-121",
        "MQD-122",
        "MQD-123"
      ],
      "status": "VERIFIED",
      "started_from": "88ad931188ad04a1eaab490e167144fd4a151fbe",
      "acceptance": [
        "逐项比较十二项，完整界面创建及导出",
        "独立期望、修订回滚、候选真实答题"
      ],
      "files": [
        "tests/ci/workbench-cases-browser.mjs",
        "scripts/content-workbench/examples/"
      ],
      "tested_code": "968fe4247355a953007d3103291c5db5aae1b9ad",
      "evidence": [
        "docs/evidence/v33/cases/README.md"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "在获同意的观察中确认三个方向的实际可理解性。"
    },
    {
      "id": "MQD-125",
      "stage": "V3.3",
      "track": "C",
      "title": "负责人主动本机复建与首发决策",
      "user_value": "用可信精确提交在独立目录体验",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "88ad931188ad04a1eaab490e167144fd4a151fbe",
      "acceptance": [
        "三种范围校验，环回启动、停止和清理",
        "保留 Windows 托管与收件人真机边界，更新 RC21"
      ],
      "files": [
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "docs/RC15.md",
        "docs/RC21-RELEASE-DECISIONS.md",
        ".github/workflows/windows-delivery.yml",
        "tests/ci/rebuild-candidate.ps1"
      ],
      "tested_code": "65811a7c0f022968c8ff182dd7208201424fcebb",
      "evidence": [
        "docs/evidence/v33/delivery/README.md"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "负责人实机独立走 MQD-116，五个 P0 均未签收。"
    },
    {
      "id": "MQD-126",
      "stage": "V3.3",
      "track": "A",
      "title": "集成回归与受测源码核对",
      "user_value": "保护原有题库、隐私和独立制品",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "88ad931188ad04a1eaab490e167144fd4a151fbe",
      "acceptance": [
        "精确记录 Linux 六项及 Windows 状态",
        "失败明细、回退路径、外部签收差距"
      ],
      "files": [
        ".github/workflows/quality.yml",
        "docs/V3.3.review.json"
      ],
      "tested_code": "beeb059dc7858e6e59323870e0602913703f7e42",
      "evidence": [
        "docs/evidence/v33/linux/quality.json",
        "docs/evidence/v33/integration/b8b962f.json",
        "docs/evidence/v33/integration/hosted-b8b962f.json",
        "docs/evidence/v33/integration/beeb059.json",
        "docs/evidence/v33/integration/hosted-beeb059.json",
        "docs/evidence/v33/integration/windows-beeb059.jsonl",
        "docs/evidence/v33/integration/profiles-beeb059.json",
        "docs/evidence/v33/integration/dae2ee6.json"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "每次候选源变更后重验。GitHub 强制 Node 24 运行旧 actions，需单独验证官方新版兼容。"
    },
    {
      "id": "MQD-127",
      "stage": "V3.3",
      "track": "B",
      "title": "跨会话合并已导出版本并安全回退",
      "user_value": "重新打开工作台后可对照不同日期的文件，不再需要保留原标签页",
      "priority": "P1",
      "depends_on": [
        "MQD-121"
      ],
      "status": "VERIFIED",
      "started_from": "b8b962f4f8a7fce693893f7125ffcd11f744d9db",
      "acceptance": [
        "乱序选取同一题库的多份文件，按草稿版本回读、比较和恢复为新版本",
        "拒绝异源、损坏、冲突和超限批次，保护未保存修改，双引擎复验"
      ],
      "files": [
        "scripts/content-workbench/editor.js",
        "scripts/content-workbench/index.html",
        "tests/ci/workbench-cases-boundaries.mjs"
      ],
      "tested_code": "5742d9bcea87542aedd182ad274fe980c42f58fb",
      "evidence": [
        "docs/evidence/v33/recovery/README.md"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "支持尚无题目或尚未分配权重时的本机进度，保持与可运行快照隔离。"
    },
    {
      "id": "MQD-128",
      "stage": "V3.3",
      "track": "B",
      "title": "中途另存未完成的编辑进度",
      "user_value": "不需要一次写完所有题目才能离开工作台",
      "priority": "P1",
      "depends_on": [
        "MQD-127"
      ],
      "status": "VERIFIED",
      "started_from": "5742d9bcea87542aedd182ad274fe980c42f58fb",
      "acceptance": [
        "只允许未填正文、题组和待配分等可恢复缺项，危险输入与伪造版本仍拒绝",
        "跨页恢复、补齐及答题实测，未完成文件不能预览或取得内部准入"
      ],
      "files": [
        "scripts/content-workbench/contract.js",
        "scripts/content-workbench/editor.js",
        "scripts/content-workbench/index.html",
        "tests/ci/workbench-progress-browser.mjs"
      ],
      "tested_code": "beeb059dc7858e6e59323870e0602913703f7e42",
      "evidence": [
        "docs/evidence/v33/progress/README.md",
        "docs/evidence/v33/integration/beeb059.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "未完成稿须单独打开，完整稿通过常规校验后方可预览。继续 MQD-129。"
    },
    {
      "id": "MQD-129",
      "stage": "V3.3",
      "track": "D",
      "title": "首发五项报告依据与真实选择的一致性",
      "user_value": "识别最高分来自多次辅分、报告却推断用户反复主动选择某一行为的风险",
      "priority": "P1",
      "depends_on": [
        "MQD-120"
      ],
      "status": "VERIFIED",
      "started_from": "beeb059dc7858e6e59323870e0602913703f7e42",
      "acceptance": [
        "以实际五项权重脱离产品评分程序穷举，分开唯一最高、并列和主辅分证据",
        "按最弱支持向量核对实际报告，明确可复现的内容风险和修订边界，保留旧内容身份"
      ],
      "files": [
        "docs/evidence/v33/report-basis/"
      ],
      "tested_code": "beeb059dc7858e6e59323870e0602913703f7e42",
      "evidence": [
        "docs/evidence/v33/report-basis/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "MQD-130 解释纯辅分，MQD-131 对照同权重的展示次序。"
    },
    {
      "id": "MQD-130",
      "stage": "V3.3",
      "track": "D",
      "title": "用灵魂动物隔离修订稿验证纯辅分报告的解释",
      "user_value": "读者可以分辨某次选择是主要还是次要计分依据，理解为何多个辅分也能排第一",
      "priority": "P1",
      "depends_on": [
        "MQD-120",
        "MQD-122"
      ],
      "status": "VERIFIED",
      "started_from": "e4fe928baf61dc62539f15490af788e4308fdc92",
      "acceptance": [
        "以工作台实际修订并回读，保留题目、权重、来源与既有结果，只变报告说明和报告摘要",
        "真实双引擎检验纯辅分独胜、并列和主分对照，未经批准不替换五项静态版"
      ],
      "files": [
        "docs/evidence/v33/report-trial/"
      ],
      "tested_code": "beeb059dc7858e6e59323870e0602913703f7e42",
      "evidence": [
        "docs/evidence/v33/report-trial/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "保留两份受测文件，继续单独核验报告证据的选择次序。"
    },
    {
      "id": "MQD-131",
      "stage": "V3.3",
      "track": "A",
      "title": "验证相同分值的两条答案依据优先保留主分",
      "user_value": "避免海豚等角色有真实主分，报告两项依据却都只列辅分",
      "priority": "P1",
      "depends_on": [
        "MQD-120"
      ],
      "status": "VERIFIED",
      "started_from": "8c9c7bde9f9845f002eb24cc8dbe80dc28956310",
      "acceptance": [
        "针对 AAAAAACDCB 与 AAAAAAAACB 复现，临时副本试验相同权重优先主分，答题顺序稳定",
        "全量对照五项、验证排名与分数，旧版本行为不变，明确报告版本和推广风险"
      ],
      "files": [
        "docs/evidence/v33/report-order/"
      ],
      "tested_code": "beeb059dc7858e6e59323870e0602913703f7e42",
      "evidence": [
        "docs/evidence/v33/report-order/README.md"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "采用 minimal.patch 做隔离浏览器及历史兼容试验，未改发行源。"
    },
    {
      "id": "MQD-132",
      "stage": "V3.3",
      "track": "C",
      "title": "动物报告试作的旧记录兼容与界面复验",
      "user_value": "换版和回退时能保留已有摘要，分清本次主要和辅助计分的选择",
      "priority": "P1",
      "depends_on": [
        "MQD-131"
      ],
      "status": "VERIFIED",
      "started_from": "5a8059c7a7f0b225ab3ea6c65430f6c76eea838c",
      "acceptance": [
        "原版与试作同源切换，核对主分补位、纯辅分提示和明确报告版本",
        "用合成历史验证切换及回退，旧记录不重算，保留隔离复验与差异"
      ],
      "files": [
        "docs/evidence/v33/report-compat/"
      ],
      "tested_code": "beeb059dc7858e6e59323870e0602913703f7e42",
      "evidence": [
        "docs/evidence/v33/report-compat/README.md"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "验证主动另存时的替换提示。每项只留一条摘要的隐私边界不变。"
    },
    {
      "id": "MQD-133",
      "stage": "V3.3",
      "track": "A",
      "title": "验证同项摘要主动替换的告知与取消",
      "user_value": "避免保存新结果时无意失去上次摘要，同时不扩大保留范围",
      "priority": "P1",
      "depends_on": [
        "MQD-132"
      ],
      "status": "VERIFIED",
      "started_from": "df78885edf82347385a7c06f080ae563e681fcb0",
      "acceptance": [
        "复现同项二次主动保存的替换，原实现与隔离保护试作分别实测",
        "首次保存不打扰，取消保留旧字节，确认后仍为单项单摘要，清除及回退复验"
      ],
      "files": [
        "docs/evidence/v33/report-replace/"
      ],
      "tested_code": "beeb059dc7858e6e59323870e0602913703f7e42",
      "evidence": [
        "docs/evidence/v33/report-replace/README.md"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "在两标签页验证确认期间另一页保存或清除，避免过期同意覆盖新数据。"
    },
    {
      "id": "MQD-134",
      "stage": "V3.3",
      "track": "A",
      "title": "同源多标签页摘要替换冲突",
      "user_value": "确认期间如另一标签页已替换或清除记录，用户应能保留最新选择",
      "priority": "P1",
      "depends_on": [
        "MQD-133"
      ],
      "status": "VERIFIED",
      "started_from": "de88472a6404d957073015675bbe8dde5a4d4f09",
      "acceptance": [
        "两个标签页使用实际同源保存与清除，核对确认前后记录及提示",
        "按实际竞争结果评估重读或中止写入，保留单条摘要和原始字段，无隐私扩张"
      ],
      "files": [
        "docs/evidence/v33/report-replace/check.mjs",
        "docs/evidence/v33/report-concurrency/"
      ],
      "tested_code": "de88472a6404d957073015675bbe8dde5a4d4f09",
      "evidence": [
        "docs/evidence/v33/report-concurrency/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "对候选开展跨范围的组合验证，保留并发限制。"
    },
    {
      "id": "MQD-135",
      "stage": "V3.3",
      "track": "C",
      "title": "报告依据和摘要保护在独立候选中的组合回归",
      "user_value": "在同一份可运行版本中确认解释依据、保存和清除互不干扰，再决定晋升范围",
      "priority": "P1",
      "depends_on": [
        "MQD-132",
        "MQD-134"
      ],
      "status": "VERIFIED",
      "started_from": "196bec8dbf627c4664da1450e36253f69a8d5d57",
      "acceptance": [
        "对照独立五项和十二项候选，核对报告与历史各版本、正常保存、取消及跨页冲突",
        "核对题库、资产、历史、D 投影与回退，任何集成均须先过完整门禁，原制品可重建"
      ],
      "files": [
        "docs/evidence/v33/combined/"
      ],
      "tested_code": "196bec8dbf627c4664da1450e36253f69a8d5d57",
      "evidence": [
        "docs/evidence/v33/combined/README.md",
        "docs/evidence/v33/combined/matrix.json"
      ],
      "attempts": 4,
      "blocker": null,
      "unblock_when": null,
      "next": "继续确认期间另一页保存新摘要与两页首次保存。组合副本不得沿用原版本托管结论。"
    },
    {
      "id": "MQD-136",
      "stage": "V3.4",
      "track": "A",
      "title": "多标签主动保存同项摘要的冲突边界",
      "user_value": "避免两次主动保存相互覆盖后两页同时显示成功",
      "priority": "P1",
      "depends_on": [
        "MQD-135"
      ],
      "status": "VERIFIED",
      "started_from": "66b44b4effbc7648dfdba96e96d67641d7657328",
      "acceptance": [
        "实测另页替换同项、两页接近同时首次保存，逐页核对告知和最终条目",
        "比较写入序列化和冲突拒绝的范围，保护现有单条历史、主动清除、隐私和旧版回退"
      ],
      "files": [
        "js/productStorage.js",
        "js/productHistory.js",
        "js/main.js",
        "tests/ci/product-summary-conflicts-browser.mjs",
        "tests/ci/product-storage.test.mjs",
        "scripts/internal-candidate/relationship-extension.mjs",
        "tests/ci/candidate-deployment-rehearsal.mjs",
        "tests/ci/product-browser.mjs"
      ],
      "tested_code": "7a73c0435a38b11b6406dd7f3d819c1f4c286366",
      "evidence": [
        "docs/evidence/v34/summary/initial.md",
        "docs/evidence/v34/before/transient-chromium.out",
        "docs/evidence/v34/integration/webkit-product-summary-conflicts-browser-a.log",
        "docs/evidence/v34/README.md",
        "docs/evidence/v34/integration/results.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "保留同源锁协调范围。跨设备、旧页和无锁环境没有强互斥保证。"
    },
    {
      "id": "MQD-137",
      "stage": "V3.4",
      "track": "C",
      "title": "把角色依据修订纳入实际候选",
      "user_value": "读者能理解为何会得到该角色，保留旧摘要与原始得分",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "66b44b4effbc7648dfdba96e96d67641d7657328",
      "acceptance": [
        "落实独立报告版本及主辅分依据，保持五项权重和原有题目",
        "覆盖实际答题、旧版读取与 D 工作台投影，复验 A/B/C/D 和托管门禁"
      ],
      "files": [
        "js/productContent.js",
        "js/productView.js",
        "scripts/content-workbench/project-view.mjs",
        "tests/ci/product-content.test.mjs",
        ".github/workflows/quality.yml",
        "css/product-candidate.css",
        "js/productArt.js",
        "js/productShare.js",
        "tests/ci/product-role-journey-browser.mjs"
      ],
      "tested_code": "7a73c0435a38b11b6406dd7f3d819c1f4c286366",
      "evidence": [
        "docs/evidence/v34/integration/chromium-product-role-journey-browser-a.log",
        "docs/evidence/v34/compat/webkit.jsonl",
        "docs/evidence/v34/README.md",
        "docs/evidence/v34/integration/results.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "报告升为 v2，向前或回退不重算不覆盖不同版的摘要。按 MQ-003 待审。"
    },
    {
      "id": "MQD-138",
      "stage": "V3.4",
      "track": "D",
      "title": "从第一次进入到主动分享的移动体验",
      "user_value": "让第一次来的人愿意点开测试、读懂结果并自由决定是否邀请朋友",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "66b44b4effbc7648dfdba96e96d67641d7657328",
      "acceptance": [
        "以短屏及桌面实走测试到分享路径，优先消除高影响问题",
        "实际渲染核对，保护默认隐私、完整结果、回退和无分享路径"
      ],
      "files": [
        "js/productView.js",
        "css/product-candidate.css",
        "js/productArt.js",
        "js/productShare.js",
        "tests/ci/product-role-journey-browser.mjs",
        ".github/workflows/quality.yml",
        "js/productContent.js",
        "scripts/content-workbench/project-view.mjs",
        "tests/ci/product-content.test.mjs"
      ],
      "tested_code": "7a73c0435a38b11b6406dd7f3d819c1f4c286366",
      "evidence": [
        "docs/evidence/v34/screen/390-1-home.png",
        "docs/evidence/v34/screen/390-8-role.png",
        "docs/evidence/v34/integration/webkit-product-role-journey-browser-c.log",
        "docs/evidence/v34/README.md",
        "docs/evidence/v34/integration/results.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "验证默认不带角色、主动加入和下载。答题短屏另办 MQD-146。"
    },
    {
      "id": "MQD-139",
      "stage": "V3.4",
      "track": "C",
      "title": "让 Windows 负责人复建本次可体验版本",
      "user_value": "避免入口仍指向旧交接版本和过期报告",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "701c70cc186b18042b577855dd80caa016b2f43a",
      "acceptance": [
        "将原脚本锁到独立检出的功能提交和三套静态清单，保留原版入口",
        "实测五、六、十二项的前台启动、环回保护、旧环境拒绝和停止，另核对 Windows 托管结果"
      ],
      "files": [
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml",
        "docs/RC15.md"
      ],
      "tested_code": "cb88f8d2ee0445d68b941eafd62eebdcee5f1ad1",
      "evidence": [
        "docs/evidence/v34/integration/hosted.json",
        "docs/evidence/v34/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "旧版固定源 701c70c，Windows 48998010908。新入口见 MQD-145。"
    },
    {
      "id": "MQD-140",
      "stage": "V3.4",
      "track": "B",
      "title": "在上游解释升级后找回旧版完整草稿",
      "user_value": "保留已写的角色文案，避免人工逐项重录或直接伪造新来源",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "701c70cc186b18042b577855dd80caa016b2f43a",
      "acceptance": [
        "复现原工作台成功而新版本拒绝的已知历史稿，保留普通导入拒绝",
        "仅针对可信来源的相邻解释升级，经主动确认另存新版本，保护取消、冲突和拒绝路径",
        "用实际试稿重导入，复算摘要，保留旧文件，确认普通候选与 D 隔离"
      ],
      "files": [
        "scripts/content-workbench/editor.js",
        "scripts/content-workbench/index.html",
        "tests/ci/workbench-source-browser.mjs",
        ".github/workflows/quality.yml"
      ],
      "tested_code": "7a73c0435a38b11b6406dd7f3d819c1f4c286366",
      "evidence": [
        "docs/evidence/v34/before/committed-v2.log",
        "docs/evidence/v34/integration/chromium-workbench-source-browser-c.log",
        "docs/evidence/v34/README.md",
        "docs/evidence/v34/integration/results.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "另存新稿、保持原稿，仅允许已知的来源和完整版本。"
    },
    {
      "id": "MQD-141",
      "stage": "V3.4",
      "track": "D",
      "title": "用小店故事检验第二份独立原创候选",
      "user_value": "读者通过七次选择完成一段有回响的故事，拿到能和朋友聊的结局",
      "priority": "P2",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "26763b04977a76e2aff87aa207926c1b9e425085",
      "acceptance": [
        "从工作台实际录入导出，独立复核四个结局、并列和全部路径",
        "用相同构建入口单独生成 D，保持既有 D 与 A/B/C 不变，完成双引擎实答"
      ],
      "files": [
        "scripts/content-workbench/examples/night-shop.json",
        "scripts/build-workbench-candidate.mjs",
        ".github/workflows/quality.yml",
        "scripts/content-workbench/admissions.json",
        "tests/ci/workbench-build.test.mjs",
        "tests/ci/workbench-cases-browser.mjs",
        "tests/ci/workbench-isolation.test.mjs"
      ],
      "tested_code": "7a73c0435a38b11b6406dd7f3d819c1f4c286366",
      "evidence": [
        "docs/evidence/v34/night-shop/README.md",
        "docs/evidence/v34/night-shop/internal-review.md",
        "docs/evidence/v34/night-shop/first.json",
        "docs/evidence/v34/integration/webkit-workbench-cases-browser-shop.log",
        "docs/evidence/v34/README.md",
        "docs/evidence/v34/integration/results.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "保持 D 独立。插画匹配、首位并列偏好和真实读者体验均待复核。"
    },
    {
      "id": "MQD-142",
      "stage": "V3.4",
      "track": "A",
      "title": "隔离历史凭据与新版制品的回归检查",
      "user_value": "防止改版后显示旧验证结论或无法验证新版本",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "26763b04977a76e2aff87aa207926c1b9e425085",
      "acceptance": [
        "本机复现托管 V3.1 断言失败并保留原记录",
        "独立验证原清单可匹配、篡改存储证据会失败、新版不继承，再跑完整质量门"
      ],
      "files": [
        "tests/ci/content-registry.test.mjs",
        "tests/ci/fixtures/v31-649bbd25-manifest.json"
      ],
      "tested_code": "7a73c0435a38b11b6406dd7f3d819c1f4c286366",
      "evidence": [
        "docs/evidence/v34/registry/initial.log",
        "docs/evidence/v34/integration/registry.log",
        "docs/evidence/v34/integration/hosted.json",
        "docs/evidence/v34/README.md",
        "docs/evidence/v34/integration/results.json"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "保留历史清单和旧凭据，后续改版仍须重测真实流程。"
    },
    {
      "id": "MQD-143",
      "stage": "V3.4",
      "track": "A",
      "title": "跨页清除或替换后同步本机摘要",
      "user_value": "避免显示已不存在的结果，避免点海豚却打开狐狸",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "26763b04977a76e2aff87aa207926c1b9e425085",
      "acceptance": [
        "另一页清除或改变摘要后撤销过时的成功提示并可重试，保留正在读的报告和分享预览",
        "测真实 storage 事件、重开与清除，复验候选和 Windows 复建入口"
      ],
      "files": [
        "js/productHistory.js",
        "js/productStorage.js",
        "js/main.js",
        "scripts/candidate-build/project-entry.mjs",
        "tests/ci/product-summary-conflicts-browser.mjs",
        "js/productView.js"
      ],
      "tested_code": "7a73c0435a38b11b6406dd7f3d819c1f4c286366",
      "evidence": [
        "docs/evidence/v34/before/storage-event-chromium.out",
        "docs/evidence/v34/before/reader-red-1.out",
        "docs/evidence/v34/integration/chromium-product-summary-conflicts-browser-c.log",
        "docs/evidence/v34/README.md",
        "docs/evidence/v34/integration/results.json"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "保留用户当前答卷。撤下失效历史副本、同步提示和焦点。"
    },
    {
      "id": "MQD-144",
      "stage": "V3.4",
      "track": "B",
      "title": "避免中间修订在切换草稿时无提示丢失",
      "user_value": "只导出了最新版时仍能发现尚未导出的中间版本",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "26763b04977a76e2aff87aa207926c1b9e425085",
      "acceptance": [
        "真实复现 v2 未导出而 v3 已确认的切换情形，保护最新文件和旧快照",
        "双引擎核实取消、旧版保留和正常导出流程"
      ],
      "files": [
        "scripts/content-workbench/editor.js",
        "tests/ci/workbench-cases-boundaries.mjs",
        "tests/ci/workbench-source-browser.mjs"
      ],
      "tested_code": "7a73c0435a38b11b6406dd7f3d819c1f4c286366",
      "evidence": [
        "docs/evidence/v34/before/migration-webkit.out",
        "docs/evidence/v34/integration/webkit-native.log",
        "docs/evidence/v34/integration/webkit-workbench-source-browser-c.log",
        "docs/evidence/v34/README.md",
        "docs/evidence/v34/integration/results.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "逐份导出并确认文件。页面异常终止仍须依靠磁盘导出恢复。"
    },
    {
      "id": "MQD-145",
      "stage": "V3.4",
      "track": "C",
      "title": "在同一台 Windows 电脑单独体验小店故事和工作台",
      "user_value": "让负责人只选体验内容即可复建，免手工拼接检出与构建命令",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "7a73c0435a38b11b6406dd7f3d819c1f4c286366",
      "acceptance": [
        "从固定源独立复建所有范围，不给普通包增加编辑或草稿文件",
        "Windows 实测五项、六项、十二项、两份 D 及工作台，分别核对清单和环回保护"
      ],
      "files": [
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml",
        "docs/evidence/v34/profiles.json",
        "docs/RC15.md"
      ],
      "tested_code": "b5ccd8052bc53d49a1f3da362a820adbd67bd22e",
      "evidence": [
        "docs/evidence/v34/owner/local.json",
        "docs/evidence/v34/owner/windows.json",
        "docs/evidence/v34/profiles.json",
        "docs/evidence/v34/README.md",
        "docs/evidence/v34/integration/hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "严格区分托管 Windows、Linux 退出实测与负责人接收。MQD-116 待私人渠道。"
    },
    {
      "id": "MQD-146",
      "stage": "V3.4",
      "track": "D",
      "title": "短屏答题不漏读末项",
      "user_value": "在能点下一题前看清第四个选项，避免误以为只有三个选项",
      "priority": "P1",
      "depends_on": [
        "MQD-138",
        "MQD-141"
      ],
      "status": "VERIFIED",
      "started_from": "b5ccd8052bc53d49a1f3da362a820adbd67bd22e",
      "acceptance": [
        "对照原屏坐标，375×667 和 390×844 两套题逐题看全四项，320×568 可完整读答，无遮挡和误触",
        "复查触摸连点、键盘、放大、目录与独立候选隔离，更新精确受测和脚本固定版本"
      ],
      "files": [
        "css/product-candidate.css",
        "tests/ci/product-short-screen-browser.mjs",
        ".github/workflows/quality.yml",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml",
        "docs/evidence/v34/mobile/profiles.json"
      ],
      "tested_code": "805130e3e2ae0baf2eacf203d2581c5bd60dce89",
      "evidence": [
        "docs/evidence/v34/short/findings.md",
        "docs/evidence/v34/short/questions.csv",
        "docs/evidence/v34/mobile/README.md",
        "docs/evidence/v34/mobile/regression/results.json",
        "docs/evidence/v34/mobile/hosted.json",
        "docs/evidence/v34/mobile/before/short-ci.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "短屏与前进复测通过。继续按 MQD-148、149 修正反向触摸与大字号。"
    },
    {
      "id": "MQD-147",
      "stage": "V3.4",
      "track": "A",
      "title": "浏览器调整触摸落点后仍阻止二次点按误选",
      "user_value": "避免点一次下一题却替下一题作答",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "b5ccd8052bc53d49a1f3da362a820adbd67bd22e",
      "acceptance": [
        "在 Chromium 390×844 沟通风格连续点按，第二题仍未选择，答题数保持 1",
        "复查 WebKit、320×600、正常选项、键盘与触摸取消，复建各范围并复验"
      ],
      "files": [
        "js/quizModal.js",
        "tests/ci/product-candidate-touch-browser.mjs",
        "tests/ci/quiz-attempt-lifecycle.test.mjs"
      ],
      "tested_code": "805130e3e2ae0baf2eacf203d2581c5bd60dce89",
      "evidence": [
        "docs/evidence/v34/short/baseline-risk-0.log",
        "docs/evidence/v34/short/baseline-risk-1.log",
        "docs/evidence/v34/mobile/README.md",
        "docs/evidence/v34/mobile/regression/results.json",
        "docs/evidence/v34/mobile/hosted.json",
        "docs/evidence/v34/mobile/confirm/summary.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "短屏与前进复测通过。继续按 MQD-148、149 修正反向触摸与大字号。"
    },
    {
      "id": "MQD-148",
      "stage": "V3.4",
      "track": "A",
      "title": "返回修改时保护已答选项",
      "user_value": "连续点按上一题也能准确回到目标题，避免改写之前的作答",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "d6d50f7e904484c5bcb3b47714471180f0e15ee5",
      "acceptance": [
        "在 A 和独立 D 上先正常选择再逐题连按上一题，核对题号、选项和计分",
        "覆盖异位改答、慢速返回、正常连续键盘操作，实测两引擎和不同屏幕，保留原始失败与回归结果",
        "保持原有进度偏好，未主动勾选不写入，已主动勾选的进度继续保留。"
      ],
      "files": [
        "js/quizModal.js",
        "tests/ci/product-short-screen-browser.mjs",
        "tests/ci/quiz-attempt-lifecycle.test.mjs"
      ],
      "tested_code": "fa321db633f268429f3724c748eed70d2c4785c0",
      "evidence": [
        "docs/evidence/v34/final/README.md",
        "docs/evidence/v34/final/regression/results.json",
        "docs/evidence/v34/final/hosted.json",
        "docs/evidence/v34/verified/back/summary.json"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "跨页的旧进度与当前进度另验 MQD-155。"
    },
    {
      "id": "MQD-149",
      "stage": "V3.4",
      "track": "D",
      "title": "大字号下放大答题选项正文",
      "user_value": "阅读题目和选项时都能使用浏览器的偏好字号",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "911d2790e8338820b859a38ba310c7da6c69a76c",
      "acceptance": [
        "核对 150% 与 200% 根字号下候选与工作台的选项正文倍率，完整读答和键盘改选",
        "保留常规字号屏幕布局，复核短屏和双引擎"
      ],
      "files": [
        "css/product-candidate.css",
        "tests/ci/product-short-screen-browser.mjs"
      ],
      "tested_code": "fa321db633f268429f3724c748eed70d2c4785c0",
      "evidence": [
        "docs/evidence/v34/final/README.md",
        "docs/evidence/v34/final/regression/results.json",
        "docs/evidence/v34/final/hosted.json",
        "docs/evidence/v34/verified/large/summary.json"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "跨页的旧进度与当前进度另验 MQD-155。"
    },
    {
      "id": "MQD-150",
      "stage": "V3.4",
      "track": "D",
      "title": "让长报告中的并列结果和常用操作容易找到",
      "user_value": "读完一个结局能快速查看其他并列项，也能找到分享或再测入口",
      "priority": "P2",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "291f29b6df840db409566b9db160a7aecc558180",
      "acceptance": [
        "在两种字号下从目录角色和独立小店三项并列结果逐项跳转、回到顶部，记录焦点和操作距离",
        "实测适用的短路径，保留完整解释、所有结局、显式分享和 D 隔离"
      ],
      "files": [
        "js/productView.js",
        "js/productReportPresentation.js",
        "scripts/content-workbench/project-view.mjs"
      ],
      "tested_code": "fa321db633f268429f3724c748eed70d2c4785c0",
      "evidence": [
        "docs/evidence/v34/verified/long-report/README.md",
        "docs/evidence/v34/final/README.md",
        "docs/evidence/v34/final/regression/results.json",
        "docs/evidence/v34/final/hosted.json",
        "docs/evidence/v34/final/interactions/exits.json"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "跨页的旧进度与当前进度另验 MQD-155。"
    },
    {
      "id": "MQD-151",
      "stage": "V3.4",
      "track": "A",
      "title": "转屏后让已聚焦的选项保持可见",
      "user_value": "防止使用键盘时选中屏外的选项",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "8d661560c4def4a1abe382b930c2f1969f637a13",
      "acceptance": [
        "大字号竖转横及横转竖时保持题号、答案与键盘焦点，越界时可看清选项",
        "核对触摸与正常 Tab 不会抢焦点或强制滚动，复查工作台与 A、D"
      ],
      "files": [
        "js/quizModal.js",
        "css/product-candidate.css"
      ],
      "tested_code": "fa321db633f268429f3724c748eed70d2c4785c0",
      "evidence": [
        "docs/evidence/v34/verified/rotation/summary.json",
        "docs/evidence/v34/final/README.md",
        "docs/evidence/v34/final/regression/results.json",
        "docs/evidence/v34/final/hosted.json",
        "docs/evidence/v34/final/interactions/matrix-webkit.jsonl"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "跨页的旧进度与当前进度另验 MQD-155。"
    },
    {
      "id": "MQD-152",
      "stage": "V3.4",
      "track": "A",
      "title": "按需滚动后仍须完整显示上一题按钮",
      "user_value": "在不同字形和行高的设备上也能可靠地回看答案",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "069feb45c56e011c2add42623193abf952e460ad",
      "acceptance": [
        "保留旧托管失败，验证小数像素边界与每处命中，不移除可见性断言",
        "精确产品源独立重建，重验 Linux、Windows 和六个固定入口"
      ],
      "files": [
        "tests/ci/product-short-screen-browser.mjs"
      ],
      "tested_code": "fa321db633f268429f3724c748eed70d2c4785c0",
      "evidence": [
        "docs/evidence/v34/verified/hosting/first.log",
        "docs/evidence/v34/verified/hosting/fraction.jsonl",
        "docs/evidence/v34/final/README.md",
        "docs/evidence/v34/final/regression/results.json",
        "docs/evidence/v34/final/hosted.json",
        "docs/evidence/v34/access/observations/0-product-short-screen-browser-shop.log"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "跨页的旧进度与当前进度另验 MQD-155。"
    },
    {
      "id": "MQD-153",
      "stage": "V3.4",
      "track": "A",
      "title": "大字和不同中文字体下保留完整移动视口",
      "user_value": "目录导航不再撑宽整页，转屏后仍能看清选项与操作",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "57dd5a4763c80a5b567872ce9f0f3fd3caaa2ac5",
      "acceptance": [
        "在文泉驿正黑下复现宽度超出和方向切换超时，保留精确尺寸与命中断言",
        "对照 Noto CJK 和文泉驿，实测横竖屏、大小字号的目录及 D，核对最新托管结果"
      ],
      "files": [
        "css/product-candidate.css",
        "tests/ci/product-short-screen-browser.mjs",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml",
        "docs/evidence/v34/final/profiles.json"
      ],
      "tested_code": "fa321db633f268429f3724c748eed70d2c4785c0",
      "evidence": [
        "docs/evidence/v34/final/README.md",
        "docs/evidence/v34/final/regression/results.json",
        "docs/evidence/v34/final/hosted.json",
        "docs/evidence/v34/final/nav/summary.json",
        "docs/evidence/v34/access/hosted-failure.log",
        "docs/evidence/v34/final/windows.json",
        "docs/evidence/v34/final/local.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "跨页的旧进度与当前进度另验 MQD-155。"
    },
    {
      "id": "MQD-154",
      "stage": "V3.4",
      "track": "A",
      "title": "报告升级与回退时保住自愿保存的答题进度",
      "user_value": "昨天做到一半的测验，今天打开更新后的版本仍能从原题继续",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "9d3696e8a93eddee452d56487f9818238e387994",
      "acceptance": [
        "灵魂动物报告 v1 与 v2 双向切换，同源、内容和计分兼容时能恢复题号与每一项已选答案",
        "两引擎实答至完结，复核结果和草稿清除，记录 24 小时有效期及真实设备限制"
      ],
      "files": [
        "docs/evidence/v34/final/draft/draft.mjs",
        "docs/evidence/v34/final/draft/run.sh"
      ],
      "tested_code": "fa321db633f268429f3724c748eed70d2c4785c0",
      "evidence": [
        "docs/evidence/v34/final/README.md",
        "docs/evidence/v34/final/regression/results.json",
        "docs/evidence/v34/final/hosted.json",
        "docs/evidence/v34/final/draft/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "跨页的旧进度与当前进度另验 MQD-155。"
    },
    {
      "id": "MQD-155",
      "stage": "V3.4",
      "track": "A",
      "title": "防止陈旧介绍页或另一份答卷误删新进度",
      "user_value": "在另一页答到一半后，回到先前打开的页面也能看到已答数、继续位置并保住新草稿",
      "priority": "P0",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "9d3696e8a93eddee452d56487f9818238e387994",
      "acceptance": [
        "双页均先开介绍，一页保存 6 题回到第 4 题，旧开始不改变答案、有效期或题号；显示已答数与位置，可继续",
        "验证已打开答卷与更新后的草稿冲突时不误删、不覆盖，明确提醒，仍能完成当前答卷",
        "无存储、过期、主动重开、独立测试和历史兼容，双引擎实测"
      ],
      "files": [
        ".github/workflows/quality.yml",
        "css/product-candidate.css",
        "js/main.js",
        "js/productStorage.js",
        "js/productView.js",
        "scripts/candidate-build/project-entry.mjs",
        "scripts/internal-candidate/mixed-content-extension.mjs",
        "scripts/internal-candidate/relationship-extension.mjs",
        "scripts/internal-candidate/short-intro-extension.mjs",
        "tests/ci/product-browser.mjs",
        "tests/ci/product-draft-conflicts-browser.mjs",
        "tests/ci/product-history-focus-browser.mjs",
        "tests/ci/product-release-browser.mjs",
        "tests/ci/product-storage.test.mjs"
      ],
      "tested_code": "c1fabe2ef4ede1503b24e5f957c0fbbfc37de7cb",
      "evidence": [
        "docs/evidence/v34/conflict/before/chromium.jsonl",
        "docs/evidence/v34/conflict/before/webkit.jsonl",
        "docs/evidence/v34/conflict/README.md",
        "docs/evidence/v34/conflict/reproduction/checks.md",
        "docs/evidence/v34/conflict/regression/results.json",
        "docs/evidence/v34/conflict/hosted.json",
        "docs/evidence/v34/conflict/local.json",
        "docs/evidence/v34/conflict/after/chromium.jsonl"
      ],
      "attempts": 5,
      "blocker": null,
      "unblock_when": null,
      "next": "旧浏览器的快照核对不能提供严格的跨页原子性。保留多页真机复验。"
    },
    {
      "id": "MQD-156",
      "stage": "V3.4",
      "track": "A",
      "title": "让每份加权报告都与本次选项一致",
      "user_value": "一份答卷不能套用另一份答卷的最高分结果。计分和解释不相符时保留核对入口",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "eefdaeaf0c2acd7db1501ffb6146af6ff7285269",
      "acceptance": [
        "从两套有效答案交换分数，任何一个分量与选项不一致都拒绝生成报告；实测无效、正常、并列及不同选项但相同得分的边界",
        "验证五项和 C 内部加权题、工作台及两个 D。复用现有核对方式，内容、分值、版号、结果排序和存储不改"
      ],
      "files": [
        "js/productContent.js",
        "tests/ci/product-content.test.mjs",
        "tests/ci/workbench-contract.test.mjs"
      ],
      "tested_code": "2d19c625dc8b3ceffcdc3f3860656efd613da653",
      "evidence": [
        "docs/evidence/v34/score/README.md",
        "docs/evidence/v34/score/checks.md",
        "docs/evidence/v34/score/prior.log",
        "docs/evidence/v34/score/fixed.log",
        "docs/evidence/v34/score/audit/audit.jsonl",
        "docs/evidence/v34/score/audit/neighbors.jsonl",
        "docs/evidence/v34/score/regression/results.json",
        "docs/evidence/v34/score/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "保留旧报告兼容核对，后续调整权重前需复验。"
    },
    {
      "id": "MQD-157",
      "stage": "V3.4",
      "track": "A",
      "title": "让 200% 字号下的续答和清除操作同时出现在首屏",
      "user_value": "移动端重开时先看清两个动作及其后果，保留已有字号和触控尺寸",
      "priority": "P2",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "eefdaeaf0c2acd7db1501ffb6146af6ff7285269",
      "acceptance": [
        "320×568 正常与 200% 字号，双引擎实测进度和两个按钮在首屏完整可见，逐行可读，清除只作用于当前测试",
        "实测继续后恢复所有原答案，方法及使用范围可滚动阅读，另核对独立会话无保存选项"
      ],
      "files": [
        "js/productView.js",
        "css/product-candidate.css"
      ],
      "tested_code": "2d19c625dc8b3ceffcdc3f3860656efd613da653",
      "evidence": [
        "docs/evidence/v34/score/README.md",
        "docs/evidence/v34/score/checks.md",
        "docs/evidence/v34/score/readback/after/chromium-1.jsonl",
        "docs/evidence/v34/score/readback/after/webkit-1.jsonl",
        "docs/evidence/v34/score/matrix/verify-webkit.jsonl",
        "docs/evidence/v34/score/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "真实 Safari 及系统字号单独在 MQD-017 验收。"
    },
    {
      "id": "MQD-158",
      "stage": "V3.4",
      "track": "D",
      "title": "两人同屏各选一次，换手后一起揭晓",
      "user_value": "不用发链接或上传答卷。先由一人选择，再交给朋友猜，两人用一道题聊聊自己的理由",
      "priority": "P2",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "2fe6fecf3bf6ca249402cd7e979a2608b95372d6",
      "acceptance": [
        "仅在隔离的本机练习入口提供，复用五项第一题和在用插画，不复制权重和计分",
        "换手与共同揭晓前不暴露选择；两人均可改选或清空退出，重开不续答、不留历史、不请求外站",
        "两引擎实测一致和不同结果、大字、键盘、返回及隔离；不计算默契分，不根据模拟操作声称真实口碑"
      ],
      "files": [
        "scripts/serve-content-practice.mjs",
        "js/productPairTurn.js",
        "css/product-pair-turn.css",
        "tests/ci/product-pair-turn-browser.mjs",
        "tests/ci/product-pair-turn.test.mjs",
        ".github/workflows/quality.yml"
      ],
      "tested_code": "be2e3ad0f3bf5b5bc866e0a87c3197d854cfc75b",
      "evidence": [
        "docs/evidence/v34/pair/README.md",
        "docs/evidence/v34/pair/ax/README.md",
        "docs/evidence/v34/pair/exact-0.log",
        "docs/evidence/v34/pair/exact-1.log",
        "docs/evidence/v34/pair/regression/results.json",
        "docs/evidence/v34/pair/diff.log",
        "docs/evidence/v34/pair/hosted.json",
        "docs/evidence/v34/pair/before/first-1.log"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "进入获准的双人自愿体验，关注换手和主动再玩。"
    },
    {
      "id": "MQD-159",
      "stage": "V3.4",
      "track": "C",
      "title": "让负责人通过现有复建脚本单独打开双人同屏",
      "user_value": "保留已验证六个入口，免去为独立练习另学 Git 命令和查找依赖的步骤",
      "priority": "P2",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "be2e3ad0f3bf5b5bc866e0a87c3197d854cfc75b",
      "acceptance": [
        "明确选择 pair-turn 才启动，检出固定源码与内容，核验实际响应字节，不为练习安装额外依赖",
        "验证本机监听、停止、失败拒绝、Windows 实际复建和其余六个入口不变，不生成对外制品"
      ],
      "files": [
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "tested_code": "bb4010969fa841d368becb7e8230dce7199bf31c",
      "evidence": [
        "docs/evidence/v34/turn/README.md",
        "docs/evidence/v34/turn/windows.json",
        "docs/evidence/v34/turn/local.json",
        "docs/evidence/v34/turn/remotesha.log",
        "docs/evidence/v34/pair/hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "负责人设备试跑与正式签收需独立证据。"
    },
    {
      "id": "MQD-160",
      "stage": "V3.4",
      "track": "C",
      "title": "按负责人复建的五项实包核对临时撤回角色授权与最终下载内容",
      "user_value": "用户改变主意后，不应把旧的私人角色卡发给浏览器。验证离开开发目录后真实下载的 PNG。",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "bb4010969fa841d368becb7e8230dce7199bf31c",
      "acceptance": [
        "复建生成的五项 ZIP 经摘要、独立解压和自带启动器检查；双引擎全程通过页面真实作答",
        "延迟真实 PNG 编码回调，个人版下载尚未完成时切回邀请；即使迅速再次勾选也不下载旧图",
        "核对落盘图片与当前预览内容、普通邀请不含答案、不自动留下历史或请求外站，保留停止证据"
      ],
      "files": [
        "docs/evidence/v34/receipt/withdraw.mjs"
      ],
      "tested_code": "2d19c625dc8b3ceffcdc3f3860656efd613da653",
      "evidence": [
        "docs/evidence/v34/receipt/README.md",
        "docs/evidence/v34/receipt/first-chromium.err",
        "docs/evidence/v34/receipt/first-webkit.err",
        "docs/evidence/v34/receipt/ready-chromium.jsonl",
        "docs/evidence/v34/receipt/ready-webkit.jsonl",
        "docs/evidence/v34/receipt/source.digest"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "两类图同名容易混淆，继续 MQD-161。",
      "rebuilt_with": "bb4010969fa841d368becb7e8230dce7199bf31c"
    },
    {
      "id": "MQD-161",
      "stage": "V3.4",
      "track": "A",
      "title": "从预览到下载目录都能辨认邀请卡与角色卡",
      "user_value": "同时保存两种图时减少发错图的可能，文件名中不写入个人结果或答题信息。",
      "priority": "P1",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "bb4010969fa841d368becb7e8230dce7199bf31c",
      "acceptance": [
        "相同答卷的邀请卡和角色卡从按钮到落盘文件都明确区分，单角色与并列角色不在文件名中暴露身份",
        "等候、失败、取消、重新勾选和重新预览不串图；复建包实际导出 PNG 与预览像素一致",
        "保留其他分享方式和五项范围，对应受测源和 Windows 复建入口重新校验"
      ],
      "files": [
        "js/productShare.js",
        "js/productView.js",
        "tests/ci/product-browser.mjs",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "tested_code": "1969c7f26609d4cea5961bd4abb0d74a7ccfcf72",
      "evidence": [
        "docs/evidence/v34/cards/README.md",
        "docs/evidence/v34/cards/hosted.json",
        "docs/evidence/v34/cards/regression/results.json",
        "docs/evidence/v34/cards/windows.json",
        "docs/evidence/v34/cards/local.json",
        "docs/evidence/v34/cards/guarded.log",
        "docs/evidence/v34/cards/actual-chromium.jsonl",
        "docs/evidence/v34/cards/actual-webkit.jsonl",
        "docs/evidence/v34/receipt/prior.err"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "MQD-162 处理续答冲突提示与历史时间。真实分享意愿与保存路径需外部实测。"
    },
    {
      "id": "MQD-162",
      "stage": "V3.4",
      "track": "A",
      "title": "让用户知道退出丢掉什么、继续哪一题、摘要保存了什么",
      "user_value": "从一个标签页跳回另一个时先复核最新进度。区分续答选择与本机摘要，标清摘要时间。",
      "priority": "P1",
      "depends_on": [
        "MQD-155"
      ],
      "status": "VERIFIED",
      "started_from": "b47a1f4747e612d392ef7d6dde5d2ca0e1559c81",
      "acceptance": [
        "点击旧续答先展示新进度，明确确认后再进入实际题号，不改写另一页记录",
        "保存冲突后退出不错误承诺必须重来；说明摘要与主动续答分开，摘要时间与实际保存一致",
        "实测两引擎五项、十二项，回归七个独立入口，保留历史数据格式"
      ],
      "files": [
        "js/main.js",
        "js/productView.js",
        "scripts/internal-candidate/relationship-extension.mjs",
        "tests/ci/product-draft-conflicts-browser.mjs",
        "tests/ci/product-browser.mjs",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "tested_code": "23aa99dcb348e64523440fabc9286c30109ad2bc",
      "evidence": [
        "docs/evidence/v34/notice/README.md",
        "docs/evidence/v34/notice/before/prior-0.log",
        "docs/evidence/v34/notice/before/prior-1.log",
        "docs/evidence/v34/notice/before/green-0.log",
        "docs/evidence/v34/notice/audit/README.md",
        "docs/evidence/v34/notice/expiry/chromium.jsonl",
        "docs/evidence/v34/notice/expiry/webkit.jsonl",
        "docs/evidence/v34/notice/versions/chromium.jsonl",
        "docs/evidence/v34/notice/versions/webkit.jsonl",
        "docs/evidence/v34/notice/simultaneous/chromium.jsonl",
        "docs/evidence/v34/notice/simultaneous/webkit.jsonl",
        "docs/evidence/v34/notice/readback/chromium-1.jsonl",
        "docs/evidence/v34/notice/scores/status",
        "docs/evidence/v34/notice/regression/results.json",
        "docs/evidence/v34/notice/guarded.log",
        "docs/evidence/v34/notice/hosted.json",
        "docs/evidence/v34/notice/windows.json",
        "docs/evidence/v34/notice/local.json",
        "docs/evidence/v34/notice/owner-guide.json",
        "docs/evidence/v34/notice/profiles.json",
        "docs/evidence/v34/notice/actual-chromium.jsonl",
        "docs/evidence/v34/notice/actual-webkit.jsonl"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "优先核对 MQD-116 负责人复建和 MQD-017 真机查看的首个阻点，随后按 MQD-018 的同意条件独立观察。"
    },
    {
      "id": "MQD-163",
      "stage": "V3.5",
      "track": "A",
      "title": "从下一项介绍原路回到当前完整报告",
      "user_value": "只想看看另一项时保留刚读完的依据。退出、刷新或开始新答卷即放弃。",
      "priority": "P1",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "c46ce717df0e0d9becea4736b291bd22eb6693ae",
      "acceptance": [
        "原生后退和站内按钮恢复原报告和来源焦点，不改变目录返回行为",
        "只在当前页面短暂保留报告，不把结果或选择加入路由、分享或存储。清除摘要后不误报已保存",
        "独立五项与十二项双引擎实测，前进或再次打开不复活已放弃的报告"
      ],
      "files": [
        "js/main.js",
        "js/productRoutes.js",
        "js/productView.js",
        "tests/ci/product-report-return-browser.mjs",
        ".github/workflows/quality.yml",
        "js/productHistory.js",
        "js/productStorage.js",
        "scripts/candidate-build/project-entry.mjs",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "tested_code": "f66d9178676bb41db198bd3df9ef64459d838d98",
      "evidence": [
        "docs/evidence/v35/README.md",
        "docs/evidence/v35/before/baseline-webkit.jsonl",
        "docs/evidence/v35/before/ci-baseline-final-0-a.log",
        "docs/evidence/v35/return/chromium.jsonl",
        "docs/evidence/v35/return/webkit.jsonl",
        "docs/evidence/v35/privacy/webkit-a.jsonl",
        "docs/evidence/v35/privacy/webkit-c.jsonl",
        "docs/evidence/v35/before/cold/webkit-a.jsonl",
        "docs/evidence/v35/privacy/replay.log",
        "docs/evidence/v35/privacy/cold-a.jsonl",
        "docs/evidence/v35/privacy/cold-c.jsonl",
        "docs/evidence/v35/privacy/revisit-webkit-a.jsonl",
        "docs/evidence/v35/direct/extra-chromium-a.jsonl",
        "docs/evidence/v35/anchor/actual-webkit.jsonl",
        "docs/evidence/v35/anchor/profiles.json",
        "docs/evidence/v35/anchor/regression/results.json",
        "docs/evidence/v35/process-status.json",
        "docs/evidence/v35/anchor/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "真机核对手势返回和跨文档缓存，跟踪双页等目录超时。"
    },
    {
      "id": "MQD-164",
      "stage": "V3.5",
      "track": "D",
      "title": "在报告末尾看见下一项的情境与时长",
      "user_value": "希望再玩一项的人能看懂要做什么，再决定要不要开始。",
      "priority": "P2",
      "depends_on": [
        "MQD-136"
      ],
      "status": "VERIFIED",
      "started_from": "c46ce717df0e0d9becea4736b291bd22eb6693ae",
      "acceptance": [
        "保留候选范围、顺序和键盘焦点，介绍链接不传结果",
        "用已有主题插图、真实情境、内容时长，支持窄屏和大字",
        "核对 A 与 C 推荐，B 不混入分支故事，D 预览不新增推荐"
      ],
      "files": [
        "js/productView.js",
        "js/productArt.js",
        "css/product-candidate.css",
        "scripts/content-workbench/project-view.mjs",
        "scripts/internal-candidate/relationship-extension.mjs",
        "scripts/internal-candidate/twilight-story-extension.mjs",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "tested_code": "f66d9178676bb41db198bd3df9ef64459d838d98",
      "evidence": [
        "docs/evidence/v35/README.md",
        "docs/evidence/v35/before/baseline/chromium-A-375-100-cards.png",
        "docs/evidence/v35/visual/chromium-A-375-100-cards.png",
        "docs/evidence/v35/visual/chromium.jsonl",
        "docs/evidence/v35/visual/webkit.jsonl",
        "docs/evidence/v35/before/long/chromium.jsonl",
        "docs/evidence/v35/visual/long/webkit.jsonl",
        "docs/evidence/v35/anchor/six-chromium.jsonl",
        "docs/evidence/v35/anchor/six-webkit.jsonl",
        "docs/evidence/v35/anchor/profiles.json",
        "docs/evidence/v35/anchor/regression/results.json",
        "docs/evidence/v35/process-status.json",
        "docs/evidence/v35/anchor/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "获准观察后分开记录自发探索和提示后执行。"
    },
    {
      "id": "MQD-165",
      "stage": "V3.5",
      "track": "A",
      "title": "短屏介绍保留开始与返回操作",
      "user_value": "320×568 从推荐进入时不需要先滚动找开始按钮，续答入口不被挪走。",
      "priority": "P1",
      "depends_on": [
        "MQD-163"
      ],
      "status": "VERIFIED",
      "started_from": "967ed34ce0aeb4bddd3de4857d42fa239e62407c",
      "acceptance": [
        "同引擎同尺寸对比，从目录与推荐进入，七项普通介绍的开始与续答均可见且能点",
        "放大时滚动可达且无横向溢出。保留适用说明、隐私提示和键盘顺序",
        "从新源码重建并核对产品、工作台、助手及 CI"
      ],
      "files": [
        "js/productView.js",
        "scripts/internal-candidate/short-intro-extension.mjs",
        "tests/ci/product-report-return-browser.mjs",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "tested_code": "f66d9178676bb41db198bd3df9ef64459d838d98",
      "evidence": [
        "docs/evidence/v35/README.md",
        "docs/evidence/v35/height/before/summary.txt",
        "docs/evidence/v35/height/after/summary.txt",
        "docs/evidence/v35/height/before/old-0.log",
        "docs/evidence/v35/height/before/chromium-intro.png",
        "docs/evidence/v35/height/after/chromium-320-team.png",
        "docs/evidence/v35/anchor/package-chromium.jsonl",
        "docs/evidence/v35/anchor/package-webkit.jsonl",
        "docs/evidence/v35/anchor/profiles.json",
        "docs/evidence/v35/anchor/regression/results.json",
        "docs/evidence/v35/process-status.json",
        "docs/evidence/v35/anchor/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "真机核对浏览器工具栏、系统字号和屏幕旋转。"
    },
    {
      "id": "MQD-166",
      "stage": "V3.5",
      "track": "A",
      "title": "从介绍退回目录后能看见原来的卡片",
      "user_value": "返回时保留原位置，若焦点落在屏外或只露出一部分，滚回原卡片继续浏览。",
      "priority": "P1",
      "depends_on": [
        "MQD-163"
      ],
      "status": "VERIFIED",
      "started_from": "54de31e176b4b7d4fbb67e3e63b8cba327a287d8",
      "acceptance": [
        "完整可见的目录卡片不移动，越界时恢复原卡片焦点和可见性，大字高卡保留标题",
        "A 与 C 验证键盘和交叉设备操作，保留原生后退、推荐返回与目录锚点行为",
        "实测发布范围、工作台及固定助手"
      ],
      "files": [
        "js/main.js",
        "js/quizModal.js",
        "scripts/internal-candidate/catalog-discovery-extension.mjs",
        "scripts/internal-candidate/stable-boot-extension.mjs",
        "tests/ci/product-report-return-browser.mjs",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "tested_code": "f66d9178676bb41db198bd3df9ef64459d838d98",
      "evidence": [
        "docs/evidence/v35/README.md",
        "docs/evidence/v35/focus/earlier/webkit.jsonl",
        "docs/evidence/v35/focus/earlier/23aa99dcb-raw.jsonl",
        "docs/evidence/v35/focus/earlier/ci-old-0-a.log",
        "docs/evidence/v35/focus/current/outside.jsonl",
        "docs/evidence/v35/focus/current/partial.jsonl",
        "docs/evidence/v35/focus/current/tab.jsonl",
        "docs/evidence/v35/focus/current/a.jsonl",
        "docs/evidence/v35/focus/current/c.jsonl",
        "docs/evidence/v35/anchor/owner-guide.json",
        "docs/evidence/v35/anchor/windows.json",
        "docs/evidence/v35/anchor/local.json",
        "docs/evidence/v35/anchor/profiles.json",
        "docs/evidence/v35/anchor/regression/results.json",
        "docs/evidence/v35/process-status.json",
        "docs/evidence/v35/anchor/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "先按 RC10 核对负责人环境和授权。可独立复测真实候选的键盘和辅助技术路径。"
    },
    {
      "id": "MQD-167",
      "stage": "V3.6",
      "track": "D",
      "title": "第二次来时，从本机摘要主动展开同版本的小行动",
      "user_value": "想找回一个能试的办法时，不必重新作答或自己截图。",
      "priority": "P1",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "a9bfbe239abc235f4ce8cd31285d37f2303efcd1",
      "acceptance": [
        "只读匹配五项摘要的题名、结果与三个版本，未知和旧记录保持原样。通用建议来自现有内容，不再计算成绩，不添加答案、证据或存储字段",
        "默认收起，并列可自行选择。保留摘要、记录版本、键盘导航和无分享边界",
        "跨页删除或替换立即撤下旧内容，读取失败不再展示。短屏、双引擎、回环与复建实测"
      ],
      "files": [
        "js/main.js",
        "js/productView.js",
        "js/productHistory.js",
        "css/product-candidate.css",
        "tests/ci/product-history-practice-browser.mjs",
        "tests/ci/product-storage.test.mjs",
        "js/productStorage.js",
        ".github/workflows/quality.yml"
      ],
      "tested_code": "4fb8c05b466bfe81656b43ae177090b3899dcebf",
      "evidence": [
        "docs/evidence/v36/README.md",
        "docs/evidence/v36/profiles.json",
        "docs/evidence/v36/regression/results.json",
        "docs/evidence/v36/exits.json",
        "docs/evidence/v36/local.json",
        "docs/evidence/v36/windows.json",
        "docs/evidence/v36/tour/chromium.jsonl",
        "docs/evidence/v36/tour/webkit.jsonl",
        "docs/evidence/v36/before/baseline-final-0-a.log",
        "docs/evidence/v36/screen/before/chromium.jsonl",
        "docs/evidence/v36/screen/after/chromium.jsonl",
        "docs/evidence/v36/screen/after/webkit.jsonl",
        "docs/evidence/v36/boundaries/before/webkit-c.jsonl",
        "docs/evidence/v36/boundaries/after/chromium-a.jsonl",
        "docs/evidence/v36/boundaries/after/webkit-c.jsonl",
        "docs/evidence/v36/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-170、171 核验清除范围和进度说明，获准后再以 RC10 收集真实反馈。"
    },
    {
      "id": "MQD-168",
      "stage": "V3.6",
      "track": "D",
      "title": "按点击的那一条打开冲突摘要，阻止一次保存误覆盖多条",
      "user_value": "本机同一项里出现两条记录时，能分别看清，不会点狼打开狐狸，也不用为了核对而清除其他摘要。",
      "priority": "P1",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "345285a8e78484370b6c9952238d7b8c0ea92c28",
      "acceptance": [
        "在旧版合成同一个测试的两条有效记录，检查错读和覆盖路径",
        "冲突行各有独立焦点和标识，逐条只读，另一页更新或打开前换序时不得拿错摘要",
        "重复项不再冒充一次保存，不允许覆盖多条，同一测试变更须重新检查，正常替换和不同测试不受影响"
      ],
      "files": [
        "js/main.js",
        "js/productView.js",
        "js/productHistory.js",
        "js/productStorage.js",
        "tests/ci/product-storage.test.mjs",
        "tests/ci/product-history-practice-browser.mjs"
      ],
      "tested_code": "4fb8c05b466bfe81656b43ae177090b3899dcebf",
      "evidence": [
        "docs/evidence/v36/README.md",
        "docs/evidence/v36/profiles.json",
        "docs/evidence/v36/regression/results.json",
        "docs/evidence/v36/exits.json",
        "docs/evidence/v36/local.json",
        "docs/evidence/v36/windows.json",
        "docs/evidence/v36/boundaries/before/conflicting.jsonl",
        "docs/evidence/v36/boundaries/after/conflicting-webkit.jsonl",
        "docs/evidence/v36/boundaries/before-replace/chromium.jsonl",
        "docs/evidence/v36/boundaries/after-replace/chromium.jsonl",
        "docs/evidence/v36/boundaries/after-replace/webkit.jsonl",
        "docs/evidence/v36/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-170、171 核验清除范围和进度说明，获准后再以 RC10 收集真实反馈。"
    },
    {
      "id": "MQD-169",
      "stage": "V3.6",
      "track": "D",
      "title": "清除或保存前保护尚未显示、暂时无法读取及格式不兼容的本机摘要",
      "user_value": "旧页面只能清除当时看到的列表，不能连带删除另一页新增的摘要，保存新项也不能丢掉列表里的旧记录。",
      "priority": "P1",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "92a264027d7f6b962c48178d6a2589fc8c09dc46",
      "acceptance": [
        "清除操作核对本页列表与锁内重读结果，读取失败、替换、追加、混入陌生行时停下并反馈，列表匹配时正常清除",
        "保存时对无法识别的内容或达到容量上限的新增项保留原值，不静默覆盖",
        "保留现有已知版本和无法解码行共存时可读的摘要，草稿、旧键和其他来源不受影响。两引擎回归及可控锁竞争复验"
      ],
      "files": [
        "js/main.js",
        "js/productView.js",
        "js/productStorage.js",
        "js/productHistory.js",
        "tests/ci/product-storage.test.mjs"
      ],
      "tested_code": "4fb8c05b466bfe81656b43ae177090b3899dcebf",
      "evidence": [
        "docs/evidence/v36/README.md",
        "docs/evidence/v36/profiles.json",
        "docs/evidence/v36/regression/results.json",
        "docs/evidence/v36/exits.json",
        "docs/evidence/v36/local.json",
        "docs/evidence/v36/windows.json",
        "docs/evidence/v36/clear/before/chromium.jsonl",
        "docs/evidence/v36/clear/after/chromium.jsonl",
        "docs/evidence/v36/clear/after/webkit.jsonl",
        "docs/evidence/v36/storage-old.jsonl",
        "docs/evidence/v36/storage-new.jsonl",
        "docs/evidence/v36/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-170、171 核验清除范围和进度说明，获准后再以 RC10 收集真实反馈。"
    },
    {
      "id": "MQD-170",
      "stage": "V3.7",
      "track": "D",
      "title": "把清除移出首个焦点，确认真正要移除的范围",
      "user_value": "在共用设备上只移除选中的那条摘要，避免一次误触清空其他记录。",
      "priority": "P1",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "e3c91b157217f4b346bf4616dff4a543eeb7c290",
      "acceptance": [
        "回访先读摘要，单条和全部操作均须看清范围后明确确认，可取消并恢复焦点",
        "若其他页或本地变动，在提交前重新核验，不能删掉更新后的摘要",
        "清除摘要不连带删除续答、其他本地键和版本不兼容内容，核对锁竞争、重试及真实两页变化"
      ],
      "files": [
        "js/productHistory.js",
        "js/productStorage.js",
        "js/productView.js",
        "css/product-candidate.css",
        "tests/ci/product-storage.test.mjs"
      ],
      "tested_code": "bd982d5dcd1cb4a9a9d597dcb2bdc0134b41a5e0",
      "evidence": [
        "docs/evidence/v37/README.md",
        "docs/evidence/v37/profiles.json",
        "docs/evidence/v37/regression/results.json",
        "docs/evidence/v37/exits.json",
        "docs/evidence/v37/local.json",
        "docs/evidence/v37/windows.json",
        "docs/evidence/v37/cases/baseline-final-0-a.log",
        "docs/evidence/v37/cases/passive-0.log",
        "docs/evidence/v37/clear/trial-a-receipt/chromium.jsonl",
        "docs/evidence/v37/clear/live-a/chromium.jsonl",
        "docs/evidence/v37/clear/live-a/webkit.jsonl",
        "docs/evidence/v37/clear/live-c/chromium.jsonl",
        "docs/evidence/v37/clear/live-c/webkit.jsonl",
        "docs/evidence/v37/discovery/one-chromium/results.jsonl",
        "docs/evidence/v37/discovery/one-webkit/results.jsonl",
        "docs/evidence/v37/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-172、173 复核默认邀请卡与并列范围，获准后再以 RC10 收集真实反馈。"
    },
    {
      "id": "MQD-171",
      "stage": "V3.7",
      "track": "D",
      "title": "让回访者分清本机小行动、摘要和续答进度",
      "user_value": "人能找到同版建议，也能看懂清除摘要后还留有什么、怎样单独清除。",
      "priority": "P1",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "e3c91b157217f4b346bf4616dff4a543eeb7c290",
      "acceptance": [
        "只对能匹配的行预告小行动，旧版和无法识别行不误导，保留完整版本查看",
        "说明草稿保存内容和恢复期，清除回执及隐私与部分可读情况一致",
        "五项答题再保存一项进度，跨标签删除后进度仍在并能按指引清除，检查 320 宽窄屏和 200% 字号"
      ],
      "files": [
        "js/productView.js",
        "js/productHistory.js",
        "css/product-candidate.css"
      ],
      "tested_code": "bd982d5dcd1cb4a9a9d597dcb2bdc0134b41a5e0",
      "evidence": [
        "docs/evidence/v37/README.md",
        "docs/evidence/v37/profiles.json",
        "docs/evidence/v37/regression/results.json",
        "docs/evidence/v37/exits.json",
        "docs/evidence/v37/local.json",
        "docs/evidence/v37/windows.json",
        "docs/evidence/v37/discovery/full-chromium/results.jsonl",
        "docs/evidence/v37/discovery/full-webkit/results.jsonl",
        "docs/evidence/v37/tour/chromium.jsonl",
        "docs/evidence/v37/tour/webkit.jsonl",
        "docs/evidence/v37/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-172、173 复核默认邀请卡与并列范围，获准后再以 RC10 收集真实反馈。"
    },
    {
      "id": "MQD-172",
      "stage": "V3.8",
      "track": "D",
      "title": "让五张默认邀请卡本身就有能接话的情境",
      "user_value": "朋友只看一张图就能猜彼此会怎么选，不必发自己的角色、答卷或链接。",
      "priority": "P2",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "3447a7a8790c1ed6a5e61d1ee2c2bb1a05182131",
      "acceptance": [
        "只改五项邀请的公开静态情境，每张提供一问和两个不同的可聊选项，保留开放回答，不计分，预览和说明能读懂",
        "不同答卷下默认图片一致且不含真实结果、答案或链接。角色与并列须主动选择，撤销、失败恢复、文件名及落盘一致性不变",
        "移动预览与实际 PNG 逐项复验问句、字高、越界和换行，两引擎同源、内部扩展及单项隔离复建。不得据此宣称传播效果"
      ],
      "files": [
        "js/productShare.js",
        "js/productView.js",
        "css/product-candidate.css",
        "tests/ci/product-content.test.mjs",
        "tests/ci/product-browser.mjs"
      ],
      "tested_code": "1a58182572f446300b0aebc161a0847348e54dbc",
      "evidence": [
        "docs/evidence/v38/README.md",
        "docs/evidence/v38/profiles.json",
        "docs/evidence/v38/regression/results.json",
        "docs/evidence/v38/exits.json",
        "docs/evidence/v38/local.json",
        "docs/evidence/v38/windows.json",
        "docs/evidence/v38/cards/baseline/chromium.jsonl",
        "docs/evidence/v38/cards/screen-trial/screen.jsonl",
        "docs/evidence/v38/cards/screen-live/screen.jsonl",
        "docs/evidence/v38/cards/live/chromium.jsonl",
        "docs/evidence/v38/cards/live/webkit.jsonl",
        "docs/evidence/v38/initial/failure.log",
        "docs/evidence/v38/initial/hosted.json",
        "docs/evidence/v38/regression/chromium-product-tide-story-browser-1.log",
        "docs/evidence/v38/regression/webkit-product-story-experience-browser-c.log",
        "docs/evidence/v38/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-174 至 176 核对真实解释与旧稿，获准后再以 RC10 收集真实反馈。"
    },
    {
      "id": "MQD-173",
      "stage": "V3.8",
      "track": "D",
      "title": "确认下载前看清并列角色范围",
      "user_value": "我能在下载前核对图片中所有名字，改变主意时可以撤回。",
      "priority": "P1",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "3447a7a8790c1ed6a5e61d1ee2c2bb1a05182131",
      "acceptance": [
        "邀请状态不读取角色，不显示姓名或并列数量",
        "勾选后下载按钮前列出所有名字，并列明确数量，键盘控件均关联完整范围，320 宽和两倍字号可达",
        "撤销或重新打开页面后范围消失，再次下载和默认预览完全一致"
      ],
      "files": [
        "js/productView.js",
        "css/product-candidate.css",
        "tests/ci/product-browser.mjs"
      ],
      "tested_code": "1a58182572f446300b0aebc161a0847348e54dbc",
      "evidence": [
        "docs/evidence/v38/README.md",
        "docs/evidence/v38/profiles.json",
        "docs/evidence/v38/regression/results.json",
        "docs/evidence/v38/exits.json",
        "docs/evidence/v38/local.json",
        "docs/evidence/v38/windows.json",
        "docs/evidence/v38/nav/revised-gate/chromium/results.jsonl",
        "docs/evidence/v38/nav/revised-gate/webkit/results.jsonl",
        "docs/evidence/v38/nav/live/chromium/results.jsonl",
        "docs/evidence/v38/nav/live/webkit/results.jsonl",
        "docs/evidence/v38/tour/chromium.jsonl",
        "docs/evidence/v38/tour/webkit.jsonl",
        "docs/evidence/v38/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-174 至 176 核对真实解释与旧稿，获准后再以 RC10 收集真实反馈。"
    },
    {
      "id": "MQD-174",
      "stage": "V3.9",
      "track": "D",
      "title": "先用本次真实选择回答为什么是这个角色",
      "user_value": "读完报告后能说清是哪些选择影响了这个角色。",
      "priority": "P1",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "ebfc62ee2c0c2268b3be137b38137312781bd14b",
      "acceptance": [
        "用狼和猫头鹰相差一题的两份合成答卷复验理由、题号和加分",
        "保留全辅分和真实并列，不把故事设定写成本人的特点，检查移动设备字号和展开阅读",
        "不改题目、权重或胜者，新解释单独标识版本，默认邀请卡不受影响"
      ],
      "files": [
        "js/productView.js",
        "js/productContent.js",
        "tests/ci/product-content.test.mjs"
      ],
      "tested_code": "e26d03798f31329e5cec34cbf91842aeb993db02",
      "evidence": [
        "docs/evidence/v39/README.md",
        "docs/evidence/v39/profiles.json",
        "docs/evidence/v39/regression/results.json",
        "docs/evidence/v39/exits.json",
        "docs/evidence/v39/local.json",
        "docs/evidence/v39/windows.json",
        "docs/evidence/v39/cases/baseline/chromium.log",
        "docs/evidence/v39/cases/baseline/webkit.log",
        "docs/evidence/v39/live/chromium/size-100.jsonl",
        "docs/evidence/v39/live/chromium/size-200.jsonl",
        "docs/evidence/v39/live/webkit/size-100.jsonl",
        "docs/evidence/v39/live/webkit/size-200.jsonl",
        "docs/evidence/v39/tour/chromium.jsonl",
        "docs/evidence/v39/tour/webkit.jsonl",
        "docs/evidence/v39/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-177 核对大字与启动页，获准后再以 RC10 收集真实反馈。"
    },
    {
      "id": "MQD-175",
      "stage": "V3.9",
      "track": "D",
      "title": "公开幸福和沟通两项结果的真实主分与辅分",
      "user_value": "看到决定是否并列的那一分从哪儿来，分清规则和现实含义。",
      "priority": "P1",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "ebfc62ee2c0c2268b3be137b38137312781bd14b",
      "acceptance": [
        "逐向量核对所有分数、最高名单、加分和并列，保留原权重",
        "核对 H-02-A 和 C 两种解释，含同一选择同时给不同项加不同分值",
        "不同版报告、旧授权范围、其他目录及候选隔离继续验证"
      ],
      "files": [
        "js/productView.js",
        "js/productContent.js",
        "tests/ci/product-browser.mjs"
      ],
      "tested_code": "e26d03798f31329e5cec34cbf91842aeb993db02",
      "evidence": [
        "docs/evidence/v39/README.md",
        "docs/evidence/v39/profiles.json",
        "docs/evidence/v39/regression/results.json",
        "docs/evidence/v39/exits.json",
        "docs/evidence/v39/local.json",
        "docs/evidence/v39/windows.json",
        "docs/evidence/v39/before.log",
        "docs/evidence/v39/content/counts.json",
        "docs/evidence/v39/live/basis.json",
        "docs/evidence/v39/live/chromium/display.jsonl",
        "docs/evidence/v39/live/webkit/display.jsonl",
        "docs/evidence/v39/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-177 核对大字与启动页，获准后再以 RC10 收集真实反馈。"
    },
    {
      "id": "MQD-176",
      "stage": "V3.9",
      "track": "D",
      "title": "升级解释时保留旧建议并为草稿提供迁移",
      "user_value": "查看已经保存的建议或继续编辑旧稿时，不会误套当前版本。",
      "priority": "P1",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "ebfc62ee2c0c2268b3be137b38137312781bd14b",
      "acceptance": [
        "只按明确的旧版名单读取当时的建议，无写入，异常行保护不变",
        "旧稿和未完稿严格隔离，显式确认后另存，普通导入及候选不放宽",
        "对照新旧版本与不支持的情况，核对导出、预览、恢复及跨页删除"
      ],
      "files": [
        "js/productStorage.js",
        "scripts/content-workbench/editor.js",
        "tests/ci/workbench-source-browser.mjs",
        "tests/ci/product-storage.test.mjs"
      ],
      "tested_code": "e26d03798f31329e5cec34cbf91842aeb993db02",
      "evidence": [
        "docs/evidence/v39/README.md",
        "docs/evidence/v39/profiles.json",
        "docs/evidence/v39/regression/results.json",
        "docs/evidence/v39/exits.json",
        "docs/evidence/v39/local.json",
        "docs/evidence/v39/windows.json",
        "docs/evidence/v39/live/chromium/prior.jsonl",
        "docs/evidence/v39/live/webkit/prior.jsonl",
        "docs/evidence/v39/regression/chromium-workbench-source-browser-c.log",
        "docs/evidence/v39/regression/webkit-workbench-source-browser-c.log",
        "docs/evidence/v39/regression/webkit-workbench-progress-browser-c.log",
        "docs/evidence/v39/regression/chromium-workbench-cases-browser-c.log",
        "docs/evidence/v39/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-177 核对大字与启动页，获准后再以 RC10 收集真实反馈。"
    },
    {
      "id": "MQD-177",
      "title": "小屏等待、脚本禁用和失败重试都能看清",
      "user_value": "网络较慢或浏览器禁用脚本时能直接知道发生了什么、下一步可以做什么。",
      "stage": "V4.0",
      "track": "D",
      "priority": "P2",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "4058dfd3261611924fb459fef98b4b46bc9d52f9",
      "acceptance": [
        "320×568 两倍字号，加载阶段标题不截断，等待、重试及禁用脚本的页面均无横滚",
        "禁用脚本时不再同时显示正在加载，明确启用方法与同址刷新。失败时焦点仍到原因，恢复后直接进原介绍",
        "对比双引擎、多种字体、慢载与强制失败、键盘触屏、各独立范围，保留默认字号体验、直达与历史锚点"
      ],
      "files": [
        "scripts/candidate-build/shell.css",
        "scripts/candidate-build/shell.html",
        "tests/ci/product-stable-boot-browser.mjs"
      ],
      "tested_code": "75f82bd775e215bd125bffe5ff4d0448f8cee853",
      "evidence": [
        "docs/evidence/v40/README.md",
        "docs/evidence/v40/profiles.json",
        "docs/evidence/v40/regression/results.json",
        "docs/evidence/v40/exits.json",
        "docs/evidence/v40/local.json",
        "docs/evidence/v40/windows.json",
        "docs/evidence/v40/before-0.log",
        "docs/evidence/v40/before-1.log",
        "docs/evidence/v40/layout/original/wqy/chromium.jsonl",
        "docs/evidence/v40/layout/live/default/chromium.jsonl",
        "docs/evidence/v40/layout/live/wqy/webkit.jsonl",
        "docs/evidence/v40/regression/chromium-product-stable-boot-browser-c.log",
        "docs/evidence/v40/regression/webkit-product-stable-boot-browser-c.log",
        "docs/evidence/v40/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-178 修复触屏连点误选，获准后再以 RC10 收集真实反馈。"
    },
    {
      "id": "MQD-178",
      "title": "避免确认开始时的第二次触摸替用户作答",
      "user_value": "我能先看题再选，续答时之前选过的答案也不应被连点改掉。",
      "stage": "V4.1",
      "track": "D",
      "priority": "P1",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "72d5bff8bc8114e47d8a312735d6134c5eb1aa99",
      "acceptance": [
        "从介绍触屏原位连点开始，确认真实选项正好在原按钮下时，第一题仍无选中且计数为 0",
        "覆盖续答、重新测试、同址草稿已选与未选状态。原位延迟、立即异位、键盘输入和继续导航不受影响",
        "复验共享模块与独立候选、题间保护、同页冲突和两个浏览器。自动化不代替手机验收"
      ],
      "files": [
        "js/quizModal.js",
        "js/productView.js",
        "tests/ci/product-candidate-touch-browser.mjs"
      ],
      "tested_code": "7f4de093f84b969c1d3ff0341b31466f6b470125",
      "evidence": [
        "docs/evidence/v41/README.md",
        "docs/evidence/v41/profiles.json",
        "docs/evidence/v41/regression/results.json",
        "docs/evidence/v41/exits.json",
        "docs/evidence/v41/local.json",
        "docs/evidence/v41/windows.json",
        "docs/evidence/v41/arrival/transitions.mjs",
        "docs/evidence/v41/arrival/chromium-prior.log",
        "docs/evidence/v41/arrival/webkit-prior.log",
        "docs/evidence/v41/arrival/chromium-live.log",
        "docs/evidence/v41/arrival/webkit-live.log",
        "docs/evidence/v41/arrival/comparison.json",
        "docs/evidence/v41/regression/chromium-product-candidate-touch-browser-a.log",
        "docs/evidence/v41/regression/webkit-product-candidate-touch-browser-a.log",
        "docs/evidence/v41/hosted.json"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "按 MQD-179 与 MQD-180 保护跨页进度，获准后再以 RC10 收集真实反馈。"
    },
    {
      "id": "MQD-179",
      "title": "旧介绍更新后不能用同一连点清除另一页的新进度",
      "user_value": "即使别页刚刚存过，我点开始也不会顺手删掉新进度。",
      "stage": "V4.2",
      "track": "D",
      "priority": "P1",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "055c9d06afc60148fc306198a1e011bd4f676fdf",
      "acceptance": [
        "大字、窄屏两页，确认原位置由开始变为清除进度并重答，连续真实触屏不会清空两项选择",
        "保留单点、延后主动重答、跨题、不同位置与键盘操作，刷新后仍能恢复原答案"
      ],
      "files": [
        "js/quizModal.js",
        "tests/ci/product-candidate-touch-browser.mjs"
      ],
      "tested_code": "762de767cb6ca20f1a187c4a22e3b60f23f58ec1",
      "evidence": [
        "docs/evidence/v42/results.json",
        "docs/evidence/v43/README.md",
        "docs/evidence/v43/hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "双引擎模拟通过。实机见 MQD-017，负责人签收见 MQD-116。"
    },
    {
      "id": "MQD-180",
      "title": "退出确认前复查本机进度，提示失效时保留本页答卷",
      "user_value": "另一页撤回保存后，我可以先继续完成本页，再决定是否放弃。",
      "stage": "V4.2",
      "track": "D",
      "priority": "P1",
      "depends_on": [
        "MQD-162"
      ],
      "status": "VERIFIED",
      "started_from": "055c9d06afc60148fc306198a1e011bd4f676fdf",
      "acceptance": [
        "同源另一页在退出框打开后清除或更改，首次退出需拦下并说明原因，安全操作得到焦点",
        "继续时保留选择且停止写回，明确再次确认可以退出，不影响其他页面、摘要与无保存路径",
        "双引擎复查候选与隔离环境，验证小屏大字对话框能操作"
      ],
      "files": [
        "js/main.js",
        "scripts/candidate-build/project-entry.mjs",
        "tests/ci/product-draft-conflicts-browser.mjs",
        "scripts/candidate-build/shell.css"
      ],
      "tested_code": "762de767cb6ca20f1a187c4a22e3b60f23f58ec1",
      "evidence": [
        "docs/evidence/v42/results.json",
        "docs/evidence/v43/README.md",
        "docs/evidence/v43/hosted.json",
        "docs/evidence/v43/guarded-chromium.jsonl",
        "docs/evidence/v43/guarded-webkit.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "独立开发预览的大字按钮修复见 MQD-181。真机与读屏另验。"
    },
    {
      "id": "MQD-181",
      "title": "实跑五项、目录和工作台，修复预览大字退出与悬停对比度",
      "user_value": "答题人能核对退出提示，编辑者能看清主操作并恢复版本。",
      "stage": "V4.3",
      "track": "D",
      "priority": "P1",
      "depends_on": [
        "MQD-179",
        "MQD-180"
      ],
      "status": "VERIFIED",
      "started_from": "bf5cedbb6fba9f5bb2e6073db10dd9cbd713eb48",
      "acceptance": [
        "双引擎复验小屏退出与工作台悬停",
        "五项实答与独立评分核对，狐狸报告、分享、历史、十二项目录和工作台副本恢复均有证据"
      ],
      "files": [
        "css/style.css",
        "scripts/content-workbench/editor.css",
        "tests/ci/product-browser.mjs",
        "tests/ci/workbench-editor-browser.mjs"
      ],
      "tested_code": "6d64c55e611360688b80b658d88266db8e77cbfa",
      "evidence": [
        "docs/evidence/v43/README.md",
        "docs/evidence/v43/five-report.json",
        "docs/evidence/v43/release.json",
        "docs/evidence/v43/workbench.json",
        "docs/evidence/v43/v32-complete.jsonl",
        "docs/evidence/v43/chromium.jsonl",
        "docs/evidence/v43/webkit.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "估时和报告理解待本人观察，H-02-A 依据交 MQD-014。"
    },
    {
      "id": "MQD-182",
      "title": "绑定候选、复建脚本与默认说明",
      "user_value": "按现行说明打开受测版本并能核实来源。",
      "stage": "V4.3",
      "track": "C",
      "priority": "P1",
      "depends_on": [
        "MQD-181"
      ],
      "status": "VERIFIED",
      "started_from": "6d64c55e611360688b80b658d88266db8e77cbfa",
      "acceptance": [
        "三个主入口从固定脚本校验复建，核对实际响应及停止",
        "Windows 托管复建及指南测试通过，历史对照明确分开"
      ],
      "files": [
        "docs/RC15.md",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/candidate-guide.test.mjs",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml",
        "docs/TASK_QUEUE.json"
      ],
      "tested_code": "70b23914e9a9e948d4227c9a57366e0e06b04d33",
      "evidence": [
        "docs/evidence/v43/owner-guide.json",
        "docs/evidence/v43/profiles.json",
        "docs/evidence/v43/hosted.json",
        "docs/evidence/v43/five-complete.jsonl",
        "docs/evidence/v43/v32-complete.jsonl",
        "docs/evidence/v43/editor.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "MQD-116 核实个人 Windows 设备与首个卡点。"
    },
    {
      "id": "MQD-183",
      "title": "解释五项实际选择，统一默认分享入口",
      "user_value": "先看懂自己的结果和下一步，按需查全分，下载前知道是否带结果。",
      "stage": "V4.4",
      "track": "D",
      "priority": "P1",
      "depends_on": [
        "MQD-181"
      ],
      "status": "VERIFIED",
      "started_from": "9f204765419cae6db54c9502582f0901505c1e49",
      "acceptance": [
        "核准固定答卷、纯辅分、并列、接近、改题与历史兼容，五项可查完整加分",
        "主动加入及撤回后实查下载图，保留邀请隐私及焦点",
        "新源码实测桌面、小屏、双页、续答、历史与继续探索"
      ],
      "files": [
        "js/productContent.js",
        "js/productView.js",
        "css/product-candidate.css"
      ],
      "tested_code": "1c2e569fddfe99105e684e51f797c965cda20880",
      "evidence": [
        "docs/evidence/v44/before/screens.jsonl",
        "docs/evidence/v44/after/chromium.jsonl",
        "docs/evidence/v44/sharing/share-review.md",
        "docs/evidence/v44/keys/before-0.jsonl",
        "docs/evidence/v44/README.md",
        "docs/evidence/v46/independent.json",
        "docs/evidence/v46/reports-chromium.jsonl",
        "docs/evidence/v46/reports-webkit.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "复核范围内完成。长按和报告展开状态另跟 MQD-187、188。"
    },
    {
      "id": "MQD-184",
      "title": "核对五项逐题依据和敏感度",
      "user_value": "区分实际计分错误和待作者复核的设计选择。",
      "stage": "V4.5",
      "track": "D",
      "priority": "P2",
      "depends_on": [
        "MQD-181"
      ],
      "status": "VERIFIED",
      "started_from": "9f204765419cae6db54c9502582f0901505c1e49",
      "acceptance": [
        "逐题核查五项，独立枚举可达、并列、反超和单题变化",
        "隔离对比 H-02-A、A-06-B，保留生产权重"
      ],
      "files": [
        "docs/evidence/v45/content"
      ],
      "tested_code": "413871cee8d6f26a126a296e5a3f506aedd7c929",
      "evidence": [
        "docs/evidence/v45/content/README.md",
        "docs/evidence/v45/content/results.json",
        "docs/evidence/v45/content/details.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "正式权重不变。H-02-A、A-06-B 交 MQD-014 作者复核。"
    },
    {
      "id": "MQD-185",
      "title": "用工作台完成原创采声测试和独立验证",
      "user_value": "内容作者可把新稿从空白做成单独可玩的内部测试。",
      "stage": "V4.5",
      "track": "B",
      "priority": "P2",
      "depends_on": [
        "MQD-181"
      ],
      "status": "VERIFIED",
      "started_from": "9f204765419cae6db54c9502582f0901505c1e49",
      "acceptance": [
        "真实编辑、预览、导出、导入、恢复及独立构建",
        "独立向量核对答题及报告，普通制品保持隔离"
      ],
      "files": [
        "scripts/content-workbench",
        "scripts/build-workbench-candidate.mjs"
      ],
      "tested_code": "1c2e569fddfe99105e684e51f797c965cda20880",
      "evidence": [
        "docs/evidence/v45/production/internal-review.md",
        "docs/evidence/v45/production/README.md",
        "docs/evidence/v45/production/checks/integrated.json",
        "docs/evidence/v46/listen-chromium.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "仅 v1 供内部 D 单项复建，权利和发行另验。"
    },
    {
      "id": "MQD-186",
      "title": "复建、验证和识别 V4.6 本机交付",
      "stage": "V4.6",
      "track": "C",
      "priority": "P1",
      "user_value": "负责人用固定入口得到与实测一致的五项，其他内容可独立试用。",
      "depends_on": [
        "MQD-183",
        "MQD-184",
        "MQD-185"
      ],
      "status": "VERIFIED",
      "started_from": "104c1dfef411d817e71c279d82655bd1222ba460",
      "acceptance": [
        "从干净检出重建并逐份核对清单与真实资源",
        "固定命令验证源码、摘要、默认五项与独立范围，实测停止",
        "核对 MQ-001 至 005、恢复及回滚，区分托管与真机"
      ],
      "files": [
        "docs/RC15.md",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1"
      ],
      "tested_code": "1c2e569fddfe99105e684e51f797c965cda20880",
      "evidence": [
        "docs/evidence/v46/profiles.json",
        "docs/evidence/v46/README.md",
        "docs/evidence/v46/owner-guide.json",
        "docs/evidence/v46/recovery.json",
        "docs/evidence/v46/gates/README.md",
        "docs/evidence/v46/hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "1c2e569 的 Linux 六项通过。指南 35a1175 的 Windows 通过。负责人签收按 MQD-116 独立核实。"
    },
    {
      "id": "MQD-187",
      "title": "避免持续按键意外确认或重复下载",
      "stage": "V4.7",
      "track": "A",
      "priority": "P1",
      "user_value": "一次按键不应多保存一份个人图，也不应在切换焦点后自动批准退出或清除。",
      "status": "VERIFIED",
      "depends_on": [
        "MQD-186"
      ],
      "started_from": "1c2e569fddfe99105e684e51f797c965cda20880",
      "tested_code": "5927266d40b2a00fcc79b2ba81b3cb1b39cf6ec5",
      "acceptance": [
        "双引擎长按下载只产生一次文件，松手再按仍有效，文件与勾选的预览一致",
        "确认关闭和历史删除时，Tab 移动后的 repeat 不能执行，单独确认仍有效",
        "保留键盘选择、焦点循环及原有跨页冲突保护"
      ],
      "files": [
        "js/main.js",
        "js/productHistory.js",
        "tests/ci/product-candidate-touch-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v47/download-before-0.jsonl",
        "docs/evidence/v47/confirm-before-0.jsonl",
        "docs/evidence/v47/held-0.jsonl",
        "docs/evidence/v47/held-1.jsonl",
        "docs/evidence/v47/confirm-0.jsonl",
        "docs/evidence/v47/confirm-1.jsonl",
        "docs/evidence/v47/repeat-0.jsonl",
        "docs/evidence/v47/repeat-1.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "两引擎已复测，后续集成复验，物理键盘待实机。"
    },
    {
      "id": "MQD-188",
      "title": "返回报告时保留主动展开的明细",
      "stage": "V4.7",
      "track": "D",
      "priority": "P2",
      "user_value": "看分享、浏览下一项介绍和保存摘要后还能接着核对并列和接近项。",
      "status": "VERIFIED",
      "depends_on": [
        "MQD-186"
      ],
      "started_from": "1c2e569fddfe99105e684e51f797c965cda20880",
      "tested_code": "b7e868641252ad3777d5188ffd19d70642f36d39",
      "acceptance": [
        "三条路径保留指定展开项和折叠项，焦点正确",
        "重答、离开、刷新后不恢复，不记入存储、网址或授权状态"
      ],
      "files": [
        "js/productReportPresentation.js",
        "tests/ci/product-report-return-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v47/sections-before-0.jsonl",
        "docs/evidence/v47/sections-before-1.jsonl",
        "docs/evidence/v47/reading/summary.json",
        "docs/evidence/v47/reading/sections-0.jsonl",
        "docs/evidence/v47/reading/sections-1.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "双引擎返回、摘要与隔离检查通过。MQD-119 的多次导航后刷新在纯静态 WebKit 也可复现，实机另验。"
    },
    {
      "id": "MQD-189",
      "title": "保证横屏和大字下新问题及校验焦点可见",
      "stage": "V4.7",
      "track": "A",
      "priority": "P1",
      "user_value": "答题和制作预览时始终看得见当前问题与报错后的操作。",
      "status": "VERIFIED",
      "depends_on": [
        "MQD-187"
      ],
      "started_from": "5927266d40b2a00fcc79b2ba81b3cb1b39cf6ec5",
      "tested_code": "78d5748b2b20e8fe3b92c830f8e6b59af4850d68",
      "acceptance": [
        "横屏 568×320 根字号 200% 下换题与未选提示不丢失焦点",
        "五项与独立预览复测，保留普通屏上下文，检查真实可见区域"
      ],
      "files": [
        "js/quizModal.js",
        "js/main.js",
        "scripts/content-workbench/runtime.js"
      ],
      "evidence": [
        "docs/evidence/v47/README.md",
        "docs/evidence/v47/question-focus/README.md",
        "docs/evidence/v47/question-focus/combined-0.jsonl",
        "docs/evidence/v47/question-focus/combined-1.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "五项、工作台和独立预览两引擎各 36 项通过，后续集成需复测。"
    },
    {
      "id": "MQD-190",
      "title": "调整草稿顺序后保持编辑焦点，检查窄屏横溢",
      "stage": "V4.7",
      "track": "B",
      "priority": "P2",
      "user_value": "移动一题或一个选项后可以继续核对它，无需从第一题重新寻找。",
      "depends_on": [
        "MQD-185"
      ],
      "status": "VERIFIED",
      "started_from": "5927266d40b2a00fcc79b2ba81b3cb1b39cf6ec5",
      "tested_code": "54e70be3bcaf4eb59b549da9324c4b4e7891318d",
      "acceptance": [
        "键盘上移、下移和边界操作后仍在对应题目或选项，校验实际导出",
        "双引擎窄屏和大字检查控件位置，保留正常工作台流程"
      ],
      "files": [
        "scripts/content-workbench/editor.js",
        "scripts/content-workbench/editor.css"
      ],
      "evidence": [
        "docs/evidence/v47/README.md",
        "docs/evidence/v47/editor/README.md",
        "docs/evidence/v47/editor/ci-results.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "集成源码双引擎通过。固定下载与托管由 MQD-192 核对。"
    },
    {
      "id": "MQD-191",
      "title": "清除并重答只能发起一次操作",
      "stage": "V4.7",
      "track": "A",
      "priority": "P2",
      "user_value": "明确要求重答时，快速激活两次也应进入空白第一题，避免产生自相矛盾的进度变化提示。",
      "depends_on": [
        "MQD-187"
      ],
      "status": "VERIFIED",
      "started_from": "78d5748b2b20e8fe3b92c830f8e6b59af4850d68",
      "tested_code": "54e70be3bcaf4eb59b549da9324c4b4e7891318d",
      "acceptance": [
        "快速重复确认只能清除已阅进度一次，留在空白第一题",
        "区分其他页新写入的真实冲突，未改动的单击、跨页和刷新继续通过"
      ],
      "files": [
        "js/main.js",
        "tests/ci/product-draft-conflicts-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v47/restart/before-0.jsonl",
        "docs/evidence/v47/restart/before-1.jsonl",
        "docs/evidence/v47/restart/after-0.jsonl",
        "docs/evidence/v47/restart/after-1.jsonl",
        "docs/evidence/v47/combined/drafts-0.jsonl",
        "docs/evidence/v47/combined/drafts-1.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "集成源码双引擎通过。固定下载与托管由 MQD-192 核对。"
    },
    {
      "id": "MQD-192",
      "title": "交付含确认、横屏、阅读、重答和编辑保护的本机候选",
      "stage": "V4.7",
      "track": "C",
      "priority": "P1",
      "user_value": "当前指南应让体验者直接试到已修复的五项和工作台。",
      "depends_on": [
        "MQD-187",
        "MQD-188",
        "MQD-189",
        "MQD-190",
        "MQD-191"
      ],
      "status": "VERIFIED",
      "started_from": "54e70be3bcaf4eb59b549da9324c4b4e7891318d",
      "tested_code": "54e70be3bcaf4eb59b549da9324c4b4e7891318d",
      "acceptance": [
        "固定来源与静态字节、编辑器和指南一致，和旧版分别记录",
        "分别复核托管、真实下载、浏览器资源、虚构答卷、停止和可恢复性"
      ],
      "files": [
        "docs/RC15.md",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1"
      ],
      "evidence": [
        "docs/evidence/v47/profiles.json",
        "docs/evidence/v47/README.md",
        "docs/evidence/v47/hosted.json",
        "docs/evidence/v47/owner-guide.json",
        "docs/evidence/v47/combined/recovery.json",
        "docs/evidence/v47/combined/tour-chromium.jsonl",
        "docs/evidence/v47/combined/tour-webkit.jsonl"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "保留固定来源、托管与本机复核记录。个人设备和发行另走对应审批。"
    },
    {
      "id": "MQD-193",
      "stage": "V4.8",
      "title": "并列标题和保存提示支持邻近的反向导航",
      "user_value": "浏览长报告时按 Shift+Tab 能回到前一个可操作项。",
      "track": "A",
      "priority": "P2",
      "depends_on": [
        "MQD-188"
      ],
      "status": "VERIFIED",
      "started_from": "54e70be3bcaf4eb59b549da9324c4b4e7891318d",
      "acceptance": [
        "双引擎从第一项标题与保存提示反向导航回到最近可见控件",
        "保留前后边界循环、推荐返回与确认弹窗焦点"
      ],
      "files": [
        "js/main.js",
        "tests/ci/product-report-return-browser.mjs"
      ],
      "tested_code": "053a0dab975763c668258668eccbff0ca52baa58",
      "evidence": [
        "docs/evidence/v48/README.md",
        "docs/evidence/v48/reverse/after-0.jsonl",
        "docs/evidence/v48/reverse/after-1.jsonl",
        "docs/evidence/v48/reverse/version-five.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "干净集成复建通过，分开核对托管运行与后续保存状态变化。"
    },
    {
      "id": "MQD-194",
      "stage": "V4.8",
      "title": "独立测试刷新后回到介绍页开头",
      "user_value": "结束一次独立体验后，读者能从第一行了解下一次作答。",
      "track": "A",
      "priority": "P2",
      "depends_on": [
        "MQD-185",
        "MQD-189"
      ],
      "status": "VERIFIED",
      "started_from": "54e70be3bcaf4eb59b549da9324c4b4e7891318d",
      "acceptance": [
        "从报告下方刷新，标题同时聚焦和可见，答卷不残留",
        "核对其余 D、五项和工作台的隔离，区分真实刷新和模拟回退"
      ],
      "files": [
        "scripts/content-workbench",
        "tests/ci/workbench-cases-browser.mjs"
      ],
      "tested_code": "053a0dab975763c668258668eccbff0ca52baa58",
      "evidence": [
        "docs/evidence/v48/README.md",
        "docs/evidence/v48/reload/README.md",
        "docs/evidence/v48/reload/integrated.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "干净集成复建通过，分开核对托管运行与后续保存状态变化。"
    },
    {
      "id": "MQD-195",
      "stage": "V4.8",
      "title": "跨页更改后读取失败时撤回过期的保存提示",
      "user_value": "清除或替换历史后，另一页不能在无法读取时继续声称摘要已保存。",
      "track": "A",
      "priority": "P1",
      "depends_on": [
        "MQD-188",
        "MQD-193"
      ],
      "status": "VERIFIED",
      "started_from": "053a0dab975763c668258668eccbff0ca52baa58",
      "acceptance": [
        "跨页清除或替换，模拟仅一次历史读取失败，反馈为无法核实，不能声称已保存或已删除",
        "保留报告、展开和预览选择，禁止自动写回。恢复后用户可重试，替换仍需确认，取消保留原字节",
        "检查普通跨页、拒绝、冲突、读者和锁，分别记录模拟及真实动作"
      ],
      "files": [
        "js/productHistory.js",
        "tests/ci/product-summary-conflicts-browser.mjs"
      ],
      "tested_code": "59d8a143f2db5f9483a32e0747165656b73b9f58",
      "evidence": [
        "docs/evidence/v48/README.md",
        "docs/evidence/v48/receipt-before/chromium.jsonl",
        "docs/evidence/v48/receipt-before/webkit.jsonl",
        "docs/evidence/v48/receipt-after/chromium.jsonl",
        "docs/evidence/v48/receipt-after/webkit.jsonl",
        "docs/evidence/v48/active-share/README.md",
        "docs/evidence/v48/receipt-after/summary-five-0.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "已通过四组各七项冲突回归和独立授权复验。固定交付与托管状态另记。"
    },
    {
      "id": "MQD-196",
      "stage": "V4.8",
      "title": "区分同一版次的不同未完成稿，替换前核对",
      "user_value": "两次导出仍可辨认，误选同版旧进度时可以取消并保留当前内容。",
      "track": "A",
      "priority": "P2",
      "depends_on": [
        "MQD-190"
      ],
      "status": "VERIFIED",
      "started_from": "59d8a143f2db5f9483a32e0747165656b73b9f58",
      "acceptance": [
        "同 ID 同版次的不同进度有可辨别的下载名和标识，旧文件名继续可用，不改内容、计分、准入及协议",
        "已核对的进度被另一份同版内容替换前只询问一次。取消保持数据和版本记录，接受恢复所选稿；相同内容不新增提醒",
        "核对未保存、未核验、混合导入、导出重导、补全和双引擎"
      ],
      "files": [
        "scripts/content-workbench/editor.js",
        "tests/ci/workbench-progress-browser.mjs"
      ],
      "tested_code": "20e116ef0ea8744bed799e6aacaf8d19943722a8",
      "evidence": [
        "docs/evidence/v48/README.md",
        "docs/evidence/v48/progress/before/chromium.jsonl",
        "docs/evidence/v48/progress/before/webkit.jsonl",
        "docs/evidence/v48/progress/after/README.md",
        "docs/evidence/v48/progress/after/workbench-progress-1.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "双引擎同名及重命名复核通过，另跟进大字操作区。"
    },
    {
      "id": "MQD-197",
      "title": "复核含保存提示、焦点及文件辨别的最新本机候选",
      "stage": "V4.8",
      "track": "C",
      "priority": "P1",
      "user_value": "固定入口要覆盖已经修复的报告、历史及进度识别。",
      "depends_on": [
        "MQD-193",
        "MQD-194",
        "MQD-195",
        "MQD-196"
      ],
      "status": "VERIFIED",
      "started_from": "20e116ef0ea8744bed799e6aacaf8d19943722a8",
      "tested_code": "20e116ef0ea8744bed799e6aacaf8d19943722a8",
      "acceptance": [
        "对照 54e70be 确认六套制品和工作台差异，仅用相符的提交核验",
        "验证真实下载、默认五项及隔离、资源、回滚和停止，区分本地、托管和外部批准"
      ],
      "files": [
        "docs/RC15.md",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1"
      ],
      "evidence": [
        "docs/evidence/v48/profiles.json",
        "docs/evidence/v48/owner-guide.json",
        "docs/evidence/v48/README.md",
        "docs/evidence/v48/hosted.json",
        "docs/evidence/v48/combined/recovery.json",
        "docs/evidence/v48/combined/tour-chromium.jsonl",
        "docs/evidence/v48/combined/tour-webkit.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "保留固定来源、托管与本机复核记录。个人设备和发行另走对应审批。"
    },
    {
      "id": "MQD-198",
      "stage": "V4.9",
      "title": "让大字工作台按钮横向可读，取消切换后给出当前状态",
      "user_value": "放大后仍能辨认另存、校验和导出，取消后明白保留了哪一份。",
      "track": "A",
      "priority": "P2",
      "depends_on": [
        "MQD-196"
      ],
      "status": "VERIFIED",
      "started_from": "20e116ef0ea8744bed799e6aacaf8d19943722a8",
      "tested_code": "b557ea3a473f401aec2d73ccf44c54d69c54770d",
      "acceptance": [
        "320 双倍字号下五个编辑操作、新建与复制按钮不逐字竖排，无裁剪、横溢或字号缩小",
        "保留桌面和普通窄屏，双引擎检查排序焦点、导入取消、确认与导出，取消后无上次操作的失效报错"
      ],
      "files": [
        "scripts/content-workbench/editor.css",
        "scripts/content-workbench/editor.js",
        "tests/ci/workbench-editor-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v49/README.md",
        "docs/evidence/v49/editor/chromium.jsonl",
        "docs/evidence/v49/editor/webkit.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "大字按钮和取消切换已核对，后续回归分别记录。"
    },
    {
      "id": "MQD-199",
      "stage": "V4.9",
      "title": "大字回看本机摘要时展示完整的并列标题",
      "user_value": "从历史打开五向并列时能看到最后一项，超高标题从开头可读。",
      "track": "A",
      "priority": "P2",
      "depends_on": [
        "MQD-193"
      ],
      "status": "VERIFIED",
      "started_from": "20e116ef0ea8744bed799e6aacaf8d19943722a8",
      "tested_code": "85f155c44477ee16c65b451892257482d4f3f93e",
      "acceptance": [
        "正常打开能放下的标题时完整可见，超过屏幕则显示开头",
        "真实答题、保存、回看和撤回，保留顺序、记录和按键焦点，核对旧记录及五项与内部目录双引擎"
      ],
      "files": [
        "js/quizModal.js",
        "tests/ci/product-history-practice-browser.mjs",
        "css/product-candidate.css"
      ],
      "evidence": [
        "docs/evidence/v49/README.md",
        "docs/evidence/v49/history/after/chromium.jsonl",
        "docs/evidence/v49/history/after/webkit.jsonl",
        "docs/evidence/v49/history/after/five-0.jsonl",
        "docs/evidence/v49/history/after/five-1.jsonl",
        "docs/evidence/v49/history/after/v32-0.jsonl",
        "docs/evidence/v49/history/after/v32-1.jsonl",
        "docs/evidence/v49/history/after/version.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "历史焦点与回看在两套制品通过，继续核对跨页续答。"
    },
    {
      "id": "MQD-200",
      "stage": "V4.9",
      "title": "在答题页及时撤回过期的本机进度提示",
      "user_value": "另一个页面修改或清除时，当前页能及时知道本页选择不再自动保存。",
      "track": "A",
      "priority": "P1",
      "depends_on": [
        "MQD-191",
        "MQD-195"
      ],
      "status": "VERIFIED",
      "started_from": "85f155c44477ee16c65b451892257482d4f3f93e",
      "tested_code": "e69ed029027afae4a80ce89dec2ea1fba42925a6",
      "acceptance": [
        "同源两页真实清除与改答，静止页面收到变化通知即撤回旧回执，原作答、焦点、滚动和另页字节不变",
        "不影响不同测试或当前写入，未获同意不恢复保存，不削弱退出二次确认和跨页冲突保护",
        "两引擎复验旧介绍、撤回、刷新重开、重答、完成、退出与再次按键"
      ],
      "files": [
        "js/main.js",
        "js/productStorage.js",
        "tests/ci/product-draft-conflicts-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v49/README.md",
        "docs/evidence/v49/drafts/before/chromium.jsonl",
        "docs/evidence/v49/drafts/before/webkit.jsonl",
        "docs/evidence/v49/drafts/after/chromium.jsonl",
        "docs/evidence/v49/drafts/after/webkit.jsonl",
        "docs/evidence/v49/drafts/draft-five-0.jsonl",
        "docs/evidence/v49/drafts/draft-five-1.jsonl",
        "docs/evidence/v49/drafts/draft-v32-0.jsonl",
        "docs/evidence/v49/drafts/draft-v32-1.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "并入后续候选时复核同源操作。Windows 体验仍按当期固定提交单列。"
    },
    {
      "id": "MQD-201",
      "stage": "V4.9",
      "title": "同页重新开启保存只显示当前进度状态",
      "user_value": "关闭保存再换题后重新保存，不会同时看到已清除和已保存。",
      "track": "A",
      "priority": "P1",
      "depends_on": [
        "MQD-191"
      ],
      "status": "VERIFIED",
      "started_from": "736f02e115893876c4f9ff725f5cfd08565a231e",
      "tested_code": "e69ed029027afae4a80ce89dec2ea1fba42925a6",
      "acceptance": [
        "在 736f02e 复现后修正状态节点，关闭、换题、重开只显示一种真实状态，核对实际写入",
        "双引擎新建、修改、撤回及重开，检查拒绝和冲突路径，不改变题目、存储格式或权限"
      ],
      "files": [
        "js/productView.js",
        "tests/ci/product-draft-conflicts-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v49/README.md",
        "docs/evidence/v49/drafts/retry/green/chromium.jsonl",
        "docs/evidence/v49/drafts/retry/green/webkit.jsonl",
        "docs/evidence/v49/drafts/draft-five-0.jsonl",
        "docs/evidence/v49/drafts/draft-five-1.jsonl",
        "docs/evidence/v49/drafts/draft-v32-0.jsonl",
        "docs/evidence/v49/drafts/draft-v32-1.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "并入后续候选时复核同源操作。Windows 体验仍按当期固定提交单列。"
    },
    {
      "id": "MQD-202",
      "stage": "V4.9",
      "title": "读历史失败后直接重试，在完整报告里核对同一测试的旧摘要",
      "user_value": "核对替换对象时保留本页完整报告和阅读位置，不需要刷新或尝试写入。",
      "track": "A",
      "priority": "P1",
      "depends_on": [
        "MQD-195"
      ],
      "status": "VERIFIED",
      "started_from": "e69ed029027afae4a80ce89dec2ea1fba42925a6",
      "tested_code": "e5d580d3c296a6d2968cac67678e548d2b79450e",
      "acceptance": [
        "初始和更新时拒读可在原位重读，失败不冒充空历史，不写入、不清除",
        "主动核对才显示本项结果，原选择、报告展开、分享同意和焦点独立，撤回或另页变更不保留旧值",
        "拒读、部分损坏、并列、替换取消及双页变化在两引擎实测，复验键盘、刷新和存储字节"
      ],
      "files": [
        "js/productHistory.js",
        "js/productReportPresentation.js",
        "js/productView.js",
        "tests/ci/product-summary-conflicts-browser.mjs",
        "css/product-candidate.css",
        "js/main.js",
        "scripts/candidate-build/project-entry.mjs",
        "tests/ci/product-version-focus-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v49/README.md",
        "docs/evidence/v49/history/before.json",
        "docs/evidence/v49/history/retry/chromium.jsonl",
        "docs/evidence/v49/history/retry/webkit.jsonl",
        "docs/evidence/v410/combined/keyboard-five.jsonl",
        "docs/evidence/v410/combined/keyboard-guarded.jsonl"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "保留对应版本实测，交付和托管复核见 MQD-205。"
    },
    {
      "id": "MQD-203",
      "stage": "V4.10",
      "title": "让报告解释和使用建议相符，区分意愿与回忆",
      "user_value": "当分数全来自偏好时不预设经历，小行动能按照同一套说法执行。",
      "track": "A",
      "priority": "P2",
      "depends_on": [
        "MQD-184",
        "MQD-185"
      ],
      "status": "VERIFIED",
      "started_from": "88f2ebdb5b4df289e2b5b309d0e9fd17fc76ea18",
      "tested_code": "e5d580d3c296a6d2968cac67678e548d2b79450e",
      "acceptance": [
        "复核 243212、232323、31425 和 11111 及所有并列和单项，原问题、权重、得分、行动不变",
        "幸福 v3 和团队 v2 解释单独核对，保存旧版历史仍能查看旧行动，不误认新版本",
        "复算 4096 和 3125 种组合，区分全由意愿题贡献和混合证据，两引擎实读并核对旧版"
      ],
      "files": [
        "js/productContent.js",
        "js/productTeamContent.js",
        "js/productStorage.js",
        "js/productView.js",
        "tests/ci/product-content.test.mjs",
        "tests/ci/product-expansion.test.mjs",
        "tests/ci/product-storage.test.mjs",
        "tests/ci/product-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v410/README.md",
        "docs/evidence/v410/before/README.md",
        "docs/evidence/v410/compare.json",
        "docs/evidence/v410/reports/after/README.md",
        "docs/evidence/v410/reports/after/final/meaning-chromium.json",
        "docs/evidence/v410/reports/after/final/meaning-webkit.json"
      ],
      "attempts": 3,
      "blocker": null,
      "unblock_when": null,
      "next": "保留对应版本实测，交付和托管复核见 MQD-205。"
    },
    {
      "id": "MQD-204",
      "stage": "V4.10",
      "title": "旧版幸福和团队工作台文件经明确同意后迁移",
      "user_value": "作者仍可恢复原有工作，避免版本变化时覆盖稿件或混用旧报告。",
      "track": "D",
      "priority": "P1",
      "depends_on": [
        "MQD-196"
      ],
      "status": "VERIFIED",
      "started_from": "88f2ebdb5b4df289e2b5b309d0e9fd17fc76ea18",
      "tested_code": "e5d580d3c296a6d2968cac67678e548d2b79450e",
      "acceptance": [
        "幸福 v1、v2 和团队 v1 来源均须匹配原题面计分，普通导入和候选准入仍严格",
        "完整和未完成稿、取消、改造来源及错误路径可复验，新版本不替换原件，重新导出并核对"
      ],
      "files": [
        "scripts/content-workbench/editor.js",
        "scripts/content-workbench/index.html",
        "tests/ci/workbench-source-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v410/README.md",
        "docs/evidence/v410/before/README.md",
        "docs/evidence/v410/migration/old-ui.jsonl",
        "docs/evidence/v410/migration/upgrade-0.json",
        "docs/evidence/v410/migration/upgrade-1.json",
        "docs/evidence/v410/migration/admission.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "保留对应版本实测，交付和托管复核见 MQD-205。"
    },
    {
      "id": "MQD-205",
      "stage": "V4.10",
      "title": "交付可核对旧结果、偏好解释及作者旧稿的新体验",
      "track": "C",
      "priority": "P1",
      "user_value": "在自己的设备试到已经验证的更新，分清本机五项、工作台和独立原创。",
      "depends_on": [
        "MQD-198",
        "MQD-199",
        "MQD-200",
        "MQD-201",
        "MQD-202",
        "MQD-203",
        "MQD-204"
      ],
      "status": "VERIFIED",
      "started_from": "e5d580d3c296a6d2968cac67678e548d2b79450e",
      "tested_code": "e5d580d3c296a6d2968cac67678e548d2b79450e",
      "acceptance": [
        "干净构建并核对六套清单和工作台模板与动态返回，不混用指南与脚本",
        "核对八种入口、真实请求图像与下载、重读回滚与停止，专门复核更新过的两项",
        "分别记录托管和用户设备待办，验证新目录可恢复"
      ],
      "files": [
        "docs/RC15.md",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        "tests/ci/candidate-guide.test.mjs",
        ".github/workflows/windows-delivery.yml"
      ],
      "evidence": [
        "docs/evidence/v410/profiles.json",
        "docs/evidence/v410/README.md",
        "docs/evidence/v410/owner-guide.json",
        "docs/evidence/v410/hosted.json",
        "docs/evidence/v410/combined/recovery.json",
        "docs/evidence/v410/combined/tour-chromium.jsonl",
        "docs/evidence/v410/combined/keyboard-five.jsonl",
        "docs/evidence/v410/combined/gallery.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "指南 3476b6d、脚本 6d94740。托管 Linux 51896538546 六组及 Windows 51896770642 通过。MQD-116 和正式批准独立保留。"
    },
    {
      "id": "MQD-206",
      "stage": "V4.11",
      "track": "D",
      "priority": "P2",
      "title": "只列出妨碍另存未完成稿的输入，定位到对应字段",
      "user_value": "创作中断时能先保存已有内容，不必为未完成的题目逐项排错。",
      "depends_on": [
        "MQD-196",
        "MQD-204"
      ],
      "status": "VERIFIED",
      "started_from": "3476b6dff7839e6bcff9c27d8c395bb07cdbe579",
      "tested_code": "9ff835177ef57f99558bbe3e866240539b10ba35",
      "acceptance": [
        "模拟跨页签填写超限权重，单项和多项都是可点的方向名，焦点回到错误输入，纠正不引入未填写项",
        "出错时保留原文、草稿版次和下载保护，不下载；修正后实际下载、原始摘要和重导不变",
        "普通完整校验和独立准入仍严格，双引擎窄屏键盘实测"
      ],
      "files": [
        "scripts/content-workbench/contract.js",
        "scripts/content-workbench/editor.js",
        "tests/ci/workbench-progress-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v411/README.md",
        "docs/evidence/v411/before/README.md",
        "docs/evidence/v411/after/README.md",
        "docs/evidence/v411/after/progress-0.jsonl",
        "docs/evidence/v411/after/progress-1.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "四种实际操作均通过。纠正权重后返回另存的键盘距离另查 MQD-209。"
    },
    {
      "id": "MQD-207",
      "stage": "V4.11",
      "track": "D",
      "priority": "P2",
      "title": "未完成稿副本改名后提示正确的恢复后缀",
      "user_value": "同一份进度被浏览器改名后，作者仍能判断如何找回原稿。",
      "depends_on": [
        "MQD-196",
        "MQD-204"
      ],
      "status": "VERIFIED",
      "started_from": "3476b6dff7839e6bcff9c27d8c395bb07cdbe579",
      "tested_code": "9ff835177ef57f99558bbe3e866240539b10ba35",
      "acceptance": [
        "模拟序号和普通改名，只拒绝误用并说清正确后缀；不依文件名自动信任内容",
        "改回原名重导原字节，继续拒绝混合导入、无效校验和、版本冲突及准入绕过"
      ],
      "files": [
        "scripts/content-workbench/contract.js",
        "scripts/content-workbench/editor.js",
        "tests/ci/workbench-progress-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v411/README.md",
        "docs/evidence/v411/before/README.md",
        "docs/evidence/v411/after/README.md",
        "docs/evidence/v411/after/progress-0.jsonl",
        "docs/evidence/v411/after/progress-1.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "四种实际操作均通过。纠正权重后返回另存的键盘距离另查 MQD-209。"
    },
    {
      "id": "MQD-208",
      "stage": "V4.11",
      "track": "A",
      "priority": "P1",
      "title": "明确上一题、浏览器后退和续答的不同后果",
      "user_value": "修改答案时知道用哪个按钮，离开前知道未保存答卷会丢失。",
      "depends_on": [
        "MQD-200",
        "MQD-201"
      ],
      "status": "VERIFIED",
      "started_from": "9ff835177ef57f99558bbe3e866240539b10ba35",
      "tested_code": "b4f36c0b89af037f01c6befa3170f1f97fb0f3d3",
      "acceptance": [
        "五项用键盘完成到离开前，介绍提示浏览器后退和刷新会丢失未保存的选择，选项组能读到上一题入口和后退后果",
        "未勾选时不承诺可恢复；明示成功后续答条件、取消会清除，空记录退出无已保存暗示",
        "不增加历史条目或默认存储，复验后退前进、退出、保留、刷新、窄屏触摸与独立测试边界"
      ],
      "files": [
        "js/productView.js",
        "js/main.js",
        "scripts/content-workbench/project-view.mjs",
        "tests/ci/product-release-browser.mjs",
        "scripts/internal-candidate/relationship-extension.mjs"
      ],
      "evidence": [
        "docs/evidence/v411/README.md",
        "docs/evidence/v411/navigation/README.md",
        "docs/evidence/v411/navigation/after/release.json",
        "docs/evidence/v411/navigation/after/touch.jsonl",
        "docs/evidence/v411/exit/README.md",
        "docs/evidence/v411/receipt/README.md",
        "docs/evidence/v411/receipt/practices/webkit-v32.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "179dba2 的五项路径、触屏和正常退出已通过，b4f36c0 重验拒写、退出与重入。仅限曾成功保留的进度可续答。"
    },
    {
      "id": "MQD-209",
      "stage": "V4.11",
      "track": "D",
      "priority": "P2",
      "title": "从未完成稿错误字段直接回到另存按钮",
      "user_value": "修正后不必倒着穿过 20 个控件，也不因跳转自动触发下载。",
      "depends_on": [
        "MQD-206"
      ],
      "status": "VERIFIED",
      "started_from": "179dba232ab28bda72f3d06ec329593f5ac91762",
      "tested_code": "b4f36c0b89af037f01c6befa3170f1f97fb0f3d3",
      "acceptance": [
        "复验真实键盘和触摸返回成本，修正后一次 Tab 可到返回操作，激活后聚焦另存并滚动至视口",
        "仅从未完成稿出错入口出现，普通填写和校验不增加停靠点，长按回车不能触发意外保存或确认",
        "双引擎核对多错、改正、重新下载和重导，文件数据与离开保护不变"
      ],
      "files": [
        "scripts/content-workbench/editor.js",
        "tests/ci/workbench-progress-browser.mjs",
        "scripts/content-workbench/editor.css"
      ],
      "evidence": [
        "docs/evidence/v411/after/README.md",
        "docs/evidence/v411/paths/README.md",
        "docs/evidence/v411/returns/after/README.md",
        "docs/evidence/v411/returns/final/README.md",
        "docs/evidence/v411/returns/final/progress-0.jsonl",
        "docs/evidence/v411/returns/final/progress-1.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "两引擎复验首次定位、修正、Tab 返回和实际重导，独立确认后才解除离开提示。"
    },
    {
      "id": "MQD-210",
      "stage": "V4.11",
      "track": "A",
      "priority": "P1",
      "title": "横屏放大文字时在决定退出前看清丢失风险",
      "user_value": "保存失败或另一页刚清空草稿时，退出前仍能读到警告全文。",
      "depends_on": [
        "MQD-200"
      ],
      "status": "VERIFIED",
      "started_from": "a07a9377005bd90ec994ebe416c4fc9bc66ec507",
      "tested_code": "9adba734942df395c5a5f1466e255684d4ae63bc",
      "acceptance": [
        "568×320 与 320×568，根字号 200%，退出弹窗默认焦点和 Tab 切换后警告全文与两按钮同时可见",
        "保留正文放大、按钮触控尺寸和键盘焦点，核对拒写、另一页清空、重新核实及旧稿字节",
        "双引擎 five 和 v32，原同点重复点按及跨页保护继续通过"
      ],
      "files": [
        "css/product-candidate.css",
        "tests/ci/product-draft-conflicts-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v411/navigation/README.md",
        "docs/evidence/v411/exit/README.md",
        "docs/evidence/v411/exit/after/README.md",
        "docs/evidence/v411/exit/after/run-0-five.jsonl",
        "docs/evidence/v411/exit/after/run-0-v32.jsonl",
        "docs/evidence/v411/exit/after/run-1-five.jsonl",
        "docs/evidence/v411/exit/after/run-1-v32.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "80 条交错与退出、18 处弹窗尺寸抽检通过。保留同点防护，答题页回执另查 MQD-212。"
    },
    {
      "id": "MQD-211",
      "stage": "V4.11",
      "track": "A",
      "priority": "P1",
      "title": "保留放大答题时滚到最后选项的可见余量",
      "user_value": "用户放大字体后滚动到选项时，按钮边缘和焦点框仍完整可见。",
      "depends_on": [
        "MQD-188"
      ],
      "status": "VERIFIED",
      "started_from": "9adba734942df395c5a5f1466e255684d4ae63bc",
      "tested_code": "529c6546013b24d2ef587a338dd329ba63ea8f58",
      "acceptance": [
        "实测 375×667 及根字号 24、32px 的最后一个选项，位置完整可见，支持键盘与触摸，沿用原判据",
        "复核 320、360、375、390 及横竖切换和独立测试，记录原失败和新托管结果"
      ],
      "files": [
        "css/product-candidate.css",
        "tests/ci/product-short-screen-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v411/README.md",
        "docs/evidence/v411/short/before.jsonl",
        "docs/evidence/v411/short/after.jsonl",
        "docs/evidence/v411/short/full-0.jsonl",
        "docs/evidence/v411/short/full-1.jsonl",
        "docs/evidence/v411/short/night-0.jsonl",
        "docs/evidence/v411/short/night-1.jsonl",
        "docs/evidence/v411/hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "原版裁切已修正，原判据与独立小店均通过。Linux 51899258530 和 51899704814 对应各自源码。"
    },
    {
      "id": "MQD-212",
      "stage": "V4.11",
      "track": "A",
      "priority": "P1",
      "title": "保留框仍有焦点时看清实际保存或拒写结果",
      "user_value": "使用大字键盘答题时能看清本机是否已经保存，保留当前输入焦点。",
      "depends_on": [
        "MQD-200"
      ],
      "status": "VERIFIED",
      "started_from": "529c6546013b24d2ef587a338dd329ba63ea8f58",
      "tested_code": "b4f36c0b89af037f01c6befa3170f1f97fb0f3d3",
      "acceptance": [
        "横屏根字号 200% 勾选、改选写入失败、主动清除。回执与保留框同屏，禁写时保留旧稿原文",
        "焦点已回到选项或退出框时不抢焦点、不跳动，不改变原存储规则，覆盖真实后退续答和多页"
      ],
      "files": [
        "js/main.js",
        "tests/ci/product-draft-conflicts-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v411/exit/README.md",
        "docs/evidence/v411/receipt/README.md",
        "docs/evidence/v411/receipt/proof/chromium-five.jsonl",
        "docs/evidence/v411/receipt/proof/webkit-v32.jsonl",
        "docs/evidence/v411/receipt/0-five.jsonl",
        "docs/evidence/v411/receipt/0-v32.jsonl",
        "docs/evidence/v411/receipt/1-five.jsonl",
        "docs/evidence/v411/receipt/1-v32.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "84 条多页与退出路径、20 个回执位置以及延迟写入通过。焦点移开后不强制滚动。"
    },
    {
      "id": "MQD-213",
      "stage": "V4.11",
      "track": "C",
      "priority": "P2",
      "title": "消除不保留答卷的练习中查看存稿的暗示",
      "user_value": "退出前清楚知道本次作答无法找回，知道答题内如何改选。",
      "depends_on": [
        "MQD-200"
      ],
      "status": "VERIFIED",
      "started_from": "529c6546013b24d2ef587a338dd329ba63ea8f58",
      "tested_code": "b4f36c0b89af037f01c6befa3170f1f97fb0f3d3",
      "acceptance": [
        "关系场景和车站故事不再提示查看进度，题目导航保留原本的作答依据并说明上一题",
        "不改正式题面、计分或存储边界，复核两个引擎答题、退出、重入、分享与报告"
      ],
      "files": [
        "js/main.js",
        "js/productView.js",
        "tests/ci/product-relationship-browser.mjs",
        "tests/ci/product-twilight-story-browser.mjs",
        "js/productRelationshipContent.js",
        "tests/ci/product-relationship.test.mjs"
      ],
      "evidence": [
        "docs/evidence/v411/exit/README.md",
        "docs/evidence/v411/receipt/tests.json",
        "docs/evidence/v411/receipt/practices/private-before.jsonl",
        "docs/evidence/v411/receipt/practices/twilight-before.jsonl",
        "docs/evidence/v411/receipt/practices/chromium-v32.jsonl",
        "docs/evidence/v411/receipt/practices/webkit-v32.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "v32 退出及两项各自独立浏览器测试通过。关系场景提示单独升内容版本，默认五项未加入这两项。"
    },
    {
      "id": "MQD-214",
      "stage": "V4.11",
      "title": "固定可实测的答题中断与未完成稿恢复入口",
      "track": "C",
      "priority": "P1",
      "user_value": "在自己的电脑核对保存失败、退出和另存错误的真实反馈。",
      "depends_on": [
        "MQD-206",
        "MQD-207",
        "MQD-208",
        "MQD-209",
        "MQD-210",
        "MQD-211",
        "MQD-212",
        "MQD-213"
      ],
      "status": "VERIFIED",
      "started_from": "b4f36c0b89af037f01c6befa3170f1f97fb0f3d3",
      "tested_code": "b4f36c0b89af037f01c6befa3170f1f97fb0f3d3",
      "acceptance": [
        "全新检出重建六套，核对工作台实际响应和清单、双引擎检查横屏回执与未完成稿",
        "入口和受测版本一致，PowerShell 固定下载八种范围，复验实屏、下载、端口停止和恢复",
        "分开记载 Windows 与 Linux 托管结论、个人验收及仍待的真实设备"
      ],
      "files": [
        "docs/RC15.md",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "evidence": [
        "docs/evidence/v411/profiles.json",
        "docs/evidence/v411/README.md",
        "docs/evidence/v411/owner-guide.json",
        "docs/evidence/v411/hosted.json",
        "docs/evidence/v411/combined/gates.json",
        "docs/evidence/v411/combined/recovery.json",
        "docs/evidence/v411/combined/offline.json",
        "docs/evidence/v411/screenshots/index.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "固定脚本 345b80a、指南 622ad94、八种复建与停止、双引擎和托管已通过。负责人实际签收继续由 MQD-116 记录。"
    },
    {
      "id": "MQD-215",
      "stage": "V4.12",
      "title": "本机历史在另一页变化时让键盘留在摘要弹窗内",
      "track": "A",
      "priority": "P1",
      "user_value": "已打开的小行动失效后，仍能看清焦点并直接返回历史，不会误触背景入口。",
      "depends_on": [
        "MQD-193",
        "MQD-195"
      ],
      "status": "VERIFIED",
      "started_from": "b4f36c0b89af037f01c6befa3170f1f97fb0f3d3",
      "tested_code": "2b7d26b509d56e7e1fc014e84a5db9d22f96a706",
      "acceptance": [
        "先复现五向并列小行动在另一页撤回时正向 Tab 进入遮罩后的链接。检查删除、替换和读异常",
        "键盘正反向聚焦弹窗内的可见返回，Enter 回到更新后的历史，不能展开已失效的摘要或改写记录",
        "双引擎核对五项及内部目录，保护正常摘要、报告中的相邻控件、确认弹窗和键盘导航"
      ],
      "files": [
        "js/main.js",
        "tests/ci/product-history-practice-browser.mjs",
        "tests/ci/product-summary-conflicts-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v412/README.md",
        "docs/evidence/v412/after/README.md",
        "docs/evidence/v412/denied/chromium-denied.jsonl",
        "docs/evidence/v412/denied/webkit-denied.jsonl",
        "docs/evidence/v412/removal/README.md",
        "docs/evidence/v412/after/hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "两个引擎均通过清空、替换、读异常，六个托管作业通过。连续导航的引擎阻塞仍单列。"
    },
    {
      "id": "MQD-216",
      "stage": "V4.12",
      "title": "大字预览同时看清角色范围与实际下载反馈",
      "track": "A",
      "priority": "P1",
      "user_value": "勾选和撤回角色时先核对本次会分享什么，下载失败能看到重试说明。",
      "depends_on": [
        "MQD-183",
        "MQD-187"
      ],
      "status": "VERIFIED",
      "started_from": "2b7d26b509d56e7e1fc014e84a5db9d22f96a706",
      "tested_code": "259b0fe3f3a1f1400ee89efab09099e967a32f93",
      "acceptance": [
        "320×568、568×320 根字号 200% 下用键盘操作狐狸与九角色并列。可容纳时选择框、角色范围和下载按钮同屏",
        "撤回后名单消失，下载成功和模拟失败时按钮与状态同屏。在别处操作时不得触发迟到的滚动",
        "双引擎比较预览和真实 PNG，保留默认邀请、文件名、下载撤销、普通字号和触屏路径"
      ],
      "files": [
        "js/productShareActions.js",
        "tests/ci/product-role-journey-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v412/README.md",
        "docs/evidence/v412/share/README.md",
        "docs/evidence/v412/share/POINTER.md",
        "docs/evidence/v412/share/initial.json",
        "docs/evidence/v412/share/final-0.jsonl",
        "docs/evidence/v412/share/final-1.jsonl",
        "docs/evidence/v412/share/revised-0.jsonl",
        "docs/evidence/v412/share/revised-1.jsonl",
        "docs/evidence/v412/share/role-0.jsonl",
        "docs/evidence/v412/share/role-1.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "键盘可见性与下载字节、48 次混合输入及 16 次延迟反馈已核验。指针操作不挪动勾选位置。"
    },
    {
      "id": "MQD-217",
      "stage": "V4.12",
      "title": "移除草稿失败时可直接重试，交卷后仍告知未清除",
      "track": "A",
      "priority": "P1",
      "user_value": "撤回保留意愿后不必再写一次答卷就能重试，避免把摘要保存成功误解为旧进度已移除。",
      "depends_on": [
        "MQD-212"
      ],
      "status": "VERIFIED",
      "started_from": "2b7d26b509d56e7e1fc014e84a5db9d22f96a706",
      "tested_code": "b9fb90891156a3ffc63c2596e87648ca9784b0e2",
      "acceptance": [
        "五项实测只拒绝一次移除。原稿字节不变，取消勾选后无新保存，直接重试只移除原来核对的草稿",
        "未重试时交卷或保存摘要仍能看见清除失败与核对路径。另一页替换后不得删除新值",
        "双引擎复查换题、清除与重试、迟到响应和下一次阅读，勾选框仍默认关闭及既有禁存范围"
      ],
      "files": [
        "js/main.js",
        "js/productReportPresentation.js",
        "tests/ci/product-draft-conflicts-browser.mjs",
        "scripts/candidate-build/project-entry.mjs",
        "css/product-candidate.css"
      ],
      "evidence": [
        "docs/evidence/v412/README.md",
        "docs/evidence/v412/clear/README.md",
        "docs/evidence/v412/clear/old-assertions.json",
        "docs/evidence/v412/clear/unit.json",
        "docs/evidence/v412/clear/paired/README.md",
        "docs/evidence/v412/clear/first/release.json",
        "docs/evidence/v412/clear/first/five-webkit.json",
        "docs/evidence/v412/clear/first/repeat-failure.json",
        "docs/evidence/v412/clear/final/full-five.jsonl",
        "docs/evidence/v412/clear/final/full-v32.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "完整 WebKit 五项和十二项各 25 条，连按独立实测及 Linux 51902542192 六组通过。"
    },
    {
      "id": "MQD-218",
      "stage": "V4.13",
      "title": "独立答题和工作台预览明确改选路径，避免误选",
      "track": "D",
      "priority": "P2",
      "user_value": "试写或体验新题时，知道如何改选，不因浏览器返回丢失答卷或由输入法候选键改变选项。",
      "depends_on": [
        "MQD-185",
        "MQD-208"
      ],
      "status": "VERIFIED",
      "started_from": "b9fb90891156a3ffc63c2596e87648ca9784b0e2",
      "tested_code": "e49c9ff6cd392f608345354d53cecbe3d1413767",
      "acceptance": [
        "实测原创新题第 2 题提示、真实上一题和浏览器后退再前进，区分退出预览与返回介绍，不劫持浏览器导航",
        "核对工作台和独立构建的数字、上一题、已消费按键、输入法模拟事件，普通答案或报告不变",
        "两个引擎、触控和键盘，三份独立登记均隔离，五项和十二项制品不变"
      ],
      "files": [
        "scripts/content-workbench/runtime.js",
        "tests/ci/workbench-runtime-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v413/README.md",
        "docs/evidence/v413/chromium-new.jsonl",
        "docs/evidence/v413/webkit-new.jsonl",
        "docs/evidence/v413/clean-0.jsonl",
        "docs/evidence/v413/clean-1.jsonl",
        "docs/evidence/v413/night-0.jsonl",
        "docs/evidence/v413/night-1.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "独立三项、两种工作台尺寸、两个引擎已实测。系统输入法和真实设备另验。"
    },
    {
      "id": "MQD-219",
      "stage": "V4.13",
      "title": "按住 Enter 暂回编辑或退出预览时不自动重入",
      "track": "D",
      "priority": "P2",
      "user_value": "用键盘检查未导出稿，返回编辑后能继续编辑或自己选择恢复时机。",
      "depends_on": [
        "MQD-185"
      ],
      "status": "VERIFIED",
      "started_from": "e49c9ff6cd392f608345354d53cecbe3d1413767",
      "tested_code": "1b5d9dbea3aa0e647ae59b408c7429f134831fd4",
      "acceptance": [
        "两个引擎从鼠标开始预览，暂回编辑和退出后按住 Enter 均应停在原目标，松开再按才重新打开",
        "恢复后旧答卷和当前未导出稿仍正确，编辑框连续换行及普通按钮防连按不受影响",
        "核对工作台导出、重导、版本恢复与独立制品隔离"
      ],
      "files": [
        "scripts/content-workbench/editor.js",
        "tests/ci/workbench-cases-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v413/README.md",
        "docs/evidence/v413/repeat/before/chromium-repeat.jsonl",
        "docs/evidence/v413/repeat/before/webkit-repeat.jsonl",
        "docs/evidence/v413/repeat/after/chromium-repeat.jsonl",
        "docs/evidence/v413/repeat/after/webkit-repeat.jsonl",
        "docs/evidence/v413/repeat/cases-0.jsonl",
        "docs/evidence/v413/repeat/cases-1.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "双引擎修后四次留在编辑器，恢复、重导、连续换行与隔离通过。"
    },
    {
      "id": "MQD-220",
      "stage": "V4.13",
      "title": "固定可实测的撤回、清除重试与工作台预览入口",
      "track": "C",
      "priority": "P1",
      "user_value": "用固定脚本在本机验证分享和预览按键，确认保留状态，识别本次临时文件。",
      "depends_on": [
        "MQD-215",
        "MQD-216",
        "MQD-217",
        "MQD-218",
        "MQD-219"
      ],
      "status": "VERIFIED",
      "started_from": "1b5d9dbea3aa0e647ae59b408c7429f134831fd4",
      "tested_code": "1b5d9dbea3aa0e647ae59b408c7429f134831fd4",
      "acceptance": [
        "全新检出重建六套，核对工作台实际响应和清单、双引擎检查分享、进度回执与预览退出",
        "入口和受测版本一致，PowerShell 固定下载八种范围，复验实屏、下载、端口停止和恢复",
        "分开记载 Windows 与 Linux 托管结论、个人验收及仍待的真实设备"
      ],
      "files": [
        "docs/RC15.md",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "evidence": [
        "docs/evidence/v413/profiles.json",
        "docs/evidence/v413/README.md",
        "docs/evidence/v413/owner-guide.json",
        "docs/evidence/v413/combined/gates.json",
        "docs/evidence/v413/combined/recovery.json",
        "docs/evidence/v413/screenshots/index.json",
        "docs/evidence/v413/combined/restore.json",
        "docs/evidence/v413/hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "八范围真实下载与停止、全新克隆恢复、Windows 51904031465、Linux 51903792792 通过。MQD-116 仍待本人设备。"
    },
    {
      "id": "MQD-221",
      "stage": "V4.14",
      "title": "幸福来源逐个区分愿望主分和回忆辅分",
      "track": "A",
      "priority": "P1",
      "user_value": "读到并列或领先一分时，知道哪部分是愿望，哪部分是经历，哪些分数只是规则关联。",
      "depends_on": [
        "MQD-203"
      ],
      "status": "VERIFIED",
      "started_from": "1c22032d56b2c2749513d3fea62ca0eee2cd155a",
      "tested_code": "9ec39e5d7851e2715e129dda73ad22ed06f5870e",
      "acceptance": [
        "用 332121 和只改第一题的 134121、334121、234121 对照，回忆只贡献辅分时说明主分来源，不能说全部来自意愿",
        "344134 并列各自判断。遍历 4096 份与原版比较，保留题库版本、正式评分、次序、明细、小行动与旧版报告",
        "双引擎实答并复核大字和历史摘要，验证旧草稿、未完成稿迁移，保留原始版本和新导出"
      ],
      "files": [
        "js/productContent.js",
        "js/productStorage.js",
        "js/productView.js",
        "scripts/content-workbench/editor.js",
        "tests/ci/product-content.test.mjs",
        "tests/ci/workbench-source-browser.mjs",
        "tests/ci/product-report-return-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v414/README.md",
        "docs/evidence/v414/review/README.md",
        "docs/evidence/v414/review/matrix.json",
        "docs/evidence/v414/comparison.json",
        "docs/evidence/v414/migration/README.md",
        "docs/evidence/v414/transition/chromium-switch.log",
        "docs/evidence/v414/transition/webkit-switch.log",
        "docs/evidence/v414/initial/README.md",
        "docs/evidence/v414/final/working.json",
        "docs/evidence/v414/final/comparison.json",
        "docs/evidence/v414/final/jump-checked.json",
        "docs/evidence/v414/final/checked.json",
        "docs/evidence/v414/final/chromium-switch.jsonl",
        "docs/evidence/v414/final/webkit-switch.jsonl"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "9ec39e5 的 51905913741 六组通过。旧指南在 Windows 51905912352 仍是 1b5d9db。新入口另验 MQD-223。"
    },
    {
      "id": "MQD-222",
      "stage": "V4.14",
      "title": "本页清除到期进度后允许再次明确选择保留",
      "track": "A",
      "priority": "P1",
      "user_value": "保持标签页打开逾一天，退出前发现进度过期，仍能继续答题并主动保存，不必重做。",
      "depends_on": [
        "MQD-217"
      ],
      "status": "VERIFIED",
      "started_from": "9ec39e5d7851e2715e129dda73ad22ed06f5870e",
      "tested_code": "012b97b07158eb99a56d45ab928537862ee97f46",
      "acceptance": [
        "受控时钟前后核验 24 小时边界，退出时准确告知过期，继续答题保留选择但不自动写回",
        "本页删除的同一份到期原文，重新明确勾选才创建新的 24 小时记录。恢复同一题及全部选择",
        "退出确认期间跨过到期点需再次决定，其他页更改、清除、存取受阻不误删或覆盖。双引擎测试默认和内部目录"
      ],
      "files": [
        "js/productStorage.js",
        "js/main.js",
        "tests/ci/product-storage.test.mjs",
        "tests/ci/product-draft-conflicts-browser.mjs",
        "scripts/internal-candidate/relationship-extension.mjs"
      ],
      "evidence": [
        "docs/evidence/v414/expiry/README.md",
        "docs/evidence/v414/expiry/RESULT.md",
        "docs/evidence/v414/expiry/checks.json",
        "docs/evidence/v414/expiry/comparison.json",
        "docs/evidence/v414/expiry/checksums.json",
        "docs/evidence/v414/expiry/matrix.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "012b97b 干净重建一致。51906876935 六组通过。51906875624 仍用 1b5d9db 复建。过期读取时锁被占用的情况另行验证。"
    },
    {
      "id": "MQD-223",
      "stage": "V4.14",
      "title": "固定区分回忆辅分和到期草稿主动续存的体验",
      "track": "C",
      "priority": "P1",
      "user_value": "体验并列结果各自的来源说明，过期时按提示主动保留进度。",
      "depends_on": [
        "MQD-221",
        "MQD-222"
      ],
      "status": "VERIFIED",
      "started_from": "012b97b07158eb99a56d45ab928537862ee97f46",
      "tested_code": "012b97b07158eb99a56d45ab928537862ee97f46",
      "acceptance": [
        "全新检出重建六套，核对工作台实际响应和清单、双引擎检查并列和过期进度",
        "入口和受测版本一致，PowerShell 固定下载八种范围，复验实屏、下载、端口停止和恢复",
        "分开记载 Windows 与 Linux 托管结论、个人验收及仍待的真实设备"
      ],
      "files": [
        "docs/RC15.md",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "evidence": [
        "docs/evidence/v414/profiles.json",
        "docs/evidence/v414/README.md",
        "docs/evidence/v414/owner-guide.json",
        "docs/evidence/v414/combined/launch-attempts.json",
        "docs/evidence/v414/windows.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "8e9de2c 与 df7f69b 的八个原命令已验证启动和停止，Windows 核对通过。仅作历史回退，后续使用已修复过期竞争的版本。"
    },
    {
      "id": "MQD-224",
      "stage": "V4.15",
      "title": "过期清理也遵守同一份进度的写锁",
      "track": "A",
      "priority": "P0",
      "user_value": "一页仍在改答，另一页检查旧进度时，保护已经保存或正在保存的选择。",
      "depends_on": [
        "MQD-222"
      ],
      "status": "VERIFIED",
      "started_from": "8e9de2c5de0bd049167e8a829b36f52648a2a815",
      "tested_code": "1c2f230256988ffd2a7d0e9462b513d548a69ff1",
      "acceptance": [
        "介绍、开始、续答与退出前复查均不能在另一页持锁时移除原文，释放后新稿能按原选择和期限恢复",
        "区分独占锁占用、原文更改、清理成功或失败。清除后不自动续存，拒绝存储不误报，保留无锁降级边界",
        "双引擎验证两个同源标签页、锁释放、弹窗到期、拒读写和关系练习禁存，保留主动清除、刷新及大字键盘操作"
      ],
      "files": [
        "js/productStorage.js",
        "js/main.js",
        "tests/ci/product-storage.test.mjs",
        "tests/ci/product-draft-conflicts-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v415/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "已通过同题锁竞争和关系练习禁存复验。无 Web Locks 的同步检查仍不具备跨页互斥保证。"
    },
    {
      "id": "MQD-225",
      "stage": "V4.15",
      "title": "说明续答与结果摘要在本机的实际可见范围",
      "track": "A",
      "priority": "P1",
      "user_value": "重新启动后能分辨换地址和记录被清除，使用共享设备时知道要在哪里清理。",
      "depends_on": [
        "MQD-222"
      ],
      "status": "VERIFIED",
      "started_from": "8e9de2c5de0bd049167e8a829b36f52648a2a815",
      "tested_code": "40796d084b28d5c4f8eadba64da98c94173e4ddd",
      "acceptance": [
        "同址、不同端口、换浏览器配置、停服后受控返回旧地址，进度和摘要不跨地址转移",
        "清除一边不影响另一边，区分到期与拒绝读写，提示与实际存储一致",
        "桌面、窄屏、320 宽两倍字号和键盘，关系练习禁存与固定命令复核"
      ],
      "files": [
        "js/productView.js",
        "js/productHistory.js",
        "js/main.js",
        "docs/RC15.md"
      ],
      "evidence": [
        "docs/evidence/v415/README.md",
        "docs/evidence/v415/ports/chromium.json",
        "docs/evidence/v415/ports/webkit.json",
        "docs/evidence/v415/ports/retest.jsonl",
        "docs/evidence/v416/hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "在 c0a22d7 完成两内核双址实测。40796d0 补回保存成功条件，触屏返回独立复测和 Linux 52271121170 六组通过。本人 Windows 单独验收。"
    },
    {
      "id": "MQD-226",
      "stage": "V4.15",
      "title": "固定同题进度保护与本机保存范围提示",
      "track": "C",
      "priority": "P1",
      "user_value": "用固定入口体验同题双页互斥和换端口后的记录说明。",
      "depends_on": [
        "MQD-224",
        "MQD-225"
      ],
      "status": "VERIFIED",
      "started_from": "c0a22d75f6a6a91d9d861d9c751b4f4fc89f019a",
      "tested_code": "40796d084b28d5c4f8eadba64da98c94173e4ddd",
      "acceptance": [
        "干净检出重建六套并与受测文件核对，保留历史入口",
        "核验固定提交、产品版本、指南、脚本摘要与实际加载的资源，区分 Windows 托管与实机",
        "检查受影响入口的下载启动和停止，进度保存与清除、隔离和恢复"
      ],
      "files": [
        "docs/RC15.md",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "evidence": [
        "docs/evidence/v415/README.md",
        "docs/evidence/v415/profiles.json",
        "docs/evidence/v415/owner-guide.json",
        "docs/evidence/v416/README.md",
        "docs/evidence/v416/profiles.json",
        "docs/evidence/v416/owner-guide.json",
        "docs/evidence/v416/windows.json",
        "docs/evidence/v416/hosted.json",
        "docs/evidence/v416/launch/workbench.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "固定产品 40796d0、脚本 09050c5、指南 7c0f694 的 Windows 八项、Linux 六组和本机三项启停均通过。首次 Git 询问的退路另由 MQD-230 跟进。"
    },
    {
      "id": "MQD-227",
      "stage": "V4.16",
      "title": "让动物故事中的尝试能回到这一次加分的选择",
      "track": "A",
      "priority": "P1",
      "user_value": "同一角色同分，选择依据不同时，能读懂这次可以从哪里试起。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "c0a22d75f6a6a91d9d861d9c751b4f4fc89f019a",
      "tested_code": "40796d084b28d5c4f8eadba64da98c94173e4ddd",
      "acceptance": [
        "复看五项、工作台与原创，按场景对照狼、狐狸、熊同分和只改一题，幸福并列与团队五向保持正确",
        "不改变评分和题目，不靠答卷特判，不把辅分写成性格定论，并列分别解释",
        "新版与旧摘要、续答和工作台旧稿兼容，个人选择不写入摘要或图片，改前改后双引擎实测"
      ],
      "files": [
        "js/productContent.js",
        "js/productView.js",
        "js/productStorage.js",
        "scripts/content-workbench/editor.js"
      ],
      "evidence": [
        "docs/evidence/v416/README.md",
        "docs/evidence/v416/all.json",
        "docs/evidence/v416/after.json",
        "docs/evidence/v416/browser/cases.json",
        "docs/evidence/v416/migrations.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "11 例前后对照、67 个情境、旧报告和新制品托管双内核通过。继续 MQD-228，保持历史通用建议与当次行动的区别。"
    },
    {
      "id": "MQD-228",
      "stage": "V4.17",
      "title": "离开动物报告前能带走这次的建议",
      "track": "A",
      "priority": "P1",
      "user_value": "重开历史只有角色通用建议。用户能在报告中主动复制这次可以试的小行动，摘要仍保持最小范围。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "40796d084b28d5c4f8eadba64da98c94173e4ddd",
      "tested_code": "c4137a1cd23f1954def3f59ba7dc61c0da4157a7",
      "acceptance": [
        "提示在保存前和回执中说清区别，重开历史仍有原通用建议，储存和分享不增加本次建议或答卷",
        "仅在主动操作时写入本条建议，不读剪贴板。并列角色能分别使用，不串项，拒绝和不可用时能手动复制",
        "实测键盘、窄屏大字、离开页面后延迟响应与重复操作，核对其余五项路径和独立入口"
      ],
      "files": [
        "js/productReportPresentation.js",
        "js/productView.js",
        "js/main.js",
        "css/product-candidate.css",
        "tests/ci/product-action-copy-browser.mjs",
        "tests/ci/product-relationship-browser.mjs",
        "tests/ci/workbench-runtime-browser.mjs",
        ".github/workflows/quality.yml",
        "tests/ci/product-version-focus-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v417/README.md",
        "docs/evidence/v417/chromium.jsonl",
        "docs/evidence/v417/webkit.jsonl",
        "docs/evidence/v417/tab-order.json",
        "docs/evidence/v418/views.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "已在 c4137a1 的两套制品和两个内核核对复制、历史与焦点。原 dbfa15e 托管失败保留。固定体验另见 MQD-230。"
    },
    {
      "id": "MQD-229",
      "stage": "V4.18",
      "title": "幸福反思分清试新和自主，不把期待当作相处经历",
      "track": "A",
      "priority": "P1",
      "user_value": "同为探索 9 分可以尝试与本次选择相关的事，只表达愿望的人不被预设已有经历。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "162e18d499b3202974aac1a5033c5e8429acbc8d",
      "tested_code": "c4137a1cd23f1954def3f59ba7dc61c0da4157a7",
      "acceptance": [
        "143112 和 214223 同分不同情境与行动，混合依据不漏掉未展开的主分选项，不更改任何权重",
        "检查 134121、344134 和三份既定探索答卷。并列只改变相关方向，愿望与辅分不写成既有经历",
        "旧摘要、普通稿、续答、工作台迁移和独立制品均兼容，复制按需提供且不扩充历史和分享字段"
      ],
      "files": [
        "js/productContent.js",
        "js/productStorage.js",
        "js/productView.js",
        "scripts/content-workbench/editor.js"
      ],
      "evidence": [
        "docs/evidence/v418/README.md",
        "docs/evidence/v418/verify/proven.json",
        "docs/evidence/v418/chromium.jsonl",
        "docs/evidence/v418/initial-migration.json",
        "docs/evidence/v418/webkit.jsonl",
        "docs/evidence/v418/views.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "已核对九份实答、4096 组合以及两内核各 18 份工作台迁移。保留旧报告和通用建议。固定体验另见 MQD-230。"
    },
    {
      "id": "MQD-230",
      "stage": "V4.18",
      "title": "固定可复制建议与新版反思，处理启动时的登录询问",
      "track": "C",
      "priority": "P1",
      "user_value": "负责人从原版命令就能核对新版报告，下载失败时能看到原因，不必把账号信息填入体验命令。",
      "depends_on": [
        "MQD-228",
        "MQD-229"
      ],
      "status": "VERIFIED",
      "started_from": "dbfa15ef2e002f3ef921f4eceb3f9394fbe19892",
      "tested_code": "8a2cad5689c2f5808a902b6376192c42a611cbf3",
      "acceptance": [
        "干净目录复建六份制品，比对实际受测五项与十二项和工作台入口，独立练习保留原固定来源",
        "覆盖 Git 交互阻断，失败立即停止且不修改原终端配置，不绕过固定提交和摘要校验",
        "核对八项托管 Windows 与本机原命令启停，核实真实加载资源与先前回退路径，不代签本人验收"
      ],
      "files": [
        "docs/RC15.md",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "evidence": [
        "docs/evidence/v416/README.md",
        "docs/evidence/v418/README.md",
        "docs/evidence/v418/profiles.json",
        "docs/evidence/v418/owner-guide.json",
        "docs/evidence/v418/hosted.json",
        "docs/evidence/v418/views.json",
        "docs/evidence/v418/rollback/README.md",
        "docs/evidence/v418/windows.json",
        "docs/evidence/v418/launch/five-chromium.jsonl",
        "docs/evidence/v418/launch/five-webkit.jsonl",
        "docs/evidence/v418/launch/v32-chromium.jsonl",
        "docs/evidence/v418/launch/workbench.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "8a2cad5 原命令五项、十二项和工作台实际启停，Windows 八入口和独立回退通过。本人设备继续 MQD-116。"
    },
    {
      "id": "MQD-231",
      "stage": "V4.19",
      "title": "让人从自己选过的对话中挑一句开场",
      "track": "A",
      "priority": "P1",
      "user_value": "同为先讲重点 8 分，婉拒礼物和讨论分工需要不同的第一句。读者可以从自己的主分选项换一个场合试说。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "8a2cad5689c2f5808a902b6376192c42a611cbf3",
      "tested_code": "dab4d2a6720e1fb3463c4cd9485636cd0c28943b",
      "acceptance": [
        "121141 与 444314 四向分相同，开场和适用提示分别回到本次情境。4096 份理论答卷的四种方式都只提供本方向主分情境，不更改权重或顺序",
        "并列可各自选择。键盘和窄屏大字可用，复制只写当前一句，切换后没有旧回执，分享、摘要与草稿不加入练习内容",
        "旧 v2、v3 历史与工作台完整稿、进度稿可继续使用。核对默认和扩展目录、独立审查与双内核对照"
      ],
      "files": [
        "js/productContent.js",
        "js/productView.js",
        "js/productReportPresentation.js",
        "js/productStorage.js",
        "css/product-candidate.css",
        "scripts/content-workbench/editor.js",
        "scripts/content-workbench/index.html",
        "tests/ci/product-action-copy-browser.mjs",
        "tests/ci/product-browser.mjs",
        "tests/ci/product-content.test.mjs",
        "tests/ci/product-storage.test.mjs",
        "tests/ci/workbench-cases-browser.mjs",
        "tests/ci/workbench-source-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v419/README.md",
        "docs/evidence/v419/check/after.json",
        "docs/evidence/v419/size-ch.jsonl",
        "docs/evidence/v419/size-wk.jsonl",
        "docs/evidence/v419/migration-compare.jsonl",
        "docs/evidence/v421/views.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "独立题位和 20 份迁移通过。原托管一组取消，969d6a4 六组通过，含四组沟通浏览器与两内核迁移。"
    },
    {
      "id": "MQD-232",
      "stage": "V4.19",
      "title": "让 Windows 体验与本次沟通报告、工作台迁移来源一致",
      "track": "C",
      "priority": "P1",
      "user_value": "默认固定指南仍是旧的沟通解释。让体验者能用相同答卷练习自己的开场，同时保留上一版的启动与回退依据。",
      "depends_on": [
        "MQD-231",
        "MQD-233"
      ],
      "status": "VERIFIED",
      "started_from": "dab4d2a6720e1fb3463c4cd9485636cd0c28943b",
      "tested_code": "c898c36ef9230367ee1cefc0523dcfdb1e9a2895",
      "acceptance": [
        "干净检出重建六套，核对每套范围、脚本固定提交及摘要、实际清单和工作台入口，保留同屏练习独立版本",
        "从固定命令下载并实际作答，验证换场景、复制、分享隔离、旧摘要与工作台，停止后核对端口",
        "核对托管 Windows 八入口与完整回归，隔离验证退回路径，MQD-116 保留本人签收"
      ],
      "files": [
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "docs/RC15.md",
        ".github/workflows/windows-delivery.yml",
        "tests/ci/rebuild-candidate.ps1"
      ],
      "evidence": [
        "docs/evidence/v419/README.md",
        "docs/evidence/v420/README.md",
        "docs/evidence/v420/profiles.json",
        "docs/evidence/v420/owner-guide.json",
        "docs/evidence/v420/rollback/README.md",
        "docs/evidence/v420/windows.json",
        "docs/evidence/v420/launch/five-chromium.jsonl",
        "docs/evidence/v420/launch/five-webkit.jsonl",
        "docs/evidence/v420/launch/workbench.jsonl",
        "docs/evidence/v420/launch/v32-chromium.jsonl",
        "docs/evidence/v421/hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "87d6267 产品及 a935c98 脚本已核对。原命令三次启停、Windows 八入口、同源回退通过，后继集成通过。"
    },
    {
      "id": "MQD-233",
      "stage": "V4.20",
      "title": "保存锁短时占用后允许主动重试，清除或写入失败后说明旧进度",
      "track": "A",
      "priority": "P1",
      "user_value": "刚刚修改的答案在锁释放后仍无法保存，完成报告时也看不出旧选择可能留在本机。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "dab4d2a6720e1fb3463c4cd9485636cd0c28943b",
      "tested_code": "87d62677b95e475bc6fb04e737142ce6224d5ca0",
      "acceptance": [
        "双页持锁不改动时，写入和清除均不触碰存储，释放后仅由用户主动重试，刷新能恢复正确选择或确认已清除",
        "若真实字节改变或被清除，重试不可覆盖或复活，保留禁存、到期、无锁与读写失败防护",
        "保存被拒、旧稿仍在时报告明确提示，重开分享、保存摘要或返回报告不丢提示。检查两内核、窄屏键盘、默认与扩展制品"
      ],
      "files": [
        "js/productStorage.js",
        "js/main.js",
        "tests/ci/product-storage.test.mjs",
        "tests/ci/product-draft-conflicts-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v420/README.md",
        "docs/evidence/v420/before-chromium.jsonl",
        "docs/evidence/v420/before-webkit.jsonl",
        "docs/evidence/v420/final-ch.jsonl",
        "docs/evidence/v420/final-wk.jsonl",
        "docs/evidence/v420/check/compare.json",
        "docs/evidence/v420/removed-after.jsonl",
        "docs/evidence/v420/local-v32.json",
        "docs/evidence/v420/replacement/README.md",
        "docs/evidence/v420/replacement/recheck.jsonl",
        "docs/evidence/v421/hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "保留原运行等待失败。969d6a4 补等写完的条件后五项、十二项两内核各 39 条通过。"
    },
    {
      "id": "MQD-234",
      "stage": "V4.21",
      "title": "分享和探索预览按 Escape 回到刚读的报告",
      "track": "A",
      "priority": "P1",
      "user_value": "键盘用户从未保存的报告查看邀请图或下一项介绍，关闭预览后还能读完整依据、继续练习刚选的场景。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "c898c36ef9230367ee1cefc0523dcfdb1e9a2895",
      "tested_code": "969d6a4546333b36c8ff0418ddbc333de73d0b7c",
      "acceptance": [
        "两种预览首次 Escape 与各自的返回按钮效果一致，保留报告、主动展开和收起、练习选择及可见焦点，复开分享默认仍为邀请",
        "长按不连续退出，松开后再按可离开普通报告。退出确认和原生前进后退、刷新不改，不新增存储记录",
        "默认和扩展制品覆盖键盘与两内核，检查窄屏、评分详情、重新进入与隐私"
      ],
      "files": [
        "js/main.js",
        "tests/ci/product-report-return-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v421/README.md",
        "docs/evidence/v421/before.jsonl",
        "docs/evidence/v421/after.jsonl",
        "docs/evidence/v421/after-wk.jsonl",
        "docs/evidence/v421/fox-chromium.jsonl",
        "docs/evidence/v421/fox-webkit.jsonl",
        "docs/evidence/v421/navigation.json",
        "docs/evidence/v421/views.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "同场景返回对照及托管六组通过。四组各九条，覆盖两种预览、焦点、分享选择和退出。"
    },
    {
      "id": "MQD-235",
      "stage": "V4.22",
      "title": "按当时选的场合与先后次序安排一次休息",
      "track": "A",
      "priority": "P2",
      "user_value": "散场想找熟人、空闲才想独处时，固定建议却叫人散场独坐。让读者从自己选过的场景挑一个今天能试的小安排。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "969d6a4546333b36c8ff0418ddbc333de73d0b7c",
      "tested_code": "94beb912e93019ef1240dc2133ab684ceb45d01c",
      "acceptance": [
        "逐项独立核对 16384 份理论答卷，计分、近分和并列不变。每一条可试安排都有真实的加分选项，单项和两段按题意，最后一题不预设先后",
        "实答 2324314 对 1123132、4141123 对 2114243 和改一题的 4141143，后面题目也可选，切换后复制、预览、返回、重开与存储范围正确",
        "保留 v1 历史和原题进度，工作台兼容旧稿。验证两内核、窄屏大字、键盘和五项及扩展构建"
      ],
      "files": [
        "js/productSocialContent.js",
        "js/productContent.js",
        "js/productStorage.js",
        "js/productView.js",
        "js/productReportPresentation.js",
        "scripts/content-workbench/editor.js",
        "tests/ci/product-expansion.test.mjs",
        "css/product-candidate.css",
        "tests/ci/product-action-copy-browser.mjs",
        "tests/ci/product-storage.test.mjs",
        "tests/ci/workbench-source-browser.mjs",
        "scripts/content-workbench/index.html",
        "tests/ci/fixtures/workbench-87d6267/ei-person-v1.json"
      ],
      "evidence": [
        "docs/evidence/v422/README.md",
        "docs/evidence/v422/before.jsonl",
        "docs/evidence/v422/after.jsonl",
        "docs/evidence/v422/audit.json",
        "docs/evidence/v422/workbench.jsonl",
        "docs/evidence/v422/five-chromium.jsonl",
        "docs/evidence/v422/v32-webkit.jsonl",
        "docs/evidence/v422/rollback/README.md",
        "docs/evidence/v423/audit.json",
        "docs/evidence/v423/views.json",
        "docs/evidence/v423/rollback/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "94beb91 旧版断言失败保留。6bdeba8 复测社交历史、切换、窄屏、两内核各 22 条迁移通过，同源回退通过。"
    },
    {
      "id": "MQD-236",
      "stage": "V4.23",
      "title": "固定预览返回、社交恢复和取消保存回执，验证内部体验",
      "track": "A",
      "priority": "P1",
      "user_value": "使用固定命令体验最新报告、切换和草稿保护，保留 V4.20 及更早版本的重建依据。",
      "depends_on": [
        "MQD-234",
        "MQD-235",
        "MQD-237",
        "MQD-238"
      ],
      "status": "VERIFIED",
      "started_from": "fd8bae75efe075b3906013b09dcdfd728466b861",
      "tested_code": "1a08dd843961d9b082639ab31372c4ac59e36b74",
      "acceptance": [
        "干净检出固定产品，六份制品范围、字节、脚本及指南摘要一致，工作台与同屏练习隔离",
        "按实际指南启动五项、十二项与工作台，实答切换、关闭预览、摘要及进度，核对实际资源及停止",
        "托管 Windows 八入口与 Linux 产品回归分开验证，干净恢复、同源回退，不代替本人验收"
      ],
      "files": [
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "docs/RC15.md",
        ".github/workflows/windows-delivery.yml",
        "tests/ci/rebuild-candidate.ps1"
      ],
      "evidence": [
        "docs/evidence/v421/README.md",
        "docs/evidence/v422/README.md",
        "docs/evidence/v423/README.md",
        "docs/evidence/v423/profiles.json",
        "docs/evidence/v423/owner-guide.json",
        "docs/evidence/v423/hosted.json",
        "docs/evidence/v423/rollback/README.md",
        "docs/evidence/v423/windows.json",
        "docs/evidence/v423/launch/five-chromium.jsonl",
        "docs/evidence/v423/launch/five-webkit.jsonl",
        "docs/evidence/v423/launch/v32-chromium.jsonl",
        "docs/evidence/v423/launch/workbench.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "产品 6bdeba8 六组通过，脚本 151a670，指南 1a08dd8 的 Windows 八入口和 Linux pwsh 三次启动、实答及停止均通过。本人验收与正式批准独立保留。"
    },
    {
      "id": "MQD-237",
      "stage": "V4.23",
      "title": "改答案后立即取消保存，按真实清除结果更新回执",
      "track": "A",
      "priority": "P1",
      "user_value": "不让刚取消保存的人困在等待中。即使上一笔写入仍未完成，也能知道本机是否还留有选择并可主动重试。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "94beb912e93019ef1240dc2133ab684ceb45d01c",
      "tested_code": "4a626e0e86bba382cf8c31b1a5de4270e25acbda",
      "acceptance": [
        "先保存再改选，上一写入未结束时取消，成功后显示已清除，失败或占用时提示并可重试，不残留忙状态",
        "两页核对字节、确认弹窗和刷新续答，确保其他页的新进度不被删除，保留只按最新意愿操作",
        "五项模拟与两内核实测，覆盖已结束对照、锁内及等待中、清除被拒和交卷。保持原锁与清除比较"
      ],
      "files": [
        "js/main.js",
        "tests/ci/product-draft-conflicts-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v423/README.md",
        "docs/evidence/v423/after-ch.jsonl",
        "docs/evidence/v423/after-wk.jsonl",
        "docs/evidence/v423/after-node.jsonl",
        "docs/evidence/v423/v32-ch.jsonl",
        "docs/evidence/v423/five-wk.jsonl",
        "docs/evidence/v423/hosted.json",
        "docs/evidence/v423/intent/receipt-wk.jsonl",
        "docs/evidence/v423/intent/receipt-ch.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "4a626e0 改前后浏览器复验通过。后续 6bdeba8 四组各 44 条通过，复查清除提示和刷新。"
    },
    {
      "id": "MQD-238",
      "stage": "V4.23",
      "title": "同一把锁中前一次操作被拒后，仍执行最后一次明确选择",
      "track": "A",
      "priority": "P1",
      "user_value": "改选时一次写入失败，再取消仍应尝试清除。删除被拒后重新勾选仍应能保存。保护另一页的新值。",
      "depends_on": [
        "MQD-237"
      ],
      "status": "VERIFIED",
      "started_from": "4a626e0e86bba382cf8c31b1a5de4270e25acbda",
      "tested_code": "6bdeba853ee191466446bebefb50a1ee7cf387ff",
      "acceptance": [
        "在真实浏览器中控制锁释放时点，复现单次写入拒绝后再清除和单次清除拒绝后再保存",
        "最后要求清除则刷新无草稿，重新勾选则续答最后选择。新请求才允许再次提交，真实冲突或失锁绝不覆盖",
        "补无锁、删除或改写、原值恢复对照，核对五项模拟、两内核与静态制品"
      ],
      "files": [
        "js/productStorage.js",
        "tests/ci/product-storage.test.mjs"
      ],
      "evidence": [
        "docs/evidence/v423/intent/README.md",
        "docs/evidence/v423/intent/chromium.jsonl",
        "docs/evidence/v423/intent/webkit.jsonl",
        "docs/evidence/v423/intent/after.json",
        "docs/evidence/v423/intent/edges.json",
        "docs/evidence/v423/hosted.json",
        "docs/evidence/v423/intent/after-native.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "6bdeba8 再次写入、清除、冲突、无锁单测与两内核、四组托管均过。没有锁时仍无法保证跨页原子性。"
    },
    {
      "id": "MQD-239",
      "stage": "V4.24",
      "title": "把团队行动写成能拿去用的协作记录，逐条对应本次选择",
      "track": "D",
      "priority": "P2",
      "user_value": "核实工具人数的人能得到核对人数的办法，查过原书的能带走页码记录。前两项一样时也能挑到自己的第三个场景。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "6bdeba853ee191466446bebefb50a1ee7cf387ff",
      "tested_code": "cac48f4a98dd0b909da23ba30a9fb4439dd2875e",
      "acceptance": [
        "实答 11335 和 15421、31224 和 31215，按选中的工具、库存、通知与页码提供不同的可复制行动，不根据单题推断能力",
        "独立 25 个位置与 3125 个理论输入核对计分、并列、接近、来源与完整明细。11111 五向并列和 14253 单向满分均有具体行动",
        "双内核验证切换、返回、复制、分享、历史 v1/v2 兼容、窄屏大字、旧工作台导入与候选隔离。题库与计分不改"
      ],
      "files": [
        "js/productTeamContent.js",
        "js/productContent.js",
        "js/productView.js",
        "js/productReportPresentation.js",
        "js/productStorage.js",
        "scripts/content-workbench/editor.js",
        "tests/ci/product-action-copy-browser.mjs",
        "tests/ci/product-browser.mjs",
        "tests/ci/product-expansion.test.mjs",
        "tests/ci/product-storage.test.mjs",
        "tests/ci/workbench-source-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v424/README.md",
        "docs/evidence/v424/before.jsonl",
        "docs/evidence/v424/before.json",
        "docs/evidence/v424/audit.json",
        "docs/evidence/v424/interaction/README.md",
        "docs/evidence/v424/five-chromium.jsonl",
        "docs/evidence/v424/v32-webkit.jsonl",
        "docs/evidence/v424/after.jsonl",
        "docs/evidence/v424/migration/README.md",
        "docs/evidence/v424/hosted.json",
        "docs/evidence/v424/views.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "cac48f4 的六组检查 52293541870 通过。五项、十二项双内核均过，工作台实际各 24 份升级。连点保护另见 MQD-241。"
    },
    {
      "id": "MQD-240",
      "stage": "V4.25",
      "title": "主动查找当前地址能续答的测试，保留介绍页确认",
      "track": "D",
      "priority": "P2",
      "user_value": "保存几项后忘了测试名字，能一次找回可继续的项目。在共用电脑上默认不暴露哪些测试做过。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "cac48f4a98dd0b909da23ba30a9fb4439dd2875e",
      "tested_code": "5ac61022a22fe007146bbb35eb44dcc68894c257",
      "acceptance": [
        "同址实答保存社交 1 题、团队 2 题。初始不读取或提示草稿，主动展开只显示能续答的测试名称，进入介绍确认后恢复第 2 和 3 题",
        "仅查常规五项。拒读、损坏、过期、部分有效和空列表不误报、不清理、不续期。摘要与草稿分开，换页、离开、过期、另一页变更和激活前改写可撤回",
        "两内核检查键盘、窄屏大字、焦点返回、两页、刷新、清除和目录隔离。不得改变计分或新增保存内容"
      ],
      "files": [
        "js/productHistory.js",
        "js/productStorage.js",
        "js/productView.js",
        "js/main.js",
        "scripts/candidate-build/project-entry.mjs",
        "css/product-candidate.css",
        "tests/ci/product-storage.test.mjs",
        "tests/ci/product-history-remove-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v425/before/README.md",
        "docs/evidence/v425/lookup/README.md",
        "docs/evidence/v425/five-chromium.jsonl",
        "docs/evidence/v425/v32-webkit.jsonl",
        "docs/evidence/v425/final-five-chromium.jsonl",
        "docs/evidence/v425/final-v32-webkit.jsonl",
        "docs/evidence/v425/hosted.json",
        "docs/evidence/v425/views.json",
        "docs/evidence/v425/lookup.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "受测 5ac6102，52297174719 六组通过。查找和进度连击已核对。摘要删除确认另见 MQD-244，待修复后统一固定。"
    },
    {
      "id": "MQD-241",
      "stage": "V4.25",
      "title": "拦住从目录、进度列表和其他报告连点进入介绍页的误清操作",
      "track": "A",
      "priority": "P1",
      "user_value": "只想打开介绍时，重复点击同一点不应清掉已保存的答卷。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "cac48f4a98dd0b909da23ba30a9fb4439dd2875e",
      "tested_code": "5ac61022a22fe007146bbb35eb44dcc68894c257",
      "acceptance": [
        "保留 375 × 812 原目录同点双击与连触误清证据。原卡和查找入口均保护，确认第二次实际命中清除控件",
        "覆盖真实双击、原始触点、键盘、异点、正常清除、另一页更新和旧介绍重绘。保持显式继续和清除路径",
        "验证两引擎、普通和扩展目录，以及共享模态框的键盘、答题连点和工作台隔离",
        "团队 14253 从继续探索打开另一项时，第二击不能清除旧进度或直接开始，仍能返回刚才的团队报告。",
        "拦下误触后焦点不留在清除按钮。按 Enter 不得触发该清除，后续明确选择仍有效。"
      ],
      "files": [
        "js/productView.js",
        "js/quizModal.js",
        "tests/ci/quiz-attempt-lifecycle.test.mjs"
      ],
      "evidence": [
        "docs/evidence/v425/README.md",
        "docs/evidence/v425/double-before/README.md",
        "docs/evidence/v425/double-first/README.md",
        "docs/evidence/v425/double-paired/README.md",
        "docs/evidence/v425/double-final/README.md",
        "docs/evidence/v425/recommend/README.md",
        "docs/evidence/v425/hosted.json",
        "docs/evidence/v425/views.json",
        "docs/evidence/v425/lookup.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "受测 5ac6102，52297174719 六组通过。查找和进度连击已核对。摘要删除确认另见 MQD-244，待修复后统一固定。"
    },
    {
      "id": "MQD-242",
      "stage": "V4.25",
      "title": "把团队报告、查找和误清修复固定到同一套可回退的体验",
      "track": "C",
      "priority": "P1",
      "user_value": "按已核验的命令打开修复后的候选，换版本能核对旧资料是否保留。",
      "depends_on": [
        "MQD-239",
        "MQD-240",
        "MQD-241",
        "MQD-243",
        "MQD-244"
      ],
      "status": "VERIFIED",
      "started_from": "5ac61022a22fe007146bbb35eb44dcc68894c257",
      "tested_code": "0fcd48d78d82debf7073eaaa824b8e966c83016c",
      "acceptance": [
        "从干净提交重建并校验六套清单，五项和十二项与实测目录全部一致，工作台来源和同屏练习隔离，历史及进度同源回退可重进",
        "保留上一版精确脚本与指南，当前远端脚本及其摘要、受测产品和浏览器资源一致，实启、实答、下载、停止并检查清理",
        "八个托管 Windows 入口逐一比对。保留本人、真机和正式批准的独立状态"
      ],
      "files": [
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml",
        "docs/RC15.md"
      ],
      "evidence": [
        "docs/evidence/v424/README.md",
        "docs/evidence/v425/README.md",
        "docs/evidence/v425/rollback/README.md",
        "docs/evidence/v427/rollback/README.md",
        "docs/evidence/v427/README.md",
        "docs/evidence/v427/profiles.json",
        "docs/evidence/v427/owner-guide.json",
        "docs/evidence/v427/windows.json",
        "docs/evidence/v427/launch/five-webkit.jsonl",
        "docs/evidence/v427/launch/five-history-confirm.jsonl",
        "docs/evidence/v427/launch/v32-chromium.jsonl",
        "docs/evidence/v427/launch/workbench-v5.jsonl"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "0fcd48d / cee9cf2 / 79c912f。托管 Windows 八入口和 Linux 原命令的五项、十二项及工作台实启、答题和停止通过。新发现的工作台误核对另查 MQD-248，交付结论不代替本人验收。"
    },
    {
      "id": "MQD-243",
      "stage": "V4.26",
      "title": "沟通报告的开头只概括本次真正选择的说法",
      "track": "D",
      "priority": "P2",
      "user_value": "私下澄清数据的人不被写成先询问支持，用例子解释分歧的人不被写成先说感受。保留每次具体练习和原分数。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "5ac61022a22fe007146bbb35eb44dcc68894c257",
      "tested_code": "6aff0ba8b1738bc0ff7945dda67d9bee96fdfb80",
      "acceptance": [
        "134333 与 412111 各方向分数相同，开头能区分私聊和询问。144332 与 111121 同分，分清举例和感受。另核 333333、444314、121141 及并列",
        "按 24 个选项独立复核 4096 份理论输入，区分主辅分和最高、接近，不根据辅分虚构对话内容，题版和分数不改",
        "核对历史与新报告版本、通用建议不记录具体回答、旧工作台完整稿及修复稿、窄屏大字、双内核和独立制品隔离"
      ],
      "files": [
        "js/productContent.js",
        "js/productStorage.js",
        "js/productView.js",
        "scripts/content-workbench/editor.js"
      ],
      "evidence": [
        "docs/evidence/v419/README.md",
        "docs/evidence/v426/README.md",
        "docs/evidence/v426/before.jsonl",
        "docs/evidence/v426/after.jsonl",
        "docs/evidence/v426/audit/README.md",
        "docs/evidence/v426/migration/README.md",
        "docs/evidence/v426/chromium/result.jsonl",
        "docs/evidence/v426/webkit/result.jsonl",
        "docs/evidence/v426/views.json",
        "docs/evidence/v426/hosted.json",
        "docs/evidence/v426/lookup.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "6aff0ba 的 52300303200 六组通过。两内核各 26 份迁移通过，包含沟通 v2、v3、v4 原稿与待修复稿。受测清单与两份独立枚举相符。固定体验独立见 MQD-242。"
    },
    {
      "id": "MQD-244",
      "stage": "V4.27",
      "title": "历史滚动后不能把连点移除当成确认清空",
      "track": "A",
      "priority": "P1",
      "user_value": "在屏幕底端打开删除确认时，重复点按仍有机会取消，保住已存摘要。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "6aff0ba8b1738bc0ff7945dda67d9bee96fdfb80",
      "tested_code": "0fcd48d78d82debf7073eaaa824b8e966c83016c",
      "acceptance": [
        "重放 375 × 812 的真实鼠标与触屏输入，覆盖默认字号清空和双倍字号单条。确认第二击确实打到确认控件，摘要字节和进度都不变",
        "被拦后 Enter 安全，取消、显式键盘与另行点击确认仍能操作。跨页更新不能删除替换的记录",
        "两内核、两个目录、原答题连击和工作台隔离通过，检查固定启动及回退前不以旧制品代验",
        "三次真实触摸，每相邻两击在窗口内且首尾超过 500 毫秒时，移除与清空都能取消，目录和进度查找均不误清。保持原点，不跟随手指漂移。"
      ],
      "files": [
        "js/productHistory.js",
        "js/quizModal.js",
        "tests/ci/product-history-remove-browser.mjs",
        "tests/ci/quiz-attempt-lifecycle.test.mjs"
      ],
      "evidence": [
        "docs/evidence/v427/README.md",
        "docs/evidence/v427/before.jsonl",
        "docs/evidence/v427/first/triple.jsonl",
        "docs/evidence/v427/final/triple.jsonl",
        "docs/evidence/v427/final/intro/events.jsonl",
        "docs/evidence/v427/final/five-single.jsonl",
        "docs/evidence/v427/final/v32-single.jsonl",
        "docs/evidence/v427/assert.mjs",
        "docs/evidence/v427/hosted.json",
        "docs/evidence/v427/lookup.json",
        "docs/evidence/v427/views.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "0fcd48d 六组通过，双目录双内核每组 44 个进度场景、连续点按确认和查找均通过。固定脚本与实启另见 MQD-242。 https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52302289886"
    },
    {
      "id": "MQD-245",
      "stage": "V4.28",
      "title": "下载时等待本次预览，不另画一张不同的角色卡",
      "track": "A",
      "priority": "P2",
      "user_value": "即使图片加载慢或回落到图符，实际保存的图片仍和预览一致。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "0fcd48d78d82debf7073eaaa824b8e966c83016c",
      "tested_code": "d2dd1112e1fc8a125feea75bcfc9c81f9ac9d0b3",
      "acceptance": [
        "狐狸首个插画解码结果延迟并失败时，点击下载不提前导出。生成后只用一次解码，实际 PNG 与预览字节及角色卡文件名相符",
        "验证并列、默认邀请、撤回与关窗、返回重开。旧下载不生效，邀请卡无结果。整张预览失败后能重新生成一致的预览和文件",
        "五项及内部目录、两内核，历史和草稿不变，独立制品与其他分享路径保留"
      ],
      "files": [
        "js/productView.js",
        "js/productShareActions.js",
        "tests/ci/product-role-journey-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v428/README.md",
        "docs/evidence/v428/before/events.jsonl",
        "docs/evidence/v428/assert.mjs",
        "docs/evidence/v428/five/journey.jsonl",
        "docs/evidence/v428/v32/journey.jsonl",
        "docs/evidence/v428/five/edges/events.jsonl",
        "docs/evidence/v428/v32/edges/events.jsonl",
        "docs/evidence/v428/preview.json",
        "docs/evidence/v428/views.json",
        "docs/evidence/v428/hosted.json",
        "docs/evidence/v428/lookup.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "d2dd111 单独重跑独立制品成功，托管六项通过，五项两内核下载与预览对应。内部另有本地实跑。 https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52304794179"
    },
    {
      "id": "MQD-246",
      "stage": "V4.29",
      "title": "改选时撤下上一份草稿的保存成功提示",
      "track": "A",
      "priority": "P1",
      "user_value": "刷新前能分辨当前答案是否写入，避免误信旧提示而丢失改选。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "d2dd1112e1fc8a125feea75bcfc9c81f9ac9d0b3",
      "tested_code": "79ff2b11a16a5fe55a767e3e9bbbb50fb433fefb",
      "acceptance": [
        "已保存后改选，新锁尚未获得时只有等待提示。已选内容、忙状态和实际旧字节保持一致，清除意愿变更时不被覆盖",
        "真实写入成功后恢复新选项，另一页持锁或写入前刷新恢复原选项。锁忙时明确没有保存本次选择",
        "不改变草稿格式、授权、期限或题库。两个目录和内核复查，覆盖进行中取消、重勾选、退出及历史保护"
      ],
      "files": [
        "js/main.js",
        "tests/ci/product-draft-conflicts-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v429/README.md",
        "docs/evidence/v429/before/events.jsonl",
        "docs/evidence/v429/assert.mjs",
        "docs/evidence/v429/five/events.jsonl",
        "docs/evidence/v429/v32/events.jsonl",
        "docs/evidence/v429/hosted.json",
        "docs/evidence/v429/lookup.json",
        "docs/evidence/v429/views.json",
        "docs/evidence/v429/preview.json",
        "docs/evidence/v429/rollback/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "79ff2b1 六组托管通过。账号隔离首次检出被取消后单独重跑通过。同址回退及桌面 WebKit 三组对照通过。 https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52308323832"
    },
    {
      "id": "MQD-247",
      "stage": "V4.29",
      "title": "锁释放后另一页改写或清空，迟到的成功回执不能生效",
      "track": "A",
      "priority": "P2",
      "user_value": "第二页有新选择或已经取消保存时，第一页不会显示过期的成功回执。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "d2dd1112e1fc8a125feea75bcfc9c81f9ac9d0b3",
      "tested_code": "79ff2b11a16a5fe55a767e3e9bbbb50fb433fefb",
      "acceptance": [
        "延迟交还已经释放的锁结果，另一页实际改写或清除，旧页收到可信事件后不显示保存成功、取消保留勾选，本页作答保留",
        "先收到回执再变动的对照仍撤下提示。刷新实际恢复另一页的值或无草稿，旧页不覆盖另一页",
        "清除后的迟到回执及读取受拒不误报成功。保留无锁、锁忙、同批取消、退出和过期保护。"
      ],
      "files": [
        "js/productStorage.js",
        "tests/ci/product-storage.test.mjs"
      ],
      "evidence": [
        "docs/evidence/v429/late/README.md",
        "docs/evidence/v429/late/before/events.jsonl",
        "docs/evidence/v429/assert.mjs",
        "docs/evidence/v429/late/five/events.jsonl",
        "docs/evidence/v429/late/v32/events.jsonl",
        "docs/evidence/v429/late/wide/events.jsonl",
        "docs/evidence/v429/hosted.json",
        "docs/evidence/v429/lookup.json",
        "docs/evidence/v429/views.json",
        "docs/evidence/v429/preview.json",
        "docs/evidence/v429/rollback/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "79ff2b1 六组托管通过。账号隔离首次检出被取消后单独重跑通过。同址回退及桌面 WebKit 三组对照通过。 https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52308323832"
    },
    {
      "id": "MQD-248",
      "stage": "V4.30",
      "title": "别让另存时的第二次点击替作者核对下载",
      "track": "B",
      "priority": "P1",
      "user_value": "即使下载被阻止，重复点按另存后仍有机会取消切换并找回编辑内容。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "79ff2b11a16a5fe55a767e3e9bbbb50fb433fefb",
      "tested_code": "52b3aaa3f5ac62206858c3bdd241721dcb84f7fd",
      "acceptance": [
        "320×568 校验失败后同位置两击，第二击确实命中核对按钮仍保持待核对、离开保护和切换警告，取消后两个字段完整",
        "核对真实鼠标、触摸、禁用下载、单击对照和连续三次。允许下载时原件可读，单独明确核对后可正常切换。保留完整稿与旧快照的核对能力",
        "工作台两种内核及编辑、校验、导出、重载回归。确认默认五项、十二项、独立制品不带编辑器修改"
      ],
      "files": [
        "scripts/content-workbench/editor.js",
        "tests/ci/workbench-progress-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v430/before/README.md",
        "docs/evidence/v430/before/pair.jsonl",
        "docs/evidence/v430/README.md",
        "docs/evidence/v430/assert.mjs",
        "docs/evidence/v430/after/checks.jsonl",
        "docs/evidence/v430/chromium.json",
        "docs/evidence/v430/webkit.json",
        "docs/evidence/v430/source-chromium.json",
        "docs/evidence/v430/compare.json",
        "docs/evidence/v430/hosted.json",
        "docs/evidence/v430/progress.json",
        "docs/evidence/v430/views.json",
        "docs/evidence/v430/preview.json",
        "docs/evidence/v430/lookup.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "52b3aaa 工作台两内核、26 组迁移和六套隔离通过，托管六项通过。固定体验另跟 MQD-249。 https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52312677841"
    },
    {
      "id": "MQD-249",
      "stage": "V4.30–4.31",
      "title": "把角色卡、保存回执和工作台修复固定到可核验的启动命令",
      "track": "C",
      "priority": "P1",
      "user_value": "体验者拿到与实测一致的五项入口，作者启动的工作台也含误核对修复。",
      "depends_on": [
        "MQD-245",
        "MQD-246",
        "MQD-247",
        "MQD-248",
        "MQD-250"
      ],
      "status": "VERIFIED",
      "started_from": "79ff2b11a16a5fe55a767e3e9bbbb50fb433fefb",
      "tested_code": "7f9d26f2d22a3ed611a89b8f00d97bf4bf0d9e7a",
      "acceptance": [
        "先核 52b3aaa 六套与 79ff2b1 静态资源一致、工作台只改编辑器。再独立复建含 MQD-250 的版本，三套目录只额外改变输入处理，三份独立内容保持原样。保留 V4.27 同址回退比较。",
        "固定产品、脚本提交和 SHA-256，再独立提交指南和来源说明。八入口的托管源、清单、路由均可追溯，同屏练习独立。",
        "按固定指南实启五项、十二项和工作台，核对实屏、资源和进程清理。本人签收独立阻塞。"
      ],
      "files": [
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml",
        "docs/RC15.md"
      ],
      "evidence": [
        "docs/evidence/v429/compare.json",
        "docs/evidence/v429/rollback/README.md",
        "docs/evidence/v430/README.md",
        "docs/evidence/v430/compare.json",
        "docs/evidence/v431/compare.json",
        "docs/evidence/v431/profiles.json",
        "docs/evidence/v431/owner-guide.json",
        "docs/evidence/v431/windows.json",
        "docs/evidence/v431/launch/five-chromium.jsonl",
        "docs/evidence/v431/launch/five-webkit.jsonl",
        "docs/evidence/v431/launch/v32-chromium.jsonl",
        "docs/evidence/v431/launch/workbench-v5.jsonl",
        "docs/evidence/v431/launch/probes/receipt.json",
        "docs/evidence/v431/rollback/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "5dafa30 指南与 24a0428 的固定版 7f9d26f 三入口前台实启、托管 Windows 八入口与同址进退已核。MQD-116 仍阻塞，松键更新问题由 MQD-253 跟进。"
    },
    {
      "id": "MQD-250",
      "stage": "V4.31",
      "title": "收起摘要后不让同一次长按重新展示本机结果",
      "track": "A",
      "priority": "P1",
      "user_value": "用键盘收起历史或另一页更新结果后，松键前不会意外再次公开旧摘要或换入的新摘要。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "52b3aaa3f5ac62206858c3bdd241721dcb84f7fd",
      "tested_code": "7f9d26f2d22a3ed611a89b8f00d97bf4bf0d9e7a",
      "acceptance": [
        "单项报告收起时长按回车，重复事件不再触发核对。另一页替换之后，继续按住仍不显示新结果，重新主动核对才可见。",
        "并列报告、历史小行动、主动再次按键、失效和焦点回归。核对历史原文，除主动替换外不改变存储。",
        "在五项和十二项核对，覆盖两个浏览器内核与独立输入记录，不改变分享、评分或历史格式。"
      ],
      "files": [
        "js/main.js",
        "tests/ci/product-history-practice-browser.mjs",
        "tests/ci/product-summary-conflicts-browser.mjs",
        ".github/workflows/quality.yml"
      ],
      "evidence": [
        "docs/evidence/v431/README.md",
        "docs/evidence/v431/before/record.jsonl",
        "docs/evidence/v431/after/record.jsonl",
        "docs/evidence/v431/assert.mjs",
        "docs/evidence/v431/local/v32-chromium.jsonl",
        "docs/evidence/v431/compare.json",
        "docs/evidence/v431/local/history-chromium.jsonl",
        "docs/evidence/v431/local/history-webkit.jsonl",
        "docs/evidence/v431/hosted.json",
        "docs/evidence/v431/disclosure.json",
        "docs/evidence/v431/lookup.json",
        "docs/evidence/v431/views.json",
        "docs/evidence/v431/preview.json",
        "docs/evidence/v431/progress.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "7f9d26f 托管两目录两内核的七项摘要冲突、历史收起和主动再按完整通过。本地十二项 WebKit 两轮各五项通过，开始答题超时保留独立记录。 https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52315134266"
    },
    {
      "id": "MQD-251",
      "stage": "V4.32",
      "title": "把幸福来源的回忆主分放到回看提示旁",
      "track": "D",
      "priority": "P2",
      "user_value": "两条可见依据都在谈愿望时，仍可看出哪次选择让本次报告建议回想一段经历。",
      "depends_on": [
        "MQD-221",
        "MQD-229"
      ],
      "status": "VERIFIED",
      "started_from": "7f9d26f2d22a3ed611a89b8f00d97bf4bf0d9e7a",
      "tested_code": "e418e06acc184ad7d77c2bc3d17b352612bdd229",
      "acceptance": [
        "复核 121323 与 121221、112423 与 112213 同分答卷的实际报告，区分回忆主分、愿望、回忆仅辅分。只给需要回看且未展示回忆主分的方向补第一条。并列分别核对。",
        "独立枚举 4096 个理论组合。核对分数、顺序、显示的两条依据、完整加分、行动与分享不变。已显示回忆主分的方向不复述，不将辅分解释成经历。探索的自主选择提示不变。",
        "核对真实报告的大字窄屏、详情、复制边界、历史和兼容性。两内核、五项与十二项分别留证。"
      ],
      "files": [
        "js/productView.js",
        "tests/ci/product-content.test.mjs",
        "scripts/content-workbench/project-view.mjs",
        "tests/ci/workbench-runtime.test.mjs"
      ],
      "evidence": [
        "docs/evidence/v432/README.md",
        "docs/evidence/v432/before/events.jsonl",
        "docs/evidence/v432/before/choices.jsonl",
        "docs/evidence/v432/after/events.jsonl",
        "docs/evidence/v432/after/edges.jsonl",
        "docs/evidence/v432/large/events.jsonl",
        "docs/evidence/v432/independent/comparison.jsonl",
        "docs/evidence/v432/independent/projected.jsonl",
        "docs/evidence/v432/hosted.json",
        "docs/evidence/v432/views.json",
        "docs/evidence/v432/lookup.json",
        "docs/evidence/v432/disclosure.json",
        "docs/evidence/v432/preview.json",
        "docs/evidence/v432/progress.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "e418e06 两个清单与托管一致，六项均通过。 https://github.com/QingShanLianJiuYu/MindQuiz/actions/runs/52319107354"
    },
    {
      "id": "MQD-252",
      "stage": "V4.33",
      "title": "从测试链接直接进入时先加载当前插画，返回后再加载目录封面",
      "track": "A",
      "priority": "P2",
      "user_value": "在手机上从分享或书签进入介绍时，避免下载弹窗下方看不见的无关目录封面。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "e418e06acc184ad7d77c2bc3d17b352612bdd229",
      "tested_code": "2efd8c2f13065f6b2a4f35809df1afc5921c7e17",
      "acceptance": [
        "在五项、十二项的独立浏览器环境实测直达时的 WebP 请求与响应体。以灵魂动物和团队协作为例，区分目录、介绍和重新返回。按实测确认范围，不推断耗时根因。",
        "直达仅请求当前介绍所需图。按键和按钮返回、刷新后返回、快速重开、介绍进入答题和报告不丢图。核对窄屏、桌面、键盘焦点及失败占位。",
        "保留普通目录和按需加载、无观察器回退、静态路由和独立测试隔离。两个浏览器内核复核。"
      ],
      "files": [
        "js/productView.js",
        "js/productRoutes.js",
        "scripts/internal-candidate/directory-images-extension.mjs",
        "tests/ci/product-report-return-browser.mjs",
        "js/quizModal.js"
      ],
      "evidence": [
        "docs/evidence/v433/README.md",
        "docs/evidence/v433/before/five/events.jsonl",
        "docs/evidence/v433/before/v32/events.jsonl",
        "docs/evidence/v433/before/preview-six.jsonl",
        "docs/evidence/v433/after/five-chromium/events.jsonl",
        "docs/evidence/v433/after/v32-chromium/events.jsonl",
        "docs/evidence/v433/after/five-webkit/events.jsonl",
        "docs/evidence/v433/after/v32-webkit/events.jsonl",
        "docs/evidence/v433/after/six-503.jsonl",
        "docs/evidence/v433/after/v32-503.jsonl",
        "docs/evidence/v433/hosted.json",
        "docs/evidence/v433/disclosure.json",
        "docs/evidence/v433/lookup.json",
        "docs/evidence/v433/views.json",
        "docs/evidence/v433/progress.json",
        "docs/evidence/v433/preview.json",
        "docs/evidence/v433/windows.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "2efd8c2 首次 WebKit 等待开始按钮超时，原期限重试 161829307865 通过，52323305787 结论 6/6。固定入口仍是 V4.31。"
    },
    {
      "id": "MQD-253",
      "stage": "V4.34",
      "title": "收起本机摘要期间另一页替换结果，松键或释放指针仍应收起",
      "track": "A",
      "priority": "P1",
      "user_value": "核对旧结果后即使中途发生跨页更新，也不会因为松开同一次操作而意外展示新摘要。",
      "depends_on": [
        "MQD-250"
      ],
      "status": "VERIFIED",
      "started_from": "7f9d26f2d22a3ed611a89b8f00d97bf4bf0d9e7a",
      "tested_code": "55efe6d248207dd26f07143f3dcd2b761c880d20",
      "acceptance": [
        "两页虚构答卷，分别按住空格、鼠标准备收起，另一页真实替换。记录存储事件、焦点、按钮状态、释放后文本和历史原文。",
        "若复现，首次操作保持撤回，另一次主动核对仍能打开。核对正常开关、按键重复、更新与取消。",
        "复查焦点轮廓对提示行的影响。保留原有保存、清除、分享与评分语义。",
        "进度查找不因跨页撤回和焦点转移而额外读取，覆盖触摸取消及按钮重建。"
      ],
      "files": [
        "js/productHistory.js",
        "css/product-candidate.css",
        "tests/ci/product-history-remove-browser.mjs",
        "tests/ci/product-summary-conflicts-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v434/README.md",
        "docs/evidence/v434/before/record.jsonl",
        "docs/evidence/v434/draft-before/record.jsonl",
        "docs/evidence/v434/after/record.jsonl",
        "docs/evidence/v434/draft-after/record.jsonl",
        "docs/evidence/v434/local/five-history.jsonl",
        "docs/evidence/v434/local/v32-history.jsonl",
        "docs/evidence/v434/local/rebuilt.jsonl",
        "docs/evidence/v434/local/touch.jsonl",
        "docs/evidence/v434/local/webkit-draft-release.jsonl",
        "docs/evidence/v434/local/webkit-release.jsonl",
        "docs/evidence/v435/recovery.jsonl",
        "docs/evidence/v435/hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "55efe6d 的更新保护在 8bb886d 复核。52562659077 双核四组持锁和读写通过。原启动超时根因未定，保留诊断。"
    },
    {
      "id": "MQD-254",
      "stage": "V4.35",
      "title": "从并列或接近分报告末尾找到可以复制的那一条建议",
      "track": "A",
      "priority": "P2",
      "user_value": "读完安静或接近分的行动后能判断哪条有复制按钮，直接回到那条正文，阅读时不会自动复制。",
      "depends_on": [
        "MQD-251"
      ],
      "status": "VERIFIED",
      "started_from": "2efd8c2f13065f6b2a4f35809df1afc5921c7e17",
      "tested_code": "8bb886dab44804659335f539dbdd5cbe3f39043f",
      "acceptance": [
        "用独立计分和报告按钮核对同分不同建议的幸福来源 111122、114121、111112、114111 及 112213。核查社交恢复 1111112、团队协作 11112 的接近分。",
        "仅部分有按钮时按实际方向点名并可定位原文。无按钮不提示，全有按钮保持原样。主动复制仍只给当前建议，不把建议或选择写入历史或分享。",
        "键盘、窄屏、大字、桌面、两内核和独立测试隔离。复核原有可复制范围、分享、保存及历史版本。",
        "回看与复制或保存相互独立。同点连击不写入，拦截后回车保持安全。原有分享保存快捷入口仍聚焦实际操作。"
      ],
      "files": [
        "js/productView.js",
        "js/productReportPresentation.js",
        "js/main.js",
        "js/quizModal.js",
        "css/product-candidate.css",
        "tests/ci/product-action-copy-browser.mjs",
        "tests/ci/product-content.test.mjs",
        "tests/ci/quiz-attempt-lifecycle.test.mjs",
        "tests/ci/product-report-return-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v435/before/pairs.jsonl",
        "docs/evidence/v435/before/matrix.json",
        "docs/evidence/v435/README.md",
        "docs/evidence/v435/before/record.jsonl",
        "docs/evidence/v435/trial/double.jsonl",
        "docs/evidence/v435/after/double.jsonl",
        "docs/evidence/v435/after/record.jsonl",
        "docs/evidence/v435/after/pairs.jsonl",
        "docs/evidence/v435/after/five-history.jsonl",
        "docs/evidence/v435/after/matrix.json",
        "docs/evidence/v435/after/webkit.jsonl",
        "docs/evidence/v435/after/v32-history.jsonl",
        "docs/evidence/v435/after/double-webkit.jsonl",
        "docs/evidence/v435/recovery.jsonl",
        "docs/evidence/v435/hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "8bb886d。969ccac 托管六组通过，四次 344134 各 8 分，复核建议、分享和历史。后续分享返回由 MQD-257 另核。"
    },
    {
      "id": "MQD-255",
      "stage": "V4.35",
      "title": "把跨页收起修复、直达介绍和建议定位带到固定入口",
      "track": "C",
      "priority": "P1",
      "user_value": "体验者按固定命令能拿到经过隐私和实答核验的版本，原有本机记录在同址前进与回退后仍可核对。",
      "depends_on": [
        "MQD-251",
        "MQD-252",
        "MQD-253",
        "MQD-254"
      ],
      "status": "VERIFIED",
      "started_from": "55efe6d248207dd26f07143f3dcd2b761c880d20",
      "tested_code": "8bb886dab44804659335f539dbdd5cbe3f39043f",
      "acceptance": [
        "7f9d26f 可复现意外展开。以修复后的干净检出独立构建并逐文件比较五、六、十二及三份独立候选，单核工作台与同屏练习。",
        "在校验产品后固定脚本及摘要，独立固定指南。核对托管八入口和本机 PowerShell 可复制说明，区分托管与本人实机。",
        "按指南实际启动五项、十二项、工作台，核对默认免费入口、资源、退出清理和同址进退。保留 MQD-116 阻塞和原有发布边界。"
      ],
      "files": [
        "docs/RC15.md",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "evidence": [
        "docs/evidence/v434/before/record.jsonl",
        "docs/evidence/v435/README.md",
        "docs/evidence/v435/profiles.json",
        "docs/evidence/v435/owner-guide.json",
        "docs/evidence/v435/windows.json",
        "docs/evidence/v435/launch/plan.json",
        "docs/evidence/v435/rollback/events.jsonl",
        "docs/evidence/v435/review/five-samples.jsonl",
        "docs/evidence/v435/hosted.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "8bb886d、脚本 9ee4eac、指南 d8d52fe。两次托管 52562659077、52560888236 和三项 Linux 实启、同址进退通过。本人 MQD-116 未签。换版看 MQD-258。"
    },
    {
      "id": "MQD-256",
      "stage": "V4.36",
      "title": "退出结果生成页后，迟到的锁请求不得删除仍可续答的进度",
      "track": "A",
      "priority": "P1",
      "user_value": "保存过的十题在报告未出现就退出时仍可续答。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "d8d52fe8bceab294847c502052b1503b12136ec9",
      "tested_code": "a2dc8f73d00d1c92303057cefb56b0a61bc72e6c",
      "acceptance": [
        "锁申请前暂停生成结果，Esc、关闭或浏览器后退后放行，原进度和期限逐字节不变，能续答至报告。",
        "正常完成仍清除，撤回保存仍生效，迟到的操作不覆盖其他页面。两内核及独立构建复核。"
      ],
      "files": [
        "js/main.js",
        "js/productStorage.js",
        "scripts/internal-candidate/relationship-extension.mjs",
        "tests/ci/product-draft-conflicts-browser.mjs",
        "tests/ci/product-storage.test.mjs"
      ],
      "evidence": [
        "docs/evidence/v436/README.md",
        "docs/evidence/v438/README.md",
        "docs/evidence/v438/quality.json",
        "docs/evidence/v438/README.md",
        "docs/evidence/v436/README.md"
      ],
      "attempts": 2,
      "blocker": null,
      "unblock_when": null,
      "next": "工程回归已验。本人签收、Safari 真机与正式批准独立保留。"
    },
    {
      "id": "MQD-257",
      "stage": "V4.36",
      "title": "从分享预览后退一次仍能读到这次报告",
      "track": "A",
      "priority": "P1",
      "user_value": "避免用户按系统返回键后必须重答。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "969ccacca5bc9465348719e6790b4b26a3606946",
      "tested_code": "9132d66b841736d07a73e1110ae99e4e31117d01",
      "acceptance": [
        "页内返回、Esc、浏览器后退恢复当前报告与焦点。再打开仍默认邀请。",
        "地址与历史状态不含结果或答案，不产生写入。前进、关闭、刷新、直接进入与继续探索不泄漏报告。"
      ],
      "files": [
        "js/main.js",
        "js/productRoutes.js",
        "tests/ci/product-report-return-browser.mjs",
        "tests/ci/product-draft-conflicts-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v436/share-before.jsonl",
        "docs/evidence/v436/share-after.jsonl",
        "docs/evidence/v436/README.md",
        "docs/evidence/v438/README.md",
        "docs/evidence/v438/quality.json",
        "docs/evidence/v438/README.md",
        "docs/evidence/v436/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "工程回归已验。本人签收、Safari 真机与正式批准独立保留。"
    },
    {
      "id": "MQD-258",
      "stage": "V4.36",
      "title": "将进度保护与分享返回带到固定体验",
      "track": "C",
      "priority": "P1",
      "user_value": "避免按已发布给体验者的命令启动仍会丢失进度或报告的版本。",
      "depends_on": [
        "MQD-255",
        "MQD-256",
        "MQD-257",
        "MQD-259"
      ],
      "status": "VERIFIED",
      "started_from": "a2dc8f73d00d1c92303057cefb56b0a61bc72e6c",
      "tested_code": "9132d66b841736d07a73e1110ae99e4e31117d01",
      "acceptance": [
        "干净重建六套，核验每个新增差异与工作台、独立同屏练习。",
        "区分产品、脚本与指南，核固定地址、三入口启动退出、同址进退和托管八入口。",
        "保留旧体验风险与独立回退，未代签本人或正式批准。"
      ],
      "files": [
        "docs/RC15.md",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1",
        "tests/ci/rebuild-candidate.ps1",
        ".github/workflows/windows-delivery.yml"
      ],
      "evidence": [
        "docs/evidence/v436/profiles.json",
        "docs/evidence/v436/rollback/events.jsonl",
        "docs/evidence/v436/owner-guide.json",
        "docs/evidence/v436/windows.json",
        "docs/evidence/v436/launch/plan.json",
        "docs/evidence/v437/assert.mjs",
        "docs/evidence/v438/README.md",
        "docs/evidence/v438/quality.json",
        "docs/evidence/v438/README.md",
        "docs/evidence/v436/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "工程回归已验。本人签收、Safari 真机与正式批准独立保留。"
    },
    {
      "id": "MQD-259",
      "stage": "V4.36",
      "title": "预览邀请卡的第二次点按不能替用户附加角色或下载",
      "track": "A",
      "priority": "P1",
      "user_value": "保护默认邀请和主动授权边界。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "183e4c3b64ddfc1f0f8bc72103c1e44acf872832",
      "tested_code": "90a86d5fa54074497e5fad0d43a85f9056101bb1",
      "acceptance": [
        "两核鼠标与触摸分别命中角色标签、勾选框、下载按钮，重复操作不附加结果、不下载、不留下可误按的焦点。",
        "稍后同点主动操作仍有效。保留键盘、撤回、下载图及浏览器后退语义。"
      ],
      "files": [
        "js/productShareActions.js",
        "tests/ci/product-role-journey-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v436/README.md",
        "docs/evidence/v436/taps/fixed435.jsonl",
        "docs/evidence/v438/README.md",
        "docs/evidence/v438/quality.json",
        "docs/evidence/v438/README.md",
        "docs/evidence/v436/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "工程回归已验。本人签收、Safari 真机与正式批准独立保留。"
    },
    {
      "id": "MQD-260",
      "stage": "V4.37",
      "title": "减少本地验源重复解包占用",
      "track": "C",
      "priority": "P1",
      "user_value": "按指南留约 1 GB 后实际复建仍因 tar 写满失败，优先消除重复的历史附件。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "3fd2b61ad8e079df0fc6cbed9d2abcbca2c42e4b",
      "tested_code": "8d2ccf1de00ceb91becd9747de5b0890819d0d08",
      "acceptance": [
        "比对同一提交改前与改后实际 tar 字节，去掉无关历史证据和旧压缩包。",
        "保留完整提交、树、锁、模板和制品字节复核，脏工作树和篡改负例继续生效。",
        "实际复建 five、six、v32，核对原清单及固定体验是否需更新。"
      ],
      "files": [
        "scripts/provenance/candidate.mjs",
        "tests/ci/candidate-provenance.test.mjs",
        "docs/RC15.md"
      ],
      "evidence": [
        "docs/evidence/v437/packages.json",
        "docs/evidence/v437/profiles.json",
        "docs/evidence/v437/owner-guide.json",
        "docs/evidence/v437/windows.json",
        "docs/evidence/v437/launch/plan.json",
        "docs/evidence/v437/assert.mjs",
        "docs/evidence/v438/README.md",
        "docs/evidence/v438/quality.json",
        "docs/evidence/v438/README.md",
        "docs/evidence/v437/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "工程回归已验。本人签收、Safari 真机与正式批准独立保留。"
    },
    {
      "id": "MQD-261",
      "stage": "V4.38",
      "title": "横屏大字下保留分享和探索返回的完整焦点框",
      "track": "A",
      "priority": "P2",
      "user_value": "键盘用户返回时看清下一次回车的目标。两内核在 568×320 及 200% 字号下截断下边框。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "3a23cc24241906588c5b530c22f6360bdac9d67e",
      "tested_code": "2019c6ed38222f865b18590735d60ef4deef3385",
      "acceptance": [
        "分享返回及继续探索后第一次 Tab，焦点框四边完整且能命中。",
        "两内核复测默认五项和十二项，保留原键盘顺序、报告与触摸行为。"
      ],
      "files": [
        "css/product-candidate.css",
        "tests/ci/product-report-return-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v438/README.md",
        "docs/evidence/v438/before/events.jsonl",
        "docs/evidence/v438/after/events.jsonl",
        "docs/evidence/v438/quality.json",
        "docs/evidence/v438/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "工程回归已验。本人签收、Safari 真机与正式批准独立保留。"
    },
    {
      "id": "MQD-262",
      "stage": "V4.38",
      "title": "分享返回的第二下不能关闭完整报告",
      "track": "A",
      "priority": "P1",
      "user_value": "返回结果与返回测试目录同位，连续点击会直接丢掉刚完成且无法恢复的完整报告。",
      "depends_on": [
        "MQD-257"
      ],
      "status": "VERIFIED",
      "started_from": "2019c6ed38222f865b18590735d60ef4deef3385",
      "tested_code": "b099ba6b68ae8b22913b442d6cb9daa8c9bd2986",
      "acceptance": [
        "鼠标、触摸在同一坐标返回结果后重复按到目录按钮，报告仍可读，Enter 不意外退出。",
        "稍后同点主动返回可离开，键盘 Esc、后退、默认邀请及原连点保护均保留。",
        "五项、十二项各双核实测，不写入或下载。"
      ],
      "files": [
        "js/productShareActions.js",
        "tests/ci/product-role-journey-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v438/README.md，2019c6e 四组连点退出，改后八组通过。",
        "docs/evidence/v438/quality.json",
        "docs/evidence/v438/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "工程回归已验。本人签收、Safari 真机与正式批准独立保留。"
    },
    {
      "id": "MQD-263",
      "stage": "V4.38",
      "title": "固定分享返回保护与横屏焦点修复",
      "track": "A",
      "priority": "P1",
      "user_value": "旧固定命令仍会在连点后丢失报告，横屏大字看不全焦点框。",
      "depends_on": [
        "MQD-261",
        "MQD-262"
      ],
      "status": "VERIFIED",
      "started_from": "b099ba6b68ae8b22913b442d6cb9daa8c9bd2986",
      "tested_code": "b099ba6b68ae8b22913b442d6cb9daa8c9bd2986",
      "acceptance": [
        "干净复建六套并逐文件比对，核对工作台资源和独立同屏来源。",
        "从最终命令验证 Windows 八入口及本地三入口，区分托管和本人验收。",
        "保留旧命令和风险，核实分享返回、焦点和进度回退。"
      ],
      "files": [
        "docs/RC15.md",
        "docs/evidence/v438/profiles.json"
      ],
      "evidence": [
        "docs/evidence/v438/profiles.json",
        "docs/evidence/v438/owner-guide.json",
        "docs/evidence/v438/quality.json",
        "docs/evidence/v438/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "工程回归已验。本人签收、Safari 真机与正式批准独立保留。"
    },
    {
      "id": "MQD-264",
      "stage": "V4.39",
      "title": "鼠标双击开始或换题不能替用户作答",
      "track": "A",
      "priority": "P1",
      "user_value": "窄窗口双击会把新题的 D 计入答卷，影响报告准确性。MQD-178 只覆盖触屏。",
      "depends_on": [
        "MQD-178"
      ],
      "status": "VERIFIED",
      "started_from": "f1f4529f036251bf64b2ca180bd74ebe759b50e6",
      "tested_code": "cf05fc54d4d95722f85c966a59c5ce02fd74287a",
      "acceptance": [
        "两内核真实双击能命中选项但不改变答案和计数，焦点不留在该选项。",
        "重复换题不跳题，稍后单击、键盘和触摸可正常作答，复验 five、v32。",
        "按页面事件核对续答完整草稿、期限、对照报告及两页冲突。",
        "验证上一题、三连点和 350 ms、6 px 边界，两版各四组全文件实跑。"
      ],
      "files": [
        "js/quizModal.js",
        "tests/ci/product-candidate-touch-browser.mjs",
        "tests/ci/quiz-attempt-lifecycle.test.mjs"
      ],
      "evidence": [
        "docs/evidence/v439/README.md",
        "docs/evidence/v439/initial-before.json",
        "docs/evidence/v439/initial-after.json",
        "docs/evidence/v439/before.json",
        "docs/evidence/v439/after.json",
        "docs/evidence/v439/assert-input.mjs",
        "docs/evidence/v439/quality-52708593298.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "工程验收完成。交错输入及最终制品分别查 MQD-265、266。",
      "test_commit": "c47be530cdf7203915f08ea8a6d2922708ee48c2"
    },
    {
      "id": "MQD-265",
      "stage": "V4.39",
      "title": "两次抬起先于第一次点击时按指针编号核对输入",
      "track": "A",
      "priority": "P1",
      "user_value": "快速按下产生的点击可能延后到新题出现，单个按下记录会被替换，导致续答改选。",
      "depends_on": [
        "MQD-178"
      ],
      "status": "VERIFIED",
      "started_from": "cf05fc54d4d95722f85c966a59c5ce02fd74287a",
      "tested_code": "c8de662a6fd190fed7d927e40e75b178e135027d",
      "acceptance": [
        "保留顺序测试，另以真实指针编号证实双重按下先于点击，开始与续答不改答案。",
        "验证取消、键盘、不同坐标、兼容鼠标点击和分享同位控制。"
      ],
      "files": [
        "js/quizModal.js",
        "tests/ci/quiz-attempt-lifecycle.test.mjs",
        "docs/evidence/v439/queued-resume.mjs"
      ],
      "evidence": [
        "docs/evidence/v439/pointer-order.jsonl",
        "docs/evidence/v439/queued-resume.json",
        "docs/evidence/v439/share-after.jsonl",
        "docs/evidence/v439/README.md",
        "docs/evidence/v439/final-first.json",
        "docs/evidence/v439/final.json",
        "docs/evidence/v439/role-v32-0.jsonl",
        "docs/evidence/v439/role-v32-1.jsonl",
        "docs/evidence/v439/quality-52710678726.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "工程验收完成。目录连续触摸另见 MQD-267。本人 Windows、Safari 真机与正式批准独立保留。"
    },
    {
      "id": "MQD-266",
      "stage": "V4.39",
      "title": "固定连续作答和分享保护并核对回退",
      "track": "A",
      "priority": "P1",
      "user_value": "V4.38 窄窗口连续操作可能改写答案或误选角色，需将实测修复带入固定入口。",
      "depends_on": [
        "MQD-264",
        "MQD-265"
      ],
      "status": "VERIFIED",
      "started_from": "c8de662a6fd190fed7d927e40e75b178e135027d",
      "tested_code": "c8de662a6fd190fed7d927e40e75b178e135027d",
      "acceptance": [
        "干净复建六套，逐文件比对，独立工作台及同屏练习分开核对。",
        "保留 V4.38 回退，核对清单、脚本、最终指南、八入口和三入口实启停。",
        "复验同址升级回退、答题、分享及两页冲突，区分托管、实机和本人签收。"
      ],
      "files": [
        "docs/RC15.md",
        "docs/evidence/v439/profiles.json",
        "scripts/candidate-delivery/Rebuild-MindQuiz.ps1"
      ],
      "evidence": [
        "docs/evidence/v439/profiles.json",
        "docs/evidence/v439/windows.json",
        "docs/evidence/v439/owner-guide.json",
        "docs/evidence/v439/launch/plan.json",
        "docs/evidence/v439/rollback/events.jsonl",
        "docs/evidence/v439/assert.mjs",
        "docs/evidence/v439/quality-52710678726.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "工程验收完成。目录连续触摸另见 MQD-267。本人 Windows、Safari 真机与正式批准独立保留。"
    },
    {
      "id": "MQD-267",
      "stage": "V4.40",
      "title": "目录卡片的两次抬起都先于点击时保留原草稿",
      "track": "A",
      "priority": "P1",
      "user_value": "只想打开灵魂动物介绍却丢失已答两题。MQD-241 顺序点击与 MQD-265 面板内部保护未覆盖此路径。",
      "depends_on": [
        "MQD-241",
        "MQD-265"
      ],
      "status": "VERIFIED",
      "started_from": "424d59f7f92f81de5baa131f1cd278ab32d414a9",
      "tested_code": "dddcbfd018f43495114c6dfc8f2f1e2996254403",
      "acceptance": [
        "两次按下都在目录且第二次点击实际到达清除按钮，原答案和期限逐字节保留。",
        "焦点回到标题，回车不误清，主动重开可用。取消、异位、顺序和交错点击分开复验。",
        "验证五项及 v32 既有草稿冲突路径，核对 CI 与固定体验。"
      ],
      "files": [
        "js/quizModal.js",
        "tests/ci/quiz-attempt-lifecycle.test.mjs"
      ],
      "evidence": [
        "docs/evidence/v440/catalog.mjs",
        "docs/evidence/v440/old.json",
        "docs/evidence/v440/new.json",
        "docs/evidence/v440/v32-input.json",
        "docs/evidence/v440/role-v32-0.jsonl",
        "docs/evidence/v440/role-v32-1.jsonl",
        "docs/evidence/v440/windows.json",
        "docs/evidence/v440/profiles.json",
        "docs/evidence/v440/launch/plan.json",
        "docs/evidence/v440/rollback/events.jsonl",
        "docs/evidence/v440/assert.mjs",
        "docs/evidence/v440/exploration.json",
        "docs/evidence/v440/quality-52712725909.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "工程验收完成。个人签收和真机独立保留。横屏可见性另见 MQD-268。"
    },
    {
      "id": "MQD-268",
      "stage": "V4.41",
      "title": "旋转屏幕后退出进度介绍或历史，焦点回到可见入口",
      "track": "A",
      "priority": "P2",
      "user_value": "横屏按 Esc 后查找进度在视口上方 98 像素，用户看不见回车会触发什么。历史入口也会离开屏幕。",
      "depends_on": [
        "MQD-261"
      ],
      "status": "VERIFIED",
      "started_from": "df36c70c5fbb5f6dda0c5df5cf92fd5d860b1c8e",
      "tested_code": "1c2b09550906260e81b631e1a1ccd0e695e852fd",
      "acceptance": [
        "320×568 打开进度或历史后转至 568×320，退出后原控件聚焦且可见，Enter 能再次打开。",
        "进度及历史原文未改，已可见入口不跳动，保留目录焦点保护。",
        "应在 five 与 v32 两内核回归。"
      ],
      "files": [
        "js/quizModal.js",
        "tests/ci/product-history-practice-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v441/focus.json",
        "docs/evidence/v441/README.md",
        "docs/evidence/v441/profiles.json",
        "docs/evidence/v441/launch/plan.json",
        "docs/evidence/v441/owner-guide.json",
        "docs/evidence/v441/windows.json",
        "docs/evidence/v441/rollback/events.jsonl",
        "docs/evidence/v441/assert.mjs",
        "docs/evidence/v441/quality-52715589663.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "工程验收完成。本人设备和真机验证独立保留。"
    },
    {
      "id": "MQD-269",
      "stage": "V4.42",
      "title": "长按 Esc 打开退出确认后等用户另做选择",
      "track": "A",
      "priority": "P2",
      "user_value": "一次按住就先打开又关闭确认，键盘用户可能来不及阅读草稿状态。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "a69db8374fe1ed48f04cf7289b19d71131787129",
      "tested_code": "39f9bf0af3d81d1c86dff1513389fe8dd60ea952",
      "acceptance": [
        "同一轮 Escape 重复不关闭答题退出确认，继续答题保留焦点。",
        "松开再按可取消，原焦点、题号、选择和草稿字节保持，再次主动退出仍须确认。",
        "双核验证，保留另一页修改或删除后的保护。"
      ],
      "files": [
        "js/main.js",
        "tests/ci/product-draft-conflicts-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v442/README.md",
        "docs/evidence/v442/held.json",
        "docs/evidence/v442/escape.mjs",
        "docs/evidence/v442/windows.json",
        "docs/evidence/v442/owner-guide.json",
        "docs/evidence/v442/local-conflicts.json",
        "docs/evidence/v442/rollback/events.jsonl",
        "docs/evidence/v442/assert.mjs",
        "docs/evidence/v442/quality-52716923968.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "按新产品提交继续检查，保留外部签收边界。"
    },
    {
      "id": "MQD-270",
      "stage": "V4.42",
      "title": "在托管环境补跑 v32 连续输入与角色分享，分担独立制品作业耗时",
      "track": "A",
      "priority": "P2",
      "user_value": "此前 CI 只在五项覆盖触摸和角色专项。v32 的开始按钮位置和首题命中选项不同，单看五项会漏报。独立制品曾用 1311 秒，距上限只剩 9 秒。",
      "depends_on": [
        "MQD-264"
      ],
      "status": "VERIFIED",
      "started_from": "a6bad94c583190faafa373321d2b19e0c27f8966",
      "tested_code": "f35132f427126a0e4de1baec037b364a7db130e2",
      "acceptance": [
        "同一提交六个作业与超时不变，原工作台步骤完整执行，独立复建 five 与 v32 并核对清单。",
        "five、v32 双核各 16 项和角色专项有实际日志，角色脚本自动识别制品。",
        "对比原工作流、两处制品和实际耗时。保留失败样本。"
      ],
      "files": [
        ".github/workflows/quality.yml"
      ],
      "evidence": [
        "docs/evidence/v442/README.md",
        "docs/evidence/v442/quality-52718259517.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "按新产品提交继续检查，保留外部签收边界。"
    },
    {
      "id": "MQD-271",
      "stage": "V4.43",
      "title": "旋屏后仍看得见键盘将激活的答题操作",
      "track": "A",
      "priority": "P2",
      "user_value": "竖屏选 D 后 Tab 到下一题或保留进度，转横屏焦点仍在屏外，可盲按触发保存或翻题。",
      "depends_on": [],
      "status": "VERIFIED",
      "started_from": "940841ff1690f9cb2392168698d465e7f268cb6e",
      "acceptance": [
        "320×568 和 568×320 双向切换，常规与两倍字号，键盘焦点留在原控件，控件完整可见可命中。",
        "旋屏不改变选项、不保存，主动按键仍可保存或前进。双核检查五项与 v32。"
      ],
      "files": [
        "js/quizModal.js",
        "tests/ci/product-short-screen-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v443/README.md",
        "docs/evidence/v443/rotation.json",
        "docs/evidence/v443/profiles.json",
        "docs/evidence/v443/windows.json",
        "docs/evidence/v443/rollback/events.jsonl",
        "docs/evidence/v443/assert.mjs",
        "docs/evidence/v443/quality-52720886993.json",
        "docs/evidence/v443/owner-guide.json"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "固定指南 375eeed。复查 node docs/evidence/v443/assert.mjs，真机签收独立保留。",
      "tested_code": "651ff4ec5e933a3b193ec7f0c00577c6eae74ed2"
    },
    {
      "id": "MQD-272",
      "stage": "V4.44",
      "title": "报告保存与分享控件旋屏后保持键盘焦点可见",
      "track": "A",
      "priority": "P2",
      "user_value": "用 Tab 聚焦保存结果摘要，横屏后按钮仍可按却看不见，大字时分享预览、勾选与下载也受影响。",
      "depends_on": [],
      "status": "RUNNING",
      "started_from": "375eeed62eb590ffc80efc8e8d79a54fa765b2af",
      "acceptance": [
        "正常和两倍字号四个控件双向旋屏可见且中心命中，不重置焦点。",
        "不误保存、勾选或下载，主动下载邀请卡和返回有效。five 与 v32 双核实测。"
      ],
      "files": [
        "js/quizModal.js",
        "tests/ci/product-role-journey-browser.mjs"
      ],
      "evidence": [
        "docs/evidence/v444/README.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "已实现待验证。修后四组和 52723013930 在途，复核重复触摸和两套交付清单。",
      "tested_code": "85d3dc2114ae4a22fcbbe7b1a88c0798506a47e8"
    },
    {
      "id": "MQD-273",
      "stage": "V4.44",
      "title": "完整检出拒绝未随指南提交交付的脚本与产品引用",
      "track": "A",
      "priority": "P2",
      "user_value": "本地存在但分支历史中没有的同字节脚本，现有两项测试都会通过。接手人仅凭分支可能无法取得固定文件。分两次推送还会暴露过渡的不匹配状态。",
      "depends_on": [],
      "status": "RUNNING",
      "started_from": "f6c261a8934d167eec3699644905d78f31eac913",
      "acceptance": [
        "完整检出拒绝游离的同字节脚本或产品，正常 V4.43 与 V4.44 指南保持可验。",
        "以隔离引用模拟脚本和指南保持独立提交、一次快进，复查固定字节和历史关系。保留案发日志，浅检出明确边界。"
      ],
      "files": [
        "tests/ci/candidate-guide.test.mjs",
        "docs/QA.md",
        ".github/workflows/windows-delivery.yml"
      ],
      "evidence": [
        "docs/QA.md"
      ],
      "attempts": 1,
      "blocker": null,
      "unblock_when": null,
      "next": "已实现待验证。双负样本、双版本正对照及一次本地快进已验。检查 Windows 完整检出后 3 项与八入口。"
    }
  ]
}
