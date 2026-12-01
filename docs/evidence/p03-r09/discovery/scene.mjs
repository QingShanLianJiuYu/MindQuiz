export const scene = Object.freeze({
  id: 'return-box',
  version: 'return-box-r09-discovery-2',
  title: '同一声响，两个人',
  scene: '闭馆前，还书箱响了一声。读者站在投口前，值班员在箱后拉抽屉。',
  instruction: '选一个人，用「我」写三句。先写声响，再写一个眼前细节和一个动作。',
  writingPlace: '写在纸上或自己的文档里。',
  perspectives: Object.freeze([
    Object.freeze({
      id: 'reader',
      name: '门外的读者',
      knows: '投口边挂着一截红线。',
      unknown: '箱后的人在做什么。',
      opener: '我在门口听见还书箱响了一声。',
    }),
    Object.freeze({
      id: 'attendant',
      name: '箱后的值班员',
      knows: '抽屉卡在半道，缝里挤着一角纸。',
      unknown: '谁站在投口前。',
      opener: '我刚把手搭在抽屉上，就听见箱子响了一声。',
    }),
  ]),
});
