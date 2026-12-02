function option(id, text, nudge) {
  return { id, text, sharedPrompt: nudge ? { id: `shared-${id}`, text: nudge } : null };
}

export const pairPlanningContent = {
  id: 'pair-planning',
  mode: 'pair-plan',
  name: '一起安排一件小事',
  summary: '两个人轮流做几个选择。都同意展示后，一起看一句可用来开聊的问题。',
  scenario: {
    name: '一起拼一小块拼图',
    text: '想象你们手边有一副拼图和一张共用桌，准备先一起拼一小块。可以先商量怎样开始、怎样配合，以及收尾怎么做。',
  },
  consentCopy: '请轮流拿着设备作答，给对方留一点空间。每人可以提出一个想一起谈的办法，也可以先不提议。两人都同意查看后，一起看一句讨论提示。你可以随时退出。',
  offerCopy: '从你刚才选的办法里，挑一个愿意一起讨论的提议，也可以先不提议。交给对方后，这一轮的其他选择会清除。',
  revealCopy: '两位都同意后才会打开共同页。只有两位提出同一办法且都允许显示，提示才会提到它。任何一位结束练习都会清除这次内容。',
  sharedGuide: '你们可以各说一步愿意试的做法。任何一位都可以退出并清除这次提示。',
  neutralPrompt: {
    id: 'pair-plan-neutral',
    text: '看着手边的拼图，各提一个随时能换的小步骤。你们愿意先一起试哪一个？',
  },
  versions: {
    content: 'pair-plan-p03-r06-content-v1',
    selection: 'pair-plan-p03-r06-selection-v1',
    report: 'pair-plan-rc13-r02-report-v2',
  },
  questions: [
    {
      id: 'DPA-01',
      title: '从哪里开始',
      question: '刚把拼图拿到桌上，你愿意先一起做什么？',
      options: [
        option('DPA-01-edges', '先找几块直边的拼图', '要不要各找两块直边的拼图，再一起看看能从哪段边开始？'),
        option('DPA-01-fan', '先摊开一小把拼图', '要不要先腾出巴掌大的一块地方，摊开一小把拼图？桌面哪边合适？'),
        option('DPA-01-pattern', '先挑一小片好认的图案', '你们能一起指认一个好辨别的小图案，先找和它有关的几块吗？'),
        option('DPA-01-defer', '先留到一起讨论'),
      ],
    },
    {
      id: 'DPA-02',
      title: '怎么一起做',
      question: '选定拼哪一小块以后，你愿意怎样配合？',
      options: [
        option('DPA-02-shared', '同时在同一小片区域拼', '要不要先把常用的几块放到两人都够得到的地方，再在同一片区域继续？'),
        option('DPA-02-separate', '各自拼一小片，等会儿拼到一起', '各自选哪一小片比较方便？先指一个两片都能接上的位置。'),
        option('DPA-02-turns', '轮流放一块，另一个人帮着找', '要不要先约好放一块就轮到另一人？一人试放时，另一人可以把找到的备选块放在旁边。'),
        option('DPA-02-defer', '先留到一起讨论'),
      ],
    },
    {
      id: 'DPA-03',
      title: '卡住时怎么办',
      question: '有一块试了几次还接不上，你愿意先做什么？',
      options: [
        option('DPA-03-inspect', '一起仔细看这一个位置', '你们可以先各指一处能看见的线索，再一起挑一个方向试一块吗？'),
        option('DPA-03-switch', '暂时换到另一小片区域', '要不要找一片能认出图案的区域，试着接上两块，再决定是否回来？'),
        option('DPA-03-park', '把这块放旁边，在原处另找一块', '要不要给待核对的拼图留一个小角落，再一起从剩下的块里找一个更明显的连接？'),
        option('DPA-03-defer', '先留到一起讨论'),
      ],
    },
    {
      id: 'DPA-04',
      title: '结束怎样收桌',
      question: '准备离开共用桌时，你愿意从哪种收尾方式聊起？',
      options: [
        option('DPA-04-keep', '如果方便，保留拼成的小片', '有没有地方能暂时放好拼成的小片，同时把共用桌留给下一位？'),
        option('DPA-04-sort', '收起拼图时，先把一类单独放好', '下次开始时想先找到哪类拼图？可以给这一类留个单独的位置。'),
        option('DPA-04-pack', '把全部拼图收回原盒', '要不要一人收盒、一人看一眼桌边和地面，再一起把共用桌留空？'),
        option('DPA-04-defer', '先留到一起讨论'),
      ],
    },
  ],
};
