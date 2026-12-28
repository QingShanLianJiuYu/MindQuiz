// Candidate content is isolated from the legacy catalog. The first three definitions
// preserve their frozen P01-R02 option IDs and weights. See docs/CONTENT.md for provenance.
import { createSocialRecovery, recoveryBreaks } from './productSocialContent.js';
import { createTeamContribution, teamSteps } from './productTeamContent.js';

function question(id, title, options) {
  return {
    id,
    question: title,
    options: options.map(([letter, text, scores]) => ({
      id: `${id}-${letter}`,
      letter,
      text,
      scores,
    })),
  };
}

function defineCandidate(metadata, questions, results, { reportRevision = 1 } = {}) {
  return {
    ...metadata,
    questionCount: questions.length,
    versions: {
      content: `${metadata.id}-p02-r01-content-v1`,
      scoring: 'p02-r01-weighted-highest-ties-v1',
      report: `${metadata.id}-p02-r02-report-v${reportRevision}`,
    },
    questions,
    results,
  };
}


const spiritAnimal = defineCandidate({
  id: 'spirit-animal',
  name: '你的灵魂动物是什么？',
  summary: '在十个故事情境里做选择，找到这一次最贴近的动物角色。',
  purpose: '体验不同角色做选择的方式，拿到一张有故事依据、可自行选择分享的角色卡。',
  audience: '喜欢想象故事、想轻松玩一会儿，或想跟朋友比较虚构角色的人。',
  duration: 3,
  category: 'fun',
  method: '每个选项为一个或多个角色累加不同权重，全部题目答完后取最高分。最高分并列时，完整呈现这些角色。',
  limitations: '这是趣味故事匹配。结果由本次选择和固定规则产生。权重与角色原始满分各异，分数没有概率、人格能力或排名含义。',
  claimStatus: '趣味故事',
  reportKind: 'character',
}, [
  question('A-01', '故事里的森林快入夜了，原来的路已经看不清。你会怎么写下一步？', [
    ['A', '停下来核对地图，找一处能确认位置的地标', { owl: 3, wolf: 2, snake: 1 }],
    ['B', '提醒附近的同伴，先把散开的人召集起来', { lion: 3, bear: 2, dolphin: 1 }],
    ['C', '挑一个自己信得过的方向，先往前走一小段', { leopard: 3, eagle: 2, wolf: 1 }],
    ['D', '找一处可以暂时休息的地方，等天色亮一点', { turtle: 3, bear: 2, deer: 1 }],
  ]),
  question('A-02', '故事里，你在路边遇到一只看起来受伤的小动物。你会如何开启下一幕？', [
    ['A', '在不打扰它的位置守一会儿，留意它是否有变化', { deer: 3, dolphin: 2, bear: 1 }],
    ['B', '找一个能联络到懂得照护动物的人的办法', { fox: 3, owl: 2, butterfly: 1 }],
    ['C', '先判断周围是否安静安全，再决定下一步', { snake: 3, owl: 2, turtle: 1 }],
    ['D', '提醒同伴留出一块安静的地方，等待有人来照看', { bear: 3, wolf: 2, lion: 1 }],
  ]),
  question('A-03', '你被邀请参加一个陌生人居多的大型聚会，你会？', [
    ['A', '在人群中穿梭，和不同圈子都聊上几句', { butterfly: 3, dolphin: 2, lion: 1 }],
    ['B', '找个安静的位置，等聊得来的人开口', { deer: 3, turtle: 2, snake: 1 }],
    ['C', '先观察全场，找到最有趣的人再靠近', { fox: 3, eagle: 2, owl: 1 }],
    ['D', '找到一两个聊得来的人，深入交流', { wolf: 3, bear: 2, leopard: 1 }],
  ]),
  question('A-04', '如果可以选择一种超能力，你最想拥有哪一种？', [
    ['A', '读心术——洞悉他人内心的真实想法', { snake: 3, owl: 2, fox: 1 }],
    ['B', '飞行——在天空中自由翱翔', { eagle: 3, butterfly: 2, leopard: 1 }],
    ['C', '时间暂停——让美好的瞬间永远定格', { turtle: 3, deer: 2, bear: 1 }],
    ['D', '治愈之力——治愈所有人的伤痛', { dolphin: 3, deer: 2, wolf: 1 }],
  ]),
  question('A-05', '你最向往的生活环境是？', [
    ['A', '高山之巅，俯瞰云海与大地', { eagle: 3, lion: 2, leopard: 1 }],
    ['B', '幽深森林，与自然万物为伴', { wolf: 3, bear: 2, deer: 1 }],
    ['C', '碧蓝海岸，听浪花拍打礁石', { dolphin: 3, turtle: 2, butterfly: 1 }],
    ['D', '繁花似锦的大花园，穿梭在色彩与香气之间', { butterfly: 3, fox: 1, deer: 1 }],
  ]),
  question('A-06', '朋友们碰到哪类事情时，更常来找你？', [
    ['A', '想把一件约好的事踏实做完', { wolf: 3, bear: 2, turtle: 1 }],
    ['B', '想把有点冷场的气氛聊开', { dolphin: 3, fox: 2, butterfly: 1 }],
    ['C', '想把一个复杂问题理清楚', { owl: 3, snake: 2, fox: 1 }],
    ['D', '想有人先把大家带动起来', { lion: 3, leopard: 2, eagle: 1 }],
  ]),
  question('A-07', '在团队合作中，你通常扮演什么角色？', [
    ['A', '领导者——制定方向，统筹全局', { lion: 3, eagle: 2, wolf: 1 }],
    ['B', '智囊团——提供创意和解决方案', { owl: 3, fox: 2, snake: 1 }],
    ['C', '执行者——高效完成分配的任务', { leopard: 3, bear: 2, turtle: 1 }],
    ['D', '尝试新的配合办法，把不同伙伴的点子凑成新方案', { butterfly: 3, dolphin: 2, deer: 1 }],
  ]),
  question('A-08', '当你面临一个重大的人生抉择时，你通常会？', [
    ['A', '收集大量信息，理性分析利弊后再决定', { owl: 3, turtle: 2, snake: 1 }],
    ['B', '跟随内心的直觉，相信第一感觉', { wolf: 3, leopard: 2, eagle: 1 }],
    ['C', '征求亲朋好友的意见，综合考虑', { dolphin: 3, deer: 2, bear: 1 }],
    ['D', '决定一个起点，先做一件可以尽快推进的事', { leopard: 3, lion: 2, butterfly: 1 }],
  ]),
  question('A-09', '遇到不公平的事情时，你的反应是？', [
    ['A', '挺身而出，直接为弱者发声', { lion: 3, wolf: 2, bear: 1 }],
    ['B', '把不同说法和线索整理好，再想一个处理办法', { fox: 3, snake: 2, owl: 1 }],
    ['C', '先安抚受害者的情绪，再想办法', { deer: 3, dolphin: 2, butterfly: 1 }],
    ['D', '先观察变化，再选一个合适的时机表态', { snake: 3, eagle: 2, turtle: 1 }],
  ]),
  question('A-10', '如果只能从以下四种安排里选一种，你更愿意做什么？', [
    ['A', '独处充电——安静地读书、思考、创作', { owl: 2, turtle: 2, snake: 2, bear: 1, deer: 1 }],
    ['B', '社交狂欢——和朋友聚会、旅行、冒险', { dolphin: 2, lion: 2, butterfly: 2, fox: 1, wolf: 1 }],
    ['C', '探索未知——去没去过的地方，尝试新事物', { eagle: 2, leopard: 2, butterfly: 2, fox: 1, snake: 1 }],
    ['D', '守护日常——陪伴家人，享受平凡的幸福', { wolf: 2, bear: 2, deer: 2, turtle: 1, dolphin: 1 }],
  ]),
], {
  wolf: {
    name: '狼',
    headline: '结伴走，也记得回头',
    rationale: '照应同伴、兑现约定或陪伴家人的选择，都可能为狼加分。',
    example: '故事里，队伍已经找到方向，但有人落在后面。狼会先确认怎么会合。',
    strength: '队伍要前进又容易走散时，约定会合地点能照应彼此。',
    limitation: '想照应每个人时，可能在等待中错过时间。队伍需要作决定时，可以先约好截止点。',
    action: '下次约朋友出门，试着确认一个大家都能到的时间，并给迟到的人留一个会合点。',
  },
  eagle: {
    name: '鹰',
    headline: '先看清方向，再走第一步',
    rationale: '选择看清全局、拟定方向或探索新地方，都可能为鹰加分。',
    example: '故事走到岔路时，鹰先比较两条路会去哪里，再决定从哪条起步。',
    strength: '比较两个各有好处的计划时，明确终点能帮你看清取舍。',
    limitation: '只看远处的目标，容易漏掉眼前缺的准备。选好方向后先确认第一步。',
    action: '给两个待选计划各写一句「一周后我希望看到什么」，再给更贴近的一项写下第一步。',
  },
  bear: {
    name: '熊',
    headline: '先照顾眼前的需要',
    rationale: '为同伴留出空间、把答应的事做好或完成分工，都可能为熊加分。',
    example: '队伍临时改计划时，熊先腾出一处安静的位置，让大家坐下来喘口气。',
    strength: '赶路或事情扎堆时，先处理眼前的需要，大家才有余力讨论下一步。',
    limitation: '熟悉的节奏有时会遮住需要换路的信号。可以给计划留一个重新判断的时点。',
    action: '排满的一天里，选一件可以挪后的事，把腾出的时间留给一顿饭或一小段休息。',
  },
  fox: {
    name: '狐狸',
    headline: '先试另一条路',
    rationale: '寻找外援、观察可用机会或整理不同线索，都可能为狐狸加分。',
    example: '熟人都帮不上忙时，狐狸会换一个问题去问，找找有谁能提供别的线索。',
    strength: '卡在同一个办法上时，多找一个资源可以让事情继续。',
    limitation: '路径越多也越难选。试新办法之前，先想好什么情况说明该停下。',
    action: '下次一个小计划卡住，问一句「除了等回复，我还能找谁确认？」只试一条备选。',
  },
  owl: {
    name: '猫头鹰',
    headline: '先核对线索',
    rationale: '核对地图、梳理复杂问题或收集信息再决定，都可能为猫头鹰加分。',
    example: '故事里有两条互相冲突的线索。猫头鹰先找一个两边都能核对的细节。',
    strength: '信息不足时，先核对一个关键点，可以避免大家讨论的是两件事。',
    limitation: '等线索全齐可能让决定一再延后。可以约定核对到什么程度就先行动。',
    action: '回一条有歧义的消息前，试着问「你说的调整，指时间还是分工？」',
  },
  dolphin: {
    name: '海豚',
    headline: '让大家都有机会开口',
    rationale: '聊开气氛、询问亲友意见或让伙伴参与，都可能为海豚加分。',
    example: '活动刚开始时，海豚会请还没开口的人说一件期待的事。',
    strength: '大家各有期待时，先说出来的一小点能帮队伍找到共同的安排。',
    limitation: '想法越多，越需要整理。听完大家的意见之后，最好确认眼下共同要做哪一步。',
    action: '下次同行意见不一，试着每人问一个最想保留的环节，再选一件大家能一起做的事。',
  },
  deer: {
    name: '鹿',
    headline: '先给对话留一点缓冲',
    rationale: '选择安静等一会儿、先照顾感受或陪在旁边，都可能为鹿加分。',
    example: '故事里的两个人刚有争执，鹿会先等声音慢下来，再问愿不愿意继续。',
    strength: '有人还没准备好说话时，留出间隙能让对话有机会重新开始。',
    limitation: '留出缓冲后，分歧可能依旧悬着。需要面对时，可以约一个再聊的时间。',
    action: '朋友倾诉到一半停下来时，可以问「你想接着说，还是先歇一会儿？」',
  },
  leopard: {
    name: '豹',
    headline: '先做一个可撤回的动作',
    rationale: '选择沿一个方向试走、接手执行或先推进一件事，都可能为豹加分。',
    example: '故事里有好几个待选方案。豹先动手试一个，给队伍一个能比较的结果。',
    strength: '行动容易撤回时，先试一小步可以弄清下一步究竟难在哪里。',
    limitation: '行动难以撤回时，速度可能放大失误。先核对条件，再找能回退的一小步。',
    action: '挑一个卡住的小计划，花五分钟做一个可删掉的草稿，然后决定要不要继续。',
  },
  butterfly: {
    name: '蝴蝶',
    headline: '试一次新组合',
    rationale: '尝试新配合、和不同圈子聊天或探索陌生地方，都可能为蝴蝶加分。',
    example: '两个人的点子迟迟合不上时，蝴蝶会从每个点子里各取一小部分试试。',
    strength: '旧办法不合适时，重新组合已有资源可以给队伍多一个选择。',
    limitation: '新鲜办法也需要时间来熟悉。有明确时限时，可以保留一个熟悉的环节。',
    action: '给一个周末习惯只换一个元素，比如和同一位朋友改去没走过的一段路。',
  },
  turtle: {
    name: '龟',
    headline: '定一个能坚持的节奏',
    rationale: '先休息、留出独处时间或多考虑准备，都可能为龟加分。',
    example: '路还很长时，龟会把下一站定在今天能够到的地方。',
    strength: '任务不能一口气完成时，定好哪里可以停，做完后更容易接着做。',
    limitation: '一步步求稳时也要看截止时间。时间有限时，先决定必须做完哪一段。',
    action: '把一件费力的事切成今天能完成的一段，提前写好「做到哪里就可以停」。',
  },
  lion: {
    name: '狮子',
    headline: '先给队伍一个可讨论的方向',
    rationale: '召集同伴、主动带动小组或提出方向，都可能为狮子加分。',
    example: '队伍突然改路、没人先开口时，狮子会提一条可以当场商量的路线。',
    strength: '讨论停住时，一个清楚的起点能让伙伴更容易提出调整。',
    limitation: '太早定下方案，会让后来者难提不同意见。把建议说明为可以讨论的草稿。',
    action: '小组卡住时，试说「我提一个起点，大家先说哪部分最需要改？」',
  },
  snake: {
    name: '蛇',
    headline: '等到合适时机再表态',
    rationale: '先判断周围、观察变化或多留一点独处时间，都可能为蛇加分。',
    example: '故事里各方的说法还在变。蛇会留意哪项信息稳定下来，再选何时表态。',
    strength: '情况还在变化时，留出观察时间可以避免匆忙承诺。',
    limitation: '观察时间太长，伙伴可能不知道你是否会回应。可以先约一个回复时间。',
    action: '信息不足又有人催回复时，试说「我还要核对一件事，今晚给你回复」。',
  },
}, { reportRevision: 4 });

