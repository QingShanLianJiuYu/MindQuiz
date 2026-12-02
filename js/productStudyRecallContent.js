export const studyRecallPractice = Object.freeze({
  id: 'study-recall-practice',
  legacyTopic: 'learning-style',
  name: '读完一小段，试着讲出来',
  versions: Object.freeze({
    content: 'study-recall-rc05-content-v1',
    interaction: 'study-recall-rc05-interaction-v1',
    scoring: 'study-recall-rc05-check-v1',
    report: 'study-recall-rc05-review-v2',
  }),
  lesson: Object.freeze({
    name: '纸片的影子为什么会变大？',
    setup: '想象光从一个点发出，照向一面白墙。灯和墙不动，纸片平行于墙，只在两者之间前后移动。',
    answer: '纸片靠近灯，墙上的影子变大。纸片靠近墙，墙上的影子变小。',
    reason: '从灯那里看，同一张纸靠得越近，挡住的光线方向越宽。那些方向延伸到墙上，影子也更宽。',
  }),
  prompts: Object.freeze([
    Object.freeze({ id: 'direction', text: '纸片向哪边移动，墙上的影子会变大？' }),
    Object.freeze({ id: 'conditions', text: '哪些东西要保持不动？纸片要和墙保持怎样的方向？' }),
    Object.freeze({ id: 'reason', text: '试用「挡住的光」解释影子的变化。' }),
  ]),
  questions: Object.freeze([
    Object.freeze({
      id: 'shadow-size',
      prompt: '灯和墙保持不动，纸片与墙平行。想让墙上的影子变小，纸片应怎样移动？',
      correctOptionId: 'toward-wall',
      options: Object.freeze([
        Object.freeze({ id: 'toward-lamp', text: '向灯移动', reason: '纸片越靠近点光源，挡住的光线方向越宽，墙上的影子会变大。' }),
        Object.freeze({ id: 'toward-wall', text: '向墙移动', reason: '纸片靠近墙时离灯更远，挡住的光线方向更窄，墙上的影子会变小。' }),
        Object.freeze({ id: 'stay', text: '保持在原位', reason: '灯、墙和纸片的位置都不变，题中没有让影子变小的变化。' }),
      ]),
    }),
    Object.freeze({
      id: 'shadow-conditions',
      prompt: '要观察纸片位置带来的变化，下面哪种做法保持了说明中的其他条件？',
      correctOptionId: 'fixed-and-parallel',
      options: Object.freeze([
        Object.freeze({ id: 'fixed-and-parallel', text: '保持灯和墙不动，纸片始终与墙平行', reason: '只改变纸片与灯的距离，灯、墙和纸片的方向条件保持一致。' }),
        Object.freeze({ id: 'move-lamp', text: '让灯跟着纸片往墙边移，墙不动', reason: '灯的位置也变了，便无法沿用灯和墙固定的比较。' }),
        Object.freeze({ id: 'turn-paper', text: '固定灯和墙，一边移动一边转动纸片', reason: '纸片的方向也变了，便无法只比较它的位置变化。' }),
      ]),
    }),
  ]),
  transfer: '挑一段你正在学习的短说明。遮住它，先说出结论和一个适用条件，再打开原文核对。',
  source: Object.freeze({ kind: 'original', release: 'isolated-research', notes: '本题的情境和中文说明为原创。' }),
});
