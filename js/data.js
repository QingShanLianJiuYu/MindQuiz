/**
 * 测试数据模块 - 定义所有测试的卡片信息、题目和结果
 */

// ===== 12种灵魂动物结果 =====
export const spiritAnimalResults = {
  wolf: {
    emoji: '🐺',
    name: '狼',
    symbol: '忠诚与直觉',
    description: '你的灵魂动物是狼——群体中的守护者与引领者。你天生具有强烈的直觉和敏锐的洞察力，能够在复杂的环境中迅速判断形势。你重视家庭和朋友，对亲近的人有着深厚的忠诚。你既能独立行动，也善于团队协作，在关键时刻总能挺身而出。你的内心深处渴望自由，但也明白团结的力量。',
    traits: ['忠诚可靠', '直觉敏锐', '领导力强', '重视家庭', '坚韧不拔']
  },
  eagle: {
    emoji: '🦅',
    name: '鹰',
    symbol: '远见与自由',
    description: '你的灵魂动物是鹰——天空中的王者与远见者。你拥有超凡的视野和格局，总能从更高的角度审视问题。你追求自由和独立，不愿被世俗的束缚所限制。你有着强大的决断力和执行力，一旦锁定目标就会全力以赴。你的存在本身就是一种力量，激励着周围的人不断向上。',
    traits: ['高瞻远瞩', '独立自主', '决断果敢', '志向远大', '气场强大']
  },
  bear: {
    emoji: '🐻',
    name: '熊',
    symbol: '力量与温柔',
    description: '你的灵魂动物是熊——森林中的守护神与力量象征。你外表看似强悍，内心却充满温柔和关怀。你有着惊人的耐力和毅力，面对困难从不轻言放弃。你享受独处的时光，在安静中汲取力量。你对自然有着天然的亲近感，懂得在忙碌中寻找内心的平静与安宁。',
    traits: ['外刚内柔', '耐力惊人', '保护欲强', '享受独处', '脚踏实地']
  },
  fox: {
    emoji: '🦊',
    name: '狐狸',
    symbol: '智慧与适应',
    description: '你的灵魂动物是狐狸——自然界最聪明的策略家。你机智灵活，善于观察和分析，总能找到解决问题的巧妙方法。你有着出色的社交能力，能够在不同的环境中游刃有余。你的幽默感和魅力让你成为人群中的焦点。你懂得审时度势，在复杂的局面中总能化险为夷。',
    traits: ['机智聪慧', '适应力强', '社交达人', '幽默风趣', '灵活变通']
  },
  owl: {
    emoji: '🦉',
    name: '猫头鹰',
    symbol: '智慧与洞察',
    description: '你的灵魂动物是猫头鹰——黑夜中的智者与观察者。你拥有超越常人的洞察力和分析能力，善于透过表象看到事物的本质。你喜欢深度思考，对知识有着永不满足的渴望。你在夜晚更加活跃和清醒，安静的环境能激发你最好的创造力。你是朋友们的智囊，总能给出深思熟虑的建议。',
    traits: ['深度思考', '洞察力强', '博学多才', '冷静理性', '善于分析']
  },
  dolphin: {
    emoji: '🐬',
    name: '海豚',
    symbol: '欢乐与共情',
    description: '你的灵魂动物是海豚——海洋中的快乐使者与社交明星。你天生乐观开朗，拥有感染他人的快乐能量。你极具同理心，能够敏锐地感知他人的情绪变化。你热爱社交和团队活动，在人群中如鱼得水。你的创造力和想象力丰富，总能为生活增添色彩和乐趣。',
    traits: ['乐观开朗', '同理心强', '社交活跃', '创造力强', '团队精神']
  },
  deer: {
    emoji: '🦌',
    name: '鹿',
    symbol: '优雅与敏感',
    description: '你的灵魂动物是鹿——森林中的优雅精灵与和平使者。你温柔善良，有着细腻的情感和敏锐的感知力。你追求和谐与美好，不喜欢冲突和争执。你有着天然的艺术气质，对美的事物有着独特的鉴赏力。你的存在如同一缕清风，给周围的人带来宁静和舒适。',
    traits: ['温柔善良', '感知敏锐', '追求和谐', '艺术气质', '优雅从容']
  },
  leopard: {
    emoji: '🐆',
    name: '豹',
    symbol: '速度与优雅',
    description: '你的灵魂动物是豹——自然界速度与力量的完美结合。你行动迅速果断，一旦下定决心就会以惊人的效率执行。你有着优雅的外表和强大的内在，在任何场合都能保持从容不迫。你独立自信，不需要他人的认可来证明自己的价值。你的专注力和爆发力让你在关键时刻总能脱颖而出。',
    traits: ['行动迅速', '独立自信', '优雅从容', '专注力强', '爆发力惊人']
  },
  butterfly: {
    emoji: '🦋',
    name: '蝴蝶',
    symbol: '蜕变与自由',
    description: '你的灵魂动物是蝴蝶——自然界最美丽的蜕变者。你拥有不断成长和改变的勇气，每一次蜕变都让你变得更加美丽和强大。你热爱自由，不愿被任何框架所束缚。你对生活充满热情和好奇心，总是在探索新的可能性。你的存在本身就是一种艺术，为世界增添了无限的色彩。',
    traits: ['勇于蜕变', '热爱自由', '充满热情', '好奇心强', '浪漫唯美']
  },
  turtle: {
    emoji: '🐢',
    name: '龟',
    symbol: '坚韧与智慧',
    description: '你的灵魂动物是龟——时间长河中的智者与坚守者。你有着超乎常人的耐心和毅力，深知"慢即是快"的道理。你不急于求成，而是稳扎稳打地朝着目标前进。你内心平静而坚定，外界的喧嚣很难动摇你的决心。你是一个值得信赖的朋友，你的稳重和可靠让人感到安心。',
    traits: ['耐心十足', '稳重可靠', '内心坚定', '大智若愚', '持之以恒']
  },
  lion: {
    emoji: '🦁',
    name: '狮子',
    symbol: '勇气与领袖',
    description: '你的灵魂动物是狮子——万兽之王与天生的领袖。你有着与生俱来的王者气质和领导才能，在任何团队中都能自然而然地成为核心。你勇敢无畏，面对挑战从不退缩。你慷慨大方，愿意保护和帮助身边的人。你的自信和魄力感染着每一个人，让他们愿意追随你的脚步。',
    traits: ['天生领袖', '勇敢无畏', '慷慨大方', '自信魄力', '王者风范']
  },
  snake: {
    emoji: '🐍',
    name: '蛇',
    symbol: '神秘与重生',
    description: '你的灵魂动物是蛇——自然界最神秘而深邃的存在。你有着超强的直觉和第六感，能够感知到他人察觉不到的微妙变化。你善于蜕皮重生，每一次挫折都是你成长的契机。你冷静沉着，在危机中反而能发挥出最佳状态。你的神秘气质让人既敬畏又着迷，你总是保持着一份独特的魅力。',
    traits: ['直觉超强', '神秘深邃', '冷静沉着', '善于重生', '洞悉人心']
  }
};

// ===== 灵魂动物测试 - 10道题目 =====
export const spiritAnimalQuestions = [
  // 场景假设型 (3题)
  {
    question: '你在一片茂密的森林中迷路了，天色渐暗，你会怎么做？',
    type: 'scenario',
    options: [
      { letter: 'A', text: '冷静分析方向，寻找水源或高地来确定位置', scores: { owl: 3, wolf: 2, snake: 1 } },
      { letter: 'B', text: '大声呼喊求助，同时点燃篝火发出信号', scores: { lion: 3, bear: 2, dolphin: 1 } },
      { letter: 'C', text: '相信直觉，选一个方向坚定地走下去', scores: { leopard: 3, eagle: 2, wolf: 1 } },
      { letter: 'D', text: '先找个安全的地方休息，等天亮再说', scores: { turtle: 3, bear: 2, deer: 1 } }
    ]
  },
  {
    question: '你发现一只受伤的小动物躺在路边，你的第一反应是？',
    type: 'scenario',
    options: [
      { letter: 'A', text: '立刻上前查看伤势，想办法救治它', scores: { deer: 3, dolphin: 2, bear: 1 } },
      { letter: 'B', text: '拍照发到网上求助，联系专业救助机构', scores: { fox: 3, owl: 2, butterfly: 1 } },
      { letter: 'C', text: '默默观察一会儿，确认它是否真的需要帮助', scores: { snake: 3, owl: 2, turtle: 1 } },
      { letter: 'D', text: '把它带回家照顾，直到它恢复健康', scores: { bear: 3, wolf: 2, lion: 1 } }
    ]
  },
  {
    question: '你被邀请参加一个陌生人居多的大型聚会，你会？',
    type: 'scenario',
    options: [
      { letter: 'A', text: '在人群中穿梭，和不同圈子都聊上几句', scores: { butterfly: 3, dolphin: 2, lion: 1 } },
      { letter: 'B', text: '找一个安静的角落，等待有缘人来搭话', scores: { deer: 3, turtle: 2, snake: 1 } },
      { letter: 'C', text: '先观察全场，找到最有趣的人再靠近', scores: { fox: 3, eagle: 2, owl: 1 } },
      { letter: 'D', text: '找到一两个聊得来的人，深入交流', scores: { wolf: 3, bear: 2, leopard: 1 } }
    ]
  },
  // 偏好选择型 (2题)
  {
    question: '如果可以选择一种超能力，你最想拥有哪一种？',
    type: 'preference',
    options: [
      { letter: 'A', text: '读心术——洞悉他人内心的真实想法', scores: { snake: 3, owl: 2, fox: 1 } },
      { letter: 'B', text: '飞行——在天空中自由翱翔', scores: { eagle: 3, butterfly: 2, leopard: 1 } },
      { letter: 'C', text: '时间暂停——让美好的瞬间永远定格', scores: { turtle: 3, deer: 2, bear: 1 } },
      { letter: 'D', text: '治愈之力——治愈所有人的伤痛', scores: { dolphin: 3, deer: 2, wolf: 1 } }
    ]
  },
  {
    question: '你最向往的生活环境是？',
    type: 'preference',
    options: [
      { letter: 'A', text: '高山之巅，俯瞰云海与大地', scores: { eagle: 3, lion: 2, leopard: 1 } },
      { letter: 'B', text: '幽深森林，与自然万物为伴', scores: { wolf: 3, bear: 2, deer: 1 } },
      { letter: 'C', text: '碧蓝海岸，听浪花拍打礁石', scores: { dolphin: 3, turtle: 2, butterfly: 1 } },
      { letter: 'D', text: '繁花似锦的大花园，穿梭在色彩与香气之间', scores: { butterfly: 3, fox: 1, deer: 1 } }
    ]
  },
  // 性格特质直选型 (2题)
  {
    question: '朋友们最常用哪个词来形容你？',
    type: 'trait',
    options: [
      { letter: 'A', text: '靠谱——说到做到，值得信赖', scores: { wolf: 3, bear: 2, turtle: 1 } },
      { letter: 'B', text: '有趣——总能带来欢笑和惊喜', scores: { dolphin: 3, fox: 2, butterfly: 1 } },
      { letter: 'C', text: '聪明——思维敏捷，见解独到', scores: { owl: 3, snake: 2, fox: 1 } },
      { letter: 'D', text: '勇敢——敢想敢做，无所畏惧', scores: { lion: 3, leopard: 2, eagle: 1 } }
    ]
  },
  {
    question: '在团队合作中，你通常扮演什么角色？',
    type: 'trait',
    options: [
      { letter: 'A', text: '领导者——制定方向，统筹全局', scores: { lion: 3, eagle: 2, wolf: 1 } },
      { letter: 'B', text: '智囊团——提供创意和解决方案', scores: { owl: 3, fox: 2, snake: 1 } },
      { letter: 'C', text: '执行者——高效完成分配的任务', scores: { leopard: 3, bear: 2, turtle: 1 } },
      { letter: 'D', text: '连接者——穿梭多方，化解矛盾、凝聚团队', scores: { butterfly: 3, dolphin: 2, deer: 1 } }
    ]
  },
  // 情境反应型 (2题)
  {
    question: '当你面临一个重大的人生抉择时，你通常会？',
    type: 'reaction',
    options: [
      { letter: 'A', text: '收集大量信息，理性分析利弊后再决定', scores: { owl: 3, turtle: 2, snake: 1 } },
      { letter: 'B', text: '跟随内心的直觉，相信第一感觉', scores: { wolf: 3, leopard: 2, eagle: 1 } },
      { letter: 'C', text: '征求亲朋好友的意见，综合考虑', scores: { dolphin: 3, deer: 2, bear: 1 } },
      { letter: 'D', text: '猛点冲刺——锁定目标后瞬间行动，不留退路', scores: { leopard: 3, lion: 2, butterfly: 1 } }
    ]
  },
  {
    question: '遇到不公平的事情时，你的反应是？',
    type: 'reaction',
    options: [
      { letter: 'A', text: '挺身而出，直接为弱者发声', scores: { lion: 3, wolf: 2, bear: 1 } },
      { letter: 'B', text: '暗中收集证据，用智慧解决问题', scores: { fox: 3, snake: 2, owl: 1 } },
      { letter: 'C', text: '先安抚受害者的情绪，再想办法', scores: { deer: 3, dolphin: 2, butterfly: 1 } },
      { letter: 'D', text: '像蛇一样潜伏观察，等待致命一击的最佳时机', scores: { snake: 3, eagle: 2, turtle: 1 } }
    ]
  },
  // 二选一快速型 (1题)
  {
    question: '如果只能二选一，你更倾向于？',
    type: 'binary',
    options: [
      { letter: 'A', text: '独处充电——安静地读书、思考、创作', scores: { owl: 2, turtle: 2, snake: 2, bear: 1, deer: 1 } },
      { letter: 'B', text: '社交狂欢——和朋友聚会、旅行、冒险', scores: { dolphin: 2, lion: 2, butterfly: 2, fox: 1, wolf: 1 } },
      { letter: 'C', text: '探索未知——去没去过的地方，尝试新事物', scores: { eagle: 2, leopard: 2, butterfly: 2, fox: 1, snake: 1 } },
      { letter: 'D', text: '守护日常——陪伴家人，享受平凡的幸福', scores: { wolf: 2, bear: 2, deer: 2, turtle: 1, dolphin: 1 } }
    ]
  }
];

// ===== 颜色性格测试结果 =====
const colorPersonalityResults = {
  red: { emoji: '🔴', name: '热情红', symbol: '激情与行动力', description: '聚会冷场你第一个起哄、群里有人发起活动你第一个报名、看到不公平的事你第一个站出来——你身上有股不会冷却的火。你直率坦诚不绕弯子、行动力强、敢冒险，存在感像一团跳动的火焰，温暖又有力量。给自己的小提醒：火焰需要风也需要柴，偶尔停下来加点燃料（睡眠、独处、发呆），你才能燃烧得更久。', traits: ['热情奔放', '行动力强', '直率坦诚', '勇于挑战', '感染力强'] },
  blue: { emoji: '🔵', name: '沉静蓝', symbol: '智慧与深邃', description: '朋友半夜来诉苦，第一个想到的人是你；群里两派吵起来，最后那个把事捋清楚的也是你；周末最享受的瞬间是一杯咖啡、一本书、一整个安静下午。你冷静、深度思考、值得信赖，复杂的情况下总能做出明智判断。给自己的小提醒：理性是你的护盾，但也别让它把感性的部分挡在外面——偶尔不分析、只感受，你会发现另一种深度。', traits: ['冷静理性', '深度思考', '值得信赖', '追求真理', '内心平静'] },
  yellow: { emoji: '🟡', name: '阳光黄', symbol: '乐观与创造', description: '地铁上能逗陌生小孩笑出声、会议冷场你最先开个不正经的玩笑救场、翻你朋友圈相册三页找不到一张阴天——你天生有把日子过出甜味的本事。你乐观开朗、好奇心旺、创造力强，幽默和亲和力让你在哪儿都很受欢迎。给自己的小提醒：阳光不必每天都满格，允许自己有阴天，反而能让别人看见你也是真实的人，而不是一台发光机器。', traits: ['乐观开朗', '创造力强', '幽默风趣', '好奇心旺', '亲和力强'] },
  green: { emoji: '🟢', name: '和谐绿', symbol: '平衡与成长', description: '朋友吵架你做和事佬不站队、阳台上养着六七盆绿植每天浇水从不忘、周末最爱的事是去公园走两小时听树叶声——你像一片缓慢生长的森林。你温和善良、包容心强，给人安宁与治愈，是团队里默默化解矛盾的润滑剂。给自己的小提醒：和谐不等于压抑自己。当矛盾真正需要被掀开来谈，你的温柔可以换成温柔的坚定，那一样很美。', traits: ['温和善良', '包容心强', '追求平衡', '持续成长', '治愈系'] },
  purple: { emoji: '🟣', name: '神秘紫', symbol: '直觉与灵性', description: '做的梦经常莫名应验、第一次见某人就能感觉到对方"哪里不对劲"、博物馆里你能在一幅画前站半小时——你拥有一双能看见别人看不见的眼睛。你直觉敏锐，对艺术、哲学、精神世界有天然的兴趣，独特的气质让人想多看你两眼。给自己的小提醒：直觉是礼物，但也需要被现实校准。偶尔把感觉写下来回头核对，你会更信任自己内心那个声音。', traits: ['直觉敏锐', '艺术气质', '神秘魅力', '灵性深邃', '独特品味'] }
};
const colorPersonalityQuestions = [
  { question: '清晨醒来，你最希望窗外是什么样的景色？', type: 'preference', options: [
    { letter: 'A', text: '灿烂的朝霞染红了天际', scores: { red: 3, yellow: 1, purple: 1 } },
    { letter: 'B', text: '蔚蓝的天空万里无云', scores: { blue: 3, green: 1, purple: 1 } },
    { letter: 'C', text: '金色的阳光洒满大地', scores: { yellow: 3, red: 1, green: 1 } },
    { letter: 'D', text: '翠绿的花园生机盎然', scores: { green: 3, blue: 1, yellow: 1 } }
  ]},
  { question: '你最享受的休闲方式是？', type: 'preference', options: [
    { letter: 'A', text: '参加刺激的户外运动或竞技比赛', scores: { red: 3, yellow: 2 } },
    { letter: 'B', text: '在安静的咖啡馆读一本好书', scores: { blue: 3, purple: 2 } },
    { letter: 'C', text: '和朋友们一起聚餐聊天', scores: { yellow: 3, green: 2, red: 1 } },
    { letter: 'D', text: '独自散步冥想，感受内心的宁静与灵感', scores: { purple: 3, green: 1, blue: 1 } }
  ]},
  { question: '面对压力时，你通常会？', type: 'reaction', options: [
    { letter: 'A', text: '化压力为动力，更加努力地行动', scores: { red: 3, yellow: 1 } },
    { letter: 'B', text: '冷静分析问题根源，制定解决方案', scores: { blue: 3, green: 1 } },
    { letter: 'C', text: '找朋友倾诉，用乐观的心态面对', scores: { yellow: 3, green: 2, red: 1 } },
    { letter: 'D', text: '独处冥想，从内心寻找平静', scores: { purple: 3, blue: 2, green: 1 } }
  ]},
  { question: '你在选择衣服时，最看重什么？', type: 'preference', options: [
    { letter: 'A', text: '醒目大胆，能展现个性和气场', scores: { red: 3, purple: 2 } },
    { letter: 'B', text: '简约经典，质感和剪裁最重要', scores: { blue: 3, green: 1 } },
    { letter: 'C', text: '明亮活泼，穿上就心情好', scores: { yellow: 3, red: 1, green: 1 } },
    { letter: 'D', text: '舒适自然，与环境和谐融合', scores: { green: 3, blue: 2 } }
  ]},
  { question: '你理想中的工作环境是？', type: 'scenario', options: [
    { letter: 'A', text: '充满挑战和竞争的快节奏环境', scores: { red: 3, yellow: 1 } },
    { letter: 'B', text: '安静有序、可以深度思考的空间', scores: { blue: 3, purple: 3 } },
    { letter: 'C', text: '开放活泼、充满创意碰撞的氛围', scores: { yellow: 3, green: 1, purple: 1 } },
    { letter: 'D', text: '和谐友善、团队协作的温馨环境', scores: { green: 3, yellow: 1, blue: 1 } }
  ]},
  { question: '如果要送朋友一份礼物，你会选择？', type: 'preference', options: [
    { letter: 'A', text: '一次刺激的极限运动体验', scores: { red: 3, yellow: 2 } },
    { letter: 'B', text: '一本精心挑选的好书', scores: { blue: 3, purple: 1 } },
    { letter: 'C', text: '一场欢乐的惊喜派对', scores: { yellow: 3, red: 1, green: 1 } },
    { letter: 'D', text: '一件有灵性故事的手作或水晶饰品', scores: { purple: 3, green: 1, blue: 1 } }
  ]}
];

// ===== 恋爱动物人格测试 =====
const loveAnimalResults = {
  cat: { emoji: '🐱', name: '猫系恋人', symbol: '独立与神秘', description: '你在恋爱中像一只优雅的猫咪，保持着自己的独立空间和神秘感。你不会轻易表露感情，但一旦认定了对方，就会用自己独特的方式表达爱意。你需要伴侣给你足够的自由和尊重，同时也会在不经意间给对方最温柔的陪伴。', traits: ['独立自主', '若即若离', '高冷外表', '内心柔软', '忠于自我'] },
  dog: { emoji: '🐶', name: '犬系恋人', symbol: '忠诚与热情', description: '你在恋爱中像一只忠诚的狗狗，全心全意地对待你爱的人。你热情主动，不吝啬表达自己的感情。你渴望陪伴和回应，喜欢和伴侣形影不离。你的真诚和专一让人感到温暖和安全，你是最可靠的恋爱伙伴。', traits: ['忠诚专一', '热情主动', '渴望陪伴', '真诚坦率', '安全感强'] },
  rabbit: { emoji: '🐰', name: '兔系恋人', symbol: '温柔与浪漫', description: '你在恋爱中像一只温柔的兔子，敏感细腻，充满浪漫情怀。你容易害羞，但内心渴望被呵护和宠爱。你会用各种小细节来表达爱意，比如手写情书、精心准备的小惊喜。你需要一个能给你安全感的伴侣，让你放心地展现最真实的自己。', traits: ['温柔细腻', '浪漫多情', '容易害羞', '注重细节', '渴望呵护'] },
  bear_love: { emoji: '🧸', name: '熊系恋人', symbol: '包容与守护', description: '你在恋爱中像一只温暖的大熊，给人满满的安全感和包容。你不善言辞，但会用行动默默守护你爱的人。你的爱厚重而持久，不会因为时间的流逝而减少。你是那种会在寒冷的冬夜为对方暖被窝的人，你的存在本身就是最好的安慰。', traits: ['包容大度', '默默守护', '安全感满', '行动派', '持久深情'] }
};

const loveAnimalQuestions = [
  { question: '约会迟到了10分钟，你会怎么做？', type: 'scenario', options: [
    { letter: 'A', text: '发条消息说"快到了"，保持自己的节奏', scores: { cat: 3, bear_love: 1 } },
    { letter: 'B', text: '疯狂跑过去，到了之后气喘吁吁地道歉', scores: { dog: 3, rabbit: 1, bear_love: 1 } },
    { letter: 'C', text: '提前买好对方喜欢的小零食作为补偿', scores: { rabbit: 3, dog: 1, bear_love: 1 } },
    { letter: 'D', text: '到了之后默默把外套披在对方身上', scores: { bear_love: 3, cat: 1, rabbit: 1 } }
  ]},
  { question: '恋人心情不好时，你会？', type: 'reaction', options: [
    { letter: 'A', text: '给对方空间，等TA想说的时候再聊', scores: { cat: 3, bear_love: 1 } },
    { letter: 'B', text: '立刻跑到TA身边，问发生了什么', scores: { dog: 3, rabbit: 2 } },
    { letter: 'C', text: '写一封暖心的信或发一段温柔的语音', scores: { rabbit: 3, cat: 1, dog: 1 } },
    { letter: 'D', text: '什么都不说，默默陪在TA身边', scores: { bear_love: 3, cat: 2 } }
  ]},
  { question: '你理想的周末约会是？', type: 'preference', options: [
    { letter: 'A', text: '各自做自己的事，偶尔抬头相视一笑', scores: { cat: 3, bear_love: 2 } },
    { letter: 'B', text: '一起去游乐场或户外探险', scores: { dog: 3, rabbit: 1 } },
    { letter: 'C', text: '烛光晚餐配一部浪漫电影', scores: { rabbit: 3, cat: 1, dog: 1 } },
    { letter: 'D', text: '在家一起做饭，享受温馨的家庭时光', scores: { bear_love: 3, dog: 2 } }
  ]},
  { question: '你会如何表达"我想你了"？', type: 'trait', options: [
    { letter: 'A', text: '不会主动说，但会默默关注对方的动态', scores: { cat: 3, bear_love: 1 } },
    { letter: 'B', text: '直接打电话说"我想你了，快来见我！"', scores: { dog: 3, rabbit: 1 } },
    { letter: 'C', text: '发一张可爱的表情包或一首歌', scores: { rabbit: 3, cat: 1, dog: 1 } },
    { letter: 'D', text: '买好TA喜欢的东西，找个借口去见面', scores: { bear_love: 3, dog: 1, rabbit: 1 } }
  ]},
  { question: '吵架之后，你通常会？', type: 'reaction', options: [
    { letter: 'A', text: '冷静几天，等双方都平静了再谈', scores: { cat: 3, bear_love: 1 } },
    { letter: 'B', text: '忍不住先低头，主动求和', scores: { dog: 3, rabbit: 2, bear_love: 1 } },
    { letter: 'C', text: '写一封长长的信，把心里话都说出来', scores: { rabbit: 3, cat: 1 } },
    { letter: 'D', text: '虽然嘴上不说，但会默默做对方喜欢的事', scores: { bear_love: 3, cat: 2 } }
  ]},
  { question: '你觉得恋爱中最重要的是？', type: 'trait', options: [
    { letter: 'A', text: '互相尊重彼此的独立空间', scores: { cat: 3, bear_love: 1 } },
    { letter: 'B', text: '每天都能见面、分享生活', scores: { dog: 3, rabbit: 1 } },
    { letter: 'C', text: '浪漫的仪式感和甜蜜的小惊喜', scores: { rabbit: 3, dog: 1, cat: 1 } },
    { letter: 'D', text: '无论发生什么都不离不弃', scores: { bear_love: 3, dog: 2 } }
  ]},
  { question: '恋人突然给你发了一条"我们需要谈谈"，你的第一反应是？', type: 'conflict', options: [
    { letter: 'A', text: '"好的，你说。"内心并不特别紧张', scores: { cat: 4, bear_love: 1 } },
    { letter: 'B', text: '心跳加速，立刻回电话确认发生了什么', scores: { dog: 4, rabbit: 2 } },
    { letter: 'C', text: '开始脑补各种场景，手心冒汗但嘴上不说', scores: { rabbit: 3, cat: 2 } },
    { letter: 'D', text: '心里有点沉，但会冷静地等对方说完', scores: { bear_love: 3, cat: 1, dog: 1 } }
  ]},
  { question: '以下哪个场景最让你有安全感？', type: 'validation', options: [
    { letter: 'A', text: '对方理解你需要独处，从不追问原因', scores: { cat: 4, bear_love: 1 } },
    { letter: 'B', text: '不管多晚，对方都会秒回你的消息', scores: { dog: 4, rabbit: 1 } },
    { letter: 'C', text: '每个纪念日对方都记得，会准备小惊喜', scores: { rabbit: 4, dog: 1 } },
    { letter: 'D', text: '生病时对方什么都不说，直接出现在门口', scores: { bear_love: 4, cat: 1 } }
  ]}
];