const communicationStyle = defineCandidate({
  id: 'communication-style',
  name: '你的沟通风格是什么？',
  summary: '从六个真实可遇的情境，找一句自己愿意尝试的沟通开场。',
  purpose: '观察自己在协作、倾诉或分歧时如何开场，从结果中试一句可以用在下次对话的话。',
  audience: '想为同伴协调、朋友倾诉、分歧表达或边界沟通找到一个起点的人。',
  duration: 2,
  category: 'personality',
  method: '每个选项给两种开场方式分别加主分和辅分。报告列出本次总分最高的所有方式。并列表示总分相同。',
  limitations: '结论只覆盖这些题目里的自选开场。对不同人或场合可以有不同说法。结果不用于评价沟通能力、关系质量或工作表现。',
  claimStatus: '沟通反思',
  reportKind: 'communication',
}, [
  question('C-01', '群里有伙伴问「这件事怎么处理？」你最先会怎么回应？', [
    ['A', '先回建议的方案和预计时间', { direct: 3, amiable: 1 }],
    ['B', '看一下相关记录，再列出几个备选', { analytical: 3, direct: 1 }],
    ['C', '先说明自己愿意接手，再讲为什么这样想', { expressive: 3, amiable: 1 }],
    ['D', '先问受影响的伙伴怎么看，再回到群里', { amiable: 3, expressive: 1 }],
  ]),
  question('C-02', '讨论进行到一半，你发现自己看到的数据不同。你会怎么开场？', [
    ['A', '核对来源之后再说「这里可能需要确认一下」', { analytical: 3, direct: 1 }],
    ['B', '当场用一句话指出这个数字需要核对', { direct: 3, analytical: 1 }],
    ['C', '讨论结束后找对方私下商量怎么核对', { amiable: 3, expressive: 1 }],
    ['D', '说明这个数字与自己看到的有差异，并举例澄清', { expressive: 3, amiable: 1 }],
  ]),
  question('C-03', '一位朋友来聊与亲近的人发生的分歧。你通常如何开场？', [
    ['A', '说出自己听到后最明显的感受', { expressive: 3, amiable: 1 }],
    ['B', '先听完，再问朋友需要什么支持', { amiable: 3, expressive: 1 }],
    ['C', '问朋友要不要一起想一个下一步', { direct: 3, analytical: 1 }],
    ['D', '先确认事情经过和仍不清楚的细节', { analytical: 3, direct: 1 }],
  ]),
  question('C-04', '伙伴说上次一起定的方案遇到了问题。你最先会怎么说？', [
    ['A', '先问对方最担心的影响，一起想怎样调整', { amiable: 3, expressive: 1 }],
    ['B', '讲清自己听到这件事时的感受和意图', { expressive: 3, amiable: 1 }],
    ['C', '对照原来的约定，找出理解不一致的地方', { analytical: 3, direct: 1 }],
    ['D', '请对方说出最需要先改的一点', { direct: 3, analytical: 1 }],
  ]),
  question('C-05', '刚认识的人送你一份不太需要的礼物。你最可能怎么回应？', [
    ['A', '当场感谢，并直接说明自己暂时用不上', { direct: 3, amiable: 1 }],
    ['B', '说说自己收到心意时的感受', { expressive: 3, amiable: 1 }],
    ['C', '先道谢，找合适的时间私下说明自己是否用得上', { amiable: 3, expressive: 1 }],
    ['D', '先问它的用途，弄清怎么用之后再回应', { analytical: 3, direct: 1 }],
  ]),
  question('C-06', '活动最后，讲者提出一个你不完全同意的观点。你会怎么回应？', [
    ['A', '先查一下支持不同看法的资料，准备一个问题', { analytical: 3, direct: 1 }],
    ['B', '说出自己哪里不认同，再用一个例子解释为什么', { expressive: 3, amiable: 1 }],
    ['C', '等活动结束后私下请教讲者', { amiable: 3, expressive: 1 }],
    ['D', '当场用一句话说明自己想讨论的分歧', { direct: 3, analytical: 1 }],
  ]),
], {
  direct: {
    name: '先讲重点',
    headline: '让对方先听见下一步',
    rationale: '把建议、时间或分歧直接说清的选项，会给这种开场加分。',
    example: '在群里协调任务时，先把你能做的一步和预计时间说清楚。',
    strength: '同伴可以直接判断这个安排能不能接上。',
    limitation: '对方在倾诉时，可以先问是否想听办法，再提行动。',
    action: '下次群里需要定分工，可以说「我先整理出一页提纲，今晚发。你最担心哪一步？」',
  },
  analytical: {
    name: '先核对信息',
    headline: '先对齐事实，再谈做法',
    rationale: '查记录、确认来源或把事情经过理清的选项，会给这种开场加分。',
    example: '两份约定的日期不一致时，先对一下双方引用的是哪份记录。',
    strength: '先分清日期、来源和理解，能让分歧变成一个可以核对的问题。',
    limitation: '对方赶时间时，可以先核对会改变决定的那一项。',
    action: '看到两份记录不一致时，可以说「我这份写的是周四。我们先对一下日期，再决定按哪份安排？」',
  },
  expressive: {
    name: '先说感受与意图',
    headline: '说清感受，也说明缘由',
    rationale: '先讲你的感受、补充例子或解释意图的选项，会给这种开场加分。',
    example: '大家对集合时间有不同看法时，说说你在意的实际情形，再邀请对方回应。',
    strength: '有了具体情形，对方更容易听懂你想解决什么。',
    limitation: '气氛紧张时，先把例子讲短，再留一点时间听对方。',
    action: '可以说「我有点担心时间太紧，因为人数还没确认。我们先确认谁能来吗？」',
  },
  amiable: {
    name: '先听清彼此需求',
    headline: '先确认对方需要什么',
    rationale: '先听完、询问顾虑或找合适时机私下聊的选项，会给这种开场加分。',
    example: '一位朋友排不出时间参加活动，你可以先问对方现在需要商量安排，还是只想说说压力。',
    strength: '确认需要后，更容易给出对方用得上的支持。',
    limitation: '当安排也影响到你时，听完之后给出你能接受的选项。',
    action: '可以问「现在你想我先听一会儿，还是一起想一个下一步？」',
  },
}, { reportRevision: 5 });

