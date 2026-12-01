export const decisionChecklist = {
  id: 'decision-checklist',
  mode: 'checklist',
  name: '决策前一问',
  summary: '遇到一个可以改回的小决定，先挑出一件值得核对的事。',
  scenario: {
    title: '借阅桌怎么摆',
    text: '共用借阅桌快开放了。桌上还有一些未借出的活动材料，你想先用其中几件试一种摆法。',
    alternatives: [
      { id: 'by-kind', text: '按物品种类摆，例如书和卡片分开。' },
      { id: 'by-return-window', text: '按归还时段摆，例如这一轮还和下一轮还分开。' },
    ],
  },
  question: '哪一件没弄清的事，最可能改变你这次的选择？',
  options: [
    {
      id: 'DCU-01-time',
      text: '开放前来不来得及摆完',
      why: '两种摆法都可以先小试，但需要留出完整归位所需的时间。',
      check: '挑三件尚未借出的物品试摆一轮，估量按同样速度能否赶在开放前摆完。',
      stop: '只试这一轮。若估不准或已经临近开放，把三件放回原处，继续用原摆法。',
    },
    {
      id: 'DCU-02-materials',
      text: '归还时段有没有标清楚',
      why: '按时段摆，得先知道你试摆的物品分别在哪一轮归还。',
      check: '看一眼用于试摆的物品信息，核对每件是否都有明确的归还时段。',
      stop: '查完这几件就停。有任何一件的时段查不到，就先放原位，等信息明确再试。',
    },
    {
      id: 'DCU-03-others',
      text: '来借东西的人会先去哪里找',
      why: '同一件物品可能有人先按种类找，也有人只知道什么时候能还。',
      check: '请一位愿意帮忙的人，想象要找桌上的同一件物品，说一说会先按种类找，还是按归还时段找。',
      stop: '问一位就停。无人方便回答，或听完仍定不下来时，先沿用原摆法。',
    },
    {
      id: 'DCU-04-restore',
      text: '换个摆法后能不能原样放回',
      why: '先知道试摆怎么复原，之后才好放心换回原摆法。',
      check: '挑一小块只放未借出物品的区域，动手前逐一指认试摆物品原来的位置。',
      stop: '指完这一小块就停。只要有一件物品的原位说不清，就先不移动这一组。',
    },
  ],
  staticAlternative: {
    title: '摆借阅桌前的四问',
    items: [
      '开放前来得及摆完吗？',
      '试摆物品的归还时段标清楚了吗？',
      '来借东西的人会先去哪里找？',
      '试摆后能把东西放回原位吗？',
    ],
    close: '选一个最可能改变决定的问题先核对。如果仍不确定，就先沿用原摆法。',
  },
  versions: {
    content: 'decision-checklist-p03-r07-content-v1',
    interaction: 'decision-checklist-p03-r07-interaction-v1',
    report: 'decision-checklist-p03-r07-report-v1',
  },
};