// ===== 职场超能力测试 =====
const careerPowerResults = {
  strategist: { emoji: '🧠', name: '战略大师', symbol: '全局思维', description: '开会大家都在讨论"怎么做"，你会先举手问"我们到底要解决什么问题"；做项目你习惯从终局倒推时间线；同事来求救，你的第一句永远是"目标是什么"——你的脑子像装了一台俯瞰地图。你思维系统，能从纷繁信息里提炼关键洞察，是团队最稀缺的"指方向的人"。给自己的小提醒：战略需要被执行才有意义，偶尔卷起袖子陪队员落地一两步，你的方向感会更接地气。', traits: ['全局思维', '分析能力强', '前瞻性', '决策果断', '逻辑清晰'] },
  communicator: { emoji: '🎤', name: '沟通达人', symbol: '人际桥梁', description: '群里两派吵起来你三句话能把节奏拉回正轨、向上汇报你能把复杂项目讲成"老板秒懂版"、跨部门拉资源你打两个电话事就成了——你天生是那种走到哪儿都能"说通"的人。你善于倾听、表达和共情，亲和力和感染力让你成为团队的粘合剂。给自己的小提醒：你太擅长协调别人，反而容易忘记问问自己心里真正想要什么——记得偶尔对自己也"沟通"一下。', traits: ['善于倾听', '表达清晰', '影响力强', '亲和力高', '协调能力'] },
  creator: { emoji: '🎨', name: '创意先锋', symbol: '创新突破', description: '洗澡时灵感突然冒出来你光着身子冲出来记下、会议上你提的方案大家先愣一秒再说"哎这个有意思"、手机备忘录里全是"还没来得及做但有趣的点子"——你脑子里永远有第二条路。你想象力丰富，能跳出常规给出"令人眼前一亮"的方案，是团队最不可替代的"破局者"。给自己的小提醒：创意需要落地才有重量，偶尔陪自己挑一个想法做完，你会发现"完成"比"开始"更让人成长。', traits: ['创意无限', '打破常规', '想象力丰富', '追求创新', '灵感不断'] },
  executor: { emoji: '⚡', name: '执行之王', symbol: '高效落地', description: '会议刚结束你的待办清单已经发到群里、deadline前两天你就交付完了、同事忙不过来你顺手顶上还干得比别人快——你是那种"说干就干、还能干漂亮"的人。你注重效率和结果，行动力强、抗压能力强，是团队里大家最爱托付的"靠谱股"。给自己的小提醒：能交付是你的护城河，但偶尔停下来想想"这件事真的值得做吗"，你会从执行者升级成决策者。', traits: ['行动迅速', '结果导向', '计划性强', '高效可靠', '抗压能力强'] }
};

const careerPowerQuestions = [
  { question: '接到一个全新的项目，你的第一步是？', type: 'scenario', options: [
    { letter: 'A', text: '先做全面的调研和分析，制定整体策略', scores: { strategist: 3, executor: 1 } },
    { letter: 'B', text: '找相关人员沟通，了解各方需求和期望', scores: { communicator: 3, strategist: 1, creator: 1 } },
    { letter: 'C', text: '头脑风暴，想出几个创新的切入点', scores: { creator: 3, communicator: 1, strategist: 1 } },
    { letter: 'D', text: '立刻拆解任务，制定时间表开始执行', scores: { executor: 3, strategist: 1, communicator: 1 } }
  ]},
  { question: '团队会议上意见分歧很大，你会？', type: 'reaction', options: [
    { letter: 'A', text: '用数据和逻辑分析各方案的优劣', scores: { strategist: 3, executor: 2 } },
    { letter: 'B', text: '倾听各方意见，找到共识点来调和', scores: { communicator: 3, creator: 1, strategist: 1 } },
    { letter: 'C', text: '提出一个全新的方案，跳出现有框架', scores: { creator: 3, strategist: 1 } },
    { letter: 'D', text: '建议先小范围试验，用结果说话', scores: { executor: 3, communicator: 1, strategist: 1 } }
  ]},
  { question: '你最擅长的工作类型是？', type: 'trait', options: [
    { letter: 'A', text: '制定战略规划和商业分析', scores: { strategist: 3, creator: 1 } },
    { letter: 'B', text: '客户关系维护和团队管理', scores: { communicator: 3, executor: 1, strategist: 1 } },
    { letter: 'C', text: '产品设计和创意策划', scores: { creator: 3, communicator: 2 } },
    { letter: 'D', text: '项目推进和目标达成', scores: { executor: 3, strategist: 2 } }
  ]},
  { question: '工作中遇到瓶颈时，你会？', type: 'reaction', options: [
    { letter: 'A', text: '退一步看全局，重新审视问题的本质', scores: { strategist: 3, creator: 1 } },
    { letter: 'B', text: '找有经验的人请教，集思广益', scores: { communicator: 3, executor: 1, strategist: 1 } },
    { letter: 'C', text: '换个角度思考，尝试完全不同的方法', scores: { creator: 3, strategist: 2 } },
    { letter: 'D', text: '把大问题拆成小问题，逐个击破', scores: { executor: 3, communicator: 1 } }
  ]},
  { question: '你希望同事怎么评价你？', type: 'trait', options: [
    { letter: 'A', text: '"TA总能看到别人看不到的机会"', scores: { strategist: 3, creator: 2 } },
    { letter: 'B', text: '"和TA合作特别舒服，沟通零障碍"', scores: { communicator: 3, executor: 1, creator: 1 } },
    { letter: 'C', text: '"TA的想法总是让人眼前一亮"', scores: { creator: 3, communicator: 1, strategist: 1 } },
    { letter: 'D', text: '"交给TA的事情绝对放心"', scores: { executor: 3, strategist: 1, communicator: 1 } }
  ]}
];

// ===== MBTI精简测试 =====
const mbtiResults = {
  explorer: { emoji: '🧭', name: '探索者', symbol: '好奇与冒险', description: '给你一张没去过的地图，你会立刻打包出门——这就是探索者的本能。你对“从未尝试过”的事有天生的舒适感，反而是“一成不变的日子”会让你很快焦躁。你适应转场景、转圈子、转爱好都很快，唯一要注意的是别把“换个新的”用来逃避“做完手头这件”。建议：为你的冒险清单设一个“收尾宜忌”——每开始一件新事前，先把上一件做到 80%。', traits: ['好奇心强', '灵活多变', '热爱冒险', '适应力强', '活在当下'] },
  guardian: { emoji: '🛡️', name: '守护者', symbol: '责任与关怀', description: '别人的群聊里出事了，最先冲上去提出方案和备品清单的，几乎总是你。你不追风头，但你的名字会出现在每个“决策负责人”标签里。你讨厌意外和“慢慢来”，希望系统、时间表、承诺都能挂在他人可见的地方。建议：给自己留一项“不负责的爱好”——比如一个想停就停的副项，来平衡负重感。', traits: ['责任心强', '关怀他人', '做事有条理', '稳定可靠', '注重细节'] },
  dreamer: { emoji: '🌟', name: '梦想家', symbol: '理想与创造', description: '别人在讨论“怎么赚钱”时，你在角落里想“这件事的意义是什么”。你的内心有一个别人看不到的维度，那里充满详解、灵感、很少有人知道的细节。你不能忍受“只为了完成而完成”的事，平庸让你拖延。建议：把威你的灵感写成一句话的小卡片，不见得要落地，但要先“接住”它。', traits: ['理想主义', '创造力强', '内心丰富', '追求意义', '独特视角'] },
  leader: { emoji: '👑', name: '领航者', symbol: '决断与远见', description: '群里冷场、议题垃场的时候，你总会第一个跳出来说“那我们这样做——……”。你不害怕拍板，因为你已经在脑子里把 3 步之后的场景跑了两遍。你的限制是——经常在心里嫀弃“别人怎么这么慢”，并因此压不住地“我干就行了”。建议：为团队保留一件你完全不管的事，值得他们做错一次。', traits: ['目标明确', '决断力强', '追求卓越', '领导才能', '远见卓识'] }
};

const mbtiQuestions = [
  { question: '周末你更愿意怎么度过？', type: 'preference', options: [
    { letter: 'A', text: '去一个没去过的地方探险', scores: { explorer: 3, dreamer: 1 } },
    { letter: 'B', text: '在家整理房间，做一顿好饭', scores: { guardian: 3, leader: 1 } },
    { letter: 'C', text: '沉浸在自己的爱好中（画画、写作等）', scores: { dreamer: 3, explorer: 1, guardian: 1 } },
    { letter: 'D', text: '参加一个有价值的社交活动或学习课程', scores: { leader: 3, guardian: 1, explorer: 1 } }
  ]},
  { question: '做决定时，你更依赖？', type: 'trait', options: [
    { letter: 'A', text: '当下的感觉和直觉', scores: { explorer: 3, dreamer: 2 } },
    { letter: 'B', text: '过去的经验和已验证的方法', scores: { guardian: 3, leader: 1 } },
    { letter: 'C', text: '内心的价值观和信念', scores: { dreamer: 3, guardian: 2 } },
    { letter: 'D', text: '逻辑分析和客观数据', scores: { leader: 3, explorer: 1 } }
  ]},
  { question: '你的房间通常是什么状态？', type: 'trait', options: [
    { letter: 'A', text: '有点乱但我知道东西在哪，这叫创意混乱', scores: { explorer: 3, dreamer: 1, leader: 1 } },
    { letter: 'B', text: '整洁有序，每样东西都有固定的位置', scores: { guardian: 3, leader: 2 } },
    { letter: 'C', text: '充满个人风格的装饰，像一个小世界', scores: { dreamer: 3, explorer: 2 } },
    { letter: 'D', text: '简洁高效，只保留必要的物品', scores: { leader: 3, guardian: 1 } }
  ]},
  { question: '朋友遇到困难向你求助，你会？', type: 'reaction', options: [
    { letter: 'A', text: '带TA去做点开心的事，转移注意力', scores: { explorer: 3, dreamer: 1, guardian: 1 } },
    { letter: 'B', text: '认真倾听，给出实际可行的建议', scores: { guardian: 3, leader: 2 } },
    { letter: 'C', text: '感同身受地陪伴，给予情感上的支持', scores: { dreamer: 3, guardian: 1, explorer: 1 } },
    { letter: 'D', text: '帮TA分析问题，制定解决方案', scores: { leader: 3, guardian: 1, explorer: 1 } }
  ]},
  { question: '你最害怕的事情是？', type: 'trait', options: [
    { letter: 'A', text: '被束缚在一成不变的生活中', scores: { explorer: 3, dreamer: 2 } },
    { letter: 'B', text: '失去对生活的掌控感', scores: { guardian: 3, leader: 2 } },
    { letter: 'C', text: '失去自我，变成平庸的人', scores: { dreamer: 3, explorer: 1 } },
    { letter: 'D', text: '无法实现自己设定的目标', scores: { leader: 3, guardian: 1, explorer: 1 } }
  ]},
  { question: '你对"成功"的定义是？', type: 'trait', options: [
    { letter: 'A', text: '拥有丰富多彩的人生体验', scores: { explorer: 3, dreamer: 1 } },
    { letter: 'B', text: '家庭幸福，生活安稳', scores: { guardian: 3, dreamer: 1, leader: 1 } },
    { letter: 'C', text: '做自己热爱的事，活出真我', scores: { dreamer: 3, explorer: 2 } },
    { letter: 'D', text: '在自己的领域达到顶尖水平', scores: { leader: 3, guardian: 1 } }
  ]}
];

// ===== 情绪能量测试 =====
const emotionEnergyResults = {
  sunshine: { emoji: '☀️', name: '阳光能量体', symbol: '温暖与治愈', description: '你是行走的小太阳，拥有温暖他人的天赋。你的乐观和积极能够感染周围的每一个人，即使在最困难的时刻，你也能找到希望的光芒。你的情绪管理能力很强，懂得如何保持内心的平衡和快乐。', traits: ['乐观积极', '温暖治愈', '情绪稳定', '感染力强', '内心强大'] },
  ocean: { emoji: '🌊', name: '深海能量体', symbol: '深邃与包容', description: '朋友半夜打电话来诉苦你能听到凌晨三点、看一部电影哭得稀里哗啦却说不清哪里被戳中、独处发呆一下午反而觉得"被自己充电"——你的情感像深海，看似平静，下面是浩瀚。你共情能力强，懂得接纳自己的每一种情绪，是别人最愿意"被看见"时来找的人。给自己的小提醒：吸收别人的情绪很重，记得定期给自己换水（独处、运动、写下来），不然你会先被淹没。', traits: ['情感深邃', '包容力强', '共情能力', '自我觉察', '内心丰富'] },
  storm: { emoji: '⛈️', name: '风暴能量体', symbol: '激情与爆发', description: '喜欢一个人你会当面说"我喜欢你"、跟朋友吵翻五分钟后又能笑着抢一个面包、演唱会上能从第一首哭到加场——你的情感像夏天的雷雨，来得猛去得也快，但每滴都真实。你敢爱敢恨、不压抑自己，激情和爆发力让你在关键时刻能迸发出惊人的能量。给自己的小提醒：你的强烈是天赋，但偶尔学一招"暂停5秒"，可以让你的爆发更精准、伤到自己和别人的概率更小。', traits: ['情感强烈', '真实坦率', '爆发力强', '敢爱敢恨', '充满激情'] },
  forest: { emoji: '🌲', name: '森林能量体', symbol: '宁静与生长', description: '办公室鸡飞狗跳你能在工位安静处理自己的活、朋友遇到大事第一个想到打电话给你、周末一个人徒步两小时反而觉得"补满能量"——你像一片缓慢生长的森林，不喧哗，但根深叶茂。你情绪平稳有韧性，是朋友们公认的"情绪避风港"。给自己的小提醒：稳是你的天赋，但偶尔"摇晃"一下也没关系——表达脆弱不会让你掉价，反而会让最爱你的人觉得自己也被需要。', traits: ['内心宁静', '韧性十足', '自我成长', '不受干扰', '治愈他人'] }
};

const emotionEnergyQuestions = [
  { question: '早上起床后，你的情绪通常是？', type: 'trait', options: [
    { letter: 'A', text: '元气满满，迫不及待开始新的一天', scores: { sunshine: 3, storm: 1, ocean: 1 } },
    { letter: 'B', text: '需要一点时间慢慢苏醒，感受当下', scores: { ocean: 3, forest: 2 } },
    { letter: 'C', text: '取决于昨晚的梦境或今天的安排', scores: { storm: 3, ocean: 2 } },
    { letter: 'D', text: '平静安宁，按照自己的节奏开始', scores: { forest: 3, sunshine: 1, ocean: 1 } }
  ]},
  { question: '听到一首触动心弦的歌曲，你会？', type: 'reaction', options: [
    { letter: 'A', text: '开心地跟着哼唱，分享给朋友', scores: { sunshine: 3, storm: 1 } },
    { letter: 'B', text: '闭上眼睛，沉浸在音乐的情感中', scores: { ocean: 3, forest: 1, storm: 1 } },
    { letter: 'C', text: '被深深触动，可能会感动到流泪', scores: { storm: 3, ocean: 2 } },
    { letter: 'D', text: '安静地欣赏，让音乐洗涤心灵', scores: { forest: 3, ocean: 1, sunshine: 1 } }
  ]},
  { question: '当你感到焦虑时，你的应对方式是？', type: 'reaction', options: [
    { letter: 'A', text: '找朋友聊天，用积极的方式化解', scores: { sunshine: 3, storm: 1, ocean: 1 } },
    { letter: 'B', text: '写日记或冥想，深入探索焦虑的根源', scores: { ocean: 3, forest: 2 } },
    { letter: 'C', text: '通过运动或大声唱歌来释放情绪', scores: { storm: 3, sunshine: 2 } },
    { letter: 'D', text: '去大自然中走走，让自己安静下来', scores: { forest: 3, ocean: 1 } }
  ]},
  { question: '你觉得自己的情绪像什么？', type: 'trait', options: [
    { letter: 'A', text: '像阳光，大部分时间都是明亮温暖的', scores: { sunshine: 3, forest: 1 } },
    { letter: 'B', text: '像大海，表面平静但内心波澜壮阔', scores: { ocean: 3, storm: 1, forest: 1 } },
    { letter: 'C', text: '像天气，变化多端但每种都很真实', scores: { storm: 3, ocean: 1, sunshine: 1 } },
    { letter: 'D', text: '像大树，扎根大地，安静而有力量', scores: { forest: 3, sunshine: 1, ocean: 1 } }
  ]},
  { question: '你最能治愈自己的方式是？', type: 'preference', options: [
    { letter: 'A', text: '和喜欢的人在一起，分享快乐', scores: { sunshine: 3, storm: 1 } },
    { letter: 'B', text: '看一部能引起共鸣的电影或书', scores: { ocean: 3, storm: 1, forest: 1 } },
    { letter: 'C', text: '来一场说走就走的旅行', scores: { storm: 3, sunshine: 2 } },
    { letter: 'D', text: '独处，泡一杯茶，享受安静时光', scores: { forest: 3, ocean: 2 } }
  ]}
];

// ===== 甜品性格测试 =====
const dessertResults = {
  chocolate: { emoji: '🍫', name: '浓情巧克力', symbol: '深沉与热烈', description: '你就像一块优质的黑巧克力，外表沉稳内敛，内心却蕴含着丰富而热烈的情感。你有着独特的品味和深度，不是所有人都能理解你，但懂你的人会深深着迷。你追求品质而非数量，无论是友情还是爱情，你都选择深度而非广度。', traits: ['深沉内敛', '品味独特', '热烈深情', '追求品质', '神秘魅力'] },
  macaron: { emoji: '🧁', name: '梦幻马卡龙', symbol: '精致与浪漫', description: '你就像一颗精致的马卡龙，外表美丽多彩，内心甜蜜柔软。你注重生活的仪式感和美感，善于把平凡的日子过得精致而浪漫。你有着敏锐的审美和细腻的情感，你的存在本身就是一道美丽的风景线。', traits: ['精致优雅', '浪漫多彩', '注重美感', '细腻敏感', '仪式感强'] },
  icecream: { emoji: '🍦', name: '快乐冰淇淋', symbol: '甜蜜与活力', description: '你就像一个夏日的冰淇淋，给人带来清凉和快乐。你性格开朗活泼，总能用你的热情和幽默感染周围的人。你喜欢尝试不同的"口味"，对新鲜事物充满好奇。你的快乐是真实而有感染力的，和你在一起永远不会无聊。', traits: ['开朗活泼', '热情洋溢', '好奇心强', '感染力强', '享受当下'] },
  cheesecake: { emoji: '🍰', name: '经典芝士蛋糕', symbol: '温暖与可靠', description: '你就像一块经典的芝士蛋糕，温暖、醇厚、让人安心。你不追求花哨的外表，而是用实实在在的品质赢得人心。你是朋友圈中最可靠的存在，你的温暖和真诚让每个人都感到舒适和放松。你相信细水长流的美好。', traits: ['温暖醇厚', '可靠踏实', '真诚待人', '不慕虚荣', '细水长流'] }
};

const dessertQuestions = [
  { question: '你最喜欢的下午茶场景是？', type: 'preference', options: [
    { letter: 'A', text: '昏暗灯光的精品咖啡馆，配一杯浓缩', scores: { chocolate: 3, macaron: 1 } },
    { letter: 'B', text: 'ins风的网红甜品店，拍照打卡', scores: { macaron: 3, icecream: 1, chocolate: 1 } },
    { letter: 'C', text: '热闹的街边小店，和朋友边吃边聊', scores: { icecream: 3, cheesecake: 1, macaron: 1 } },
    { letter: 'D', text: '自己家的厨房，亲手烘焙的点心', scores: { cheesecake: 3, chocolate: 2 } }
  ]},
  { question: '收到一份意外的礼物，你的反应是？', type: 'reaction', options: [
    { letter: 'A', text: '表面淡定，内心其实很感动', scores: { chocolate: 3, cheesecake: 1, macaron: 1 } },
    { letter: 'B', text: '开心地拍照记录这个美好瞬间', scores: { macaron: 3, icecream: 2 } },
    { letter: 'C', text: '兴奋地尖叫，立刻和所有人分享', scores: { icecream: 3, macaron: 1 } },
    { letter: 'D', text: '温暖地微笑，然后想着怎么回礼', scores: { cheesecake: 3, chocolate: 1, icecream: 1 } }
  ]},
  { question: '你的朋友圈风格是？', type: 'trait', options: [
    { letter: 'A', text: '很少发，偶尔发一条很有深度的感悟', scores: { chocolate: 3, cheesecake: 2 } },
    { letter: 'B', text: '精心修图，每一条都像杂志大片', scores: { macaron: 3, chocolate: 1, icecream: 1 } },
    { letter: 'C', text: '随手拍，记录生活中的每个有趣瞬间', scores: { icecream: 3, macaron: 1, cheesecake: 1 } },
    { letter: 'D', text: '分享日常小确幸，温馨而真实', scores: { cheesecake: 3, icecream: 1 } }
  ]},
  { question: '你选择朋友的标准是？', type: 'trait', options: [
    { letter: 'A', text: '能进行深度对话，灵魂契合', scores: { chocolate: 3, macaron: 1 } },
    { letter: 'B', text: '有共同的审美和品味', scores: { macaron: 3, chocolate: 2 } },
    { letter: 'C', text: '在一起开心就好，越热闹越好', scores: { icecream: 3, cheesecake: 1, macaron: 1 } },
    { letter: 'D', text: '真诚可靠，能长久相处', scores: { cheesecake: 3, chocolate: 1, icecream: 1 } }
  ]},
  { question: '你的人生座右铭最接近哪一句？', type: 'trait', options: [
    { letter: 'A', text: '"深度决定高度"', scores: { chocolate: 3, macaron: 1 } },
    { letter: 'B', text: '"生活需要仪式感"', scores: { macaron: 3, chocolate: 1, cheesecake: 1 } },
    { letter: 'C', text: '"人生苦短，及时行乐"', scores: { icecream: 3, macaron: 1, cheesecake: 1 } },
    { letter: 'D', text: '"平凡的日子也值得被认真对待"', scores: { cheesecake: 3, icecream: 1, chocolate: 1 } }
  ]},
  { question: '一个人的夜晚，你更想做什么？', type: 'conflict', options: [
    { letter: 'A', text: '关掉灯，听一张小众专辑，沉浸在自己的世界', scores: { chocolate: 4, cheesecake: 1 } },
    { letter: 'B', text: '点上香薰蜡烛，给自己做一套护肤仪式', scores: { macaron: 4, chocolate: 1 } },
    { letter: 'C', text: '打开搞笑视频刷到停不下来，笑出声', scores: { icecream: 4, cheesecake: 1 } },
    { letter: 'D', text: '翻翻老照片，给许久没联系的朋友发条消息', scores: { cheesecake: 4, chocolate: 1 } }
  ]},
  { question: '如果有人评价你"太敏感了"，你的反应是？', type: 'validation', options: [
    { letter: 'A', text: '无所谓，我知道自己内心丰富并以此为荣', scores: { chocolate: 4, macaron: 1 } },
    { letter: 'B', text: '有点受伤，但嘴上不会承认', scores: { macaron: 3, chocolate: 2, cheesecake: 1 } },
    { letter: 'C', text: '哈？我吗？我觉得我挺大条的啊', scores: { icecream: 4, cheesecake: 1 } },
    { letter: 'D', text: '会反思一下，但不太在意别人的评价', scores: { cheesecake: 3, chocolate: 1, icecream: 1 } }
  ]},
  { question: '旅行时你最看重什么？', type: 'preference', options: [
    { letter: 'A', text: '人少的小众目的地，最好能沉思发呆', scores: { chocolate: 3, cheesecake: 1, macaron: 1 } },
    { letter: 'B', text: '拍出绝美照片的网红打卡地', scores: { macaron: 3, icecream: 2 } },
    { letter: 'C', text: '好吃好玩的热门景点，越热闹越好', scores: { icecream: 3, cheesecake: 1, macaron: 1 } },
    { letter: 'D', text: '有当地特色的民宿，体验当地人的生活', scores: { cheesecake: 3, chocolate: 2 } }
  ]}
];

// ===== 社交角色测试 =====
const socialRoleResults = {
  host: { emoji: '🎪', name: '派对之王', symbol: '组织与活力', description: '你是天生的社交组织者和气氛担当。你热爱聚会和社交活动，善于把不同的人聚在一起。你的热情和组织能力让每一次聚会都充满欢乐。你是朋友圈中的核心人物，没有你的聚会总觉得少了点什么。', traits: ['组织能力强', '热情洋溢', '气氛担当', '人脉广泛', '活力四射'] },
  listener: { emoji: '👂', name: '灵魂倾听者', symbol: '共情与治愈', description: '你是朋友们最信赖的倾听者和心灵港湾。你有着超强的共情能力，能够真正理解他人的感受。你不急于给建议，而是用温暖的陪伴让人感到被理解和接纳。你的存在本身就是一种治愈的力量。', traits: ['善于倾听', '共情力强', '温暖陪伴', '值得信赖', '治愈系'] },
  joker: { emoji: '🃏', name: '快乐制造机', symbol: '幽默与智慧', description: '你是朋友圈中的开心果和段子手。你有着天生的幽默感和机智，总能在恰当的时候说出让人捧腹的话。你用幽默化解尴尬，用笑声连接人心。你的存在让每个人都感到轻松和快乐，你是社交场合中最受欢迎的人。', traits: ['幽默风趣', '机智聪明', '化解尴尬', '受人欢迎', '正能量'] },
  advisor: { emoji: '🔮', name: '智慧军师', symbol: '洞察与引导', description: '你是朋友们的智囊和人生导师。你有着敏锐的洞察力和丰富的人生智慧，总能在关键时刻给出精准的建议。你不多话，但每一句都直击要害。你的冷静和理性让人在迷茫时找到方向，你是最值得咨询的人。', traits: ['洞察力强', '建议精准', '冷静理性', '人生智慧', '值得信赖'] }
};

