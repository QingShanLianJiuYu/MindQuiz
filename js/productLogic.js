const shapeNames = { circle: '圆', square: '正方形', triangle: '三角形', diamond: '菱形', arrow: '箭头' };
const directionNames = { up: '上', right: '右', down: '下', left: '左' };

const solidCircle = { shape: 'circle', fill: 'solid' };
const outlineCircle = { shape: 'circle', fill: 'outline' };
const solidSquare = { shape: 'square', fill: 'solid' };
const outlineSquare = { shape: 'square', fill: 'outline' };
const solidTriangle = { shape: 'triangle', fill: 'solid' };
const outlineTriangle = { shape: 'triangle', fill: 'outline' };
const solidDiamond = { shape: 'diamond', fill: 'solid' };
const outlineDiamond = { shape: 'diamond', fill: 'outline' };

function arrow(fill, direction) {
    return { shape: 'arrow', fill, direction };
}

function describeCell(cell) {
    if (cell === null) return '待补格';
    const fill = cell.fill === 'solid' ? '实心' : '空心';
    const direction = cell.direction ? `向${directionNames[cell.direction]}` : '';
    return `${fill}${direction}${shapeNames[cell.shape]}`;
}

function grid(columns, cells) {
    const rows = [];
    for (let start = 0; start < cells.length; start += columns) {
        rows.push(cells.slice(start, start + columns).map(describeCell).join('、'));
    }
    const description = rows.length === 1
        ? `从左到右是${rows[0]}。`
        : `上排从左到右是${rows[0]}。下排从左到右是${rows[1]}。`;
    return { kind: 'grid', columns, cells, description };
}

function choice(text, feedback) {
    return { text, feedback };
}

function picture(cells, feedback) {
    return {
        ...choice(cells.map(describeCell).join('、'), feedback),
        visual: grid(cells.length, cells),
    };
}

const choiceLetters = ['A', 'B', 'C', 'D'];

function item(id, category, question, choices, correct, explanation, visual) {
    return {
        id,
        category,
        question,
        visual,
        options: choices.map((option, index) => ({ id: `${id}-${choiceLetters[index]}`, ...option })),
        correctOptionId: `${id}-${correct}`,
        explanation,
    };
}