const happinessSource = defineCandidate({
  id: 'happiness-source',
  name: '你的幸福感来源于什么？',
  summary: '回顾过去两周让你觉得满足的片段，从中挑一个小行动。',
  purpose: '用近期选择整理自己想为哪种体验留一点时间，并获得可在一周内试一试的行动。',
  audience: '希望温和回顾近期生活、寻找小行动的人。可随时退出。',
  duration: 2,
  category: 'emotion',
  method: '选项给连接、进展、自主探索与安静休息四个主题累加主辅权重。报告展示最高分主题以及可选的小行动。',
  limitations: '答案取决于本次回忆和题面选择。反馈适用于近期生活反思。不衡量幸福程度，也不用于健康诊断。',
  claimStatus: '生活反思',
  reportKind: 'reflection',
}, [
  question('H-01', '回想近两周一个让你觉得满足的时刻。它最接近下面哪一种？', [
    ['C', '尝试新事物带来的新鲜感', { freedom: 3, achievement: 1 }],
    ['A', '和重要的人共度的温暖时光', { relational: 3, serenity: 1 }],
    ['D', '安静独处时内心的平和', { serenity: 3, relational: 1 }],
    ['B', '完成某件事后的成就感', { achievement: 3, freedom: 1 }],
  ]),
  question('H-02', '理想的周末，你最想怎么度过？', [
    ['D', '给自己空出一段安静时间', { serenity: 3, relational: 1 }],
    ['B', '完成一件自己在意的小事', { achievement: 3, freedom: 1 }],
    ['A', '约熟悉的人聊一会儿', { relational: 3, freedom: 1 }],
    ['C', '试一件平时没做过的小事', { freedom: 3, achievement: 1 }],
  ]),
  question('H-03', '过去两周，你最想给哪种体验多留一点时间？', [
    ['B', '做完一件搁置了的小事', { achievement: 3, freedom: 1 }],
    ['D', '放慢节奏，空出一点休息时间', { serenity: 3, relational: 1 }],
    ['C', '按自己的方式试一个新点子', { freedom: 3, achievement: 1 }],
    ['A', '和喜欢的人聊聊彼此近况', { relational: 3, serenity: 1 }],
  ]),
  question('H-04', '听到下面哪句话最能打动你？', [
    ['A', '"有你真好，我们彼此陪伴"', { relational: 3, serenity: 1 }],
    ['C', '"去做你想做的，我支持你"', { freedom: 3, achievement: 1 }],
    ['B', '"你比想象中更优秀"', { achievement: 3, freedom: 1 }],
    ['D', '"慢慢来，一切都会好的"', { serenity: 3, relational: 1 }],
  ]),
  question('H-05', '最近一次完成任务或日常安排，哪一部分最让你满足？', [
    ['D', '从容做完之后还能停下来休息', { serenity: 3, relational: 1 }],
    ['C', '能自己选择做法和顺序', { freedom: 3, achievement: 1 }],
    ['B', '让卡住的事情有一点进展', { achievement: 3, freedom: 1 }],
    ['A', '和他人一起完成一件事的过程', { relational: 3, serenity: 1 }],
  ]),
  question('H-06', '回想过去两周，如果只留一个片段提醒自己，这个片段更可能是？', [
    ['B', '一件事情有了进展', { achievement: 3, freedom: 1 }],
    ['A', '和熟悉的人自在相处', { relational: 3, serenity: 1 }],
    ['C', '自己决定怎么用一段时间', { freedom: 3, achievement: 1 }],
    ['D', '安静地休息了一会儿', { serenity: 3, relational: 1 }],
  ]),
], {
  relational: {
    name: '连接与陪伴',
    headline: '留一点时间给想见的人',
    rationale: '选择相处、聊天或彼此陪伴，会给这个主题加分。',
    example: '可以回想过去两周和在意的人相处的片刻，或想象下次见面。你最想记住哪个细节？',
    strength: '做完可以留意，让你舒服的是有人在场、被听见，还是一起做了什么。',
    limitation: '能相约的时间会变。如果这周想独处，也可以只把那个片段留在心里。',
    action: '如果愿意，这周可以给想联系的人发一句问候，告诉对方有空再回就好。',
  },
  achievement: {
    name: '推进与完成',
    headline: '看见一件小事的进展',
    rationale: '选择完成手上的事、看见进展或解开一个难题，会给这个主题加分。',
    example: '可以回想过去两周推进过的一件小事，或想象下次动手时的情形。哪一步会让你觉得有了进展？',
    strength: '做完可以留意，满足感来自动手、把难点弄清，还是看到完成。',
    limitation: '偶尔停下来很正常。没做完时，你仍可以只回想已经推进的一点。',
    action: '愿意的话，挑一件十五分钟内能做到的小事，结束后想一想自己想保留哪一步。',
  },
  freedom: {
    name: '探索与选择',
    headline: '有一小段时间自己决定',
    rationale: '选择尝试新事、自由安排时间或按自己的方式行动，会给这个主题加分。',
    example: '可以回想过去两周自己安排的一段时间，或想象下次散步。吸引你的是试点新鲜事，还是能按自己的节奏来？',
    strength: '做完想一想，刚才自己选的那一项，有没有让这段时间过得更自在？',
    limitation: '试新事也需要精力。安排已经很多时，可以只调整一个小决定。',
    action: '愿意的话，为一次散步或休息自己挑时间、地点或路线。只改一项就行。',
  },
  serenity: {
    name: '安静与舒缓',
    headline: '给一件安静的小事留时间',
    rationale: '选择独处、放慢速度或空出休息时间，会给这个主题加分。',
    example: '可以回想过去两周不用赶着回应的一刻，或想象下次能歇一会儿。你最想先放下什么？',
    strength: '做完可以留意，是声音少了、节奏慢了，还是终于能把手头的事停一下。',
    limitation: '很难留出整段安静时，可以只空两分钟。休息的长短不代表生活过得好坏。',
    action: '如果今天有余力，可以留十分钟慢慢喝杯水或听一首歌。也可以先不安排。',
  },
}, { reportRevision: 5 });