const socialRoleQuestions = [
  { question: '朋友群里有人提议周末聚会，你会？', type: 'scenario', options: [
    { letter: 'A', text: '立刻接手组织，选餐厅、定时间、拉人', scores: { host: 3, joker: 1, advisor: 1 } },
    { letter: 'B', text: '私聊问问大家最近状态，确保每个人都OK', scores: { listener: 3, advisor: 1, host: 1 } },
    { letter: 'C', text: '在群里发一堆搞笑表情包炒热气氛', scores: { joker: 3, host: 2 } },
    { letter: 'D', text: '推荐几个性价比高的好去处供大家选择', scores: { advisor: 3, listener: 1, host: 1 } }
  ]},
  { question: '聚会上有人不太合群，你会？', type: 'reaction', options: [
    { letter: 'A', text: '主动把TA拉进话题，介绍给其他人认识', scores: { host: 3, listener: 1, joker: 1 } },
    { letter: 'B', text: '走过去坐在TA旁边，和TA聊聊天', scores: { listener: 3, advisor: 2 } },
    { letter: 'C', text: '讲个笑话活跃气氛，让大家都放松', scores: { joker: 3, host: 1, listener: 1 } },
    { letter: 'D', text: '观察一下TA的状态，找合适的时机搭话', scores: { advisor: 3, listener: 1 } }
  ]},
  { question: '你在微信群里通常是什么角色？', type: 'trait', options: [
    { letter: 'A', text: '活动发起者，经常组织各种聚会', scores: { host: 3, joker: 1 } },
    { letter: 'B', text: '私聊达人，更喜欢一对一深度交流', scores: { listener: 3, advisor: 1, joker: 1 } },
    { letter: 'C', text: '表情包大户和段子手', scores: { joker: 3, host: 1, listener: 1 } },
    { letter: 'D', text: '潜水居多，但关键时刻会出来说几句', scores: { advisor: 3, listener: 2 } }
  ]},
  { question: '朋友失恋了来找你，你会？', type: 'reaction', options: [
    { letter: 'A', text: '组织一场"疗伤之旅"，带TA出去嗨', scores: { host: 3, joker: 2 } },
    { letter: 'B', text: '安静地陪着TA，让TA尽情倾诉', scores: { listener: 3, advisor: 1, host: 1 } },
    { letter: 'C', text: '讲各种搞笑的事情逗TA开心', scores: { joker: 3, host: 1, listener: 1 } },
    { letter: 'D', text: '帮TA分析这段感情，给出中肯的建议', scores: { advisor: 3, listener: 1 } }
  ]},
  { question: '你最自豪的社交能力是？', type: 'trait', options: [
    { letter: 'A', text: '能把任何聚会变得热闹有趣', scores: { host: 3, joker: 1, advisor: 1 } },
    { letter: 'B', text: '能让任何人对我敞开心扉', scores: { listener: 3, advisor: 1 } },
    { letter: 'C', text: '能让任何人开怀大笑', scores: { joker: 3, host: 1, listener: 1 } },
    { letter: 'D', text: '能给出让人茅塞顿开的建议', scores: { advisor: 3, listener: 2 } }
  ]}
];

// ===== 心理年龄测试 =====
const mentalAgeResults = {
  child: { emoji: '👶', name: '童心未泯 (心理年龄: 8-15岁)', symbol: '纯真与好奇', description: '你的内心住着一个永远长不大的孩子。你对世界充满好奇和惊喜，保持着最纯真的视角。你的想象力丰富，创造力无限，总能在平凡中发现不平凡。你的天真和率直让人感到温暖，你是这个世界最珍贵的存在。', traits: ['童心未泯', '好奇心强', '想象力丰富', '率真可爱', '创造力强'] },
  youth: { emoji: '🧑', name: '青春正当时 (心理年龄: 20-28岁)', symbol: '热情与拼搏', description: '你的内心充满了青春的热情和拼搏的力量。你对未来充满期待，敢于追求自己的梦想。你精力充沛，勇于尝试，不怕失败。你的热情和勇气让你在人生的道路上不断前进，每一天都活得精彩而充实。', traits: ['热情洋溢', '勇于追梦', '精力充沛', '不怕失败', '积极进取'] },
  mature: { emoji: '🧔', name: '成熟稳重 (心理年龄: 35-45岁)', symbol: '智慧与从容', description: '同龄人还在为"要不要裸辞"焦虑，你已经知道自己想要怎样的5年；朋友吵架了第一个想到的中间人是你；网上爆火的新风口你看一眼就能判断"值不值得追"——你的内心比身份证早老了10年。你经历过起伏学会了从容，看透表面的迷雾去追求真正的价值，是朋友们最信赖的依靠。给自己的小提醒：稳是优势，但偶尔允许自己冲动一次（去远途、表白、辞职），生命里需要一些不那么"正确"的瞬间。', traits: ['成熟稳重', '从容淡定', '经验丰富', '值得信赖', '内心平静'] },
  sage: { emoji: '🧙', name: '智者之心 (心理年龄: 60+岁)', symbol: '超脱与豁达', description: '同事抢功你能笑笑放过、朋友走来跟你聊"人生意义"你能聊上三小时、一个人在阳台喝茶看夕阳就觉得"今天没白活"——你看透了得失这件事。你心胸宽广、看本质，存在像一盏不会熄灭的灯，照亮身边人的路。你已经找到了内心的宁静与人生的意义。给自己的小提醒：豁达不等于不在意，偶尔为自己争一次、生一回气，会让你想起"也是有血有肉的人"这件温暖的事。', traits: ['豁达超脱', '智慧深邃', '包容万物', '内心宁静', '看透本质'] }
};

const mentalAgeQuestions = [
  { question: '看到路边有一个大水坑，你会？', type: 'scenario', options: [
    { letter: 'A', text: '忍不住想踩进去玩水！', scores: { child: 3, youth: 2 } },
    { letter: 'B', text: '绕过去，但心里觉得踩水也挺有趣', scores: { youth: 3, child: 1, mature: 1 } },
    { letter: 'C', text: '小心绕过去，注意别弄脏鞋子', scores: { mature: 3, sage: 1, youth: 1 } },
    { letter: 'D', text: '看一眼水坑中的倒影，感叹一下人生', scores: { sage: 3, mature: 2 } }
  ]},
  { question: '你对"未来"的态度是？', type: 'trait', options: [
    { letter: 'A', text: '未来好远啊，先玩好今天再说！', scores: { child: 3, youth: 1 } },
    { letter: 'B', text: '充满期待，我要努力创造美好的未来', scores: { youth: 3, child: 1, mature: 1 } },
    { letter: 'C', text: '做好规划，一步一步稳扎稳打', scores: { mature: 3, sage: 1, youth: 1 } },
    { letter: 'D', text: '顺其自然，该来的总会来', scores: { sage: 3, mature: 2 } }
  ]},
  { question: '你最近一次开怀大笑是因为？', type: 'trait', options: [
    { letter: 'A', text: '看到了一个超级搞笑的视频或动画', scores: { child: 3, youth: 1, sage: 1 } },
    { letter: 'B', text: '和朋友们一起做了件疯狂的事', scores: { youth: 3, child: 2 } },
    { letter: 'C', text: '孩子或晚辈说了一句天真的话', scores: { mature: 3, sage: 2 } },
    { letter: 'D', text: '想起了过去某个温暖的回忆', scores: { sage: 3, mature: 1, child: 1 } }
  ]},
  { question: '你对"失败"的看法是？', type: 'trait', options: [
    { letter: 'A', text: '失败？没关系，再来一次就好了！', scores: { child: 3, youth: 2 } },
    { letter: 'B', text: '失败是成功之母，我要从中学习', scores: { youth: 3, mature: 1, child: 1 } },
    { letter: 'C', text: '失败让我更加谨慎和成熟', scores: { mature: 3, sage: 1, youth: 1 } },
    { letter: 'D', text: '成功和失败都是人生的一部分', scores: { sage: 3, mature: 1 } }
  ]},
  { question: '如果给你一天完全自由的时间，你会？', type: 'preference', options: [
    { letter: 'A', text: '去游乐场玩一整天！', scores: { child: 3, youth: 1 } },
    { letter: 'B', text: '约朋友去探索一个新的城市', scores: { youth: 3, child: 1, mature: 1 } },
    { letter: 'C', text: '处理一些一直想做但没时间做的事', scores: { mature: 3, youth: 1, sage: 1 } },
    { letter: 'D', text: '找一个安静的地方，喝茶看书发呆', scores: { sage: 3, mature: 2 } }
  ]}
];

// ===== 依恋类型测试 =====
const attachmentResults = {
  secure: { emoji: '🤗', name: '安全型依恋', symbol: '信任与亲密', description: '伴侣晚回消息你不会脑补一万种被嫌弃的剧情、有需求你能直接说"我希望你周末多陪我一会儿"、吵架后过两小时能坐下来心平气和地复盘——你天生有把关系经营得舒服的能力。你信任伴侣也信任自己，能坦诚表达自己同时尊重对方的独立空间。给自己的小提醒：你这种安全感是稀缺品，遇到不安型的伴侣时记得多一点耐心，你的稳定可以慢慢成为对方的疗愈。', traits: ['信任他人', '情感稳定', '坦诚沟通', '独立自信', '关系健康'] },
  anxious: { emoji: '💗', name: '焦虑型依恋', symbol: '渴望与敏感', description: '你在亲密关系中容易感到焦虑和不安。你非常渴望亲密和认可，害怕被忽视或抛弃。你对伴侣的一举一动都很敏感，容易过度解读对方的行为。但这也说明你是一个深情而投入的人，你只是需要学会更多地信任自己和对方。', traits: ['深情投入', '敏感细腻', '渴望认可', '情感丰富', '需要安全感'] },
  avoidant: { emoji: '🏔️', name: '回避型依恋', symbol: '独立与自我', description: '你在亲密关系中倾向于保持距离和独立。你害怕过度依赖他人，更习惯依靠自己。你可能会在关系变得太亲密时感到不自在，需要更多的个人空间。但这并不意味着你不需要爱，你只是用自己的方式在保护自己的内心。', traits: ['高度独立', '自我保护', '需要空间', '理性冷静', '内心敏感'] },
  fearful: { emoji: '🌙', name: '矛盾型依恋', symbol: '渴望与恐惧', description: '你在亲密关系中既渴望亲密又害怕受伤。你的内心充满了矛盾——想要靠近又害怕靠近。你可能经历过一些让你受伤的关系，这让你变得更加谨慎。但请记住，你值得被爱，学会慢慢打开心扉，你会发现世界上有很多温暖在等着你。', traits: ['内心矛盾', '渴望被爱', '害怕受伤', '自我保护', '情感复杂'] }
};

const attachmentQuestions = [
  { question: '恋人没有及时回复你的消息，你会？', type: 'reaction', options: [
    { letter: 'A', text: '没关系，TA可能在忙，等会儿就回了', scores: { secure: 3, avoidant: 1 } },
    { letter: 'B', text: '有点焦虑，忍不住多发几条消息', scores: { anxious: 3, fearful: 1, secure: 1 } },
    { letter: 'C', text: '无所谓，我也有自己的事情要做', scores: { avoidant: 3, secure: 1 } },
    { letter: 'D', text: '开始胡思乱想，但又不好意思追问', scores: { fearful: 3, anxious: 2 } }
  ]},
  { question: '关于"依赖"这件事，你的看法是？', type: 'trait', options: [
    { letter: 'A', text: '适度依赖是健康关系的一部分', scores: { secure: 3, anxious: 1 } },
    { letter: 'B', text: '我希望能更多地依赖对方', scores: { anxious: 3, fearful: 1, secure: 1 } },
    { letter: 'C', text: '我更喜欢独立，不太习惯依赖别人', scores: { avoidant: 3, fearful: 1, secure: 1 } },
    { letter: 'D', text: '我想依赖但又害怕依赖', scores: { fearful: 3, anxious: 2 } }
  ]},
  { question: '恋人想要更多的亲密时间，你会？', type: 'reaction', options: [
    { letter: 'A', text: '开心地接受，同时也保持自己的节奏', scores: { secure: 3, anxious: 1 } },
    { letter: 'B', text: '太好了！我也正想多待在一起', scores: { anxious: 3, secure: 2 } },
    { letter: 'C', text: '有点压力，我需要自己的空间', scores: { avoidant: 3, fearful: 1, secure: 1 } },
    { letter: 'D', text: '既期待又有点紧张', scores: { fearful: 3, anxious: 1, avoidant: 1 } }
  ]},
  { question: '你在恋爱中最大的恐惧是？', type: 'trait', options: [
    { letter: 'A', text: '其实没有特别大的恐惧，顺其自然', scores: { secure: 3, avoidant: 1 } },
    { letter: 'B', text: '害怕被抛弃或不被爱', scores: { anxious: 3, fearful: 2 } },
    { letter: 'C', text: '害怕失去自我和独立性', scores: { avoidant: 3, secure: 1, fearful: 1 } },
    { letter: 'D', text: '害怕付出真心后被伤害', scores: { fearful: 3, anxious: 1, avoidant: 1 } }
  ]},
  { question: '你觉得理想的恋爱关系是？', type: 'preference', options: [
    { letter: 'A', text: '两个独立的人选择在一起，互相支持', scores: { secure: 3, avoidant: 1 } },
    { letter: 'B', text: '形影不离，分享生活的每一个瞬间', scores: { anxious: 3, secure: 1, fearful: 1 } },
    { letter: 'C', text: '各自精彩，偶尔交汇', scores: { avoidant: 3, fearful: 1 } },
    { letter: 'D', text: '我不确定，但我希望能找到那个对的人', scores: { fearful: 3, anxious: 2, secure: 1 } }
  ]},
  { question: '恋人在社交场合和异性朋友很热络，你的真实感受是？', type: 'conflict', options: [
    { letter: 'A', text: '很正常啊，TA有自己的社交圈，我也有', scores: { secure: 4, avoidant: 1 } },
    { letter: 'B', text: '嘴上说没事，心里很不舒服，可能会反复确认', scores: { anxious: 4, fearful: 2 } },
    { letter: 'C', text: '有点不爽，但不想表现出来，觉得表现在意很丢人', scores: { avoidant: 3, fearful: 2 } },
    { letter: 'D', text: '心里一紧，开始怀疑自己是不是不够好', scores: { fearful: 4, anxious: 2 } }
  ]},
  { question: '如果恋人突然说"我觉得我们走得太快了"，你会？', type: 'conflict', options: [
    { letter: 'A', text: '认真听TA的想法，一起讨论一个双方都舒服的节奏', scores: { secure: 4, anxious: 1 } },
    { letter: 'B', text: '心里很慌，担心这是分手的前兆', scores: { anxious: 4, fearful: 1 } },
    { letter: 'C', text: '松了一口气——其实我也觉得有点喘不过来', scores: { avoidant: 4, secure: 1 } },
    { letter: 'D', text: '不知道该怎么反应，笑着说"好的"但回去会翻来覆去想', scores: { fearful: 4, anxious: 1, avoidant: 1 } }
  ]},
  { question: '回忆过去的恋爱经历，你最大的遗憾是？', type: 'validation', options: [
    { letter: 'A', text: '其实没有太大遗憾，每段经历都有收获', scores: { secure: 4, avoidant: 1 } },
    { letter: 'B', text: '当时应该更坦诚地说出自己的需求', scores: { anxious: 3, fearful: 2 } },
    { letter: 'C', text: '当时不应该让对方走得那么近', scores: { avoidant: 4, fearful: 1 } },
    { letter: 'D', text: '不敢全力去爱，错过了本可以很好的人', scores: { fearful: 4, anxious: 1, secure: 1 } }
  ]}
];

// ===== 前世今生测试 =====
const pastLifeResults = {
  warrior: { emoji: '⚔️', name: '英勇战士', symbol: '勇气与荣耀', description: '你的前世是一位英勇无畏的战士。你为了保护所爱之人和心中的正义而战斗。你的勇气和坚毅在今生依然闪耀，面对困难时你总是第一个站出来。你骨子里流淌着战士的血液，永远不会向命运低头。', traits: ['勇敢无畏', '正义感强', '保护欲强', '坚毅不屈', '行动力强'] },
  artist: { emoji: '🎨', name: '浪漫艺术家', symbol: '美与创造', description: '你的前世是一位才华横溢的艺术家。你用画笔、音乐或文字记录着世界的美好。你对美有着天生的敏感和追求，这份艺术灵魂在今生依然影响着你。你看待世界的方式与众不同，你的创造力是你最珍贵的天赋。', traits: ['艺术天赋', '感受力强', '追求美好', '创造力强', '浪漫情怀'] },
  healer: { emoji: '🌿', name: '自然治愈师', symbol: '治愈与慈悲', description: '你的前世是一位拥有治愈之力的自然疗愈师。你与大自然有着深厚的连接，能够感知万物的生命力。你的慈悲心和治愈能力在今生化为了强大的共情力和助人之心。你的存在本身就是一种治愈的力量。', traits: ['慈悲为怀', '治愈他人', '亲近自然', '共情力强', '内心平和'] },
  scholar: { emoji: '📜', name: '博学智者', symbol: '知识与真理', description: '你的前世是一位博学多才的智者。你一生都在追求知识和真理，你的智慧照亮了无数人的道路。这份对知识的渴望在今生依然强烈，你总是在学习和思考。你的见解深刻而独到，是人们心中的智慧灯塔。', traits: ['博学多才', '追求真理', '深度思考', '见解独到', '终身学习'] }
};

const pastLifeQuestions = [
  { question: '你经常做的梦的场景是？', type: 'scenario', options: [
    { letter: 'A', text: '在广阔的战场上奔跑或战斗', scores: { warrior: 3, scholar: 1 } },
    { letter: 'B', text: '在美丽的宫殿或花园中漫步', scores: { artist: 3, healer: 1, scholar: 1 } },
    { letter: 'C', text: '在神秘的森林或山谷中探索', scores: { healer: 3, artist: 1, warrior: 1 } },
    { letter: 'D', text: '在古老的图书馆或神殿中阅读', scores: { scholar: 3, healer: 1, warrior: 1 } }
  ]},
  { question: '你对哪个历史时期最感兴趣？', type: 'preference', options: [
    { letter: 'A', text: '金戈铁马的古代战争时期', scores: { warrior: 3, scholar: 1, healer: 1 } },
    { letter: 'B', text: '文艺复兴时期的艺术繁荣', scores: { artist: 3, scholar: 1, healer: 1 } },
    { letter: 'C', text: '古老文明的自然崇拜时期', scores: { healer: 3, artist: 2 } },
    { letter: 'D', text: '百家争鸣的思想启蒙时期', scores: { scholar: 3, warrior: 1, artist: 1 } }
  ]},
  { question: '你天生对什么最敏感？', type: 'trait', options: [
    { letter: 'A', text: '不公平和不正义的事情', scores: { warrior: 3, healer: 2 } },
    { letter: 'B', text: '色彩、音乐和各种美的事物', scores: { artist: 3, healer: 1, scholar: 1 } },
    { letter: 'C', text: '他人的痛苦和大自然的变化', scores: { healer: 3, artist: 1, warrior: 1 } },
    { letter: 'D', text: '逻辑漏洞和知识的空白', scores: { scholar: 3, warrior: 1 } }
  ]},
  { question: '如果穿越到古代，你最想做什么？', type: 'preference', options: [
    { letter: 'A', text: '成为一名保家卫国的将军', scores: { warrior: 3, scholar: 1 } },
    { letter: 'B', text: '成为一名流芳百世的诗人或画家', scores: { artist: 3, healer: 1, scholar: 1 } },
    { letter: 'C', text: '成为一名悬壶济世的医者', scores: { healer: 3, warrior: 1, artist: 1 } },
    { letter: 'D', text: '成为一名著书立说的学者', scores: { scholar: 3, artist: 1, healer: 1 } }
  ]},
  { question: '你觉得自己身上最强的"前世记忆"是？', type: 'trait', options: [
    { letter: 'A', text: '面对危险时异常冷静和勇敢', scores: { warrior: 3, scholar: 1, healer: 1 } },
    { letter: 'B', text: '对某种艺术形式有天生的亲切感', scores: { artist: 3, healer: 2 } },
    { letter: 'C', text: '能感知到他人的情绪和身体状态', scores: { healer: 3, artist: 1, warrior: 1 } },
    { letter: 'D', text: '对某个领域的知识有莫名的熟悉感', scores: { scholar: 3, warrior: 1, artist: 1 } }
  ]}
];

// ===== 所有测试卡片数据 =====
export const allTests = [
  {
    id: 'spirit-animal',
    name: '你的灵魂动物是什么？',
    description: '通过10道精心设计的题目，发现与你灵魂最契合的动物，揭示你内心深处的性格密码。',
    category: 'fun',
    emoji: '🦊',
    questionCount: 10,
    duration: 3,
    popularity: 9800,
    isHot: true,
    isNew: false,
    questions: spiritAnimalQuestions,
    results: spiritAnimalResults
  },
  {
    id: 'color-personality',
    name: '你的性格是什么颜色？',
    description: '每种颜色都代表一种独特的性格能量，来看看你的灵魂是什么颜色吧！',
    category: 'personality',
    emoji: '🎨',
    questionCount: 6,
    duration: 2,
    popularity: 9200,
    isHot: true,
    isNew: false,
    questions: colorPersonalityQuestions,
    results: colorPersonalityResults
  },
  {
    id: 'love-animal',
    name: '你是哪种恋爱动物人格？',
    description: '猫系、犬系、兔系还是熊系？测测你在恋爱中的真实模样。',
    category: 'love',
    emoji: '💕',
    questionCount: 8,
    duration: 3,
    popularity: 9500,
    isHot: true,
    isNew: false,
    questions: loveAnimalQuestions,
    results: loveAnimalResults
  },
  {
    id: 'career-power',
    name: '你的职场超能力是什么？',
    description: '发现你在职场中隐藏的超能力，找到最适合你的工作方式。',
    category: 'career',
    emoji: '💼',
    questionCount: 5,
    duration: 2,
    popularity: 8800,
    isHot: false,
    isNew: true,
    questions: careerPowerQuestions,
    results: careerPowerResults
  },
  {
    id: 'mbti-simple',
    name: 'MBTI精简人格测试',
    description: '6道题快速了解你的核心人格类型，探索者、守护者、梦想家还是领航者？',
    category: 'personality',
    emoji: '🧩',
    questionCount: 6,
    duration: 2,
    popularity: 9600,
    isHot: true,
    isNew: false,
    questions: mbtiQuestions,
    results: mbtiResults
  },
  {
    id: 'emotion-energy',
    name: '你的情绪能量类型',
    description: '阳光、深海、风暴还是森林？测测你的情绪能量属于哪种自然力量。',
    category: 'emotion',
    emoji: '🌈',
    questionCount: 5,
    duration: 2,
    popularity: 8500,
    isHot: false,
    isNew: true,
    questions: emotionEnergyQuestions,
    results: emotionEnergyResults
  },
  {
    id: 'dessert-personality',
    name: '你是哪种甜品性格？',
    description: '巧克力、马卡龙、冰淇淋还是芝士蛋糕？你的性格和哪种甜品最像？',
    category: 'fun',
    emoji: '🍰',
    questionCount: 8,
    duration: 3,
    popularity: 8900,
    isHot: false,
    isNew: true,
    questions: dessertQuestions,
    results: dessertResults
  },
  {
    id: 'social-role',
    name: '你在朋友圈中的角色',
    description: '派对之王、灵魂倾听者、快乐制造机还是智慧军师？看看你的社交超能力。',
    category: 'personality',
    emoji: '👥',
    questionCount: 5,
    duration: 2,
    popularity: 8600,
    isHot: false,
    isNew: false,
    questions: socialRoleQuestions,
    results: socialRoleResults
  },
  {
    id: 'mental-age',
    name: '你的心理年龄是多少？',
    description: '身份证上的年龄不代表真实的你，来测测你的心理年龄到底是多少岁。',
    category: 'fun',
    emoji: '🎂',
    questionCount: 5,
    duration: 2,
    popularity: 9100,
    isHot: true,
    isNew: false,
    questions: mentalAgeQuestions,
    results: mentalAgeResults
  },
  {
    id: 'attachment-type',
    name: '你的依恋类型是什么？',
    description: '了解你在亲密关系中的依恋模式，找到更健康的相处方式。',
    category: 'love',
    emoji: '🫂',
    questionCount: 8,
    duration: 3,
    popularity: 8700,
    isHot: false,
    isNew: false,
    questions: attachmentQuestions,
    results: attachmentResults
  },
  {
    id: 'past-life',
    name: '你的前世是什么身份？',
    description: '穿越时空的灵魂之旅，探索你前世的神秘身份和今生的命运联系。',
    category: 'fun',
    emoji: '🔮',
    questionCount: 5,
    duration: 2,
    popularity: 9000,
    isHot: false,
    isNew: true,
    questions: pastLifeQuestions,
    results: pastLifeResults
  },
  {
    id: 'enneagram-simple',
    name: '九型人格简版测试',
    description: '9道题快速了解你的核心人格类型，发现你与生俱来的性格密码和成长方向。',
    category: 'personality',
    emoji: '🧭',
    questionCount: 9,
    duration: 4,
    popularity: 9200,
    isHot: true,
    isNew: true,
    get questions() { return enneagramQuestions; },
    get results() { return enneagramResults; }
  },
  {
    id: 'ghibli-character',
    name: '你是哪种宫崎骏角色？',
    description: '穿越到吉卜力的魔法世界，发现与你灵魂最契合的宫崎骏动画角色。',
    category: 'fun',
    emoji: '🎬',
    questionCount: 8,
    duration: 3,
    popularity: 9500,
    isHot: true,
    isNew: true,
    get questions() { return ghibliCharacterQuestions; },
    get results() { return ghibliCharacterResults; }
  },
  {
    id: 'ei-person',
    name: '你是 E 人还是 I 人？',
    description: '5道题快速了解你的内外向倾向，发现你的社交能量来源和最佳生活方式。',
    category: 'personality',
    emoji: '🧠',
    questionCount: 5,
    duration: 2,
    popularity: 9800,
    isHot: true,
    isNew: true,
    get questions() { return eiPersonQuestions; },
    get results() { return eiPersonResults; }
  },
  {
    id: 'love-ideal-type',
    name: '你的恋爱理想型是什么类型？',
    description: '8道题探索你的择偶标准，发现与你灵魂最契合的伴侣类型和理想关系模式。',
    category: 'love',
    emoji: '💘',
    questionCount: 8,
    duration: 3,
    popularity: 9600,
    isHot: true,
    isNew: true,
    get questions() { return loveIdealTypeQuestions; },
    get results() { return loveIdealTypeResults; }
  },
  {
    id: 'thinking-patterns',
    name: '你的思维模式是什么？',
    description: '6道题探索你的思考方式，发现你是逻辑分析型、直觉洞察型、情感共鸣型还是实用行动型。',
    category: 'personality',
    emoji: '🧠',
    questionCount: 6,
    duration: 2,
    popularity: 9400,
    isHot: true,
    isNew: true,
    get questions() { return thinkingPatternsQuestions; },
    get results() { return thinkingPatternsResults; }
  },
  {
    id: 'decision-style',
    name: '你的决策风格是什么？',
    description: '6道题探索你的决策方式，发现你是理性分析型、直觉快速型、情感价值型还是实用行动型。',
    category: 'personality',
    emoji: '⚖️',
    questionCount: 6,
    duration: 2,
    popularity: 9300,
    isHot: true,
    isNew: true,
    get questions() { return decisionStyleQuestions; },
    get results() { return decisionStyleResults; }
  },
  {
    id: 'learning-style',
    name: '你的学习风格是什么？',
    description: '7道题探索你的学习方式，发现你是视觉学习型、听觉学习型、动觉学习型还是阅读学习型。',
    category: 'personality',
    emoji: '🎓',
    questionCount: 7,
    duration: 2,
    popularity: 9200,
    isHot: true,
    isNew: true,
    get questions() { return learningStyleQuestions; },
    get results() { return learningStyleResults; }
  },
  {
    id: 'stress-coping',
    name: '你的压力应对模式是什么？',
    description: '6道题探索你的压力应对方式，发现你是问题解决型、情绪调节型、缓冲应对型还是寻求支持型。',
    category: 'emotion',
    emoji: '🌪️',
    questionCount: 6,
    duration: 2,
    popularity: 9100,
    isHot: true,
    isNew: true,
    get questions() { return stressCopingQuestions; },
    get results() { return stressCopingResults; }
  },
  {
    id: 'inner-animal',
    name: '你的内心住着哪种小动物？',
    description: '狮子、狐狸、海豚、猫头鹰、蝴蝶还是熊？8道题揭开你内心最真实的那只小动物。',
    category: 'fun',
    emoji: '🐾',
    questionCount: 8,
    duration: 3,
    popularity: 8800,
    isHot: true,
    isNew: true,
    get questions() { return innerAnimalQuestions; },
    get results() { return innerAnimalResults; }
  },
  {
    id: 'work-animal',
    name: '你的工作风格是什么动物？',
    description: '基于Belbin团队角色理论，8道题发现你是狮子、海豚、猫头鹰、狐狸还是蚂蚁，找到你在团队中的最佳定位。',
    category: 'career',
    emoji: '🦁',
    questionCount: 8,
    duration: 3,
    popularity: 8500,
    isHot: false,
    isNew: true,
    get questions() { return workAnimalQuestions; },
    get results() { return workAnimalResults; }
  },
  {
    id: 'company-fit',
    name: '你最适合什么样的公司？',
    description: '基于OCAI组织文化四类型理论，6道题帮你找到最匹配的公司文化——创新型、稳定型、协作型还是自主型。',
    category: 'career',
    emoji: '🏢',
    questionCount: 6,
    duration: 2,
    popularity: 8400,
    isHot: false,
    isNew: true,
    get questions() { return companyFitQuestions; },
    get results() { return companyFitResults; }
  },
  {
    id: 'meeting-role',
    name: '你是会议中的什么角色？',
    description: '主持人、创意大王、分析师、协调者还是行动派？6道题揭晓你的会议人设。',
    category: 'career',
    emoji: '💼',
    questionCount: 6,
    duration: 2,
    popularity: 8200,
    isHot: false,
    isNew: true,
    get questions() { return meetingRoleQuestions; },
    get results() { return meetingRoleResults; }
  },
  {
    id: 'love-weakness',
    name: '你的感情致命伤是什么？',
    description: '基于依恋理论，8道题发现你在亲密关系中的隐形软肋，避开恋爱中的常见陷阱。',
    category: 'love',
    emoji: '💔',
    questionCount: 8,
    duration: 3,
    popularity: 8900,
    isHot: true,
    isNew: true,
    get questions() { return loveWeaknessQuestions; },
    get results() { return loveWeaknessResults; }
  },
  {
    id: 'love-color',
    name: '你的爱情观是什么颜色？',
    description: '红、蓝、绿、紫、金五种颜色，7道题揭示你独特的爱情态度——你是哪一抹色彩？',
    category: 'love',
    emoji: '💖',
    questionCount: 7,
    duration: 3,
    popularity: 8700,
    isHot: false,
    isNew: true,
    get questions() { return loveColorQuestions; },
    get results() { return loveColorResults; }
  },
  {
    id: 'life-movie',
    name: '你的人生像哪部电影？',
    description: '励志大片、文艺爱情、奇幻冒险还是悬疑烧脑？7道题描绘你的人生剧本。',
    category: 'fun',
    emoji: '🎬',
    questionCount: 7,
    duration: 3,
    popularity: 8600,
    isHot: false,
    isNew: true,
    get questions() { return lifeMovieQuestions; },
    get results() { return lifeMovieResults; }
  },
  {
    id: 'breakup-recovery',
    name: '你的分手恢复力有多强？',
    description: '基于心理韧性理论，5道题测试你从感情伤害中走出来的速度和方式。',
    category: 'love',
    emoji: '🌱',
    questionCount: 5,
    duration: 2,
    popularity: 8300,
    isHot: false,
    isNew: true,
    get questions() { return breakupRecoveryQuestions; },
    get results() { return breakupRecoveryResults; }
  },
  {
    id: 'communication-style',
    name: '你的沟通风格是什么？',
    description: '基于沟通四象限理论，6道题发现你是直接型、分析型、表达型还是亲和型，掌握高效沟通的关键。',
    category: 'personality',
    emoji: '🗣️',
    questionCount: 6,
    duration: 2,
    popularity: 8500,
    isHot: false,
    isNew: true,
    get questions() { return communicationStyleQuestions; },
    get results() { return communicationStyleResults; }
  },
  {
    id: 'happiness-source',
    name: '你的幸福感来源于什么？',
    description: '6道题探索让你由心快乐的真正来源——是亲密关系、目标成就、自由探索还是内心宁静？',
    category: 'emotion',
    emoji: '☀️',
    questionCount: 6,
    duration: 2,
    popularity: 7200,
    isHot: false,
    isNew: true,
    get questions() { return happinessSourceQuestions; },
    get results() { return happinessSourceResults; }
  },
  {
    id: 'inner-child',
    name: '你的内在小孩是什么类型？',
    description: '每个大人心里都住着一个小孩。6道题唤醒你内心最真实的样子——好奇探索、自由创造、温柔守护、敏感细腻还是天真欢乐？',
    category: 'fun',
    emoji: '🧸',
    questionCount: 6,
    duration: 2,
    popularity: 7400,
    isHot: false,
    isNew: true,
    get questions() { return innerChildQuestions; },
    get results() { return innerChildResults; }
  }
];

