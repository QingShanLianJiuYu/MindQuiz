export const dailyResetReflection = Object.freeze({
  id: 'daily-reset-reflection',
  legacyTopic: 'stress-coping',
  name: '小事卡住时，先做哪一步？',
  scenario: '想象手工小组在收拾样纸。你把两张纸折歪了，还剩一小叠。桌旁有人在归拢其他材料。这叠纸也可以留到下次处理。',
  versions: Object.freeze({
    content: 'daily-reset-rc05-content-v1',
    interaction: 'daily-reset-rc05-interaction-v1',
    report: 'daily-reset-rc05-reflection-v1',
  }),
  introduction: '从两种做法中任选一个看看，也可以一起看。这里用的是虚构场景，可以随时离开。',
  choices: Object.freeze([
    Object.freeze({
      id: 'pause-return',
      title: '先暂停，再只折一张',
      start: '把手里的纸先放到一旁。可以坐一会儿、喝口水，按自己的节奏再回来。',
      next: '愿意回来时，挑一张平整的纸，先对齐纸角，再折这一张。',
      stop: '只试这一张。还没准备好，或仍对不齐，就把余纸整理好，留到下次。',
    }),
    Object.freeze({
      id: 'ask-with-consent',
      title: '请愿意的人看一眼折线',
      start: '可以问：「你现在方便帮我看一下这条折线吗？不方便也没关系。」',
      next: '对方愿意时，请一起看看这一张纸的两个角有没有对齐，再试折一次。',
      stop: '对方没空或不愿意时，就到这里。已经看过一张也可以停，把剩下的纸留到下次。',
    }),
  ]),
  source: Object.freeze({kind:'original',status:'isolated-research'}),
});