export const logicTest = {
    id: 'logic-challenge',
    mode: 'correctness',
    name: '逻辑推理挑战',
    summary: '16 道不限时推理题。完成后可按题查看答案、解法与下一步练习。',
    audience: '愿意尝试短篇推理练习、了解自己这次用了哪些解题方法的人。',
    purpose: '练习读规则、查条件和验证选择，回顾本组题里的具体判断。',
    duration: 10,
    method: '每题四选一，答对计一题。提交后可查看总计和各题类的答对题数。',
    limitations: '完成时间因人而异。结果仅描述这 16 道练习题的作答表现，不用于 IQ、常模排名、诊断或选拔。',
    versions: {
        content: 'logic-challenge-p03-r03-content-v1',
        scoring: 'logic-challenge-p03-r03-scoring-v1',
        report: 'logic-challenge-p03-r03-report-v1',
    },
    categories: [
        { id: 'pattern', name: '图形规律', practice: '先把形状和实心、空心分开记，再用两格检查同一条规则是否同时成立。' },
        { id: 'sequence', name: '数列与序列', practice: '先标位置，再把相邻两项之差单列出来。算完新项后，代回原规则核对一步。' },
        { id: 'spatial', name: '空间与分类', practice: '给四角标上位置，挑一个图形追踪新位置。若图形带方向，再单独核对朝向。' },
        { id: 'condition', name: '条件推理', practice: '每次只用一条条件排除一个候选。遇到“必然成立”，试着找一个允许的反例。' },
    ],
    questions: [
        item('LGC-01', 'pattern',
            '从左到右读完上排，再从左到右读下排。图形的形状按前三格的次序循环，实心与空心交替。问号处应放哪个图形？',
            [
                picture([solidTriangle], '三角形的位置对了。前一格是实心，第六格应为空心。'),
                picture([outlineSquare], '空心符合交替。第五格已经是正方形，第六格轮到三角形。'),
                picture([outlineTriangle], '第六格轮到三角形，接在实心正方形之后应为空心。'),
                picture([outlineCircle], '空心符合交替。圆是每轮第一种形状，第六格仍处在第二轮末尾。'),
            ], 'C',
            '沿两排依次编号。第 1 到第 3 格是圆、正方形、三角形，第 4 到第 6 格重复这三种形状。第 5 格是实心，所以第 6 格是空心三角形。',
            grid(3, [solidCircle, outlineSquare, solidTriangle, outlineCircle, solidSquare, null])),
        item('LGC-02', 'pattern',
            '每排各有圆、正方形、三角形一个。如果每排前两格里恰好有一个实心图形，该排第三格也为实心。前两格里实心图形为零个或两个时，第三格为空心。问号处应放哪个图形？',
            [
                picture([solidTriangle], '下排还缺三角形。前两格里实心为零个，因此第三格应为空心。'),
                picture([outlineTriangle], '下排还缺三角形，而且前两格都为空心，因此应填空心三角形。'),
                picture([outlineCircle], '空心符合填充规则。下排已有圆，缺的是三角形。'),
                picture([solidSquare], '下排已经有正方形，而且前两格都为空心，第三格也应为空心。'),
            ], 'B',
            '上排前两格里有一个实心图形，第三格是实心。下排前两格分别为空心正方形和空心圆，缺少三角形。前两格的实心数是零，故第三格应填空心三角形。',
            grid(3, [solidCircle, outlineTriangle, solidSquare, outlineSquare, outlineCircle, null])),
        item('LGC-03', 'pattern',
            '下排每格取上排前一列的图形，换成相反的实心或空心。下排第一格从上排最右一列取。问号处应放哪个图形？',
            [
                picture([solidDiamond], '取对了上排第二格的图形。还需要把实心改为空心。'),
                picture([outlineSquare], '这相当于取上排同一列。下排第三格应取上排第二格。'),
                picture([solidCircle], '这相当于取上排第一格。下排第三格应取上排第二格。'),
                picture([outlineDiamond], '上排第二格是实心菱形，换成空心后得到它。'),
            ], 'D',
            '按规则，下排第一格来自上排第三格，下排第二格来自上排第一格。下排第三格因此取上排第二格的实心菱形，再换为空心。',
            grid(3, [outlineCircle, solidDiamond, solidSquare, outlineSquare, solidCircle, null])),
        item('LGC-04', 'pattern',
            '只取上排的实心图形，按从右到左的次序读出，再把它们全部改为空心。得到哪一组？',
            [
                picture([outlineSquare, outlineTriangle], '选对了两个形状，也改为了空心。顺序应从右到左，先三角形。'),
                picture([outlineTriangle, outlineSquare], '从右到左遇到的实心图形是三角形、正方形，两者均改为空心。'),
                picture([outlineTriangle, outlineCircle], '中间的圆原本就是空心，筛选时应跳过。'),
                picture([solidTriangle, solidSquare], '读出次序正确。最后一步需要把两格都改为空心。'),
            ], 'B',
            '先从三个图形里留下实心正方形和实心三角形。按从右到左读，顺序是三角形、正方形。把两者都改为空心，得到空心三角形、空心正方形。',
            grid(3, [solidSquare, outlineCircle, solidTriangle])),
        item('LGC-05', 'sequence',
            '奇数位置与偶数位置分别成两列，每列自己的相邻两项之差固定。位置从 1 开始。填入最后一项。3，14，7，19，11，24，15，？',
            [
                choice('20', '这是在第 7 项的 15 上加 5。第 8 项应接在偶数位置的 24 之后。'),
                choice('29', '偶数位置每次加 5，第 8 项为 24 加 5。'),
                choice('28', '从偶数位置的 24 出发对了。加 4 是奇数位置这列的规则。'),
                choice('30', '这相当于 24 加 6。偶数位置前两次的差都是 5。'),
            ], 'B',
            '第 1、3、5、7 项是 3、7、11、15，每次加 4。第 2、4、6 项是 14、19、24，每次加 5。空位是第 8 项，所以是 24 + 5 = 29。'),
        item('LGC-06', 'sequence',
            '后一项减前一项得到一个差。每个差比上一个差增加同一个数。填入最后一项。9，14，22，33，47，？',
            [
                choice('61', '从 47 又加了上一次的差 14。相邻的差还需要增加 3。'),
                choice('62', '从 47 加了 15。这让差只增加了 1，已知各次差都增加 3。'),
                choice('67', '从 47 加了 20。差 14 的下一项是 17，20 要再往后一步。'),
                choice('64', '差按 5、8、11、14、17 增长，47 加 17 得 64。'),
            ], 'D',
            '相邻项相减，得到 5、8、11、14。每个差比前一个差多 3，所以接下来应加 17，得到 47 + 17 = 64。'),
        item('LGC-07', 'sequence',
            '每一步都用当前项乘同一个正整数，再减去同一个正整数。填入最后一项。8，13，23，43，？',
            [
                choice('83', '对 43 先乘 2，再减 3，得到 83。'),
                choice('86', '这是 43 乘 2，还需要减去固定的 3。'),
                choice('80', '乘 2 后共减去了 6。前几步确立的是每次只减 3。'),
                choice('63', '这把最后一个差 20 照搬了一次。按给定的逐项规则，下一个差会继续翻倍。'),
            ], 'A',
            '相邻项的差是 5、10、20。因为每一步减去同一个数，相邻的差按同一个乘数放大，所以乘数是 2。8 × 2 − 13 = 3，减数因此为 3。代回得到 43 × 2 − 3 = 83。'),
        item('LGC-08', 'sequence',
            '编号 1 到 12 依次排成一圈，12 后面是 1。标记起点为 9。移动距离依次为 2 格、3 格、4 格，然后按这个顺序循环。每次朝编号增加的方向移动，不把出发格算作一步。第五次移动后，标记落在哪一格？',
            [
                choice('8', '第 4 次移动后落在 8，还需再向前走 3 格。'),
                choice('12', '从 8 加了 4 格。第 5 次移动对应循环里的 3 格。'),
                choice('11', '五次移动后的落点依次是 11、2、6、8、11。'),
                choice('2', '这是从 11 向前走 3 格后的第 2 次落点，后面还要移动三次。'),
            ], 'C',
            '五次分别走 2、3、4、2、3 格。从 9 出发，依次落在 11、2、6、8、11。第二次经过 12 后回到 1，再走到 2。'),
        item('LGC-09', 'spatial',
            '四个图案的位置绕网格中心一起顺时针转 90 度。想象只移动它们的位置，图样本身方向保持不变。转过以后，上排从左到右是什么？',
            [
                picture([outlineSquare, solidCircle], '原左下格转到新左上，原左上格转到新右上。'),
                picture([solidCircle, outlineSquare], '找到了移到上排的两个图形，但它们的左右顺序颠倒了。'),
                picture([outlineTriangle, solidDiamond], '这是把原来右列按原顺序放上来。顺时针 90 度会把原来左列移到上排。'),
                picture([solidDiamond, outlineSquare], '这是旋转 180 度后上排的次序。题目要求只旋转 90 度。'),
            ], 'A',
            '用原来的位置追踪。原左下顺时针转到左上，原左上转到右上，原右上转到右下，原右下转到左下。新上排是空心正方形、实心圆。',
            grid(2, [solidCircle, outlineTriangle, outlineSquare, solidDiamond])),
        item('LGC-10', 'spatial',
            '把两列之间的竖线当作镜面，让整个图形左右镜像。镜像中右上格、左下格分别是什么？',
            [
                picture([arrow('solid', 'right'), arrow('outline', 'up')], '两个位置交换对了。原来指向右的箭头在镜中应指向左。'),
                picture([arrow('solid', 'left'), arrow('outline', 'down')], '水平箭头的方向正确。竖直镜面不交换上下，向上的箭头仍指向上。'),
                picture([arrow('solid', 'left'), arrow('outline', 'up')], '左右交换位置，指向右的箭头变成指向左，指向上的箭头仍指向上。'),
                picture([arrow('solid', 'down'), arrow('outline', 'left')], '竖直镜面只交换左右方向。水平箭头不会变成竖直箭头。'),
            ], 'C',
            '右上来自原左上的实心向右箭头。左右镜像让它向左。左下来自原右下的空心向上箭头，它的竖直方向保持向上。',
            grid(2, [arrow('solid', 'right'), outlineDiamond, outlineCircle, arrow('outline', 'up')])),
        item('LGC-11', 'spatial',
            '把一组图形的排列从左到右倒过来。哪一组倒序后，每个位置的形状都和原来一样，但至少一个位置的实心或空心发生变化？图样本身不改变。',
            [
                picture([solidTriangle, solidSquare, outlineTriangle], '两端都是三角形，倒序后形状一致，两端的位置会交换实心与空心。'),
                picture([solidCircle, outlineSquare, solidCircle], '两端同形同为实心。倒序后所有位置的填充也都一样。'),
                picture([outlineCircle, solidSquare, solidTriangle], '两端的填充确实会交换，但圆和三角形的位置也变了。'),
                picture([outlineDiamond, solidCircle, outlineSquare], '两端都是空心，填充不会变化，而且两端的形状不同。'),
            ], 'A',
            '三个位置倒序时只交换第一格和第三格。想让各位置形状不变，两端必须同形。想让填充有变化，两端又必须一实一空。只有两端分别为实心和空心三角形的这组同时满足。'),
        item('LGC-12', 'spatial',
            '从上排左格出发，总共走两步。每步只能走到上下左右相邻的格子，不能斜走或回到已到达的格子。第一步必须到空心图形，第二步必须到实心图形。哪条路线符合？',
            [
                choice('下排左格 → 下排中格', '两步都相邻，但第二步到的是空心圆。'),
                choice('上排中格 → 下排中格', '第一步到空心三角形符合规则，但第二步到的是空心圆。'),
                choice('上排右格 → 下排右格', '第一步需要跨过上排中格，右格距离起点两格。'),
                choice('上排中格 → 上排右格', '两步都相邻，依次到空心三角形和实心正方形，没有回到起点。'),
            ], 'D',
            '从上排左格只能先去上排中格或下排左格，两格都是空心。从下排左格只能继续去空心的下排中格。从上排中格可以向右到实心正方形，符合全部条件。',
            grid(3, [solidCircle, outlineTriangle, solidSquare, outlineDiamond, outlineCircle, solidDiamond])),
        item('LGC-13', 'condition',
            '甲、乙、丙、丁四张卡各出现一次，从左到右排成一行。甲不在两端，乙紧挨甲的左边，丙在丁的右边，丁不在第一位。排列是什么？',
            [
                choice('乙、甲、丙、丁', '第 3 位的丙在丁左边，题目要求丙在丁右边。'),
                choice('丁、乙、甲、丙', '乙挨着甲且丙在丁右边，但丁在第一位。'),
                choice('乙、丁、甲、丙', '乙在甲的左边，但中间隔了一张丁。'),
                choice('乙、甲、丁、丙', '乙贴在甲左边，甲在第 2 位，丁在第 3 位且丙在丁右边。'),
            ], 'D',
            '甲只能在第 2 或第 3 位。若甲在第 3 位，乙在第 2 位，剩下第 1 和第 4 位。要让丙在丁右边，就得让丁在第一位，这与条件冲突。因此甲在第 2 位，乙在第 1 位，丁、丙依次排在第 3、4 位。'),
        item('LGC-14', 'condition',
            '甲、乙、丙三个盒子，只有一个里面有卡片。甲盒标签写「卡片在乙盒」。乙盒标签写「卡片不在乙盒」。丙盒标签写「卡片不在甲盒」。三条标签只有一条为真。卡片在哪个盒子？哪条标签为真？',
            [
                choice('卡片在乙盒，甲盒的标签为真', '卡片若在乙盒，甲盒和丙盒的标签都为真，共有两条。'),
                choice('卡片在甲盒，乙盒的标签为真', '卡片在甲盒时，只有「卡片不在乙盒」为真。'),
                choice('卡片在丙盒，丙盒的标签为真', '卡片若在丙盒，乙盒和丙盒的标签都会为真。'),
                choice('卡片在甲盒，甲盒的标签为真', '卡片位置对了。甲盒的标签却写着卡片在乙盒，因此为假。'),
            ], 'B',
            '甲盒与乙盒的标签一个说卡片在乙盒，一个说不在乙盒，必有一个为真。丙盒的标签因此必须为假。它说「卡片不在甲盒」，所以卡片实际在甲盒。此时乙盒的标签为真。'),
        item('LGC-15', 'condition',
            '有圆形、三角形、正方形、菱形贴纸各一张。选圆形就必须选三角形。选正方形就不能选圆形。正方形和菱形恰好选一张。已经确定选圆形，应选哪一组？',
            [
                choice('圆形、三角形、正方形', '一旦选正方形就不能选圆形。这组同时选了两者。'),
                choice('圆形、菱形', '选圆形之后必须同时选三角形，这组少了三角形。'),
                choice('圆形、三角形、菱形', '圆形要求三角形，并排除了正方形，因此第三张必须是菱形。'),
                choice('圆形、三角形', '选对了前两张，但正方形和菱形必须恰好选一张。'),
            ], 'C',
            '确定要圆形后，选圆形就必须选三角形。正方形与圆形不能同时选，所以正方形不能入选。正方形和菱形恰选一张，最后要选菱形。'),
        item('LGC-16', 'condition',
            '从甲、乙、丙、丁四张卡里恰好选两张。甲与乙恰好选一张。若选甲，就不能选丙。若选丁，就必须选乙。根据这些条件，哪句话一定成立？',
            [
                choice('一定选乙', '选甲时无法再选第二张卡，因此甲与乙之间只能选乙。'),
                choice('一定选丙', '乙与丁可以组成符合条件的一对，这一对没有丙。'),
                choice('一定不选丁', '和乙同时选时，丁可以入选，而且总数正好是两张。'),
                choice('一定同时选甲和丙', '题目明确规定选甲时不能选丙，两者不能同时入选。'),
            ], 'A',
            '如果选甲，乙因二选一被排除，丙因选甲规则被排除，丁也因无法同时选乙而被排除。这样选不满两张，所以必须选乙。乙和丙、乙和丁都是合法组合，说明丙和丁各自都可以不选。'),
    ],
};