// ===== 九型人格测试结果 =====
const enneagramResults = {
  type1: { emoji: '⚖️', name: '完美主义者', symbol: '原则与改进', description: '菜单上印错一个字、PPT某个图标偏移1像素、同事朋友圈写了错别字——你一眼就能挑出来。你有着强烈的道德感和责任感，总是努力把事情做到最好；你注重细节，对错误和不完美很敏感，高标准既对自己也对他人。虽然有时会显得严格，但你的正直和可靠让人信赖。给自己的小提醒：偶尔允许"差不多就行"，世界不会因此崩塌，你也会更松弛。', traits: ['原则性强', '追求完美', '责任感重', '注重细节', '正直可靠'] },
  type2: { emoji: '💝', name: '助人者', symbol: '爱与关怀', description: '朋友失恋半夜哭着打来电话，你二话不说穿衣服出门；同事忙不过来你顺手帮忙；家人生病你立刻请假回家——你总是不自觉成为周围人的"心理急救站"。你天生能听见别人没说出口的难过，递纸巾的时机永远刚好，重视每一段关系，渴望被需要、被认可。但太会照顾别人，常常忘了问自己累不累。给自己的小提醒：先把氧气罩戴在自己身上，你才有力气帮别人戴。', traits: ['乐于助人', '温暖体贴', '同理心强', '重视关系', '无私奉献'] },
  type3: { emoji: '🏆', name: '成就者', symbol: '成功与形象', description: 'KPI提前两周完成、朋友圈发出去的照片是从30张里精挑过的、年度总结总能列出十件"今年做成的事"——你是那种一看到目标就两眼发亮的人。你目标明确、行动力强，注重形象与效率，自信和魅力让人印象深刻。给自己的小提醒：成就让你被看见，但"被看见"不等于"被爱"。偷些时间做一些"没什么用"的事吧，不为KPI、不发朋友圈，身体和心都会松一截。', traits: ['目标导向', '行动力强', '注重形象', '自信魅力', '追求卓越'] },
  type4: { emoji: '🎭', name: '浪漫主义者', symbol: '独特与深度', description: '和朋友撞衫你会偷偷把袖口卷起来、外卖宁愿选"评分3.8但有故事"的小店、歌单里藏着十首"我曾经爱过但现在不会跟人说"的冷门歌——与众不同是你刻在骨子里的本能。你追求独特与真实，情感丰富而深刻，对美有极敏锐的感知力。给自己的小提醒："不同"本身不是目的，"真实地活着"才是。偶尔也跳进大众场景里热闹一下，你会发现自己依然是那个独特的你。', traits: ['情感丰富', '追求独特', '艺术气质', '深度思考', '敏感细腻'] },
  type5: { emoji: '🧠', name: '观察者', symbol: '知识与独立', description: '同事在工位八卦闲聊一下午，你耳机一戴能看完三篇论文；要做一个决定之前，你已经把原理、历史、反例都查了个底朝天。你善于观察和分析，对世界充满好奇心，重视隐私和独立空间，智慧与洞察力让你能看到事物的本质。给自己的小提醒：知识让你"看懂"，但参与才能让你"活在其中"。偶尔从观察者跳到参与者的位置，你会得到书本之外的另一种理解。', traits: ['善于观察', '热爱知识', '独立思考', '智慧深邃', '注重隐私'] },
  type6: { emoji: '🛡️', name: '忠诚者', symbol: '安全与责任', description: '出门前要回头检查两次门锁、手机里永远存着家人最近一次体检报告、朋友约新地方你会先在地图上看一眼有没有医院——你天生是那个"提前担心"的人。你责任感强、危机意识高，对朋友和家人非常忠诚，谨慎与预见性让你能规避大多数风险。给自己的小提醒：你脑子里那些"万一"，90%都不会发生。偶尔允许自己先跳下去再调整方向，你会发现接住自己的能力，比想象中强很多。', traits: ['忠诚可靠', '责任感强', '谨慎小心', '预见性强', '重视安全'] },
  type7: { emoji: '🎉', name: '享乐主义者', symbol: '快乐与自由', description: '手机收藏夹里同时存着学吉他、考潜水证、做自媒体三份计划；周末日程从早八到晚十一塞得满满当当；商场里的免费试吃你绕一圈能吃齐——你天生讨厌那个"只能选一个"的问题。你乐观开朗、创造力强，总是在寻找生活中的乐趣和可能性。给自己的小提醒：选项太多容易让你越跳越浅。偶尔挑一件事"逼自己多陪它几个月"，你会发现深入的乐趣比零碎的热闹更扛饿。', traits: ['乐观开朗', '热爱自由', '充满活力', '创造力强', '享受生活'] },
  type8: { emoji: '🦁', name: '挑战者', symbol: '力量与正义', description: '餐厅服务员上错菜、地铁里有人推搡老人、会议室里别人绕了三圈还在讲场面话——只要你在场，气氛会立刻被你拉回正轨。你直率坦诚，敢于面对冲突，保护弱小，勇气和担当让人又敬又靠。给自己的小提醒：你的能量如果在亲密关系里也全开，对方会被压得喘不过气。偶尔试试"退后半步"让别人先说话，你会惊讶地发现，原来也有人愿意为你出头。', traits: ['勇敢果断', '正义感强', '领导力强', '自信强大', '保护他人'] },
  type9: { emoji: '🕊️', name: '和平主义者', symbol: '和谐与包容', description: '同事在工位吵架，你默默走过去递两杯水；亲戚有矛盾，你是那个一直在中间打圆场的人；点外卖时朋友说"随便"，你比谁都更"随便"——你天生讨厌冲突，希望周围一团和气。你温和包容，善于化解矛盾，耐心与接纳让身边的人感到放松。给自己的小提醒："什么都行"久了会变成"什么都无所谓"。偶尔说出你真实的偏好，被听见的那一刻，你会发现原来这也是一种幸福。', traits: ['温和包容', '追求和谐', '善于调解', '内心平静', '耐心接纳'] }
};

// ===== 九型人格测试题目 =====
const enneagramQuestions = [
  // Q1: A=type1 B=type2 C=type3 D=type4
  { question: '面对一个重要的决定，你通常会？', type: 'decision', options: [
    { letter: 'A', text: '坚持原则，选择最"对"、最符合标准的方案', scores: { type1: 3, type6: 1 } },
    { letter: 'B', text: '优先考虑身边的人，选择能帮到他们的方向', scores: { type2: 3, type9: 1 } },
    { letter: 'C', text: '衡量收益与形象，选择最能助我成功的路径', scores: { type3: 3, type7: 1 } },
    { letter: 'D', text: '问问自己内心真正想要什么，忠于真实感受', scores: { type4: 3, type5: 1 } }
  ]},
  // Q2: A=type5 B=type6 C=type7 D=type8
  { question: '在团队合作中，你最看重的是？', type: 'teamwork', options: [
    { letter: 'A', text: '每个人都先搞懂问题本质，再基于数据做决定', scores: { type5: 3, type1: 1 } },
    { letter: 'B', text: '有明确的规则、分工和风险预案，让大家安心', scores: { type6: 3, type1: 1 } },
    { letter: 'C', text: '氛围轻松有趣，大家可以自由尝试新点子', scores: { type7: 3, type4: 1 } },
    { letter: 'D', text: '有人果断拍板、为团队挡风遮雨', scores: { type8: 3, type9: 1 } }
  ]},
  // Q3: A=type9 B=type1 C=type2 D=type3
  { question: '当遇到困难时，你的第一反应是？', type: 'stress', options: [
    { letter: 'A', text: '先深呼吸放空自己，避免被情绪带跑', scores: { type9: 3, type5: 1 } },
    { letter: 'B', text: '列清单、分优先级，按步骤一点点把问题修好', scores: { type1: 3, type6: 1 } },
    { letter: 'C', text: '找亲近的人聊一聊，从关心里重新积攒力量', scores: { type2: 3, type6: 1 } },
    { letter: 'D', text: '迅速切换到"解决问题"模式，不让自己被打乱节奏', scores: { type3: 3, type8: 1 } }
  ]},
  // Q4: A=type4 B=type5 C=type6 D=type7
  { question: '你理想的生活状态是？', type: 'lifestyle', options: [
    { letter: 'A', text: '有独特的审美和创作空间，活出与众不同的深度', scores: { type4: 3, type5: 1 } },
    { letter: 'B', text: '拥有大段独处时间，安静地读书、研究感兴趣的领域', scores: { type5: 3, type1: 1 } },
    { letter: 'C', text: '有靠谱的朋友和稳定的日常，一切在掌控之中', scores: { type6: 3, type2: 1 } },
    { letter: 'D', text: '可以自由切换城市和兴趣，随时体验新鲜事物', scores: { type7: 3, type3: 1 } }
  ]},
  // Q5: A=type8 B=type9 C=type1 D=type2
  { question: '别人对你的第一印象通常是？', type: 'impression', options: [
    { letter: 'A', text: '气场强、有压迫感，不好惹', scores: { type8: 3, type6: 1 } },
    { letter: 'B', text: '温温的、不急不躁，让人放松', scores: { type9: 3, type2: 1 } },
    { letter: 'C', text: '认真严谨，做事一丝不苟', scores: { type1: 3, type6: 1 } },
    { letter: 'D', text: '热心体贴，总是第一个关心别人的人', scores: { type2: 3, type9: 1 } }
  ]},
  // Q6: A=type3 B=type4 C=type5 D=type6
  { question: '在人际关系中，你最害怕的是？', type: 'fear', options: [
    { letter: 'A', text: '失败或被看穿"不够优秀"，失去别人的认可', scores: { type3: 3, type1: 1 } },
    { letter: 'B', text: '被当作普通人对待，不被看见我的独特', scores: { type4: 3, type2: 1 } },
    { letter: 'C', text: '被侵入私人空间，被要求持续情感输出', scores: { type5: 3, type7: 1 } },
    { letter: 'D', text: '失去依靠、被背叛，周围突然变得不可预测', scores: { type6: 3, type9: 1 } }
  ]},
  // Q7: A=type7 B=type8 C=type9 D=type1
  { question: '你的能量来源主要是？', type: 'energy', options: [
    { letter: 'A', text: '新鲜的体验和可能性，只要新鲜就有电', scores: { type7: 3, type4: 1 } },
    { letter: 'B', text: '掌控局面、推动事情发生，成为规则的制定者', scores: { type8: 3, type1: 1 } },
    { letter: 'C', text: '内心的和谐与身边关系的稳定，不被拉扯', scores: { type9: 3, type2: 1 } },
    { letter: 'D', text: '把事情做对做好、达到心中的标准，获得内在满足', scores: { type1: 3, type6: 1 } }
  ]},
  // Q8: A=type2 B=type3 C=type4 D=type5
  { question: '面对冲突时，你的处理方式是？', type: 'conflict', options: [
    { letter: 'A', text: '主动去理解对方，愿意先让步来修复关系', scores: { type2: 3, type9: 1 } },
    { letter: 'B', text: '把冲突当项目来推进，冷静聚焦"怎样最快拿到结果"', scores: { type3: 3, type1: 1 } },
    { letter: 'C', text: '先处理情绪，承认各自的感受，再谈事情', scores: { type4: 3, type2: 1 } },
    { letter: 'D', text: '退后一步观察，把事实梳理清楚再决定怎么介入', scores: { type5: 3, type6: 1 } }
  ]},
  // Q9: A=type6 B=type7 C=type8 D=type9
  { question: '你最大的优势是？', type: 'strength', options: [
    { letter: 'A', text: '忠诚靠谱，能预见风险、为团队兜底', scores: { type6: 3, type1: 1 } },
    { letter: 'B', text: '灵光多、转换快，把压力场景变成好玩的游戏', scores: { type7: 3, type3: 1 } },
    { letter: 'C', text: '有魄力敢担责，危急时刻能顶上', scores: { type8: 3, type6: 1 } },
    { letter: 'D', text: '气场稳、调解力强，让剑拔弩张的人都能安静下来', scores: { type9: 3, type2: 1 } }
  ]}
];
// ===== 宫崎骏角色测试结果 =====
const ghibliCharacterResults = {
  chihiro: { emoji: '👧', name: '千寻', symbol: '成长与勇气', description: '你像《千与千寻》中的千寻，从一个普通女孩成长为勇敢坚强的少女。你有着强大的适应能力和学习能力，面对陌生的环境也能快速成长。你的纯真和善良让你能够看到事物的本质，而你的勇气和坚持让你能够克服重重困难。你相信只要不放弃，就一定能找到属于自己的路。', traits: ['勇敢成长', '适应力强', '纯真善良', '坚持不懈', '内心强大'] },
  sophie: { emoji: '👒', name: '苏菲', symbol: '温柔与坚韧', description: '你像《哈尔的移动城堡》中的苏菲，外表温柔内心却无比坚韧。你有着强大的包容心和同理心，能够理解并接纳他人的不完美。你的温柔不是软弱，而是一种强大的力量。你相信爱和勇气能够改变一切，即使面对诅咒和困难，你也能保持内心的善良和希望。', traits: ['温柔坚韧', '包容心强', '充满希望', '勇敢追爱', '内心温暖'] },
  kiki: { emoji: '🧹', name: '琪琪', symbol: '独立与探索', description: '你像《魔女宅急便》中的琪琪，独立自主，勇于探索未知的世界。你有着强烈的独立意识和冒险精神，不畏惧独自面对挑战。你的乐观和积极让你在困难面前从不退缩。你相信每个人都有自己的魔法，只要找到属于自己的方式，就能在天空中自由飞翔。', traits: ['独立自主', '冒险精神', '乐观积极', '勇于尝试', '自由飞翔'] },
  totoro: { emoji: '🐱', name: '龙猫', symbol: '守护与治愈', description: '你像《龙猫》中的龙猫，是森林的守护者和治愈者。你有着温暖的力量，能够给身边的人带来安慰和快乐。你的存在本身就是一种治愈，让人感到安心和放松。你热爱大自然，相信世界上有美好的魔法存在。你的纯真和善良让这个世界变得更加美好。', traits: ['温暖治愈', '守护他人', '热爱自然', '纯真善良', '带来快乐'] },
  san: { emoji: '🐺', name: '珊', symbol: '野性与守护', description: '你像《幽灵公主》中的珊，有着野性的美和坚定的信念。你与大自然有着深厚的连接，保护着重要的东西。你的独立和坚强让你不畏惧任何挑战。你有着强烈的正义感，愿意为了信念而战斗。你的内心既温柔又强大，是真正的森林守护者。', traits: ['野性独立', '坚定信念', '保护自然', '正义感强', '内心强大'] },
  ponyo: { emoji: '🐠', name: '波妞', symbol: '纯真与执着', description: '你像《悬崖上的金鱼姬》中的波妞，纯真可爱又充满执着。你对喜欢的事物有着强烈的热情和坚持，不达目的不罢休。你的单纯和直接让人感到温暖，你的勇气和决心让人敬佩。你相信爱能创造奇迹，愿意为了重要的人付出一切。', traits: ['纯真可爱', '执着热情', '勇敢追爱', '充满活力', '创造奇迹'] },
  howl: { emoji: '🧙', name: '哈尔', symbol: '神秘与浪漫', description: '出门前你能在镜子前换三套衣服、朋友圈分组比谁都精细、看似高冷却会偷偷给陌生流浪猫买猫粮——你像《哈尔的移动城堡》里的哈尔，外壳上是疏离的浪漫派，内核里是怕被看穿的温柔人。你品味独特、不喜欢被束缚，能力强但更渴望真挚的感情和自由的生活。给自己的小提醒：那道隔着别人的"墙"也隔着幸福，偶尔让对的人看见素颜的你，魔法才会真正生效。', traits: ['神秘浪漫', '独特个性', '温柔细腻', '追求自由', '充满魅力'] },
  nausicaa: { emoji: '🦋', name: '娜乌西卡', symbol: '和平与智慧', description: '你像《风之谷》中的娜乌西卡，是和平的使者和智慧的化身。你有着超乎年龄的成熟和智慧，能够理解复杂的事物。你的善良和包容让你能够与不同的生命和谐相处。你相信和平的力量，愿意为了世界的和谐而付出一切。你的存在让世界变得更加美好。', traits: ['智慧成熟', '追求和平', '包容万物', '勇敢担当', '和谐共处'] }
};

// ===== 宫崎骏角色测试题目 =====
const ghibliCharacterQuestions = [
  { question: '如果让你选择一种超能力，你最想要？', type: 'fantasy', options: [
    { letter: 'A', text: '能够与动物和自然生物沟通的能力', scores: { nausicaa: 3, totoro: 2, san: 1 } },
    { letter: 'B', text: '在空中自由飞翔的魔法', scores: { kiki: 3, howl: 2, ponyo: 1 } },
    { letter: 'C', text: '治愈他人伤痛和心灵的能力', scores: { sophie: 3, totoro: 2, chihiro: 1 } },
    { letter: 'D', text: '变身为不同形态的魔法', scores: { ponyo: 3, howl: 2, san: 1 } }
  ]},
  { question: '面对一个陌生的新环境，你的第一反应是？', type: 'adaptation', options: [
    { letter: 'A', text: '有点紧张但会努力适应和学习', scores: { chihiro: 3, kiki: 2, sophie: 1 } },
    { letter: 'B', text: '充满好奇，想要探索一切', scores: { kiki: 3, ponyo: 2, nausicaa: 1 } },
    { letter: 'C', text: '保持警惕，观察环境是否安全', scores: { san: 3, nausicaa: 2, chihiro: 1 } },
    { letter: 'D', text: '用温暖的态度去接触新朋友', scores: { totoro: 3, sophie: 2, howl: 1 } }
  ]},
  { question: '你最喜欢哪种类型的风景？', type: 'preference', options: [
    { letter: 'A', text: '神秘幽深的古老森林', scores: { san: 3, totoro: 2, nausicaa: 1 } },
    { letter: 'B', text: '广阔无垠的蔚蓝大海', scores: { ponyo: 3, kiki: 2, howl: 1 } },
    { letter: 'C', text: '云雾缭绕的山间小镇', scores: { sophie: 3, chihiro: 2, howl: 1 } },
    { letter: 'D', text: '充满生机的绿色山谷', scores: { nausicaa: 3, totoro: 2, chihiro: 1 } }
  ]},
  { question: '朋友遇到困难时，你会怎么做？', type: 'support', options: [
    { letter: 'A', text: '默默陪伴，给予温暖的支持', scores: { totoro: 3, sophie: 2, chihiro: 1 } },
    { letter: 'B', text: '想办法帮TA解决问题', scores: { nausicaa: 3, kiki: 2, san: 1 } },
    { letter: 'C', text: '用魔法或创意给TA惊喜', scores: { howl: 3, ponyo: 2, kiki: 1 } },
    { letter: 'D', text: '勇敢地站出来保护TA', scores: { san: 3, nausicaa: 2, chihiro: 1 } }
  ]},
  { question: '你觉得自己最大的魅力是？', type: 'self-perception', options: [
    { letter: 'A', text: '纯真善良，让人感到温暖', scores: { chihiro: 3, ponyo: 2, totoro: 1 } },
    { letter: 'B', text: '独立坚强，有自己的想法', scores: { kiki: 3, san: 2, nausicaa: 1 } },
    { letter: 'C', text: '温柔包容，理解他人', scores: { sophie: 3, totoro: 2, howl: 1 } },
    { letter: 'D', text: '神秘独特，充满魅力', scores: { howl: 3, san: 2, nausicaa: 1 } }
  ]},
  { question: '你理想中的生活是？', type: 'lifestyle', options: [
    { letter: 'A', text: '在森林深处的小屋，与自然为伴', scores: { san: 3, totoro: 2, nausicaa: 1 } },
    { letter: 'B', text: '在海边的小镇，每天看日出日落', scores: { ponyo: 3, kiki: 2, sophie: 1 } },
    { letter: 'C', text: '在移动的城堡中，探索世界', scores: { howl: 3, kiki: 2, chihiro: 1 } },
    { letter: 'D', text: '在温泉旅馆，帮助他人解决问题', scores: { chihiro: 3, sophie: 2, totoro: 1 } }
  ]},
  { question: '面对挑战时，你的态度是？', type: 'challenge', options: [
    { letter: 'A', text: '勇敢面对，相信自己能克服', scores: { chihiro: 3, san: 2, nausicaa: 1 } },
    { letter: 'B', text: '乐观积极，把挑战当冒险', scores: { kiki: 3, ponyo: 2, howl: 1 } },
    { letter: 'C', text: '冷静分析，寻找最佳方案', scores: { nausicaa: 3, sophie: 2, howl: 1 } },
    { letter: 'D', text: '用爱和温柔化解困难', scores: { sophie: 3, totoro: 2, ponyo: 1 } }
  ]},
  { question: '你相信世界上有魔法吗？', type: 'belief', options: [
    { letter: 'A', text: '当然相信！魔法就在我们身边', scores: { totoro: 3, ponyo: 2, kiki: 1 } },
    { letter: 'B', text: '相信，但更相信人的力量', scores: { chihiro: 3, nausicaa: 2, sophie: 1 } },
    { letter: 'C', text: '相信科学，但也不排斥魔法', scores: { howl: 3, nausicaa: 2, san: 1 } },
    { letter: 'D', text: '魔法就是自然的力量', scores: { san: 3, nausicaa: 2, totoro: 1 } }
  ]}
];