const candidateTests = {
  'spirit-animal': spiritAnimal,
  'communication-style': communicationStyle,
  'happiness-source': happinessSource,
  'ei-person': createSocialRecovery(question),
  'meeting-role': createTeamContribution(question),
};

export function getCandidateTest(id) {
  return Object.hasOwn(candidateTests, id) ? candidateTests[id] : null;
}

// Practice lines for communication report v4. Only a chosen primary option
// can supply a line. These examples never enter the quiz or a saved summary.
const conversations = {
  'C-01': '群里分工',
  'C-02': '数字有出入',
  'C-03': '朋友倾诉',
  'C-04': '方案受阻',
  'C-05': '收到礼物',
  'C-06': '观点不同',
};

const openings = {
  'C-01-A': ['先说自己能做什么、什么时候做完，再问同伴来不来得及。', '我先整理一页提纲，今晚发到群里。大家明早一起看，来得及吗？',
    '说清时间，同伴就能安排接下来的一步。', '还没估好工作量时，可以先约个回话的时间。'],
  'C-01-B': ['翻到上次的记录，挑两个可行的办法。', '我看了下记录，想到两个办法。咱们先一起试一轮，还是分头做？',
    '把两个办法摆在一起，大家就能比较各自需要的时间。', '先确认这次的时间和人手是否有变化。'],
  'C-01-C': ['说说你为什么想接手。', '我想来试试，正好也想把这件事的来龙去脉弄清楚。',
    '别人能听到你的意愿，也知道你为什么感兴趣。', '如果已有同伴在做，可以先问哪里需要搭把手。'],
  'C-01-D': ['先私下问一句，再确认哪些话可以带回群里。', '这样改会影响你的安排吗？你希望我怎么跟大家说？',
    '受影响的人有机会先说出自己的顾虑。', '转述前和本人核对，只说对方同意分享的部分。'],

  'C-02-A': ['核对手边这份记录的出处，再请大家一起看。', '这里可能还要确认一下。咱们看的原表是同一个版本吗？',
    '先找版本差异，能缩小要查的范围。', '版本相同时，再看看单位和统计时段。'],
  'C-02-B': ['如果一个数字会影响决定，先把讨论停在这里。', '这个数字要再核对一下，我们先看一眼原表好吗？',
    '大家能在作决定前留出核对的时间。', '如果暂时查不到，约好由谁在什么时候补上。'],
  'C-02-C': ['散会后找对方单独商量。', '刚才那个数字我这边有点出入。你现在方便一起对一下吗？',
    '单独谈可以留出时间慢慢看两份记录。', '如果马上就要据此决定，可以先提醒大家暂缓。'],
  'C-02-D': ['用一处具体差异说明你看到的情况。', '我看到的数字有点不同。比如这一栏，咱们一起对一下好吗？',
    '点出具体一栏，对方可以直接找到差异。', '例子只能说明这一处，其他部分还可以一起看。'],

  'C-03-A': ['把感受留在自己身上，给朋友留出说话的地方。', '听到这里我有点心疼你。你当时是什么感受？',
    '一句回应能让朋友知道你在听。', '朋友的感受可能和你不同，先听对方怎么说。'],
  'C-03-B': ['等朋友讲完，再问现在需要什么。', '你想让我再听一会儿，还是想一起商量接下来怎么办？',
    '朋友可以决定这次谈话需要哪种支持。', '如果对方也说不清，安静陪一会儿就好。'],
  'C-03-C': ['先征求朋友的意见，再一起想办法。', '要不要一起想想，接下来哪一步能让你轻松一点？',
    '朋友能决定现在要不要进入商量的阶段。', '如果朋友想接着说，先把办法放一放。'],
  'C-03-D': ['把没听清的一处问明白。', '我怕自己听岔了。你们是从哪一步开始有不同想法的？',
    '确认先后顺序，能少一些猜测。', '如果朋友正难过，先听听感受，细节可以稍后再问。'],

  'C-04-A': ['先听对方担心的影响，再一起调整。', '这件事现在最让你担心的是什么？我们一起看看能怎么改。',
    '听到具体顾虑，更容易找到要保留的部分。', '如果对方还在整理思路，可以约个时间再一起想。'],
  'C-04-B': ['说出听到消息时的心情，也讲清你的用意。', '听你这么说，我有点着急。我想跟你一起把卡住的地方找出来。',
    '把着急的缘由说开，对方更容易听懂你的意图。', '说完停一停，让对方有时间补充情况。'],
  'C-04-C': ['翻出当初的约定，核对一处可能的理解差异。', '咱们对着原来的约定看一遍吧。哪一步跟你当时想的不一样？',
    '把两种理解摆到一起，更容易找到卡住的地方。', '如果条件已经变了，还要重新商量约定。'],
  'C-04-D': ['请伙伴先挑出最想改的一点。', '要是今天只能先改一处，你最希望我们改哪里？',
    '先确定一个着手点，讨论就容易开始。', '其他问题也可以记下来，约好下一次再看。'],

  'C-05-A': ['接住对方的好意，坦白说出自己的需要。', '谢谢你惦记我！这份礼物我暂时用不上，心意我收到了。',
    '对方能同时听到你的感谢和实际需要。', '如果旁边人多，具体原因可以留到私下再说。'],
  'C-05-B': ['把收到心意时的感受说出来。', '刚认识就收到你的礼物，我挺惊喜的。谢谢你这份心意！',
    '说出打动你的地方，感谢会更具体。', '换成自己的真实感受。需要婉拒时也可以直接说明。'],
  'C-05-C': ['当面道谢，等两个人单独说话时再解释。', '刚才谢谢你了。我想单独跟你说一声，这个我眼下用不上。',
    '私下说明给双方都留了回应的空间。', '需要当场决定是否收下时，先把自己的打算说清楚。'],
  'C-05-D': ['不太确定礼物怎么用时，先问一个小问题。', '谢谢你！能教教我这个怎么用吗？',
    '了解用途后，你可以再决定怎么回应。', '如果已经决定婉拒，可以直接道谢并说明。'],

  'C-06-A': ['查过不同资料后，带着具体问题请教。', '我想核对一下适用范围。刚才提到的情况，换一群人还成立吗？',
    '限定一个条件，有助于比较两种看法。', '记不清出处时，先确认资料再引用。'],
  'C-06-B': ['如果分歧在适用范围，可以拿初学者举例。', '我不太同意把这个办法用在所有场合。比如刚上手的时候，会不会还需要别的帮助？',
    '具体例子让人听得出你在讨论哪一点。', '一个例子未必适用于所有情况，也可以问问讲者的看法。'],
  'C-06-C': ['等活动结束，先问讲者是否方便聊两句。', '我对刚才最后一点有点不同的想法。您现在方便聊两句吗？',
    '单独请教能给分歧多一点讨论空间。', '对方要赶时间时，可以问能否改天再请教。'],
  'C-06-D': ['用一句话划出你想讨论的分歧。', '我有个不同看法，能聊聊这个办法在哪些情况下会失效吗？',
    '点出分歧的范围，讲者能直接回应。', '如果只剩很短的时间，先把例子留到会后。'],
};

