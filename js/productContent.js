// Candidate content inherits option IDs and weights from the P01-R02 frozen quiz specification.
// It is isolated from the legacy catalog. See docs/CONTENT.md for source and release scope.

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

function defineCandidate(metadata, questions, results) {
  return {
    ...metadata,
    questionCount: questions.length,
    versions: {
      content: `${metadata.id}-p02-r01-content-v1`,
      scoring: 'p02-r01-weighted-highest-ties-v1',
      report: `${metadata.id}-p02-r01-report-v1`,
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
    headline: '狼 · 和同伴一起找方向',
    example: '自己能先迈一步，也愿意回头确认同伴有没有跟上。',
    strength: '适合既要往前走、又要照应同行者的场景。',
    limitation: '想照应每个人时，可能在等待中错过时间。队伍需要作决定时，可以先约好截止点。',
    action: '下次和朋友定计划时，先确认大家最想留下的一个环节。',
  },
  eagle: {
    name: '鹰',
    headline: '鹰 · 先看看远处',
    example: '遇到岔路时，先找一个能看清全局的位置。',
    strength: '适合比较路线时先问每条路会通往哪里。',
    limitation: '只看远处的目标，容易漏掉眼前缺的准备。选好方向后先确认第一步。',
    action: '碰到两个都想选的方案，试着各写一句它会把你带到哪里。',
  },
  bear: {
    name: '熊',
    headline: '熊 · 把脚下照顾好',
    example: '事情突然变多时，你在这些情境中的选项更照顾眼前的人和物。',
    strength: '任务纷乱时，先顾好眼前的需求可以帮队伍站稳。',
    limitation: '熟悉的节奏有时会遮住需要换路的信号。可以给计划留一个重新判断的时点。',
    action: '安排一天活动时，为吃饭或停下来休息留一段空白。',
  },
  fox: {
    name: '狐狸',
    headline: '狐狸 · 给问题换个入口',
    example: '遇到原路走不通的场景时，本次选项更多指向找替代办法。',
    strength: '原路线走不动时，多找一条路可以恢复选择空间。',
    limitation: '路径越多也越难选。试新办法之前，先想好什么情况说明该停下。',
    action: '下次一个小计划卡住时，问一句还有哪条路可以试？',
  },
  owl: {
    name: '猫头鹰',
    headline: '猫头鹰 · 等线索拼完整',
    example: '碰到信息不够的情境，你选中的做法更多涉及观察、核对和推敲。',
    strength: '信息明显不足时，核对线索能帮助定位真正的问题。',
    limitation: '等线索全齐可能让决定一再延后。可以约定核对到什么程度就先行动。',
    action: '要回应一条还没看懂的消息时，先找出自己最想确认的一处。',
  },
  dolphin: {
    name: '海豚',
    headline: '海豚 · 把人连到一起',
    example: '在本次合作情境里，你选中的办法更多涉及分享想法和听听他人的感受。',
    strength: '多人各有想法时，邀请大家开口可以找到共同的一小步。',
    limitation: '想法越多，越需要整理。听完大家的意见之后，最好确认眼下共同要做哪一步。',
    action: '下一次大家等着开场时，可以问问每个人今天想做的一件小事。',
  },
  deer: {
    name: '鹿',
    headline: '鹿 · 给感受一点空间',
    example: '遇到紧张情境，先留意气氛，给自己和别人一点缓冲。',
    strength: '情绪紧绷的场面里，留一点安静空间可以让旁人有机会说话。',
    limitation: '留出缓冲后，分歧可能依旧悬着。需要面对时，可以约一个再聊的时间。',
    action: '朋友倾诉时，可以先问对方想被听见，还是想一起想办法。',
  },
  leopard: {
    name: '豹',
    headline: '豹 · 先做一个小动作',
    example: '目标已经比较清楚时，你选中的剧情更常指向行动。',
    strength: '能随时回退的小行动可以让不确定的问题更具体。',
    limitation: '行动难以撤回时，速度可能放大失误。先核对条件，再找能回退的一小步。',
    action: '挑一个卡住的计划，试着做一个五分钟内能撤回的步骤。',
  },
  butterfly: {
    name: '蝴蝶',
    headline: '蝴蝶 · 为变化留扇窗',
    example: '当既定路线和没试过的体验都可选时，本次选择更多指向探索。',
    strength: '熟悉方案不合适时，尝试新组合能发现意外的选择。',
    limitation: '新鲜办法也需要时间来熟悉。有明确时限时，可以保留一个熟悉的环节。',
    action: '给一个熟悉的周末习惯换个小细节，看看感受会不会变化。',
  },
  turtle: {
    name: '龟',
    headline: '龟 · 按自己的节奏走',
    example: '在有点不确定的场景里，你选中的办法更倾向先做可持续的一步。',
    strength: '长任务里，把节奏定得能坚持，可以让下一步更轻。',
    limitation: '一步步求稳时也要看截止时间。时间有限时，先决定必须做完哪一段。',
    action: '把一件费力的事拆成今天能完成的一小段。',
  },
  lion: {
    name: '狮子',
    headline: '狮子 · 先站出来定方向',
    example: '团队没有明确下一步时，你的这次选择更多指向先发起行动。',
    strength: '队伍没有方向时，提出一个可讨论的起点可以让事情开始。',
    limitation: '太早定下方案，会让后来者难提不同意见。把建议说明为可以讨论的草稿。',
    action: '小组卡住时提议一个下一步，并留出时间听不同意见。',
  },
  snake: {
    name: '蛇',
    headline: '蛇 · 先安静看一会儿',
    example: '事态还在变化时，你选中的办法更倾向等待信息变清楚再行动。',
    strength: '局面仍在变动时，等合适时机可以减少匆忙承诺。',
    limitation: '观察时间太长，伙伴可能不知道你是否会回应。可以先约一个回复时间。',
    action: '下次需要立即表态却信息不足时，先约定一个回复时间。',
  },
});