// ===== E/I人测试结果 =====
const eiPersonResults = {
  extrovert: { emoji: '🎉', name: 'E人（外向型）', symbol: '社交与活力', description: '一个人在家待半天，你电量就会掉到10%；而只要进到人多的屋子里，20分钟后你就充满电又能战三百回合。你不是"爱表演"，而是真诚地喜欢他人的反应、喜欢观察人群里的微小互动。你的弱项是——独处时会急着"找点什么来填充"。给自己的小提醒：每周留1个"不出门的晚上"，训练自己和自己相处，这会让你的社交更有深度。', traits: ['社交达人', '充满活力', '善于表达', '喜欢分享', '带动气氛'] },
  introvert: { emoji: '📚', name: 'I人（内向型）', symbol: '内省与深度', description: '聚会三小时之后你只想瘫回沙发发呆一整天、被点名发言时心跳直接顶到嗓子眼、最享受的瞬间是关上门戴上耳机的那一秒——你是典型的I人。你的能量来源于内心世界，喜欢独处与深度思考；善于倾听和观察，不急于表达但思考深刻；与少数知己的深度交流就够你充电一周。给自己的小提醒：不必勉强自己合群，安静专注是稀缺天赋；偶尔被对的人"打扰"，反而会让你觉得被珍藏。', traits: ['深度思考', '善于倾听', '注重质量', '内心丰富', '专注持久'] }
};

// ===== E/I人测试题目 =====
const eiPersonQuestions = [
  { question: '周末你最想怎么度过？', type: 'lifestyle', options: [
    { letter: 'A', text: '和朋友聚会、逛街、参加活动', scores: { extrovert: 3, introvert: 0 } },
    { letter: 'B', text: '在家看书、看电影、享受独处时光', scores: { introvert: 3, extrovert: 0 } },
    { letter: 'C', text: '约一两个好友深度聊天', scores: { introvert: 2, extrovert: 1 } },
    { letter: 'D', text: '参加有趣的社交活动认识新朋友', scores: { extrovert: 2, introvert: 1 } }
  ]},
  { question: '被拉进一个二十人的酒局，你的实际体验是？', type: 'social', options: [
    { letter: 'A', text: '选个话题带头烘，20分钟后全场都认识你了', scores: { extrovert: 3, introvert: 0 } },
    { letter: 'B', text: '坐一角默默听，反正也不需要你说话', scores: { introvert: 3, extrovert: 0 } },
    { letter: 'C', text: '等别人来搭话再聊，但一聊起来还挺热络', scores: { extrovert: 2, introvert: 1 } },
    { letter: 'D', text: '只和身边熟人交流，避开不熟的圈子', scores: { introvert: 2, extrovert: 1 } }
  ]},
  { question: '一周高强度加班后，你恢复能量的方式是？', type: 'energy', options: [
    { letter: 'A', text: '叫上一帮朋友出门吃饭唱KTV，快乐是人给的', scores: { extrovert: 3, introvert: 0 } },
    { letter: 'B', text: '推掉一切社交，在家躺床上看书听歌', scores: { introvert: 3, extrovert: 0 } },
    { letter: 'C', text: '去参加个兴趣班或展览，让新鲜感带走疲惫', scores: { extrovert: 2, introvert: 1 } },
    { letter: 'D', text: '叫一个最贴的朋友去吃饭，两人狠狠吃一顿就够了', scores: { introvert: 2, extrovert: 1 } }
  ]},
  { question: '会议上领导突然点名“你怎么看”，你的反应是？', type: 'thinking', options: [
    { letter: 'A', text: '顺口就说，边说边想，讲着讲着思路就出来了', scores: { extrovert: 3, introvert: 0 } },
    { letter: 'B', text: '心跳冲到嗓子眼，说了三句后心里会复盘一整天', scores: { introvert: 3, extrovert: 0 } },
    { letter: 'C', text: '“我补充一下xx刚才说的”——二手表达更舒服', scores: { extrovert: 2, introvert: 1 } },
    { letter: 'D', text: '请求“给我一分钟整理一下”，在心里起草完才开口', scores: { introvert: 2, extrovert: 1 } }
  ]},
  { question: '手机响了，屏幕闪出领导约你加入一场30人的大会议，你心里的声音是？', type: 'work', options: [
    { letter: 'A', text: '“又可以表演了！”——隆重上场、抢麦、点名三连', scores: { extrovert: 3, introvert: 0 } },
    { letter: 'B', text: '“别跟我谈，先让我闭眼调个息”', scores: { introvert: 3, extrovert: 0 } },
    { letter: 'C', text: '只要是熟人参与的项目，就愿意开口说话', scores: { extrovert: 2, introvert: 1 } },
    { letter: 'D', text: '先看看参会名单，准备好一势才肯开麦', scores: { introvert: 2, extrovert: 1 } }
  ]}
];
// ===== 恋爱理想型测试结果 =====
const loveIdealTypeResults = {
  romantic: { emoji: '💕', name: '浪漫型', symbol: '情感与诗意', description: '你的理想型是浪漫型伴侣！你渴望充满诗意和情感深度的关系。你希望对方能够理解你的内心世界，和你一起创造美好的回忆。浪漫的约会、深情的告白、用心的礼物都能让你心动。你相信爱情需要仪式感和浪漫元素，喜欢和伴侣一起探索生活的美好。你的理想关系是充满激情和情感共鸣的。', traits: ['情感丰富', '追求浪漫', '注重仪式感', '内心细腻', '渴望深度连接'] },
  stable: { emoji: '🏡', name: '稳定型', symbol: '安全与承诺', description: '你的理想型是稳定型伴侣！你重视关系的安全感和长期承诺。你希望对方可靠、负责任，能够给你稳定的生活。你欣赏踏实稳重的性格，喜欢有计划的生活节奏。你的理想关系是建立在信任和安全感基础上的，你愿意为长久的未来共同努力。稳定和可靠对你来说比一时的激情更重要。', traits: ['重视安全', '追求稳定', '注重承诺', '务实理性', '长期规划'] },
  adventurous: { emoji: '🗺️', name: '冒险型', symbol: '探索与自由', description: '你的理想型是冒险型伴侣！你渴望充满刺激和新鲜感的关系。你希望对方充满活力，喜欢尝试新事物，和你一起探索世界。你不喜欢一成不变的生活，渴望自由和冒险。你的理想关系是充满惊喜和挑战的，你希望和伴侣一起成长，共同经历人生的各种冒险。', traits: ['热爱冒险', '追求自由', '充满活力', '喜欢挑战', '渴望新鲜感'] },
  intellectual: { emoji: '📚', name: '智慧型', symbol: '思想与深度', description: '你的理想型是智慧型伴侣！你重视思想的共鸣和深度的交流。你希望对方聪明、有见识，能够和你进行有深度的对话。你欣赏有才华的人，喜欢和伴侣一起学习成长。你的理想关系是建立在精神层面的连接上，你渴望与伴侣在思想和价值观上达成共鸣。', traits: ['重视智慧', '追求深度', '喜欢交流', '欣赏才华', '精神共鸣'] },
  nurturing: { emoji: '🤗', name: '照顾型', symbol: '关怀与温暖', description: '你的理想型是照顾型伴侣！你渴望被理解和关怀的关系。你希望对方温柔体贴，能够照顾你的情绪和需求。你重视情感上的支持和陪伴，喜欢被呵护的感觉。你的理想关系是充满温暖和关爱的，你希望和伴侣能够互相扶持，共同创造温馨的生活。', traits: ['渴望关怀', '重视情感', '喜欢被照顾', '温柔体贴', '互相扶持'] }
};

// ===== 恋爱理想型测试题目 =====
const loveIdealTypeQuestions = [
  { question: '你理想中的约会场景是？', type: 'date', options: [
    { letter: 'A', text: '浪漫的烛光晚餐和深情告白', scores: { romantic: 3, nurturing: 1, stable: 0 } },
    { letter: 'B', text: '在家一起做饭，你系围裙为TA洗手做羹汤', scores: { nurturing: 3, stable: 1, romantic: 0 } },
    { letter: 'C', text: '去陌生的地方冒险和探索', scores: { adventurous: 3, intellectual: 1, romantic: 0 } },
    { letter: 'D', text: '在书店或咖啡馆深度交流', scores: { intellectual: 3, romantic: 1, stable: 0 } }
  ]},
  { question: '你最看重伴侣的什么品质？', type: 'qualities', options: [
    { letter: 'A', text: '浪漫体贴，懂得制造惊喜', scores: { romantic: 3, nurturing: 1, adventurous: 0 } },
    { letter: 'B', text: '可靠负责，能够给予安全感', scores: { stable: 3, nurturing: 1, intellectual: 0 } },
    { letter: 'C', text: '充满活力，喜欢尝试新事物', scores: { adventurous: 3, romantic: 1, intellectual: 0 } },
    { letter: 'D', text: '聪明有见识，能够深度交流', scores: { intellectual: 3, stable: 1, romantic: 0 } }
  ]},
  { question: '在关系中，你最大的需求是？', type: 'needs', options: [
    { letter: 'A', text: '情感的深度共鸣和浪漫体验', scores: { romantic: 3, nurturing: 1, intellectual: 0 } },
    { letter: 'B', text: '被温柔地呵护、有人时时惦记你', scores: { nurturing: 3, stable: 1, romantic: 0 } },
    { letter: 'C', text: '自由的空间和冒险的机会', scores: { adventurous: 3, intellectual: 1, stable: 0 } },
    { letter: 'D', text: '思想的碰撞和精神的成长', scores: { intellectual: 3, romantic: 1, stable: 0 } }
  ]},
  { question: '你希望和伴侣如何度过周末？', type: 'weekend', options: [
    { letter: 'A', text: '精心安排的浪漫约会', scores: { romantic: 3, nurturing: 1, adventurous: 0 } },
    { letter: 'B', text: '在家互相照顾，TA感冒时你熬姜汤', scores: { nurturing: 3, stable: 1, intellectual: 0 } },
    { letter: 'C', text: '去户外探险或旅行', scores: { adventurous: 3, romantic: 1, intellectual: 0 } },
    { letter: 'D', text: '一起学习新知识或讨论话题', scores: { intellectual: 3, stable: 1, romantic: 0 } }
  ]},
  { question: '什么样的礼物最能打动你？', type: 'gifts', options: [
    { letter: 'A', text: '充满心意的手写情书或诗歌', scores: { romantic: 3, intellectual: 1, nurturing: 0 } },
    { letter: 'B', text: 'TA亲手织的围巾、熬的汤、做的便当', scores: { nurturing: 3, stable: 1, adventurous: 0 } },
    { letter: 'C', text: '冒险旅行的机票或装备', scores: { adventurous: 3, romantic: 1, intellectual: 0 } },
    { letter: 'D', text: '有深度的书籍或课程', scores: { intellectual: 3, stable: 1, romantic: 0 } }
  ]},
  { question: '你理想的沟通方式是？', type: 'communication', options: [
    { letter: 'A', text: '充满诗意的情感表达', scores: { romantic: 3, nurturing: 1, intellectual: 0 } },
    { letter: 'B', text: '务实理性的问题解决', scores: { stable: 3, intellectual: 1, adventurous: 0 } },
    { letter: 'C', text: '充满激情的想法分享', scores: { adventurous: 3, romantic: 1, intellectual: 0 } },
    { letter: 'D', text: '有深度的思想交流', scores: { intellectual: 3, stable: 1, romantic: 0 } }
  ]},
  { question: '面对冲突时，你希望伴侣？', type: 'conflict', options: [
    { letter: 'A', text: '用浪漫的方式化解矛盾', scores: { romantic: 3, nurturing: 1, stable: 0 } },
    { letter: 'B', text: '冷静理性地分析问题', scores: { stable: 3, intellectual: 1, adventurous: 0 } },
    { letter: 'C', text: '用冒险精神寻找新方案', scores: { adventurous: 3, romantic: 1, intellectual: 0 } },
    { letter: 'D', text: '先给我一个拥抱，让我知道"有你在没事"', scores: { nurturing: 3, stable: 1, intellectual: 0 } }
  ]},
  { question: '你期待的关系状态是？', type: 'relationship', options: [
    { letter: 'A', text: '像电影一样充满戏剧性和激情', scores: { romantic: 3, adventurous: 1, intellectual: 0 } },
    { letter: 'B', text: '像港湾一样稳定和安心', scores: { stable: 3, nurturing: 1, romantic: 0 } },
    { letter: 'C', text: '像冒险一样充满未知和惊喜', scores: { adventurous: 3, romantic: 1, stable: 0 } },
    { letter: 'D', text: '像知己一样深度理解和共鸣', scores: { intellectual: 3, nurturing: 1, stable: 0 } }
  ]}
];

// ===== 思维模式测试结果 =====
const thinkingPatternsResults = {
  logical: { emoji: '🔍', name: '逻辑分析型', symbol: '理性与系统', description: '朋友讨论问题你下意识问"你的依据是什么"、买东西前一定做对比表、群里转的可疑文章你顺手就去搜原文核实——这是你的日常。你思维严谨有序，善于看透问题本质和内在联系，团队里你是最可靠的"思路给出人"。给自己的小提醒：理性是利器，但不要让它把感性切到角落里——情感和直觉提供的信号，也是数据的一部分。', traits: ['理性严谨', '系统思维', '注重事实', '逻辑推理', '分析能力强'] },
  intuitive: { emoji: '✨', name: '直觉洞察型', symbol: '灵感与远见', description: '看完一本书你常会突然冒出"这跟上周那篇文章不就是同一回事吗"、看一个人的眼神就大概知道他靠不靠谱、想点子时灵感像拼图一样自己拼起来——你脑子里有别人看不见的地图。你思维整体而关联，常能看到突破性的可能性，是创新领域的天生探索者。给自己的小提醒：直觉很准，但偶尔配一点理性的"事后核对"，会让别人也信服你的判断。', traits: ['直觉敏锐', '富有洞察', '创造力强', '整体思维', '远见卓识'] },
  emotional: { emoji: '💝', name: '情感共鸣型', symbol: '同理与连接', description: '听朋友讲一段经历你能代入到红了眼眶、记得每个朋友咖啡要不要加奶、看电影哭得最久的那个总是你——你思考问题的起点是"人会有什么感受"。你情感丰富、同理心强，注重关系与价值，能创造让别人深度共鸣的作品和体验。给自己的小提醒：情感是你的灯塔，但偶尔配点理性的导航，能让你既不冷掉、也不被卷走。', traits: ['情感丰富', '同理心强', '注重关系', '价值驱动', '温暖支持'] },
  practical: { emoji: '⚡', name: '实用行动型', symbol: '效率与结果', description: '别人还在群里讨论方案，你已经默默做了个粗糙版本扔出来；装家具你扫一眼说明书图就开干；遇到问题先做MVP试错——你的口头禅是"做了再说"。你思维直接而实用，能快速找到解决方案并落地，是团队里最可靠的"事情真的会发生"的那个人。给自己的小提醒：偶尔停下来想一想"做这件事的长远意义"，效率才不会变成原地打转。', traits: ['务实高效', '执行力强', '注重结果', '解决问题', '行动导向'] }
};

// ===== 思维模式测试题目 =====
const thinkingPatternsQuestions = [
  { question: '当你遇到一个复杂问题时，你通常会？', type: 'problem_solving', options: [
    { letter: 'A', text: '分析问题的各个部分，找出逻辑关系', scores: { logical: 3, intuitive: 1 } },
    { letter: 'B', text: '凭直觉找到关键点，然后深入思考', scores: { intuitive: 3, emotional: 1 } },
    { letter: 'C', text: '考虑问题对相关人的影响和感受', scores: { emotional: 3, practical: 1 } },
    { letter: 'D', text: '直接尝试可行的解决方案，边做边调整', scores: { practical: 3, logical: 1 } }
  ]},
  { question: '学习新东西时，你最喜欢的方式是？', type: 'learning', options: [
    { letter: 'A', text: '系统学习理论，理解背后的原理', scores: { logical: 3, intuitive: 1 } },
    { letter: 'B', text: '通过联想和比喻，找到知识间的联系', scores: { intuitive: 3, emotional: 1 } },
    { letter: 'C', text: '结合个人经历和情感体验来理解', scores: { emotional: 3, practical: 1 } },
    { letter: 'D', text: '边做边学，在实践中掌握技能', scores: { practical: 3, logical: 1 } }
  ]},
  { question: '做重要决定时，你最依赖什么？', type: 'decision', options: [
    { letter: 'A', text: '数据和事实分析，确保决策的合理性', scores: { logical: 3, intuitive: 1 } },
    { letter: 'B', text: '直觉和第一感觉，相信内心的声音', scores: { intuitive: 3, emotional: 1 } },
    { letter: 'C', text: '价值观和情感倾向，选择感觉对的事', scores: { emotional: 3, practical: 1 } },
    { letter: 'D', text: '实际效果和可行性，选择最实用的方案', scores: { practical: 3, logical: 1 } }
  ]},
  { question: '与人交流时，你的特点是？', type: 'communication', options: [
    { letter: 'A', text: '逻辑清晰，喜欢用数据和事实说话', scores: { logical: 3, intuitive: 1 } },
    { letter: 'B', text: '富有想象力，善于用比喻和故事', scores: { intuitive: 3, emotional: 1 } },
    { letter: 'C', text: '情感丰富，注重对方的感受和反应', scores: { emotional: 3, practical: 1 } },
    { letter: 'D', text: '直接务实，关注问题的解决方案', scores: { practical: 3, logical: 1 } }
  ]},
  { question: '面对大量信息时，你通常会？', type: 'information', options: [
    { letter: 'A', text: '分类整理，建立逻辑框架', scores: { logical: 3, intuitive: 1 } },
    { letter: 'B', text: '寻找模式和联系，看到整体图景', scores: { intuitive: 3, emotional: 1 } },
    { letter: 'C', text: '关注信息中的情感和价值内涵', scores: { emotional: 3, practical: 1 } },
    { letter: 'D', text: '筛选有用信息，快速采取行动', scores: { practical: 3, logical: 1 } }
  ]},
  { question: '你的创造力主要体现在？', type: 'creativity', options: [
    { letter: 'A', text: '通过逻辑推理发现新的解决方案', scores: { logical: 3, intuitive: 1 } },
    { letter: 'B', text: '产生突破性的灵感和洞察', scores: { intuitive: 3, emotional: 1 } },
    { letter: 'C', text: '创造有情感共鸣的作品和体验', scores: { emotional: 3, practical: 1 } },
    { letter: 'D', text: '设计实用有效的创新产品', scores: { practical: 3, logical: 1 } }
  ]}
];

// ===== 决策风格测试结果 =====
const decisionStyleResults = {
  rational: { emoji: '📊', name: '理性分析型', symbol: '逻辑与数据', description: '换工作之前你会拉一张表把两个offer的薪资、通勤、行业前景全列出来逐项打分；买手机要先看十篇评测才下单；连旅行都先用表格排好预算和动线——你做决策最相信"看得见的数据"。你思维系统而全面，能权衡各种风险和可能性，是身边人最爱请教的"靠谱顾问"。给自己的小提醒：再完美的表格也有变量，留 5% 的位置给直觉和当下的感受，决定才会更柔软。', traits: ['理性严谨', '数据驱动', '系统思考', '分析能力强', '追求最优解'] },
  intuitive: { emoji: '⚡', name: '直觉快速型', symbol: '灵感与效率', description: '看房三分钟你就能拍板租不租、菜单刷一眼3秒锁定要点的那道、跟人合作看一眼眼神就知道靠不靠谱——你做决策的速度让旁观者都跟不上。你直觉敏锐、决策快速，洞察力让你能精准把握时机，是需要快速反应场合的天生领导者。给自己的小提醒：直觉准但不是百发百中，对于会影响半年以上的大决定，让"第一感觉"沉两天再拍板，会更稳。', traits: ['直觉敏锐', '决策快速', '洞察力强', '把握时机', '果断有力'] },
  emotional: { emoji: '💝', name: '情感价值型', symbol: '情感与关系', description: '接offer先想"团队氛围合不合"、分手前心里最纠结的是"他还没适应一个人"、选房子比起户型更在意小区有不有"人情味"——你做决策时心里那把秤永远先称"人"。你情感丰富、同理心强，能创造让人深度共鸣的选择，团队里你是温暖的支持者。给自己的小提醒：照顾别人的感受没错，但偶尔把自己的需求摆到秤的另一端，那不叫自私，叫公平。', traits: ['情感丰富', '同理心强', '注重关系', '价值驱动', '温暖支持'] },
  practical: { emoji: '🛠️', name: '实用行动型', symbol: '效率与结果', description: '想换工作？你会先去面两家试试再说；纠结要不要养猫？你先借朋友家一只领养一周；学新技能？你直接做一个最小项目而不是先看完所有教程——你深信"做了才知道行不行"。你思维直接而实用，能快速找到方案落地，是身边最靠谱的"行动派顾问"。给自己的小提醒：试错很高效，但偶尔停下来抬头看一眼方向，能让你少走"做得很快但走错路"的弯路。', traits: ['务实高效', '执行力强', '注重结果', '解决问题', '行动导向'] }
};

// ===== 决策风格测试题目 =====
const decisionStyleQuestions = [
  { question: '购买重要物品时，你的决策过程是？', type: 'shopping', options: [
    { letter: 'A', text: '详细比较各种参数，研究评测报告', scores: { rational: 3, intuitive: 1 } },
    { letter: 'B', text: '凭第一感觉选择，相信眼缘', scores: { intuitive: 3, emotional: 1 } },
    { letter: 'C', text: '考虑物品的情感价值和意义', scores: { emotional: 3, practical: 1 } },
    { letter: 'D', text: '选择性价比最高，最实用的选项', scores: { practical: 3, rational: 1 } }
  ]},
  { question: '面对职业机会时，你如何做决定？', type: 'career', options: [
    { letter: 'A', text: '分析职业发展前景和薪资待遇', scores: { rational: 3, intuitive: 1 } },
    { letter: 'B', text: '凭直觉选择感觉对的方向', scores: { intuitive: 3, emotional: 1 } },
    { letter: 'C', text: '考虑工作氛围和人际关系', scores: { emotional: 3, practical: 1 } },
    { letter: 'D', text: '选择能立即上手，见效快的工作', scores: { practical: 3, rational: 1 } }
  ]},
  { question: '规划未来生活时，你更注重什么？', type: 'life_planning', options: [
    { letter: 'A', text: '制定详细的计划和目标', scores: { rational: 3, intuitive: 1 } },
    { letter: 'B', text: '跟随内心的声音和灵感', scores: { intuitive: 3, emotional: 1 } },
    { letter: 'C', text: '考虑家人的期望和情感需求', scores: { emotional: 3, practical: 1 } },
    { letter: 'D', text: '关注眼前能实现的具体目标', scores: { practical: 3, rational: 1 } }
  ]},
  { question: '面对人际冲突时，你的决策方式是？', type: 'conflict', options: [
    { letter: 'A', text: '分析问题根源，寻找理性解决方案', scores: { rational: 3, intuitive: 1 } },
    { letter: 'B', text: '凭直觉判断谁对谁错，快速处理', scores: { intuitive: 3, emotional: 1 } },
    { letter: 'C', text: '考虑各方感受，寻求和谐解决', scores: { emotional: 3, practical: 1 } },
    { letter: 'D', text: '找到最直接有效的解决方法', scores: { practical: 3, rational: 1 } }
  ]},
  { question: '处理财务决策时，你的特点是？', type: 'finance', options: [
    { letter: 'A', text: '仔细研究数据，分析风险和收益', scores: { rational: 3, intuitive: 1 } },
    { letter: 'B', text: '凭感觉判断投资时机', scores: { intuitive: 3, emotional: 1 } },
    { letter: 'C', text: '考虑投资对家庭和未来的情感意义', scores: { emotional: 3, practical: 1 } },
    { letter: 'D', text: '选择稳健实用，能快速见效的方案', scores: { practical: 3, rational: 1 } }
  ]},
  { question: '安排时间时，你的决策依据是？', type: 'time_management', options: [
    { letter: 'A', text: '按优先级和效率最大化安排', scores: { rational: 3, intuitive: 1 } },
    { letter: 'B', text: '凭感觉决定做什么，灵活调整', scores: { intuitive: 3, emotional: 1 } },
    { letter: 'C', text: '考虑活动对人际关系的影响', scores: { emotional: 3, practical: 1 } },
    { letter: 'D', text: '先做最紧急能完成的事情', scores: { practical: 3, rational: 1 } }
  ]}
];

// ===== 学习风格测试结果 =====
const learningStyleResults = {
  visual: { emoji: '👁️', name: '视觉学习型', symbol: '图像与观察', description: '看一遍视频教程胜过读三遍文档、笔记必须画成思维导图才记得住、记路靠"红色招牌右拐"而不是路名——你的大脑天生会把信息翻译成画面。你对色彩、形状、空间关系极敏感，看演示和可视化内容时学习效率最高。给自己的小提醒：试试把要记的东西手绘在便签上贴起来，或者用不同颜色标记重点，你会发现"看到"比"想到"高效得多。', traits: ['图像思维', '视觉记忆', '观察敏锐', '空间感知', '图表偏好'] },
  auditory: { emoji: '👂', name: '听觉学习型', symbol: '声音与聆听', description: '通勤路上一年能听完几十期播客、跟同事讨论一下午比啃一周资料更顶用、看完电影记得住每句台词却记不住主角脸——你的大脑用耳朵在记笔记。你对声音和节奏极敏感，听讲座、讨论、录音时学习效率最高。给自己的小提醒：把要背的内容自己读一遍录下来反复听、或者找个人讲一遍给他听，知识就装进脑子了。', traits: ['听觉记忆', '语言敏感', '节奏感知', '讨论偏好', '听力专注'] },
  kinesthetic: { emoji: '🤸', name: '动觉学习型', symbol: '动作与实践', description: '装家具说明书随手扔一边自己摆弄就装好了、新游戏不看攻略先按几下手柄、做菜从来不严格按菜谱——你的大脑要"手摸过、身体动过"才真正学会。你喜欢亲身体验和实际操作，做中学的方式效果最好。给自己的小提醒：学新东西先别急着看完整个教程，挽起袖子做出一个最小版本再回头补理论，你会比别人快3倍。', traits: ['动手实践', '身体参与', '体验学习', '行动导向', '动态记忆'] },
  reading: { emoji: '📖', name: '阅读学习型', symbol: '文字与阅读', description: '一本书要看完会贴满便利贴和荧光笔标注、笔记本随身带、想问题想清楚的标志是"能写下来"——你的大脑只有看见文字才安心。你喜欢通过阅读书籍、文章、笔记来学习，安静阅读和做笔记时效率最高。给自己的小提醒：写作不只是输出，更是最高效的学习方式——把刚看的东西用自己的话写一遍，比再读三遍还管用。', traits: ['文字思维', '阅读专注', '笔记偏好', '写作表达', '文字记忆'] }
};