function conversationOpenings(contributions) {
  return contributions.filter(row => row.primary && Object.hasOwn(openings, row.optionId)).map(row => {
    const [example, action, strength, limitation] = openings[row.optionId];
    return { optionId: row.optionId, questionNumber: row.questionNumber, topic: conversations[row.questionId],
      example, action, strength, limitation };
  });
}

// The score name describes a group of responses. Identify the actual choices
// separately, so that an example or a private exchange is not mistaken for a
// feeling or request. Nothing in this table is saved with the result.
const conversationPatterns = {
  amiable: {
    mixed: '先问对方，也找机会私下聊',
    groups: [
      ['先听听对方怎么想', '先问', {
        'C-01-D': '受影响的伙伴怎么看', 'C-03-B': '朋友需要什么支持', 'C-04-A': '对方最担心什么',
      }],
      ['找个机会私下说', '选择私下', {
        'C-02-C': '商量怎么核对数字', 'C-05-C': '说明礼物是否用得上', 'C-06-C': '请教讲者',
      }],
    ],
  },
  expressive: {
    mixed: '说出自己的想法，也用例子解释',
    groups: [
      ['说出自己的想法', '说出', {
        'C-01-C': '愿意接手的理由', 'C-03-A': '听到朋友倾诉时的感受',
        'C-04-B': '自己的感受和意图', 'C-05-B': '收到心意时的感受',
      }],
      ['举个例子讲清分歧', '用例子说明', {
        'C-02-D': '数字差在哪里', 'C-06-B': '为什么不认同讲者的观点',
      }],
    ],
  },
  direct: {
    mixed: '把眼前要谈的事说清楚',
    groups: [
      ['直接说出要点', '直接说出', {
        'C-01-A': '建议的方案和时间', 'C-02-B': '哪个数字要核对',
      }],
      ['用问题引出下一步', '先问', {
        'C-03-C': '要不要一起想办法', 'C-04-D': '哪一点最需要先改',
      }],
      ['当场说清自己的立场', '当场表明立场，', {
        'C-05-A': '说明自己暂时用不上礼物', 'C-06-D': '说出和讲者的分歧',
      }],
    ],
  },
  analytical: {
    mixed: '查对资料，也弄清细节',
    groups: [
      ['先对照已有的信息', '先查对', {
        'C-01-B': '相关记录', 'C-02-A': '数据来源', 'C-04-C': '原来的约定', 'C-06-A': '支持不同看法的资料',
      }],
      ['先弄清具体情况', '先弄清', {
        'C-03-D': '事情经过和疑点', 'C-05-D': '礼物的用途',
      }],
    ],
  },
};

function describeConversation(key, lines) {
  const pattern = conversationPatterns[key];
  const groups = pattern.groups.flatMap(([title, verb, phrases]) => {
    const matches = lines.filter(line => Object.hasOwn(phrases, line.optionId));
    if (!matches.length) return [];
    const numbers = matches.map(line => line.questionNumber).join('、');
    const actions = matches.map(line => phrases[line.optionId]).join('、');
    return [{ title, detail: `第 ${numbers} 题，你${verb}${actions}。` }];
  });
  return {
    title: groups.length === 1 ? groups[0].title : pattern.mixed,
    detail: groups.map(group => group.detail).join(''),
  };
}

// Reflection v5. The two visible choices may omit a later primary answer.
// The groups describe the wording of those answers, never additional scores.
function reflectOnChoices(winner, primary) {
  const wishes = winner.preferenceOnly || winner.secondaryRecall;
  if (winner.key === 'freedom') {
    const novelty = ['H-01', 'H-02', 'H-03'].some(id => primary.has(id));
    const agency = ['H-04', 'H-05', 'H-06'].find(id => primary.has(id));
    if (novelty && agency) {
      // Retain the two strongest examples in their original order. Cite the
      // choice behind the other part of this suggestion if it fell below them.
      if (!winner.evidence.some(row => row.questionId === agency)) winner.decisionFrom = agency;
      winner.example = '想象有十分钟完全由你安排。要是想给熟悉的事添一点新鲜感，你会换掉哪一步？';
      winner.action = '愿意的话，自己决定给哪件日常小事换个没试过的做法。只改一项，随时可以停。';
    } else if (novelty) {
      winner.example = '想象下次路过一条熟悉的街，发现一家没留意过的小店。什么会让你想停下来看看？';
      winner.action = '愿意的话，给常走的路加个没试过的小游戏，找三扇样子不同的窗。只改一项就好。';
    } else if (agency) {
      winner.example = '想象今天有两件小事要做，都不赶时间。如果顺序由你来定，你想先做哪一件？';
      winner.action = '愿意的话，自己决定下一段空闲时间怎么用。只改一项就好，比如把休息放到前面。';
    }
  } else if (wishes) {
    if (winner.key === 'relational') {
      winner.example = '想象和熟悉的人有一小段不赶时间的谈话。你更想先听听近况，还是讲件自己的小事？';
      winner.action = '如果愿意，给想聊天的人留一句「哪天有空，聊聊近况吗？」不急着定时间。';
    } else if (winner.key === 'achievement') {
      winner.example = '想象手边一件搁置的事终于往前挪了一步。你希望先看见什么变化？';
    } else if (winner.key === 'serenity') {
      winner.example = '想象接下来有一会儿不用赶时间。哪件事可以先放下，让自己歇一歇？';
    }
  }
}