const communicationStyle = defineCandidate({
  id: 'communication-style',
  name: '你的沟通风格是什么？',
  summary: '从六个真实可遇的情境，找一句自己愿意尝试的沟通开场。',
  purpose: '观察自己在协作、倾诉或分歧时如何开场，从结果中试一句可以用在下次对话的话。',
  audience: '想为同伴协调、朋友倾诉、分歧表达或边界沟通找到一个起点的人。',
  duration: 2,
  category: 'personality',
  method: '每个选项给一个开场方式主权重和另一个方式辅权重。报告展示本次最高分的全部方式，并列表示这些开场同样贴近本次题目选择。',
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
    headline: '先讲重点',
    example: '在群里协调任务时，用一句话写清下一步和时间。',
    strength: '把要讨论的行动放在前面，有助于大家用更短的时间对齐下一步。',
    limitation: '紧急沟通时有帮助。需要表达关心时，只有结论可能显得生硬。',
    action: '先说你建议的行动，再问一句对方有什么顾虑。',
  },
  analytical: {
    name: '先核对信息',
    headline: '先核对信息',
    example: '发现会议里的数字有出入时，先确认口径和来源。',
    strength: '先定来源和口径，能把事实分歧和观点分歧区分开。',
    limitation: '复杂问题更容易厘清。时间紧时可以先说明目前能确认的一点。',
    action: '用一句话区分已经确认的事实和仍待核对的信息。',
  },
  expressive: {
    name: '先说感受与意图',
    headline: '先说感受与意图',
    example: '大家还没形成共识时，用一个例子解释自己为什么关注这件事。',
    strength: '给出感受和一件具体的事情，可以让抽象的分歧落到同一场景。',
    limitation: '生动的例子有助于接住话题。意见不合时留出停顿，让对方也能表达。',
    action: '分享例子后，补一句你希望大家现在讨论的问题。',
  },
  amiable: {
    name: '先听清彼此需求',
    headline: '先听清彼此需求',
    example: '朋友来倾诉时，先给对方讲完的空间，再问需要哪种支持。',
    strength: '先确认彼此需要，可以分清对方想被倾听还是想一起找办法。',
    limitation: '关照双方的感受时有帮助。涉及安排或边界时，也要给出自己的选项。',
    action: '复述你听到的需要，然后说清自己能做的一件事。',
  },
});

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
    headline: '连接与陪伴',
    example: '最近让你满足的片段，可能包括一段被认真听见的对话。',
    strength: '让连接变成一次时间明确的小约定，有时比等一个大计划更容易开始。',
    limitation: '能相约的时间和人会变，近期没能见面也不必勉强。可以从一条不急着收回信的问候开始。',
    action: '这周找一个合适的时间，约可信任的人聊十分钟。',
  },
  achievement: {
    name: '推进与完成',
    headline: '推进与完成',
    example: '把一件搁置的事往前推一点，也可能让你感到满足。',
    strength: '注意一件事的进展，可以帮你看见哪些做法想继续。',
    limitation: '一次完成感不能代表每段时间的生活状态。计划被打断时，可以只记下已经推进的一点。',
    action: '挑一件十五分钟内能完成的事，做完后记下哪一步最满足。',
  },
  freedom: {
    name: '探索与选择',
    headline: '探索与选择',
    example: '试一条新路线，或按自己的节奏安排一点时间，可能比期待的大事更有意思。',
    strength: '对一段时间拥有一点选择权，可以帮你发现什么体验值得保留。',
    limitation: '尝试新事也需要精力。选择有限的那天，可以只挑一件自己能决定的小事。',
    action: '这周尝试一件免费的、平时没做过的小事。',
  },
  serenity: {
    name: '安静与舒缓',
    headline: '安静与舒缓',
    example: '不用回应消息的一段空白时间，可能就是这几天想留住的片段。',
    strength: '主动留一段不赶时间的片刻，可以帮助你察觉什么样的休息适合自己。',
    limitation: '有些阶段很难留出安静时间。短一点的休息同样可以观察，也不必给自己设固定标准。',
    action: '留十分钟给一件安静的小事，结束后观察它是否让你舒服。',
  },
});

const candidateTests = {
  'spirit-animal': spiritAnimal,
  'communication-style': communicationStyle,
  'happiness-source': happinessSource,
};

export function getCandidateTest(id) {
  return Object.hasOwn(candidateTests, id) ? candidateTests[id] : null;
}

export function listCandidateTests() {
  return Object.values(candidateTests);
}

// The result and answers come from the same completed shared-engine attempt.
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
  const max = Math.max(...scoreByKey.values());
  if (max <= 0) return null;

  const winnerKeys = resultKeys.filter(key => scoreByKey.get(key) === max);
  const winners = winnerKeys.map(key => {
    const evidence = [];
    test.questions.forEach((question, questionIndex) => {
      const option = choices.get(questionIndex);
      const weight = option.scores[key];
      if (weight > 0) evidence.push({ questionId: question.id, optionId: option.id, text: option.text, weight });
    });
    evidence.sort((a, b) => b.weight - a.weight);
    return { key, ...test.results[key], evidence: evidence.slice(0, 2) };
  });

  if (winners.some(winner => winner.evidence.length === 0)) return null;

  return { testId: test.id, version: { ...test.versions }, winners };
}