// ===== 学习风格测试题目 =====
const learningStyleQuestions = [
  { question: '学习新知识时，你最喜欢的方式是？', type: 'learning_preference', options: [
    { letter: 'A', text: '观看视频教程和图表演示', scores: { visual: 3, auditory: 1 } },
    { letter: 'B', text: '听讲座或播客讲解', scores: { auditory: 3, kinesthetic: 1 } },
    { letter: 'C', text: '动手实践和亲身体验', scores: { kinesthetic: 3, reading: 1 } },
    { letter: 'D', text: '阅读书籍和文字材料', scores: { reading: 3, visual: 1 } }
  ]},
  { question: '记忆信息时，你最容易记住的是？', type: 'memory', options: [
    { letter: 'A', text: '图像、图表和视觉画面', scores: { visual: 3, auditory: 1 } },
    { letter: 'B', text: '听到的声音和语言表达', scores: { auditory: 3, kinesthetic: 1 } },
    { letter: 'C', text: '动手操作和身体感受', scores: { kinesthetic: 3, reading: 1 } },
    { letter: 'D', text: '阅读的文字和笔记内容', scores: { reading: 3, visual: 1 } }
  ]},
  { question: '复习知识时，你常用的方法是？', type: 'review_method', options: [
    { letter: 'A', text: '制作思维导图和图表', scores: { visual: 3, auditory: 1 } },
    { letter: 'B', text: '听录音或与他人讨论', scores: { auditory: 3, kinesthetic: 1 } },
    { letter: 'C', text: '动手练习和模拟操作', scores: { kinesthetic: 3, reading: 1 } },
    { letter: 'D', text: '反复阅读和整理笔记', scores: { reading: 3, visual: 1 } }
  ]},
  { question: '理解复杂概念时，你觉得最有效的是？', type: 'understanding', options: [
    { letter: 'A', text: '看到可视化的解释和演示', scores: { visual: 3, auditory: 1 } },
    { letter: 'B', text: '听详细的讲解和说明', scores: { auditory: 3, kinesthetic: 1 } },
    { letter: 'C', text: '通过实践操作来理解', scores: { kinesthetic: 3, reading: 1 } },
    { letter: 'D', text: '阅读详细的文字说明', scores: { reading: 3, visual: 1 } }
  ]},
  { question: '准备考试时，你的学习策略是？', type: 'exam_preparation', options: [
    { letter: 'A', text: '制作彩色笔记和图表', scores: { visual: 3, auditory: 1 } },
    { letter: 'B', text: '录音背诵和听讲解', scores: { auditory: 3, kinesthetic: 1 } },
    { letter: 'C', text: '做练习题和模拟考试', scores: { kinesthetic: 3, reading: 1 } },
    { letter: 'D', text: '反复阅读教材和笔记', scores: { reading: 3, visual: 1 } }
  ]},
  { question: '学习新技能时，你倾向于？', type: 'skill_learning', options: [
    { letter: 'A', text: '观看示范视频和图示', scores: { visual: 3, auditory: 1 } },
    { letter: 'B', text: '听教练的指导和讲解', scores: { auditory: 3, kinesthetic: 1 } },
    { letter: 'C', text: '直接动手尝试和实践', scores: { kinesthetic: 3, reading: 1 } },
    { letter: 'D', text: '阅读说明书和教程', scores: { reading: 3, visual: 1 } }
  ]},
  { question: '在课堂上，你最能集中注意力的方式是？', type: 'classroom_attention', options: [
    { letter: 'A', text: '看老师的板书和PPT演示', scores: { visual: 3, auditory: 1 } },
    { letter: 'B', text: '专心听讲和参与讨论', scores: { auditory: 3, kinesthetic: 1 } },
    { letter: 'C', text: '动手做笔记和参与活动', scores: { kinesthetic: 3, reading: 1 } },
    { letter: 'D', text: '阅读教材和参考资料', scores: { reading: 3, visual: 1 } }
  ]}
];

// ===== 压力应对模式测试结果 =====
const stressCopingResults = {
  problemSolving: { emoji: '🔍', name: '问题解决型', symbol: '理性与行动', description: 'deadline逼近你不慌反而打开文档列出待办、项目出问题第一反应是开会拆解原因、连失恋你都会复盘到底是哪一步出了岔——压力对你来说是燃料而不是麻药。你思维系统而全面，能看到问题本质和解决路径，是压力情境中最靠谱的"领头羊"。给自己的小提醒：不是所有事都能"解决"，有些只能"接受"。允许自己偶尔哭一场再分析，不会让你不专业，反而更完整。', traits: ['理性分析', '主动解决', '系统思考', '务实高效', '目标导向'] },
  emotionRegulation: { emoji: '💆', name: '情绪调节型', symbol: '情感与平衡', description: '加班崩溃你会先去做个spa或者泡个热水澡、心情糟透了打两小时游戏让自己重启、深夜写日记把情绪一笔笔倒出来——你最先听见的是自己心里的声音。你情感丰富、自我觉察强，能通过放松、娱乐、情感表达保持心理平衡，是压力情境中温暖的"治愈者"。给自己的小提醒：照顾好情绪是基本盘，但情绪平静下来之后，记得回去把那个真实的问题也面对一下。', traits: ['情感丰富', '自我调节', '同理心强', '平衡能力', '温暖支持'] },
  avoidance: { emoji: '⏸️', name: '缓冲应对型', symbol: '缓冲与灵活', description: '压力大的时候你会先刷一晚上剧、棘手的消息搁置一两天再回、决定难做就让它"再飞一会儿"——你不是逃，你只是知道急不得。你灵活应变，懂得避免冲动决策，是压力情境中冷静的观察者。给自己的小提醒：缓冲是策略，不是终点。给自己设一个时限（比如"周日晚上之前必须回复"），缓冲就不会变成拖延，反而会变成你的优势。', traits: ['灵活应变', '缓冲调节', '观察敏锐', '时机把握', '避免冲动'] },
  supportSeeking: { emoji: '🤝', name: '寻求支持型', symbol: '合作与资源', description: '加班焦虑你会先打个电话给闺蜜倒苦水、项目卡住第一反应是拉个群讨论、想换行业先约前辈喝咖啡问一圈——你深知"一个人扛不下来的事，几个人就能"。你善于合作，社交能力让你能整合多元视角和情感支持，是压力情境中天然的"连接者"。给自己的小提醒：寻求支持是优势，但偶尔也练练独自决定的能力，否则你会失去一种最珍贵的东西：相信自己。', traits: ['善于合作', '资源整合', '社交能力强', '团队意识', '支持网络'] }
};

// ===== 压力应对模式测试题目 =====
const stressCopingQuestions = [
  { question: '面对繁重的工作任务时，你的第一反应是？', type: 'work_stress', options: [
    { letter: 'A', text: '分析任务优先级，制定详细计划', scores: { problemSolving: 3, emotionRegulation: 1 } },
    { letter: 'B', text: '深呼吸放松，调整情绪状态', scores: { emotionRegulation: 3, avoidance: 1 } },
    { letter: 'C', text: '暂时做其他事情，转移注意力', scores: { avoidance: 3, supportSeeking: 1 } },
    { letter: 'D', text: '寻求同事帮助，分工合作', scores: { supportSeeking: 3, problemSolving: 1 } }
  ]},
  { question: '遇到人际矛盾时，你通常如何应对？', type: 'conflict', options: [
    { letter: 'A', text: '冷静分析问题，寻找解决方案', scores: { problemSolving: 3, emotionRegulation: 1 } },
    { letter: 'B', text: '表达自己的感受，寻求理解', scores: { emotionRegulation: 3, avoidance: 1 } },
    { letter: 'C', text: '暂时避开冲突，给自己思考时间', scores: { avoidance: 3, supportSeeking: 1 } },
    { letter: 'D', text: '找朋友倾诉，听取建议', scores: { supportSeeking: 3, problemSolving: 1 } }
  ]},
  { question: '面对重大生活变化时，你的应对方式是？', type: 'life_change', options: [
    { letter: 'A', text: '制定新计划，逐步适应变化', scores: { problemSolving: 3, emotionRegulation: 1 } },
    { letter: 'B', text: '关注内心感受，保持情绪稳定', scores: { emotionRegulation: 3, avoidance: 1 } },
    { letter: 'C', text: '先维持现状，慢慢调整', scores: { avoidance: 3, supportSeeking: 1 } },
    { letter: 'D', text: '寻求家人朋友的支持和建议', scores: { supportSeeking: 3, problemSolving: 1 } }
  ]},
  { question: '时间紧迫，任务堆积时，你会？', type: 'time_pressure', options: [
    { letter: 'A', text: '重新规划时间，提高效率', scores: { problemSolving: 3, emotionRegulation: 1 } },
    { letter: 'B', text: '调整心态，避免过度焦虑', scores: { emotionRegulation: 3, avoidance: 1 } },
    { letter: 'C', text: '先做简单的事，缓解压力', scores: { avoidance: 3, supportSeeking: 1 } },
    { letter: 'D', text: '寻求帮助，分担任务', scores: { supportSeeking: 3, problemSolving: 1 } }
  ]},
  { question: '情绪低落或焦虑时，你如何应对？', type: 'emotional_stress', options: [
    { letter: 'A', text: '分析情绪原因，寻找解决方法', scores: { problemSolving: 3, emotionRegulation: 1 } },
    { letter: 'B', text: '通过运动、音乐等方式调节情绪', scores: { emotionRegulation: 3, avoidance: 1 } },
    { letter: 'C', text: '暂时逃避，做些开心的事', scores: { avoidance: 3, supportSeeking: 1 } },
    { letter: 'D', text: '找信任的人聊天，获得支持', scores: { supportSeeking: 3, problemSolving: 1 } }
  ]},
  { question: '面对困难和挑战时，你的态度是？', type: 'challenge', options: [
    { letter: 'A', text: '分析困难，制定应对策略', scores: { problemSolving: 3, emotionRegulation: 1 } },
    { letter: 'B', text: '保持积极心态，相信自己能克服', scores: { emotionRegulation: 3, avoidance: 1 } },
    { letter: 'C', text: '先放一放，等有灵感再处理', scores: { avoidance: 3, supportSeeking: 1 } },
    { letter: 'D', text: '寻求专家或经验丰富者的指导', scores: { supportSeeking: 3, problemSolving: 1 } }
  ]}
];

// ===== 内心小动物测试结果 =====
const innerAnimalResults = {
  lion: { emoji: '🦁', name: '狮子型', symbol: '领导与勇气', description: '小组讨论没人开口你会不自觉地接过主持棒、团建去哪儿吃饭最后拍板的多半是你、朋友被欺负你二话不说冲在前面——你的内心住着一只天生的狮子。你自信果断、敢担责，团队里你是大家公认的"主心骨"。给自己的小提醒：领导力是把双刃剑，记得偶尔退到第二排，让别人也有发光的机会，你的团队会越来越有自己的力量。', traits: ['自信果断', '领导力强', '勇于担当', '保护欲强', '行动力强'] },
  fox: { emoji: '🦊', name: '狐狸型', symbol: '智慧与灵活', description: '你的内心住着一只聪明的狐狸！你思维敏捷，善于应变，能够巧妙解决各种问题。你的机智和灵活性让你在复杂环境中游刃有余。你善于观察和分析，总能找到最佳解决方案。建议你在发挥智慧的同时，也要培养耐心和坚持。', traits: ['思维敏捷', '善于应变', '机智灵活', '策略性强', '适应力强'] },
  dolphin: { emoji: '🐬', name: '海豚型', symbol: '社交与情感', description: '你的内心住着一只快乐的海豚！你情感丰富，善于沟通，是团队的粘合剂。你的同理心和合作精神让你能够建立深厚的人际关系。你热爱生活，充满正能量，能够感染周围的人。建议你在关注情感的同时，也要培养独立解决问题的能力。', traits: ['情感丰富', '善于沟通', '合作精神', '同理心强', '乐观积极'] },
  owl: { emoji: '🦉', name: '猫头鹰型', symbol: '智慧与洞察', description: '你的内心住着一只智慧的猫头鹰！你观察力强，思考深刻，善于发现事物的本质。你的理性和洞察力让你在复杂问题中保持清醒。你喜欢深度思考，追求真理，是团队中的智者。建议你在保持理性的同时，也要关注情感和人际关系。', traits: ['观察力强', '思考深刻', '理性分析', '洞察力强', '追求真理'] },
  butterfly: { emoji: '🦋', name: '蝴蝶型', symbol: '自由与创造', description: '工作三年你已换过三座城市、喜欢的事说报班就报班从不犹豫、穿搭今天港风明天日杂下个月开始走机能风——你像一只不愿落在同一朵花上的蝴蝶。你热爱自由、富有创意，对美有天生的感知力，能在不同环境里都开出花来。给自己的小提醒：自由是天赋，专注是稀缺。挑一件你最爱的事陪它度过一个完整的季节，你会发现"深"也是一种美。', traits: ['热爱自由', '富有创意', '变化多端', '追求美', '艺术气质'] },
  bear: { emoji: '🐻', name: '熊型', symbol: '稳重与力量', description: '你的内心住着一只稳重的熊！你可靠稳重，力量强大，是团队的中流砥柱。你的耐心和坚持让你能够完成艰巨的任务。你保护欲强，是朋友和家人信赖的依靠。建议你在保持稳重的同时，也要培养灵活性和创新思维。', traits: ['可靠稳重', '力量强大', '耐心持久', '保护性强', '执行力强'] }
};

// ===== 内心小动物测试题目 =====
const innerAnimalQuestions = [
  { question: '面对挑战时，你的第一反应是？', type: 'challenge', options: [
    { letter: 'A', text: '勇敢面对，主动承担责任', scores: { lion: 3, fox: 1 } },
    { letter: 'B', text: '冷静分析，寻找最佳策略', scores: { fox: 3, owl: 1 } },
    { letter: 'C', text: '寻求帮助，团队协作解决', scores: { dolphin: 3, bear: 1 } },
    { letter: 'D', text: '观察思考，制定周密计划', scores: { owl: 3, butterfly: 1 } }
  ]},
  { question: '在社交场合中，你的表现是？', type: 'social', options: [
    { letter: 'A', text: '成为焦点，带领气氛', scores: { lion: 3, dolphin: 1 } },
    { letter: 'B', text: '灵活应对，与不同人交流', scores: { fox: 3, butterfly: 1 } },
    { letter: 'C', text: '换上一身有趣的穿搭从人群里轻轻飘过，顺便交换个聊', scores: { butterfly: 3, dolphin: 1 } },
    { letter: 'D', text: '安静观察，享受独处时光', scores: { owl: 3, butterfly: 1 } }
  ]},
  { question: '你的工作风格更接近？', type: 'work', options: [
    { letter: 'A', text: '果断决策，快速行动', scores: { lion: 3, bear: 1 } },
    { letter: 'B', text: '灵活应变，善于创新', scores: { fox: 3, butterfly: 1 } },
    { letter: 'C', text: '团队合作，注重沟通', scores: { dolphin: 3, lion: 1 } },
    { letter: 'D', text: '靴子一脱坐下就扶妥，这个微小的位置就是你的安全区', scores: { bear: 3, owl: 1 } }
  ]},
  { question: '你的创造力体现在？', type: 'creativity', options: [
    { letter: 'A', text: '大胆尝试，勇于突破', scores: { lion: 3, butterfly: 1 } },
    { letter: 'B', text: '巧妙构思，灵活变化', scores: { fox: 3, dolphin: 1 } },
    { letter: 'C', text: '情感丰富，富有感染力', scores: { dolphin: 3, butterfly: 1 } },
    { letter: 'D', text: '骑车、滑板、摄影、陶艺都想入门，什么奇奇怪怪的兴趣都要试一试', scores: { butterfly: 3, fox: 1 } }
  ]},
  { question: '面对压力时，你的应对方式是？', type: 'stress', options: [
    { letter: 'A', text: '直面挑战，越挫越勇', scores: { lion: 3, bear: 1 } },
    { letter: 'B', text: '寻找方法，灵活应对', scores: { fox: 3, dolphin: 1 } },
    { letter: 'C', text: '寻求支持，与人分担', scores: { dolphin: 3, bear: 1 } },
    { letter: 'D', text: '冷静思考，制定计划', scores: { owl: 3, lion: 1 } }
  ]},
  { question: '你的理想生活状态是？', type: 'lifestyle', options: [
    { letter: 'A', text: '一个可以走来走去都踏实的家，灯一直为你亮着', scores: { bear: 3, dolphin: 1 } },
    { letter: 'B', text: '自由灵活，充满变化', scores: { fox: 3, butterfly: 1 } },
    { letter: 'C', text: '温暖和谐，充满爱', scores: { dolphin: 3, bear: 1 } },
    { letter: 'D', text: '安静思考，追求真理', scores: { owl: 3, butterfly: 1 } }
  ]},
  { question: '关于"扎根"和"漂泊"，你更想成为？', type: 'rooting_style', options: [
    { letter: 'A', text: '稳稳扎根一处，把生活过成可靠的港湾', scores: { bear: 3, owl: 1 } },
    { letter: 'B', text: '今天港风明天日杂，喜欢的事说换就换', scores: { butterfly: 3, fox: 1 } },
    { letter: 'C', text: '有自己的根据地，但常常出去飞一飞', scores: { dolphin: 3, butterfly: 1 } },
    { letter: 'D', text: '一旦决定就坚持到底，从不轻易动摇', scores: { lion: 3, bear: 1 } }
  ]},
  { question: '看到下面四个画面，最能戳中你的是？', type: 'aesthetic_pull', options: [
    { letter: 'A', text: '一只蝴蝶在初春花田里自由飞舞', scores: { butterfly: 3, dolphin: 1 } },
    { letter: 'B', text: '一只大熊静静守在洞口看小熊熟睡', scores: { bear: 3, owl: 1 } },
    { letter: 'C', text: '一只猫头鹰立在月光下的枝头观察四方', scores: { owl: 3, fox: 1 } },
    { letter: 'D', text: '一只狐狸悄无声息地从林间穿过', scores: { fox: 3, lion: 1 } }
  ]}
];

// ===== 工作风格动物测试结果 =====
const workAnimalResults = {
  lion: { emoji: '🦁', name: '狮子型', symbol: '领导与决策', description: '你的工作风格像一只勇敢的狮子！你天生具有领导气质，果断决策，目标明确。在团队中，你是可靠的领导者，能够带领大家克服困难。你的勇气和担当让人信赖，但也要注意倾听他人意见，保持谦逊。建议你在发挥领导力的同时，也要培养团队协作精神。', traits: ['果断决策', '目标导向', '勇于担当', '执行力强', '领导力强'] },
  dolphin: { emoji: '🐬', name: '海豚型', symbol: '合作与沟通', description: '你的工作风格像一只快乐的海豚！你善于沟通，团队协作能力强，是团队的粘合剂。你的同理心和合作精神让你能够建立深厚的工作关系。你热爱团队工作，能够促进合作和化解冲突。建议你在关注合作的同时，也要培养独立解决问题的能力。', traits: ['善于沟通', '团队协作', '情感支持', '化解冲突', '建立信任'] },
  owl: { emoji: '🦉', name: '猫头鹰型', symbol: '分析与规划', description: '你的工作风格像一只智慧的猫头鹰！你观察力强，思考深刻，善于发现问题的本质。你的理性和洞察力让你在复杂工作中保持清醒。你喜欢深度思考，追求完美，是团队中的智者。建议你在保持理性的同时，也要关注行动效率。', traits: ['理性分析', '系统规划', '追求完美', '注重细节', '洞察力强'] },
  fox: { emoji: '🦊', name: '狐狸型', symbol: '灵活与创新', description: '你的工作风格像一只聪明的狐狸！你思维敏捷，善于应变，能够巧妙解决各种问题。你的机智和灵活性让你在变化环境中游刃有余。你善于创新，总能找到新的解决方案。建议你在发挥灵活性的同时，也要培养专注和坚持。', traits: ['灵活应变', '善于创新', '资源整合', '快速适应', '策略性强'] },
  ant: { emoji: '🐜', name: '蚂蚁型', symbol: '执行与坚持', description: '你的工作风格像一只勤劳的蚂蚁！你踏实可靠，执行力强，是团队的中流砥柱。你的耐心和坚持让你能够完成艰巨的任务。你注重细节，工作认真，是同事信赖的伙伴。建议你在保持可靠的同时，也要培养创新思维。', traits: ['踏实可靠', '执行力强', '注重细节', '耐心坚持', '团队合作'] }
};

// ===== 工作风格动物测试题目 =====
const workAnimalQuestions = [
  { question: '面对新项目时，你的第一反应是？', type: 'project_start', options: [
    { letter: 'A', text: '立即制定计划，明确目标', scores: { lion: 3, ant: 1 } },
    { letter: 'B', text: '与团队讨论，分工合作', scores: { dolphin: 3, lion: 1 } },
    { letter: 'C', text: '详细分析需求，制定方案', scores: { owl: 3, ant: 1 } },
    { letter: 'D', text: '灵活尝试不同方法，寻找最佳路径', scores: { fox: 3, owl: 1 } }
  ]},
  { question: '在团队合作中，你的角色是？', type: 'team_role', options: [
    { letter: 'A', text: '带领团队，分配任务', scores: { lion: 3, owl: 1 } },
    { letter: 'B', text: '协调沟通，促进合作', scores: { dolphin: 3, lion: 1 } },
    { letter: 'C', text: '默默把手上活干完，不让整体进度卡在自己这边', scores: { ant: 3, owl: 1 } },
    { letter: 'D', text: '灵活支持，解决问题', scores: { fox: 3, dolphin: 1 } }
  ]},
  { question: '面对工作压力时，你的应对方式是？', type: 'stress_management', options: [
    { letter: 'A', text: '直面挑战，越挫越勇', scores: { lion: 3, fox: 1 } },
    { letter: 'B', text: '寻求支持，团队分担', scores: { dolphin: 3, lion: 1 } },
    { letter: 'C', text: '分析压力源，制定应对策略', scores: { owl: 3, ant: 1 } },
    { letter: 'D', text: '一步一步把任务啃下来，用勤奋抵消所有难题', scores: { ant: 3, dolphin: 1 } }
  ]},
  { question: '你的工作节奏更接近？', type: 'work_rhythm', options: [
    { letter: 'A', text: '快速决策，立即行动', scores: { lion: 3, fox: 1 } },
    { letter: 'B', text: '平稳推进，注重合作', scores: { dolphin: 3, ant: 1 } },
    { letter: 'C', text: '深思熟虑，追求完美', scores: { owl: 3, ant: 1 } },
    { letter: 'D', text: '灵活变化，适应性强', scores: { fox: 3, lion: 1 } }
  ]},
  { question: '处理细节工作时，你的态度是？', type: 'detail_handling', options: [
    { letter: 'A', text: '快速处理，关注大局', scores: { lion: 3, dolphin: 1 } },
    { letter: 'B', text: '与同事协作，共同完成', scores: { dolphin: 3, ant: 1 } },
    { letter: 'C', text: '反复推敲每个细节，追求专业完美', scores: { owl: 3, ant: 1 } },
    { letter: 'D', text: '寻找高效方法，优化流程', scores: { fox: 3, ant: 1 } }
  ]},
  { question: '面对变化时，你的适应能力是？', type: 'adaptability', options: [
    { letter: 'A', text: '主动适应，寻找机会', scores: { lion: 3, fox: 1 } },
    { letter: 'B', text: '与团队一起调整，保持稳定', scores: { dolphin: 3, ant: 1 } },
    { letter: 'C', text: '不论外界怎变，坚守本分不摇摆', scores: { ant: 3, owl: 1 } },
    { letter: 'D', text: '灵活应对，快速适应', scores: { fox: 3, lion: 1 } }
  ]},
  { question: '你的职业发展目标是？', type: 'career_goal', options: [
    { letter: 'A', text: '成为领导者，带领团队', scores: { lion: 3, dolphin: 1 } },
    { letter: 'B', text: '成为团队核心，促进合作', scores: { dolphin: 3, ant: 1 } },
    { letter: 'C', text: '成为专家，深度研究', scores: { owl: 3, ant: 1 } },
    { letter: 'D', text: '成为创新者，开拓新领域', scores: { fox: 3, lion: 1 } }
  ]},
  { question: '面对一个琐碎但繁多的执行任务，你的态度是？', type: 'execution_attitude', options: [
    { letter: 'A', text: '挽起袖子一项项做完，过程枯燥也不会偷懒', scores: { ant: 3, owl: 1 } },
    { letter: 'B', text: '想办法让任务更高效，再开始动手', scores: { fox: 3, ant: 1 } },
    { letter: 'C', text: '先分配给团队，自己抓全局', scores: { lion: 3, dolphin: 1 } },
    { letter: 'D', text: '和大家一起边聊边做，氛围别太沉闷', scores: { dolphin: 3, ant: 1 } }
  ]}
];

// ===== 公司文化匹配测试结果 =====
const companyFitResults = {
  innovative: { emoji: '🚀', name: '创新型公司', symbol: '创新与速度', description: '你最适合在创新型公司工作！这类公司充满活力和变化，鼓励创新思维和快速迭代。在这里，你可以不断挑战自我，参与前沿项目，发挥你的创造力和适应能力。建议你选择科技、互联网或创业公司，这些环境能让你快速成长，实现自我价值。', traits: ['创新思维', '快速适应', '勇于挑战', '追求突破', '用户导向'] },
  stable: { emoji: '🏢', name: '稳定型公司', symbol: '稳定与专业', description: '你最适合在稳定型公司工作！这类公司有完善的制度和明确的职业路径，注重专业性和质量。在这里，你可以稳步发展，建立深厚的专业基础，享受稳定的工作环境。建议你选择大型企业、国企或金融机构，这些环境能提供长期的职业保障和发展空间。', traits: ['注重规范', '追求稳定', '专业性强', '团队合作', '质量导向'] },
  collaborative: { emoji: '🌍', name: '协作型公司', symbol: '协作与开放', description: '你最适合在协作型公司工作！这类公司注重团队合作和开放沟通，有国际化的工作氛围。在这里，你可以与不同背景的同事合作，建立广泛的人脉，享受多元文化的工作体验。建议你选择外企、咨询或服务行业，这些环境能培养你的协作能力和国际视野。', traits: ['善于沟通', '团队协作', '开放心态', '多元文化', '客户导向'] },
  autonomous: { emoji: '🕊️', name: '自主型公司', symbol: '自由与独立', description: '你最适合在自主型公司工作！这类公司给予充分的自由和独立空间，注重结果而非过程。在这里，你可以按自己的方式工作，发挥创意，享受灵活的工作安排。建议你选择自由职业、设计工作室或创意产业，这些环境能让你实现工作与生活的平衡。', traits: ['独立自主', '自律性强', '创意丰富', '结果导向', '灵活适应'] }
};