export function listCandidateTests() {
  return Object.values(candidateTests);
}

// The result and answers come from the same completed shared-engine attempt.
// Only draw on options visible in this winner's two examples. The order here
// breaks narrative ties, never scoring ties. Each character has its own scene
// even when the same choice contributes to several winners.
const animalScenes = {
  wolf: {
    'A-06-A': ['狼答应修好木桥。天黑前还差两块板，它先跑去告诉对岸的朋友，免得人家白等。', '挑一件答应过的小事，告诉对方已经做到哪儿，还差哪一步。'],
    'A-03-D': ['篝火边热闹极了。狼只听见身旁的一声叹气，便往那边挪了挪，留出慢慢聊的时间。', '下次有人提到一件近况，先问「那后来呢？」听完这一段再换话题。'],
    'A-08-B': ['林间小路分了岔。狼凭直觉选了左边，回头记住岔口那棵白桦，走几步再看。', '找一件能改主意的小事，按第一感觉试五分钟。时间到了，再决定要不要继续。'],
    'A-05-B': ['狼在林子里找到一块长满苔藓的石头。它记下溪水的声音，打算下次带朋友来听。', '想一个你愿意常去的小角落。试着用一句话告诉朋友怎么找到它。'],
    'A-10-D': ['大家回到窝边，狼把最暖的一块地方留出来，等最后一个家人回家。', '给今晚留一段不用赶路的时间，和家人坐一会儿，哪怕只够喝杯水。'],
    'A-02-D': ['狼退到林边，给受伤的小动物留出安静的空地，自己守在能看见来人的路口。', '朋友想独处时，可以留一句「我晚点再来问你，好吗？」让对方决定。'],
  },
  fox: {
    'A-02-B': ['狐狸不懂怎么照料受伤的小动物，却记得谁常在林里巡护。它跑到路口去找那个人。', '遇到一件不熟悉的小事，先问一个人「这件事找谁请教最合适？」'],
    'A-03-C': ['聚会里，狐狸看见有人正用餐巾折一只船。它走过去，问起那只船的第一道折痕。', '下次想认识一个人，从现场一个让你好奇的细节问起。'],
    'A-09-B': ['两个伙伴都说自己先过桥。狐狸把他们各自看见的事摆在一起，发现说的竟是两座桥。', '听到两种说法时，可以先核对一处细节。比如问「我们聊的是同一次吗？」'],
    'A-06-B': ['桌边冷场了。狐狸换了个问法，「要是明天只能带一件东西去野餐，你会带什么？」', '下次聊天卡住，把一个大问题换成小选择。比如「想去哪儿」换成「看水还是看树？」'],
  },
  bear: {
    'A-02-D': ['熊请围着的伙伴往后让了让，给小动物留出一块听不见脚步声的地方。', '有人需要歇一会儿时，先问「要不要找个安静点的地方？」'],
    'A-10-D': ['傍晚，熊把柴火添好，挪出一把椅子。家人一进门就能坐下来，说一件今天的小事。', '选一个家里每天都做的小动作，今晚一起做一次。一起叠毛巾也算。'],
    'A-07-C': ['营地还缺一顶帐篷。熊接过地钉，一颗颗敲稳，伙伴们终于有了避雨的地方。', '挑一件分到手的小事，先把其中能独立做完的一步交出去。'],
    'A-06-A': ['熊答应带早餐。出发那天，它先把面包放到门边，再去收拾别的行李。', '给一件约好的事放个看得见的提醒，比如把要还的书放到门边。'],
    'A-03-D': ['热闹的长桌边，熊端着两碗汤坐下。只聊一个话题，也足够把汤慢慢喝完。', '抽一小段时间，和一位朋友聊聊上次没说完的那件事。'],
    'A-05-B': ['熊在林下找到一小片树荫。它铺开毯子，把赶路变成了一顿慢午餐。', '在常走的路上找一处能歇脚的地方，下次路过时停两分钟。'],
  },
  eagle: {
    'A-04-B': ['鹰飞过屋顶才看见，绕来绕去的两条小路，尽头是同一扇门。', '有两个办法拿不定主意时，先各写下它最后能带你到哪儿。'],
    'A-05-A': ['山巅的云散了，鹰看清河湾的位置，才知道飞到那里得歇几次。', '挑一个远一点的目标，在日历上标出第一个能停下来看看进度的日子。'],
    'A-10-C': ['鹰想去没见过的山谷。它绕到高处，先找到了回程那座红屋顶。', '挑一种想试的新体验，先想好什么时候回来，再决定走多远。'],
    'A-03-C': ['鹰从露台上看了一圈，发现最有趣的人正在角落里摆弄一张旧地图。', '到陌生场合时，可以先看一圈，挑一处让你好奇的地方再靠近。'],
    'A-01-C': ['鹰先飞向看好的方向。飞过第一棵树，它又升高一点，看路有没有偏。', '给正在试的方向定一个小路标。到了那里，再看看要不要转弯。'],
  },
  owl: {
    'A-08-A': ['猫头鹰把两条路线摊在月光下。一条近，一条有水。带不带水壶，答案就不同。', '比较两个方案时，圈出一条会改变决定的信息，先去核实它。'],
    'A-06-C': ['猫头鹰把一团乱麻摊开，找到一个绳结。只松这一个，两头就分开了。', '朋友带来一串问题时，试问「哪一件弄清楚，别的就好办了？」'],
    'A-07-B': ['搭桥的木头不够，猫头鹰画出两张图。一张要长木板，另一张只用绳子和短枝。', '想方案时，试着拿掉一样最难凑齐的东西，再画个草图。'],
    'A-01-A': ['地图上有两道弯。猫头鹰找到了弯道旁的老树，才把爪尖落在图上的一点。', '开口说「我猜」前，找一条双方都能确认的线索，从那里说起。'],
    'A-10-A': ['夜深了，猫头鹰把灯转向书页。读到一个好问题，它合上书，给自己留了几分钟。', '下次独处时，选一句让你停下来的话，写下它让你想到了什么。'],
  },
  dolphin: {
    'A-08-C': ['海豚想选一条回湾的路。它问过两位老朋友，听出了一个担心水浅，一个担心风大。', '征求意见时，多问一句「你选这条路，最看重什么？」'],
    'A-06-B': ['船边静悄悄的。海豚吹起一个泡泡，等着看谁愿意接上第二个。', '遇到冷场，可以先说一件自己的小趣事，留个空隙让人接话。'],
    'A-04-D': ['海豚有一次施展治愈魔法的机会。它游到朋友身边，先问哪里最需要照顾。', '想替朋友解围时，先问「你想我听听，还是一起想个办法？」'],
    'A-05-C': ['海浪一下一下碰着礁石。海豚顺着节奏，在两声浪响之间等到了同伴的回应。', '聊得很投入时，试着停一拍，听听对方还有没有话想接。'],
    'A-10-B': ['海豚发起了一场海湾旅行，先让每个伙伴说出一个想停靠的地方。', '约朋友出游，先问一句「这趟你最不想错过什么？」再安排路线。'],
    'A-03-A': ['海豚在两群伙伴中来回游，听见大家都在聊同一场流星雨。', '下次在不同圈子里听到相同的兴趣，征得同意后，试着帮两个人搭个话。'],
    'A-02-A': ['海豚在稍远的水面等着。直到小伙伴自己游近，它才轻轻叫了一声。', '想关心一个安静下来的朋友时，可以发一句「我在，晚点回也行」。'],
  },
  deer: {
    'A-02-A': ['鹿在灌木旁停下，隔着一段距离看小动物的耳朵动了动。它把想靠近的那一步收了回来。', '朋友突然沉默时，先留几秒空白，看看对方是否还想说。'],
    'A-03-B': ['聚会里，鹿选了窗边的长凳。旁边还有一个空位，刚好够后来的人坐下。', '下次到人多的地方，先给自己找个舒服的位置，再决定要不要聊。'],
    'A-09-C': ['伙伴受了委屈，鹿陪它坐在溪边。等水面平静下来，才一起想怎么开口。', '有人说起委屈时，试着先说「听着真不好受」，等一等再给主意。'],
    'A-10-D': ['回家的路上，鹿慢了下来，好让身边的小鹿也能一步一步踩进它的脚印。', '找一件家人喜欢的日常小事，试一次按对方的节奏一起做。'],
    'A-08-C': ['鹿听了几条选路的建议，又找了块清静的草地，想想哪条路自己走着最舒服。', '听完建议后，留一分钟，问问自己「哪一点让我觉得踏实？」'],
    'A-04-D': ['鹿有一片能治愈伤口的叶子。它把叶子放在手边，等朋友点头再递过去。', '想帮忙时，先问一句「现在需要我做点什么吗？」也给对方说不用的机会。'],
  },
  leopard: {
    'A-08-D': ['豹站在长长的石阶前。它先跳上第一阶，脚一落稳，第二步就看清了。', '从一件迟迟没开始的小事里找出两分钟能做的开头。今天先做到这里。'],
    'A-07-C': ['伙伴们商量好了在哪儿搭营，豹接过第一捆绳子，转眼就把帐篷的一角固定好了。', '领到分工时，先做个小样，问问搭档方向对不对。'],
    'A-01-C': ['天快黑了，豹沿着看好的小径走到第一块石头，停下来听了听水声。', '给一个有把握的想法定一段短试跑。出发前，先想好在哪里停。'],
    'A-10-C': ['豹从没踩过雪，先用一只爪子在雪地上印出一朵花。', '挑一件一直想试的新鲜事，只做一次最简单的动作，看看还想不想再来。'],
    'A-06-D': ['伙伴们围着空地不知怎么玩，豹先踩出一串弯弯的脚印，请大家跟上。', '大家都在等时，先示范一个很小的动作，给其他人留个接手的位置。'],
  },
  butterfly: {
    'A-07-D': ['大家各画了一朵花。蝴蝶把画排成一条小路，又请每个人给邻座的花添一片叶子。', '下次交换点子时，挑两个人各自最喜欢的一小部分，试着拼出第三个方案。'],
    'A-03-A': ['蝴蝶在几张桌子间来回飞，把这桌听来的谜语带到那桌，又捎回一个意外的答案。', '聚会时，用同一个问题和两桌人打招呼，听听会有哪些不同的回答。'],
    'A-05-D': ['蝴蝶飞进花园，沿着香味拐了个弯，找到一朵藏在叶子背后的小花。', '给熟悉的路换个玩法。挑一种颜色，看看沿途能遇见几次。'],
    'A-10-C': ['蝴蝶绕过篱笆，只多飞了一小段，竟看见和院子里全然不同的花。', '给下一次散步加一个没拐过的弯，记住一处让你想再来的地方。'],
    'A-10-B': ['旅程快结束了，蝴蝶请每位朋友挑一片叶子，当作这趟旅行的封面。', '和朋友出游后，试着各给这一天取个名字，再交换着看。'],
    'A-04-B': ['蝴蝶借到一双大翅膀，飞到花园上空。昨天绕不开的篱笆，从上面看只有细细一条。', '挑一件熟悉的小事，换个位置再看看。站到窗边画一画桌子也行。'],
  },
  turtle: {
    'A-01-D': ['夜色盖住了脚印，龟在树根边歇下。天一亮，小路又从草丛里露了出来。', '碰到不急着定的事，给自己留一晚，也约好明天几点再看。'],
    'A-04-C': ['龟把时间停在夕阳刚碰到水面的那一刻。涟漪里的金线，它终于一条条看清了。', '今天遇到喜欢的片刻，先停十秒，记住一个平常容易错过的小细节。'],
    'A-10-A': ['龟带着一本书去了池边，太阳挪了半寸，它也只读了喜欢的那一页。', '选一段只留给自己的时间，翻两页书。可以在最喜欢的地方停下。'],
    'A-03-B': ['龟在热闹的岸边找了块平石，慢慢坐稳，等身边的谈话有了空隙。', '下次参加聚会，给自己留一段只听不说的时间。'],
    'A-05-C': ['海浪推着小石子来来回回。龟听了三声潮响，才挑了个舒服的步子往前走。', '两件事之间，试着听一会儿周围的声音，再打开下一条消息。'],
    'A-08-A': ['龟摊开两张路线图。它只比较今天要走的第一段，明天那页先折起来。', '查资料前，写一个今天必须弄清的问题。找到答案就先停一停。'],
  },
  lion: {
    'A-09-A': ['分食物时，最小的伙伴没领到。狮子叫住大家，请它先说说刚才发生了什么。', '若有人被打断，可以试着说「我还想听听刚才没说完的那一句」。'],
    'A-07-A': ['出发前，狮子在沙地上画出目的地，又给伙伴留了一根树枝，让大家补上路线。', '下次分工，先用一句话说出要一起完成的事，再请大家补上遗漏。'],
    'A-06-D': ['谁也没迈出第一步，狮子先把鼓敲了两下，转身把鼓槌递给想试的伙伴。', '遇到迟迟没人开头的事，先示范一次，再问谁想接下一步。'],
    'A-01-B': ['暮色快把路吞没了。狮子喊来四散的伙伴，数清脚步声才一起出发。', '临时改计划时，先确认每个人都收到了同一条消息。'],
    'A-10-B': ['伙伴们想去探险，狮子举起一面小旗，好让最后出发的人也知道在哪儿集合。', '组织下一次活动时，试着把集合地点和时间放在第一句话里。'],
    'A-05-A': ['站在山顶，狮子能看见远处的湖。它回到山脚，先指给大家看山腰那棵树。', '说完一个大目标，顺手指出大家今天就能一起抵达的第一站。'],
  },
  snake: {
    'A-02-C': ['蛇在草丛边停住，先听脚步声从哪里来，等周围安静下来再探头。', '准备聊一件私事前，先看看场合，再问「现在方便说吗？」'],
    'A-04-A': ['蛇借到了读心的本领，却一下听见好几种想法。它决定问问朋友，此刻最想说哪一个。', '下次不确定对方的意思，可以问「我听成了……，这样理解对吗？」'],
    'A-09-D': ['争论声盖过了小伙伴的声音。蛇等到短短的停顿，开口把话题带回刚才漏掉的那句。', '如果暂时不便表态，给自己定一个回到话题的时间。'],
    'A-10-A': ['蛇在一块暖石上安静地盘起身。白天听来的话，到了傍晚才慢慢理出头绪。', '挑一句让你在意的话，独处时写下两种可能的理解。'],
    'A-06-C': ['蛇顺着一串交叠的足迹往回找，发现最乱的地方只有两条路交叉。', '朋友说事情很乱时，先试着分开「已经发生的」和「还在担心的」。'],
  },
};