// ===== 公司文化匹配测试题目 =====
const companyFitQuestions = [
  { question: '你期望的工作环境特点是？', type: 'work_environment', options: [
    { letter: 'A', text: '充满变化和挑战，快速迭代', scores: { innovative: 3, stable: 1 } },
    { letter: 'B', text: '稳定规范，有明确的职业路径', scores: { stable: 3, collaborative: 1 } },
    { letter: 'C', text: '开放协作，注重团队合作', scores: { collaborative: 3, autonomous: 1 } },
    { letter: 'D', text: '自由灵活，可以自主安排工作', scores: { autonomous: 3, innovative: 1 } }
  ]},
  { question: '你喜欢的工作节奏是？', type: 'work_rhythm', options: [
    { letter: 'A', text: '快节奏，充满变化和机会', scores: { innovative: 3, stable: 1 } },
    { letter: 'B', text: '稳定节奏，按计划推进', scores: { stable: 3, collaborative: 1 } },
    { letter: 'C', text: '平衡节奏，注重团队协作', scores: { collaborative: 3, autonomous: 1 } },
    { letter: 'D', text: '自由节奏，按自己方式工作', scores: { autonomous: 3, innovative: 1 } }
  ]},
  { question: '在团队中，你更倾向于？', type: 'team_preference', options: [
    { letter: 'A', text: '跨部门协作，快速解决问题', scores: { innovative: 3, stable: 1 } },
    { letter: 'B', text: '明确分工，各司其职', scores: { stable: 3, collaborative: 1 } },
    { letter: 'C', text: '深度合作，共同完成目标', scores: { collaborative: 3, autonomous: 1 } },
    { letter: 'D', text: '独立工作，偶尔协作', scores: { autonomous: 3, innovative: 1 } }
  ]},
  { question: '你期望的职业发展路径是？', type: 'career_path', options: [
    { letter: 'A', text: '快速成长，不断挑战新领域', scores: { innovative: 3, stable: 1 } },
    { letter: 'B', text: '稳步晋升，建立专业深度', scores: { stable: 3, collaborative: 1 } },
    { letter: 'C', text: '多元发展，积累人脉资源', scores: { collaborative: 3, autonomous: 1 } },
    { letter: 'D', text: '自由发展，按兴趣和能力选择', scores: { autonomous: 3, innovative: 1 } }
  ]},
  { question: '面对工作压力时，你？', type: 'stress_response', options: [
    { letter: 'A', text: '享受挑战，压力越大动力越强', scores: { innovative: 3, stable: 1 } },
    { letter: 'B', text: '按部就班，压力可控', scores: { stable: 3, collaborative: 1 } },
    { letter: 'C', text: '寻求支持，团队分担压力', scores: { collaborative: 3, autonomous: 1 } },
    { letter: 'D', text: '自我调节，按自己节奏应对', scores: { autonomous: 3, innovative: 1 } }
  ]},
  { question: '你更看重工作成果的？', type: 'result_preference', options: [
    { letter: 'A', text: '创新性和影响力', scores: { innovative: 3, stable: 1 } },
    { letter: 'B', text: '质量和稳定性', scores: { stable: 3, collaborative: 1 } },
    { letter: 'C', text: '团队成就和客户满意', scores: { collaborative: 3, autonomous: 1 } },
    { letter: 'D', text: '个人价值和自由发挥', scores: { autonomous: 3, innovative: 1 } }
  ]}
];

// ===== 会议角色识别测试结果 =====
const meetingRoleResults = {
  facilitator: { emoji: '🎯', name: '主持人型', symbol: '引导与组织', description: '你是天生的会议主持人！你善于组织讨论，引导方向，确保会议高效进行。你的领导力和控制力让会议有序推进，能够有效管理时间、协调分歧、推动决策。在团队中，你是可靠的引导者，能够带领大家达成共识。建议你在发挥组织能力的同时，也要培养倾听和团队协作精神。', traits: ['组织力强', '引导能力', '时间管理', '决策推动', '团队协调'] },
  innovator: { emoji: '💡', name: '创意型', symbol: '创新与灵感', description: '你是会议的创意引擎！你思维活跃，善于提出新想法，激发团队灵感。你的创新思维让会议充满活力，能够打破常规思维，提供多元视角，推动团队突破。在团队中，你是灵感的源泉，能够带来新鲜的观点和解决方案。建议你在发挥创意的同时，也要培养落地思维和时机把握能力。', traits: ['创新思维', '灵感丰富', '视角多元', '打破常规', '激发讨论'] },
  analyst: { emoji: '📊', name: '分析型', symbol: '理性与深度', description: '你是会议的分析专家！你理性客观，善于深入分析问题，提供数据支持。你的思考深度确保决策质量，能够系统分析利弊，评估风险，提供客观依据。在团队中，你是理性的声音，能够避免盲目决策。建议你在保持理性的同时，也要培养沟通技巧和表达方式。', traits: ['理性分析', '数据驱动', '系统思考', '风险评估', '客观公正'] },
  coordinator: { emoji: '🤝', name: '协调型', symbol: '合作与和谐', description: '你是团队的粘合剂！你善于促进合作，化解冲突，关注团队氛围。你的协调能力让会议更加和谐，能够鼓励参与，建立共识，维护团队关系。在团队中，你是温暖的连接者，能够促进团队协作和信任。建议你在促进合作的同时，也要培养决断力和冲突管理能力。', traits: ['善于沟通', '团队协作', '化解冲突', '建立共识', '关注氛围'] },
  executor: { emoji: '⚡', name: '执行型', symbol: '行动与结果', description: '你是会议的行动派！你注重结果，善于推动行动，确保任务落实。你的执行力让会议成果得以实现，能够明确任务，制定计划，跟踪进度，确保完成。在团队中，你是可靠的执行者，能够将想法转化为行动。建议你在关注执行的同时，也要培养灵活性和创新思维。', traits: ['行动力强', '结果导向', '注重细节', '任务跟踪', '确保落实'] }
};

// ===== 会议角色识别测试题目 =====
const meetingRoleQuestions = [
  { question: '会议开始后，你通常会？', type: 'meeting_start', options: [
    { letter: 'A', text: '主动介绍议程，引导讨论方向', scores: { facilitator: 3, innovator: 1 } },
    { letter: 'B', text: '提出新想法，激发讨论灵感', scores: { innovator: 3, analyst: 1 } },
    { letter: 'C', text: '分析会议目标，明确讨论重点', scores: { analyst: 3, coordinator: 1 } },
    { letter: 'D', text: '观察团队氛围，促进大家参与', scores: { coordinator: 3, executor: 1 } }
  ]},
  { question: '会议讨论出现分歧时，你？', type: 'conflict_handling', options: [
    { letter: 'A', text: '控制讨论节奏，引导回到主题', scores: { facilitator: 3, executor: 1 } },
    { letter: 'B', text: '提出创新方案，化解矛盾', scores: { innovator: 3, analyst: 1 } },
    { letter: 'C', text: '分析分歧原因，提供客观数据', scores: { analyst: 3, coordinator: 1 } },
    { letter: 'D', text: '直接拍板：先按A方案试，跑不通再调', scores: { executor: 3, facilitator: 1 } }
  ]},
  { question: '讨论复杂问题时，你更擅长？', type: 'problem_solving', options: [
    { letter: 'A', text: '组织讨论流程，确保高效推进', scores: { facilitator: 3, executor: 1 } },
    { letter: 'B', text: '提供全新视角，打破思维定式', scores: { innovator: 3, analyst: 1 } },
    { letter: 'C', text: '促进团队协作，整合不同意见', scores: { coordinator: 3, facilitator: 1 } },
    { letter: 'D', text: '把问题切成几块小任务直接动手做', scores: { executor: 3, analyst: 1 } }
  ]},
  { question: '会议需要做决策时，你？', type: 'decision_making', options: [
    { letter: 'A', text: '总结讨论要点，推动决策形成', scores: { facilitator: 3, coordinator: 1 } },
    { letter: 'B', text: '提出多种选择，激发新思路', scores: { innovator: 3, analyst: 1 } },
    { letter: 'C', text: '分析各种方案，评估风险收益', scores: { analyst: 3, facilitator: 1 } },
    { letter: 'D', text: '关注团队共识，确保决策可行', scores: { coordinator: 3, executor: 1 } }
  ]},
  { question: '会议结束后，你最关注？', type: 'post_meeting', options: [
    { letter: 'A', text: '明确行动计划，分配具体任务', scores: { facilitator: 3, executor: 1 } },
    { letter: 'B', text: '记录新想法，思考后续创新', scores: { innovator: 3, analyst: 1 } },
    { letter: 'C', text: '整理会议纪要，分析决策依据', scores: { analyst: 3, coordinator: 1 } },
    { letter: 'D', text: '跟进团队执行，确保任务落实', scores: { executor: 3, coordinator: 1 } }
  ]},
  { question: '会议进行到一半，大家偏题聊起八卦，你最可能？', type: 'topic_drift', options: [
    { letter: 'A', text: '果断打断："我们先把待办过完，剩五分钟随便聊"', scores: { executor: 3, facilitator: 1 } },
    { letter: 'B', text: '提议把会议拉回议程，重新引导话题', scores: { facilitator: 3, executor: 1 } },
    { letter: 'C', text: '顺势抛出一个新点子，把话题接回工作', scores: { innovator: 3, coordinator: 1 } },
    { letter: 'D', text: '保持沉默，等大家自己回到主题', scores: { analyst: 3, coordinator: 1 } }
  ]}
];

// ===== 情感致命伤识别测试结果 =====
const loveWeaknessResults = {
  dependent: { emoji: '💔', name: '过度依赖型', symbol: '依赖与焦虑', description: '你的情感致命伤是过度依赖！你渴望亲密关系，但容易陷入焦虑和不安。你害怕被抛弃，频繁寻求确认，这会让伴侣感到压力。建议你培养独立性，建立自我价值感，学习健康的依恋方式。记住，真正的爱是相互支持而非完全依赖。', traits: ['缺乏安全感', '焦虑依恋', '害怕被弃', '情绪波动', '寻求确认'] },
  detached: { emoji: '🧊', name: '情感疏离型', symbol: '疏离与隔离', description: '你的情感致命伤是情感疏离！你害怕亲密关系，倾向于保持距离，难以表达真实情感。这会让伴侣感到被拒绝和孤独。建议你学习表达情感，逐步建立信任，允许自己体验亲密。真正的连接需要勇气和开放。', traits: ['害怕亲密', '情感隔离', '难以表达', '保持距离', '独立过度'] },
  controlling: { emoji: '🛡️', name: '控制欲强型', symbol: '控制与安全', description: '你的情感致命伤是控制欲强！你希望通过控制来获得安全感，但这会让伴侣感到压抑和不自由。过度的规则和要求会破坏关系的自然流动。建议你学会放手，建立信任，尊重伴侣的独立性。爱是自由而非控制。', traits: ['控制欲强', '缺乏信任', '完美主义', '干涉生活', '要求服从'] },
  selfSacrificing: { emoji: '🕯️', name: '自我牺牲型', symbol: '牺牲与讨好', description: '你的情感致命伤是自我牺牲！你过度付出，忽视自己的需求，希望通过讨好来维持关系。这会导致关系不平衡和自我消耗。建议你建立边界，学会拒绝，重视自己的感受。健康的爱是相互尊重而非单方面牺牲。', traits: ['过度付出', '忽视自我', '边界模糊', '害怕冲突', '寻求认可'] },
  avoidant: { emoji: '🌪️', name: '情感逃避型', symbol: '逃避与回避', description: '你的情感致命伤是情感逃避！你面对问题就选择逃避，难以处理冲突和情绪。这会让问题积累，关系恶化。建议你学习沟通技巧，直面问题，寻求专业帮助。真正的成长来自于面对而非逃避。', traits: ['逃避问题', '冷处理', '冲突恐惧', '情绪回避', '转移注意力'] }
};

// ===== 情感致命伤识别测试题目 =====
const loveWeaknessQuestions = [
  { question: '当伴侣没有及时回复你时，你的第一反应是？', type: 'response_anxiety', options: [
    { letter: 'A', text: '担心对方是否生气，频繁发消息确认', scores: { dependent: 3, detached: 1 } },
    { letter: 'B', text: '觉得无所谓，继续做自己的事', scores: { detached: 3, controlling: 1 } },
    { letter: 'C', text: '制定规则，要求对方必须按时回复', scores: { controlling: 3, selfSacrificing: 1 } },
    { letter: 'D', text: '反思自己是否做错了什么', scores: { selfSacrificing: 3, avoidant: 1 } }
  ]},
  { question: '面对感情中的分歧，你的处理方式是？', type: 'conflict_handling', options: [
    { letter: 'A', text: '立即寻求和解，害怕关系破裂', scores: { dependent: 3, detached: 1 } },
    { letter: 'B', text: '选择沉默，避免深入讨论', scores: { avoidant: 3, controlling: 1 } },
    { letter: 'C', text: '坚持自己的观点，试图说服对方', scores: { controlling: 3, selfSacrificing: 1 } },
    { letter: 'D', text: '妥协退让，维持表面和谐', scores: { selfSacrificing: 3, dependent: 1 } }
  ]},
  { question: '你对伴侣的社交生活持什么态度？', type: 'social_boundaries', options: [
    { letter: 'A', text: '感到不安，希望参与所有活动', scores: { dependent: 3, detached: 1 } },
    { letter: 'B', text: '完全不在意，各自保持独立', scores: { detached: 3, controlling: 1 } },
    { letter: 'C', text: '希望了解所有细节，确保安全', scores: { controlling: 3, selfSacrificing: 1 } },
    { letter: 'D', text: '能不参与就不参与，被叫去聚会也只是低头玩手机', scores: { avoidant: 3, selfSacrificing: 1 } }
  ]},
  { question: '当感情出现问题，你的应对策略是？', type: 'problem_response', options: [
    { letter: 'A', text: '立即寻求帮助，害怕失去关系', scores: { dependent: 3, detached: 1 } },
    { letter: 'B', text: '选择逃避，不愿面对问题', scores: { avoidant: 3, controlling: 1 } },
    { letter: 'C', text: '分析问题，制定解决方案', scores: { controlling: 3, selfSacrificing: 1 } },
    { letter: 'D', text: '默默承受，希望问题自行解决', scores: { selfSacrificing: 3, dependent: 1 } }
  ]},
  { question: '你对感情中的承诺有什么看法？', type: 'commitment_attitude', options: [
    { letter: 'A', text: '渴望稳定承诺，害怕不确定性', scores: { dependent: 3, detached: 1 } },
    { letter: 'B', text: '对承诺感到压力，喜欢自由', scores: { detached: 3, controlling: 1 } },
    { letter: 'C', text: '希望对方完全承诺，确保关系安全', scores: { controlling: 3, selfSacrificing: 1 } },
    { letter: 'D', text: '愿意承诺，但担心自己不够好', scores: { selfSacrificing: 3, avoidant: 1 } }
  ]},
  { question: '面对伴侣的情绪波动，你的反应是？', type: 'emotional_response', options: [
    { letter: 'A', text: '立即感到焦虑，想办法让对方开心', scores: { dependent: 3, detached: 1 } },
    { letter: 'B', text: '保持距离，等对方情绪稳定', scores: { detached: 3, controlling: 1 } },
    { letter: 'C', text: '分析原因，试图控制局面', scores: { controlling: 3, selfSacrificing: 1 } },
    { letter: 'D', text: '装作没看见，离开现场让自己别被卷进去', scores: { avoidant: 3, selfSacrificing: 1 } }
  ]},
  { question: '你对感情中的独立性有什么态度？', type: 'independence_attitude', options: [
    { letter: 'A', text: '希望完全融合，不喜欢各自独立', scores: { dependent: 3, detached: 1 } },
    { letter: 'B', text: '重视个人空间，保持适度距离', scores: { detached: 3, controlling: 1 } },
    { letter: 'C', text: '希望对方依赖自己，建立控制感', scores: { controlling: 3, selfSacrificing: 1 } },
    { letter: 'D', text: '愿意牺牲独立性，维持关系和谐', scores: { selfSacrificing: 3, avoidant: 1 } }
  ]},
  { question: '吵架后伴侣冷静下来想认真谈谈，你的第一反应是？', type: 'serious_talk', options: [
    { letter: 'A', text: '"我现在不想聊"——能拖就拖，假装没事', scores: { avoidant: 3, detached: 1 } },
    { letter: 'B', text: '直接掉头出门，过几天再说', scores: { detached: 3, avoidant: 1 } },
    { letter: 'C', text: '主动认错，希望快点和好', scores: { dependent: 3, selfSacrificing: 1 } },
    { letter: 'D', text: '提出一套"以后不能再这样"的规则', scores: { controlling: 3, dependent: 1 } }
  ]}
];

// ===== 爱情观颜色匹配测试结果 =====
const loveColorResults = {
  red: { emoji: '❤️', name: '红色爱情观', symbol: '激情与热烈', description: '你的爱情观是热烈的红色！你追求充满激情的爱情，重视浪漫体验和强烈情感表达。你的爱情像火焰一样炽热，充满活力和感染力。你善于表达爱意，渴望深度连接，但要注意保持情感平衡。建议你在保持热情的同时，也要培养耐心和理性思考。真正的爱需要激情也需要智慧。', traits: ['热情奔放', '浪漫主义', '情感丰富', '主动表达', '追求刺激'] },
  blue: { emoji: '💙', name: '蓝色爱情观', symbol: '理性与深度', description: '你的爱情观是深沉的蓝色！你追求理性的爱情，重视精神连接和深度理解。你的爱情像海洋一样深邃，注重思想交流和灵魂共鸣。你善于深度思考，建立信任基础，但要注意表达情感。建议你在保持理性的同时，也要学会表达情感和浪漫。真正的爱需要深度也需要表达。', traits: ['理性思考', '深度交流', '精神追求', '建立信任', '情感稳定'] },
  green: { emoji: '💚', name: '绿色爱情观', symbol: '成长与和谐', description: '你的爱情观是和谐的绿色！你追求成长型的爱情，重视共同进步和关系平衡。你的爱情像森林一样生机勃勃，注重长期发展和相互支持。你善于协调关系，维护和谐，但要注意享受当下。建议你在追求成长的同时，也要珍惜当下的快乐时光。真正的爱需要成长也需要快乐。', traits: ['注重成长', '关系和谐', '相互支持', '长期发展', '平衡协调'] },
  purple: { emoji: '💜', name: '紫色爱情观', symbol: '神秘与理想', description: '你的爱情观是神秘的紫色！你追求理想化的爱情，重视精神共鸣和神秘感。你的爱情像星空一样浪漫，充满想象力和精神追求。你富有创造力，追求完美，但要注意现实基础。建议你在追求理想的同时，也要接纳现实的不完美。真正的爱需要理想也需要现实。', traits: ['理想主义', '精神追求', '浪漫想象', '神秘感强', '富有创意'] },
  gold: { emoji: '💛', name: '金色爱情观', symbol: '温暖与责任', description: '你的爱情观是温暖的金色！你追求稳定的爱情，重视责任感和安全感。你的爱情像阳光一样温暖，注重实际关怀和承诺履行。你可靠负责，温暖体贴，但要注意浪漫表达。建议你在保持稳定的同时，也要培养浪漫和激情。真正的爱需要责任也需要浪漫。', traits: ['温暖体贴', '责任感强', '注重实际', '稳定可靠', '安全导向'] }
};

// ===== 爱情观颜色匹配测试题目 =====
const loveColorQuestions = [
  { question: '你理想中的爱情是什么样的？', type: 'ideal_love', options: [
    { letter: 'A', text: '充满激情和浪漫，心跳加速的感觉', scores: { red: 3, blue: 1 } },
    { letter: 'B', text: '深度理解和精神共鸣，灵魂的契合', scores: { blue: 3, green: 1 } },
    { letter: 'C', text: '共同成长和相互支持，和谐的关系', scores: { green: 3, purple: 1 } },
    { letter: 'D', text: '神秘而理想，超越现实的连接', scores: { purple: 3, gold: 1 } }
  ]},
  { question: '在爱情中，你最看重什么？', type: 'love_values', options: [
    { letter: 'A', text: '热烈的表达和身体接触，充满激情', scores: { red: 3, blue: 1 } },
    { letter: 'B', text: '深度的沟通和思想交流，精神连接', scores: { blue: 3, green: 1 } },
    { letter: 'C', text: '共同的目标和成长进步，关系平衡', scores: { green: 3, purple: 1 } },
    { letter: 'D', text: '浪漫的氛围和理想化的体验，心灵共鸣', scores: { purple: 3, gold: 1 } }
  ]},
  { question: '面对爱情中的冲突，你的处理方式是？', type: 'conflict_resolution', options: [
    { letter: 'A', text: '直接表达情绪，寻求热烈解决', scores: { red: 3, blue: 1 } },
    { letter: 'B', text: '理性分析原因，进行深度沟通', scores: { blue: 3, green: 1 } },
    { letter: 'C', text: '寻求平衡点，注重关系和谐', scores: { green: 3, purple: 1 } },
    { letter: 'D', text: '追求理想解决，避免现实冲突', scores: { purple: 3, gold: 1 } }
  ]},
  { question: '你对爱情承诺的态度是？', type: 'commitment_attitude', options: [
    { letter: 'A', text: '渴望强烈承诺，表达热烈情感', scores: { red: 3, blue: 1 } },
    { letter: 'B', text: '重视精神承诺，建立深度信任', scores: { blue: 3, green: 1 } },
    { letter: 'C', text: '所谓承诺不在说，而在多年后你还在身边', scores: { gold: 3, green: 1 } },
    { letter: 'D', text: '追求理想承诺，期待完美关系', scores: { purple: 3, gold: 1 } }
  ]},
  { question: '你表达爱意的方式是？', type: 'love_expression', options: [
    { letter: 'A', text: '热烈直接，充满激情和浪漫', scores: { red: 3, blue: 1 } },
    { letter: 'B', text: '深度含蓄，注重精神交流', scores: { blue: 3, green: 1 } },
    { letter: 'C', text: '为对方默默准备他要的东西，踏踏实实去关心', scores: { gold: 3, green: 1 } },
    { letter: 'D', text: '浪漫诗意，追求理想表达', scores: { purple: 3, gold: 1 } }
  ]},
  { question: '你对爱情未来的期望是？', type: 'future_expectations', options: [
    { letter: 'A', text: '充满激情和新鲜感，不断挑战', scores: { red: 3, blue: 1 } },
    { letter: 'B', text: '深度理解和精神成长，灵魂伴侣', scores: { blue: 3, green: 1 } },
    { letter: 'C', text: '稳定和谐的共同成长，长期发展', scores: { green: 3, purple: 1 } },
    { letter: 'D', text: '理想完美的精神连接，超越现实', scores: { purple: 3, gold: 1 } }
  ]},
  { question: '你心中"爱情最美的样子"更接近？', type: 'love_essence', options: [
    { letter: 'A', text: '风雨同舟、相依相守的踏实感', scores: { gold: 3, green: 1 } },
    { letter: 'B', text: '一起做家务、买菜、规划生活的烟火气', scores: { gold: 3, red: 1 } },
    { letter: 'C', text: '心灵相通、一个眼神懂一切的默契', scores: { purple: 3, blue: 1 } },
    { letter: 'D', text: '热烈深情、为对方奋不顾身的勇气', scores: { red: 3, gold: 1 } }
  ]}
];

// ===== 生活状态电影匹配测试结果 =====
const lifeMovieResults = {
  adventure: { emoji: '🎬', name: '冒险动作片生活状态', symbol: '冒险与挑战', description: '你的生活状态像一部冒险动作片！你充满活力和勇气，勇于面对挑战，不断突破自我。你的生活充满刺激和成长，善于应对变化和不确定性。建议你在保持冒险精神的同时，也要注意安全规划和稳定性。真正的冒险需要勇气也需要智慧。', traits: ['充满活力', '勇于挑战', '适应力强', '追求成长', '善于变化'] },
  romance: { emoji: '💖', name: '浪漫文艺片生活状态', symbol: '情感与深度', description: '你的生活状态像一部浪漫文艺片！你重视情感体验，追求精神深度，注重内心世界的丰富。你的生活充满情感连接和深度思考，善于反思人生意义。建议你在追求深度的同时，也要关注现实基础。真正的深度需要思考也需要行动。', traits: ['情感丰富', '深度思考', '精神追求', '善于反思', '注重意义'] },
  family: { emoji: '🏡', name: '温馨家庭片生活状态', symbol: '稳定与和谐', description: '你的生活状态像一部温馨家庭片！你追求稳定和谐的生活，重视家庭和人际关系。你的生活充满温暖和日常美好，善于营造和谐氛围。建议你在保持稳定的同时，也要适度接受新挑战。真正的和谐需要稳定也需要活力。', traits: ['稳定可靠', '温暖体贴', '关系和谐', '注重日常', '平衡协调'] },
  mystery: { emoji: '🔍', name: '悬疑惊悚片生活状态', symbol: '探索与解决', description: '你的生活状态像一部悬疑惊悚片！你善于发现问题，喜欢解决难题，追求真相和答案。你的生活充满智力挑战和问题解决，逻辑思维强。建议你在追求答案的同时，也要学会放松和享受过程。真正的智慧需要探索也需要休息。', traits: ['逻辑思维', '善于分析', '解决问题', '追求真相', '智力挑战'] },
  fantasy: { emoji: '🚀', name: '奇幻科幻片生活状态', symbol: '创新与想象', description: '你的生活状态像一部奇幻科幻片！你富有想象力，追求创新和变革，面向未来。你的生活充满创意和未知探索，善于突破常规。建议你在追求创新的同时，也要注重现实基础。真正的创新需要想象也需要落地。', traits: ['富有创意', '创新思维', '未来导向', '突破常规', '想象力强'] }
};

// ===== 生活状态电影匹配测试题目 =====
const lifeMovieQuestions = [
  { question: '你目前的生活节奏是怎样的？', type: 'life_rhythm', options: [
    { letter: 'A', text: '快节奏充满挑战，像冒险动作片', scores: { adventure: 3, romance: 1 } },
    { letter: 'B', text: '注重情感体验，像浪漫文艺片', scores: { romance: 3, family: 1 } },
    { letter: 'C', text: '稳定和谐，像温馨家庭片', scores: { family: 3, mystery: 1 } },
    { letter: 'D', text: '充满悬念和探索，像悬疑惊悚片', scores: { mystery: 3, fantasy: 1 } }
  ]},
  { question: '面对生活变化，你的态度是？', type: 'change_attitude', options: [
    { letter: 'A', text: '心动不如行动，出门试试才知道合不合适', scores: { romance: 3, adventure: 1 } },
    { letter: 'B', text: '在温柔中接受，记录下每个转折带来的感受', scores: { mystery: 3, romance: 1 } },
    { letter: 'C', text: '主动迫不及待迎接，给我邀请函我就上阵', scores: { adventure: 3, family: 1 } },
    { letter: 'D', text: '倒点热茶、照老朋友，慢慢适应生活里的细微设定', scores: { family: 3, romance: 1 } }
  ]},
  { question: '你的日常娱乐偏好是？', type: 'entertainment_preference', options: [
    { letter: 'A', text: '在家人、宠物身边哈哈一笑，生活烟火气是最重要的', scores: { family: 3, romance: 1 } },
    { letter: 'B', text: '冲浪、骑行、露营——身体能动起来才谈得上快乐', scores: { adventure: 3, mystery: 1 } },
    { letter: 'C', text: '磕动漫、奇幻小说、探讨量子与平行宇宙', scores: { fantasy: 3, mystery: 1 } },
    { letter: 'D', text: '一本诩市未解奇案、入迷独立电影，后劲极强', scores: { romance: 3, mystery: 1 } }
  ]},
  { question: '你对未来的规划是？', type: 'future_planning', options: [
    { letter: 'A', text: '探索未知，解决难题，追求真相', scores: { mystery: 3, fantasy: 1 } },
    { letter: 'B', text: '去一些心里只存在于幻想中的地方，发生一些奇遇', scores: { fantasy: 3, adventure: 1 } },
    { letter: 'C', text: '与重要的人建立深厚连接，互相陪伴', scores: { romance: 3, family: 1 } },
    { letter: 'D', text: '充满冒险和未知，期待挑战', scores: { adventure: 3, romance: 1 } }
  ]},
  { question: '面对困难时，你的应对方式是？', type: 'difficulty_response', options: [
    { letter: 'A', text: '直面挑战，勇敢突破', scores: { adventure: 3, romance: 1 } },
    { letter: 'B', text: '分析原因，制定方案，一步一步定位问题其根源', scores: { mystery: 3, fantasy: 1 } },
    { letter: 'C', text: '幻想一个平行宇宙的自己会怎么处理，再仔细考虑', scores: { fantasy: 3, romance: 1 } },
    { letter: 'D', text: '找亲近的人吐露补充能量，避免独自走过难关', scores: { family: 3, romance: 1 } }
  ]},
  { question: '如果你的人生拍成电影，你最希望它的主旋律是？', type: 'ideal_life', options: [
    { letter: 'A', text: '情感丰富，精神充实，深度体验', scores: { romance: 3, family: 1 } },
    { letter: 'B', text: '足以让人热血心跳加速的奇想与奇境', scores: { fantasy: 3, adventure: 1 } },
    { letter: 'C', text: '充满冒险和成长，不断突破', scores: { adventure: 3, mystery: 1 } },
    { letter: 'D', text: '充满探索，解决问题，追求真相', scores: { mystery: 3, fantasy: 1 } }
  ]},
  { question: '如果可以选一个超能力，你最想要？', type: 'superpower', options: [
    { letter: 'A', text: '穿越时空，去任何想去的时代', scores: { fantasy: 3, adventure: 1 } },
    { letter: 'B', text: '心灵感应，看穿别人的真实想法', scores: { mystery: 3, romance: 1 } },
    { letter: 'C', text: '隐身潜行，悄悄完成一个个任务', scores: { adventure: 3, mystery: 1 } },
    { letter: 'D', text: '让身边的人永远幸福平安', scores: { family: 3, romance: 1 } }
  ]}
];

// ===== 分手后情绪恢复能力测试结果 =====
const breakupRecoveryResults = {
  fast: { emoji: '⚡', name: '快速恢复型', timeRange: '1-2周', description: '你的情绪恢复能力很强！你心理韧性高，情绪调节能力强，能够快速从情感挫折中恢复。你理性思维主导，善于分析问题，迅速调整心态。建议你在快速恢复的同时，也要适当反思情感模式。真正的恢复需要速度也需要深度。', traits: ['心理韧性高', '情绪调节强', '理性思维', '快速适应', '善于分析'] },
  medium: { emoji: '⏱️', name: '中等恢复型', timeRange: '1-3个月', description: '你的情绪恢复能力良好！你心理韧性中等，情绪调节良好，能够逐步从情感挫折中恢复。你平衡理性与感性，经历正常的情感波动期。建议你保持平衡，既不要过快压抑情感，也不要过度沉溺。真正的恢复需要平衡也需要耐心。', traits: ['心理韧性中等', '情绪调节良好', '平衡理性感性', '逐步适应', '深度反思'] },
  slow: { emoji: '🕰️', name: '慢速恢复型', timeRange: '3-6个月', description: '你的情感丰富，需要较长时间来恢复！你心理韧性一般，情感投入深，需要时间来消化情感和深度反思。你建立深刻认知，避免重复错误。建议你寻求支持系统，逐步建立新的生活重心。真正的恢复需要时间也需要支持。', traits: ['情感丰富', '深度投入', '需要时间', '深度反思', '建立认知'] },
  long: { emoji: '🔄', name: '长期恢复型', timeRange: '6个月以上', description: '你的情感依赖较强，需要专业支持来恢复！你心理韧性较低，情感投入深，需要专业心理支持和系统帮助。你重建自我认同，建立健康的情感边界。建议你寻求专业帮助，建立健康的情感模式。真正的恢复需要支持也需要重建。', traits: ['情感依赖强', '需要专业支持', '重建自我', '建立边界', '系统帮助'] }
};

// ===== 分手后情绪恢复能力测试题目 =====
const breakupRecoveryQuestions = [
  { question: '分手后的第一个周末，你最可能在做什么？', type: 'first_weekend', options: [
    { letter: 'A', text: '叫上朋友去酒吧或偷偷安排了一趟短途旅行', scores: { fast: 3, medium: 1 } },
    { letter: 'B', text: '照常去健身、去上班，偶尔溃阳就去洗个热水澡', scores: { medium: 3, fast: 1 } },
    { letter: 'C', text: '窝在家里反复重看他发过的朝夕、一颗颐17点才肯起床', scores: { slow: 3, long: 1 } },
    { letter: 'D', text: '躺在床上动不了，东西吃不下、眼泪在眼框里转个不停', scores: { long: 3, slow: 1 } }
  ]},
  { question: '看到他/她发了朋友圈上去玩了，你的反应是？', type: 'social_trigger', options: [
    { letter: 'A', text: '练个心，但不超过10秒，随手刷过去了', scores: { medium: 3, fast: 1 } },
    { letter: 'B', text: '“哈哈他也是脸色代码”——雾里看花地发个吃瓜表情走人', scores: { fast: 3, medium: 1 } },
    { letter: 'C', text: '理智地退出了朝夕，然后在手机备忘里她哭了15分钟', scores: { long: 3, slow: 1 } },
    { letter: 'D', text: '业装不在意，但代码看了20遍，看个身边有没有他是谁', scores: { slow: 3, long: 1 } }
  ]},
  { question: '三个月后，你在超市遇到闺蜜问你“还脱单吗”，你会：', type: 'three_months_later', options: [
    { letter: 'A', text: '“还在，但不能随便脱。”——上个渣男女已经让你学业了', scores: { slow: 3, medium: 1 } },
    { letter: 'B', text: '其实上个周只刚接到一个人的表白，还在考虑中', scores: { fast: 3, medium: 1 } },
    { letter: 'C', text: '你难尴一笑“嘿哈还是一个人”，走出超市后又蒙上了纱', scores: { long: 3, slow: 1 } },
    { letter: 'D', text: '“在谈，但还没出”——面带微笑地聊上几句近况', scores: { medium: 3, fast: 1 } }
  ]},
  { question: '夜里被他/她的手机铃声惊醒后才发现是梦，你会：', type: 'midnight_dream', options: [
    { letter: 'A', text: '不睡了，看着天花板一直到天亮，出门前眼睛还是肿的', scores: { long: 3, slow: 1 } },
    { letter: 'B', text: '起身喝了杯水，哭了一会儿又睡过去了', scores: { slow: 3, long: 1 } },
    { letter: 'C', text: '“哦还是梦”踢了下被子继续睡，第二天照常上班', scores: { medium: 3, fast: 1 } },
    { letter: 'D', text: '压根本不会梦到他，已经是上辈子的事了', scores: { fast: 3, medium: 1 } }
  ]},
  { question: '朋友要给你介绍新对象，你的反应是？', type: 'new_relationship', options: [
    { letter: 'A', text: '“叫他出来吃饭啦！”——一点都不考虑就同意了', scores: { fast: 3, medium: 1 } },
    { letter: 'B', text: '“还是再等等吧。”——明明心动，却不敢走出下一步', scores: { long: 3, slow: 1 } },
    { letter: 'C', text: '“先看照片吧。”——决定谨慎地从微信聊起', scores: { medium: 3, fast: 1 } },
    { letter: 'D', text: '“谢谢你的好意，但我还需要一点时间。”', scores: { slow: 3, long: 1 } }
  ]}
];

// ===== 沟通风格识别测试结果 =====
const communicationStyleResults = {
  direct: { emoji: '🎯', name: '直接型沟通风格', symbol: '目标导向，高效直接', description: '你的沟通风格是直接型！你目标导向强，注重效率，善于快速达成沟通目标。你表达直截了当，倾听关注要点，决策迅速果断。建议你在保持高效的同时，也要注意情感表达和关系维护。真正的沟通需要效率也需要温度。', traits: ['目标导向', '高效直接', '决策迅速', '简洁明了', '注重结果'] },
  analytical: { emoji: '📊', name: '分析型沟通风格', symbol: '逻辑严谨，注重细节', description: '你的沟通风格是分析型！你逻辑思维强，注重细节，善于理性分析和精确表达。你表达条理清晰，倾听关注准确性，决策基于数据。建议你在保持严谨的同时，也要提高沟通效率。真正的沟通需要严谨也需要灵活。', traits: ['逻辑严谨', '注重细节', '理性分析', '条理清晰', '数据驱动'] },
  expressive: { emoji: '🎭', name: '表达型沟通风格', symbol: '情感丰富，善于表达', description: '你的沟通风格是表达型！你情感丰富，善于表达，注重情感连接和关系建立。你表达生动形象，倾听关注感受，决策基于情感。建议你在保持热情的同时，也要注重逻辑条理。真正的沟通需要情感也需要理性。', traits: ['情感丰富', '善于表达', '注重关系', '生动形象', '富有感染力'] },
  amiable: { emoji: '🤝', name: '温和型沟通风格', symbol: '温和体贴，注重和谐', description: '你的沟通风格是温和型！你温和体贴，注重和谐，善于合作和关系维护。你表达委婉含蓄，倾听关注需求，决策寻求共识。建议你在保持和谐的同时，也要学会表达立场。真正的沟通需要和谐也需要坚定。', traits: ['温和体贴', '注重和谐', '善于合作', '委婉含蓄', '寻求共识'] }
};

// ===== 沟通风格识别测试题目 =====
const communicationStyleQuestions = [
  { question: '领导在群里@你“这件事怎么处理？”，你的第一反应是？', type: 'communication_goal', options: [
    { letter: 'A', text: '快速回复“A方案，今天下班前给你”，跳过客套', scores: { direct: 3, amiable: 1 } },
    { letter: 'B', text: '先调出上周的数据、列出3个备选，再亲手打字回复', scores: { analytical: 3, direct: 1 } },
    { letter: 'C', text: '先@你过去“哈哈交给我！”，再详细展开思路', scores: { expressive: 3, amiable: 1 } },
    { letter: 'D', text: '先私信同事“你怎么看”，凑足意见后再统一回复', scores: { amiable: 3, expressive: 1 } }
  ]},
  { question: '会议进行到一半你发现对方数据有错，你会：', type: 'expression_style', options: [
    { letter: 'A', text: '打开Excel核对后再说“这里可能需要再确认一下”', scores: { analytical: 3, direct: 1 } },
    { letter: 'B', text: '举手打断“等等，这个数字不对。”', scores: { direct: 3, analytical: 1 } },
    { letter: 'C', text: '会后私聊对方“你辛苦了，有个小细节咱们对一下”', scores: { amiable: 3, expressive: 1 } },
    { letter: 'D', text: '皆微笑“这个数字跟我看到的不太一样哦～”，语气超柔', scores: { expressive: 3, amiable: 1 } }
  ]},
  { question: '朋友吐槽她老公，你听完后的反应是？', type: 'listening_focus', options: [
    { letter: 'A', text: '“他这什么人啊！”——你比她还生气，拍桌代言', scores: { expressive: 3, amiable: 1 } },
    { letter: 'B', text: '递上纸巾轻轻拍拍肩“我听你讲，不着急”', scores: { amiable: 3, expressive: 1 } },
    { letter: 'C', text: '“你需要我帮你列个几步走吗？”——直奇奥提解决方案', scores: { direct: 3, analytical: 1 } },
    { letter: 'D', text: '追问细节“他原话怎么说的？多久一次了？”', scores: { analytical: 3, direct: 1 } }
  ]},
  { question: '同事报错你的方案怎么不行了，你的反应是？', type: 'conflict_response', options: [
    { letter: 'A', text: '低声在心里吐槽一句，表面说“那咱一起看看怎么改吧”', scores: { amiable: 3, expressive: 1 } },
    { letter: 'B', text: '“什么？你接后告诉我！”——情绪上来，但不藏起来', scores: { expressive: 3, amiable: 1 } },
    { letter: 'C', text: '拉出原始需求文档“这里写的是XX，你实际需要的是YY？”', scores: { analytical: 3, direct: 1 } },
    { letter: 'D', text: '“你说具体哪里不行。”——不脱圈，直接要重点', scores: { direct: 3, analytical: 1 } }
  ]},
  { question: '刚认识的人送了你一份你不太需要的礼物，你会：', type: 'team_role', options: [
    { letter: 'A', text: '“哈谢谢你～但这件其实我不用哦，你别买了。”', scores: { direct: 3, amiable: 1 } },
    { letter: 'B', text: '举起包装拍照发朋友圈“今天怎么这么幸运！”', scores: { expressive: 3, amiable: 1 } },
    { letter: 'C', text: '笑咪咪收下“太谢谢啦”，心里却记得要回征回去', scores: { amiable: 3, expressive: 1 } },
    { letter: 'D', text: '查一下同款价格后决定是否要同等价位回礼', scores: { analytical: 3, direct: 1 } }
  ]},
  { question: '讲者提出一个你不赞同的观点，Q&A环节你会？', type: 'preferred_scenario', options: [
    { letter: 'A', text: '拿出手机快速查资料，准备用数据反驳', scores: { analytical: 3, direct: 1 } },
    { letter: 'B', text: '举手“我个人不太同意”，说完还会调个画面象化举例子', scores: { expressive: 3, amiable: 1 } },
    { letter: 'C', text: '不举手，会后私下找讲者请教一下', scores: { amiable: 3, expressive: 1 } },
    { letter: 'D', text: '直接举手“这里有个问题”，不退让', scores: { direct: 3, analytical: 1 } }
  ]}
];

// ===== 幸福感来源测试结果 =====
const happinessSourceResults = {
  relational: { emoji: '💞', name: '关系型幸福', symbol: '连接与陪伴', description: '和家人吃一顿热乎饭、和老朋友聊到深夜、收到伴侣随口一句"今天辛苦了"——这些瞬间最能让你眼眶发热。你的幸福感来源于深度的情感连接，亲密关系是你最重要的能量补给站。给自己的小提醒：在为他人付出的同时也要照顾自己，把自己装满才能继续温暖别人。', traits: ['重视连接', '情感丰富', '善于共情', '在乎陪伴', '关系优先'] },
  achievement: { emoji: '🏆', name: '成就型幸福', symbol: '成长与突破', description: '完成一个困难项目、看到自己又解锁新技能、年终复盘发现进步显著——这些时刻最能让你心潮澎湃。你的幸福感来源于看见自己的成长和能力被认可，目标感是你前进的引擎。给自己的小提醒：除了"做到了什么"，也别忘了享受过程中的小确幸，幸福不只在终点。', traits: ['目标导向', '追求成长', '自我驱动', '在意成就', '享受突破'] },
  freedom: { emoji: '🌈', name: '自由型幸福', symbol: '探索与可能', description: '一个人说走就走的旅行、突然换个新发型、在新城市里迷路又找到路——这些"未知"和"自主"的瞬间最让你着迷。你的幸福感来源于自由选择和新鲜体验，被束缚是你最难忍受的状态。给自己的小提醒：自由不等于漂泊，找到一些可以扎根的人和事，反而能让你飞得更远。', traits: ['热爱自由', '渴望探索', '排斥束缚', '追求新鲜', '自主性强'] },
  serenity: { emoji: '🍃', name: '宁静型幸福', symbol: '平和与当下', description: '清晨阳光洒在被子上的安静、独自喝咖啡看书的午后、雨天窝在家里听音乐——这些平和的小时光最能让你舒心。你的幸福感来源于内心的安定与当下的丰盈，简单生活就是你的奢侈品。给自己的小提醒：偶尔走出舒适圈也很重要，小小的挑战会让你的"宁静"更有质感。', traits: ['内心安定', '享受独处', '关注当下', '简单生活', '情绪稳定'] }
};

// ===== 幸福感来源测试题目 =====
const happinessSourceQuestions = [
  { question: '回想最近一次让你由心微笑的瞬间，更接近？', type: 'happy_moment', options: [
    { letter: 'A', text: '和重要的人共度的温暖时光', scores: { relational: 3, serenity: 1 } },
    { letter: 'B', text: '完成某件事后的成就感', scores: { achievement: 3, freedom: 1 } },
    { letter: 'C', text: '尝试新事物带来的新鲜感', scores: { freedom: 3, achievement: 1 } },
    { letter: 'D', text: '安静独处时内心的平和', scores: { serenity: 3, relational: 1 } }
  ]},
  { question: '理想的周末，你最想怎么度过？', type: 'ideal_weekend', options: [
    { letter: 'A', text: '约朋友家人聚会聊天', scores: { relational: 3, freedom: 1 } },
    { letter: 'B', text: '学新技能或推进副业项目', scores: { achievement: 3, freedom: 1 } },
    { letter: 'C', text: '出去旅行或探索新地方', scores: { freedom: 3, achievement: 1 } },
    { letter: 'D', text: '在家看书、听歌、放空', scores: { serenity: 3, relational: 1 } }
  ]},
  { question: '你最害怕失去的是？', type: 'biggest_fear', options: [
    { letter: 'A', text: '身边深爱的人和亲密关系', scores: { relational: 3, serenity: 1 } },
    { letter: 'B', text: '成长的能力和成就感', scores: { achievement: 3, freedom: 1 } },
    { letter: 'C', text: '选择的自由和可能性', scores: { freedom: 3, achievement: 1 } },
    { letter: 'D', text: '内心的安定和平静', scores: { serenity: 3, relational: 1 } }
  ]},
  { question: '听到下面哪句话最能打动你？', type: 'touching_words', options: [
    { letter: 'A', text: '"有你真好，我们彼此陪伴"', scores: { relational: 3, serenity: 1 } },
    { letter: 'B', text: '"你比想象中更优秀"', scores: { achievement: 3, freedom: 1 } },
    { letter: 'C', text: '"去做你想做的，我支持你"', scores: { freedom: 3, achievement: 1 } },
    { letter: 'D', text: '"慢慢来，一切都会好的"', scores: { serenity: 3, relational: 1 } }
  ]},
  { question: '工作中最能让你有满足感的是？', type: 'work_satisfaction', options: [
    { letter: 'A', text: '团队协作中建立的情谊', scores: { relational: 3, serenity: 1 } },
    { letter: 'B', text: '攻克难题、达成目标', scores: { achievement: 3, freedom: 1 } },
    { letter: 'C', text: '工作内容多样、有自主权', scores: { freedom: 3, achievement: 1 } },
    { letter: 'D', text: '节奏稳定、心情平静', scores: { serenity: 3, relational: 1 } }
  ]},
  { question: '你最常发的朋友圈类型是？', type: 'social_post', options: [
    { letter: 'A', text: '和朋友家人的合影日常', scores: { relational: 3, serenity: 1 } },
    { letter: 'B', text: '工作成果或学习打卡', scores: { achievement: 3, freedom: 1 } },
    { letter: 'C', text: '旅行风景或新鲜尝试', scores: { freedom: 3, achievement: 1 } },
    { letter: 'D', text: '风景空镜或岁月静好的瞬间', scores: { serenity: 3, relational: 1 } }
  ]}
];

// ===== 内在小孩测试结果 =====
const innerChildResults = {
  explorer: { emoji: '🧭', name: '探索小孩', symbol: '好奇与勇敢', description: '你心里住着一个永远好奇的小探险家——看到没去过的小巷会想拐进去、刷到陌生城市会立刻搜机票、新出的奇怪零食一定要试一口。你的内在小孩天生胆大，对世界充满兴趣，从不害怕未知。给自己的小提醒：在勇敢探索的同时，也别忘了偶尔停下来欣赏沿途的风景，幸福不只藏在远方。', traits: ['好奇心强', '勇敢冒险', '热爱新事物', '行动力强', '不怕未知'] },
  creative: { emoji: '🎨', name: '创造小孩', symbol: '想象与表达', description: '你心里住着一个停不下来的小画家——脑子里永远有奇奇怪怪的点子、走路都能想出三个故事、看到云会脑补出一整部动画。你的内在小孩天生有艺术感，世界在你眼里是色彩斑斓的素材库。给自己的小提醒：把灵感落地成作品，再美的想法也需要被看见，你的创造力值得被世界欣赏。', traits: ['想象力强', '艺术感天生', '善于表达', '思维跳跃', '创造欲旺盛'] },
  caregiver: { emoji: '🤗', name: '守护小孩', symbol: '温柔与共情', description: '你心里住着一个心软到不行的小天使——朋友难过时第一个发现、看到流浪猫会忍不住停下来、连影视剧里的配角受委屈都会心疼半天。你的内在小孩天生温柔，把"照顾别人"当作本能。给自己的小提醒：你这么会爱别人，也请记得好好爱自己，自己的杯子先满了，才能继续给别人倒水。', traits: ['温柔共情', '善于照顾', '心思细腻', '愿意付出', '情感丰沛'] },
  wounded: { emoji: '🌙', name: '受伤小孩', symbol: '敏感与柔软', description: '你心里住着一个有点小心翼翼的孩子——别人随口一句话能琢磨半天、害怕让别人失望、内心戏比表面看起来丰富十倍。你的内在小孩格外敏感，但正是这份敏感让你拥有难得的洞察力和深度。给自己的小提醒：你不是太脆弱，只是感受得比别人多。试着把这份敏感当作礼物，也允许自己慢慢被好好对待。', traits: ['敏感细腻', '内心丰富', '情感深刻', '需要理解', '洞察力强'] },
  joyful: { emoji: '🎈', name: '快乐小孩', symbol: '天真与活在当下', description: '你心里住着一个天生爱笑的小可爱——小事都能开心半天、走路都带点蹦跳、再糟糕的一天也能被一杯奶茶治愈。你的内在小孩天生乐观，懂得在平凡里找彩蛋，是大家眼里的"小太阳"。给自己的小提醒：你的快乐很珍贵，但也允许自己偶尔不开心，所有真实的情绪都值得被看见。', traits: ['天真乐观', '活在当下', '感染力强', '简单纯粹', '热爱生活'] }
};

// ===== 内在小孩测试题目 =====
const innerChildQuestions = [
  { question: '小时候的你，最常被夸的是？', type: 'childhood_praise', options: [
    { letter: 'A', text: '胆子大、什么都敢试', scores: { explorer: 3, joyful: 1 } },
    { letter: 'B', text: '想象力丰富、爱画画讲故事', scores: { creative: 3, explorer: 1 } },
    { letter: 'C', text: '懂事乖巧、会照顾人', scores: { caregiver: 3, wounded: 1 } },
    { letter: 'D', text: '心思细、会察言观色', scores: { wounded: 3, caregiver: 1 } },
    { letter: 'E', text: '开朗爱笑、人见人爱', scores: { joyful: 3, explorer: 1 } }
  ]},
  { question: '看到一片漂亮的云，你的第一反应是？', type: 'sky_reaction', options: [
    { letter: 'A', text: '想知道云那边是什么地方', scores: { explorer: 3, creative: 1 } },
    { letter: 'B', text: '脑补它像一只什么动物', scores: { creative: 3, joyful: 1 } },
    { letter: 'C', text: '拍下来发给在乎的人', scores: { caregiver: 3, joyful: 1 } },
    { letter: 'D', text: '突然有点感伤说不上来', scores: { wounded: 3, creative: 1 } },
    { letter: 'E', text: '哇好漂亮！心情瞬间变好', scores: { joyful: 3, explorer: 1 } }
  ]},
  { question: '在一个陌生的聚会上，你大概率会？', type: 'social_party', options: [
    { letter: 'A', text: '主动找人聊天，认识新朋友', scores: { explorer: 3, joyful: 1 } },
    { letter: 'B', text: '观察大家聊天，脑子里写故事', scores: { creative: 3, wounded: 1 } },
    { letter: 'C', text: '默默关心看起来不自在的人', scores: { caregiver: 3, wounded: 1 } },
    { letter: 'D', text: '安静待在角落，不太自在', scores: { wounded: 3, creative: 1 } },
    { letter: 'E', text: '跟着热闹氛围一起玩', scores: { joyful: 3, caregiver: 1 } }
  ]},
  { question: '难过的时候你最想做什么？', type: 'sad_coping', options: [
    { letter: 'A', text: '出门走走、换个环境', scores: { explorer: 3, joyful: 1 } },
    { letter: 'B', text: '画画、写日记、做点东西', scores: { creative: 3, wounded: 1 } },
    { letter: 'C', text: '找个温暖的人陪着我', scores: { caregiver: 3, wounded: 1 } },
    { letter: 'D', text: '一个人静静、自己消化', scores: { wounded: 3, creative: 1 } },
    { letter: 'E', text: '看个搞笑视频、吃点好吃的', scores: { joyful: 3, explorer: 1 } }
  ]},
  { question: '你最珍藏的童年记忆类型是？', type: 'childhood_memory', options: [
    { letter: 'A', text: '第一次独自远行或冒险', scores: { explorer: 3, joyful: 1 } },
    { letter: 'B', text: '一个人沉浸在画画/玩具世界', scores: { creative: 3, wounded: 1 } },
    { letter: 'C', text: '和家人朋友的温馨日常', scores: { caregiver: 3, joyful: 1 } },
    { letter: 'D', text: '某个特别打动你的电影/书', scores: { wounded: 3, creative: 1 } },
    { letter: 'E', text: '和小伙伴疯玩到天黑', scores: { joyful: 3, explorer: 1 } }
  ]},
  { question: '现在的你，最想对小时候的自己说？', type: 'message_to_child', options: [
    { letter: 'A', text: '"你的勇敢值得拥有整个世界"', scores: { explorer: 3, joyful: 1 } },
    { letter: 'B', text: '"你看到的不一样，是天赋"', scores: { creative: 3, wounded: 1 } },
    { letter: 'C', text: '"先爱自己，再去爱别人"', scores: { caregiver: 3, wounded: 1 } },
    { letter: 'D', text: '"你不是太敏感，只是感受多"', scores: { wounded: 3, caregiver: 1 } },
    { letter: 'E', text: '"开心就好，世界没那么糟"', scores: { joyful: 3, explorer: 1 } }
  ]}
];

// ===== 分类配置 =====
export const categoryConfig = {
  all: { label: '全部测试', icon: 'fas fa-th-large' },
  personality: { label: '性格测试', icon: 'fas fa-user-circle', tagClass: 'tag-personality', bgClass: 'bg-personality' },
  love: { label: '爱情测试', icon: 'fas fa-heart', tagClass: 'tag-love', bgClass: 'bg-love' },
  career: { label: '职业测试', icon: 'fas fa-briefcase', tagClass: 'tag-career', bgClass: 'bg-career' },
  fun: { label: '趣味测试', icon: 'fas fa-gamepad', tagClass: 'tag-fun', bgClass: 'bg-fun' },
  emotion: { label: '情绪测试', icon: 'fas fa-smile', tagClass: 'tag-emotion', bgClass: 'bg-emotion' }
};