export function buildCandidateReport(test, result, answers) {
  if (!test || !Array.isArray(result?.allScores) || !Array.isArray(answers) ||
      answers.length !== test.questions.length) return null;

  const choices = new Map();
  for (const choice of answers) {
    const { questionIndex, optionIndex } = choice || {};
    const question = test.questions[questionIndex];
    const option = question?.options[optionIndex];
    if (!Number.isInteger(questionIndex) || !Number.isInteger(optionIndex) ||
        !option || choices.has(questionIndex)) return null;
    choices.set(questionIndex, option);
  }
  const scoreByKey = new Map();
  for (const entry of result.allScores) {
    const { key, score } = entry || {};
    if (!Object.hasOwn(test.results, key) || !Number.isFinite(score) || score < 0 || scoreByKey.has(key)) return null;
    scoreByKey.set(key, score);
  }
  const resultKeys = Object.keys(test.results);
  if (scoreByKey.size !== resultKeys.length) return null;
  // The two one-vote catalogs use a count, never primary/secondary weights.
  const counted = (test.reportKind === 'team-contribution' && [
    'meeting-role-p03-r01-report-v1', 'meeting-role-p03-r01-report-v2', 'meeting-role-p03-r01-report-v3',
  ].includes(test.versions?.report)) ||
    (test.reportKind === 'social-recovery' && [
      'ei-person-p03-r01-report-v1', 'ei-person-p03-r01-report-v2',
    ].includes(test.versions?.report));
  const numbered = counted || (test.reportKind === 'character' && [
      'spirit-animal-p02-r02-report-v3', 'spirit-animal-p02-r02-report-v4',
    ].includes(test.versions?.report)) ||
    (test.reportKind === 'communication' && [
      'communication-style-p02-r02-report-v3', 'communication-style-p02-r02-report-v4', 'communication-style-p02-r02-report-v5',
    ].includes(test.versions?.report)) ||
    (test.reportKind === 'reflection' && [
      'happiness-source-p02-r02-report-v2', 'happiness-source-p02-r02-report-v3', 'happiness-source-p02-r02-report-v4',
      'happiness-source-p02-r02-report-v5',
    ].includes(test.versions?.report));
  const explainWeights = numbered || (test.reportKind === 'character' &&
    test.versions?.report === 'spirit-animal-p02-r02-report-v2');
  const questionNumbers = numbered ? new Map(test.questions.map((row, index) => [row.id, index + 1])) : null;
  // Every report must match this answer set, even when it hides the score table.
  for (const key of resultKeys) {
    let total = 0;
    for (const option of choices.values()) total += option.scores[key] ?? 0;
    if (scoreByKey.get(key) !== total) return null;
  }
  const max = Math.max(...scoreByKey.values());
  if (max <= 0) return null;

  const winnerKeys = resultKeys.filter(key => scoreByKey.get(key) === max);
  function entry(key) {
    const primary = new Set();
    const evidence = [];
    test.questions.forEach((question, questionIndex) => {
      const option = choices.get(questionIndex);
      const weight = option.scores[key];
      if (explainWeights && weight > 0 && weight === Math.max(...Object.values(option.scores))) {
        primary.add(question.id);
      }
      if (weight > 0) evidence.push({ questionId: question.id, optionId: option.id, text: option.text, weight });
    });
    evidence.sort((a, b) => b.weight - a.weight);
    const shown = evidence.slice(0, 2);
    const winner = { key, ...test.results[key], evidence: shown };
    // Secondary recall can sit outside the two visible examples. Inspect
    // each winner separately, without interpreting a scoring link as an event.
    if (test.reportKind === 'reflection' && evidence.length && [
      'happiness-source-p02-r02-report-v3', 'happiness-source-p02-r02-report-v4',
      'happiness-source-p02-r02-report-v5',
    ].includes(test.versions?.report)) {
      const recall = evidence.filter(row => ['H-01', 'H-05', 'H-06'].includes(row.questionId));
      if (!recall.length) winner.preferenceOnly = true;
      else if (test.versions.report !== 'happiness-source-p02-r02-report-v3' &&
          primary.size && recall.every(row => !primary.has(row.questionId))) {
        winner.secondaryRecall = true;
      }
      if (test.versions.report === 'happiness-source-p02-r02-report-v5') {
        reflectOnChoices(winner, primary);
      }
    }
    if (explainWeights) {
      // Keep the first example. Break a tie for second place in favor of
      // a primary contribution if neither example would otherwise show one.
      if (test.reportKind === 'character' && primary.size && shown.length === 2 && !shown.some(row => primary.has(row.questionId))) {
        const replacement = evidence.find(row => row.weight === shown[1].weight && primary.has(row.questionId));
        if (replacement) shown[1] = replacement;
      }
      if (test.reportKind === 'character' && test.versions.report === 'spirit-animal-p02-r02-report-v4') {
        const scenes = animalScenes[key];
        // A story is optional for an unknown edition or a missing option.
        // Secondary evidence can inspire it only if the role has no primary.
        const source = scenes && Object.keys(scenes).find(id => shown.some(row =>
          row.optionId === id && (!primary.size || primary.has(row.questionId))));
        if (source) {
          winner.sceneFrom = source;
          [winner.example, winner.action] = scenes[source];
        }
      }
      winner.basis = {
        ...(counted ? { counted: true } : {}),
        score: scoreByKey.get(key),
        primary: primary.size,
        contributions: evidence.map(row => ({
          ...row, primary: primary.has(row.questionId),
          ...(numbered ? { questionNumber: questionNumbers.get(row.questionId) } : {}),
        })),
      };
    }
    if (test.reportKind === 'communication' && [
      'communication-style-p02-r02-report-v4', 'communication-style-p02-r02-report-v5',
    ].includes(test.versions?.report)) {
      const lines = conversationOpenings(winner.basis.contributions);
      if (lines.length) {
        const { example, action, strength, limitation } = lines[0];
        Object.assign(winner, { openings: lines, example, action, strength, limitation });
        if (test.versions.report === 'communication-style-p02-r02-report-v5') {
          winner.conversation = describeConversation(key, lines);
        }
      }
    }
    if (test.reportKind === 'social-recovery' && test.versions?.report === 'ei-person-p03-r01-report-v2') {
      // Two visible examples can hide a different order later in the answers.
      const breaks = recoveryBreaks(winner.basis.contributions);
      if (breaks.length) {
        const { example, action } = breaks[0];
        Object.assign(winner, { breaks, example, action });
      }
    }
    if (test.reportKind === 'team-contribution' && test.versions?.report === 'meeting-role-p03-r01-report-v3') {
      const steps = teamSteps(winner.basis.contributions);
      if (steps.length) {
        const { example, action } = steps[0];
        Object.assign(winner, { steps, example, action });
      }
    }
    if (winner.action !== test.results[key].action) winner.personalAction = true;
    return winner;
  }
  const winners = winnerKeys.map(entry);
  if (winners.some(winner => winner.evidence.length === 0)) return null;

  const report = { testId: test.id, version: { ...test.versions }, winners };
  if (test.nearScoreGap && winners.length === 1) {
    const near = resultKeys.filter(key =>
      scoreByKey.get(key) > 0 && scoreByKey.get(key) < max &&
      max - scoreByKey.get(key) <= test.nearScoreGap,
    ).map(entry);
    if (near.length) report.near = near;
  }
  return report;
}
