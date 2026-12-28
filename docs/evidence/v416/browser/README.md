# V4.16 五项测试 · 浏览器对照

独立复核既有的三份运行记录、原始 PNG 和对应制品。每组使用相同的 11 份虚构答卷，数字按题目顺序表示页面上的选项位置。整理时没有重新启动浏览器。详见[逐例摘要和图片校验值](cases.json)、[原录制脚本](record.mjs)与[离线复核器](verify.py)。

| 版本 | 五项清单 SHA-256 前缀 | 用途 |
| --- | --- | --- |
| c0a22d7 · 报告 v3 | 9c393d41 | Chromium 141.0.7390.37 改前 11 例 |
| 报告 v4 实测稿 | afe7ecf5 | Chromium 141.0.7390.37、WebKit 26.0 改后各 11 例 |
| 40796d0 · 报告 v4 | 9faea777 | 后续干净重建，见[制品清单](../profiles.json)，本表的 33 次运行没有使用它 |

三组日志均有完整结束记录，各自记录的 20 个 JS 和 CSS 响应与当次清单吻合，记录的页面与响应异常为零。复核逐个校验三套清单中的 45 个文件，另计清单本身各 46 个。实测稿至 40796d0 仅有 `js/productView.js` 的保存提示从「保存后」改成「保存成功后」。两份改后版本的[九例解释记录](../after.json)除清单摘要外相同。首题实屏仍是旧提示。后续提示的验收见[单独记录](../../v415/ports/retest.jsonl)。

## 对照结果

三组中每例的最高分、并列顺序、接近分标识都相同。改后两内核 11 例的最高分结果卡正文在合并空白后逐例相同。Chromium 改前与改后有 7 例动物正文变化，其余 4 例相同。这里只比较默认展开的最高分卡正文，接近分另核标识和逐项加总。没有比较整页像素或所有隐藏文字。

| 虚构答卷 | 三组实测结果 | 对照与取样 |
| --- | --- | --- |
| 1222223241 | 狼 8，主分 3+3、辅分 2 | [原来约会合点](screens/03-before-1222223241-read-375.png) → [第 8 题，按直觉试五分钟](screens/03-after-1222223241-read-375.png) |
| 2241314113 | 狼 8，主分 3+3、辅分 2 | [同一个会合点](screens/04-before-2241314113-read-375.png) → [第 6 题，桥未修完先报进度](screens/04-after-2241314113-read-375.png) |
| 3421422313 | 狐狸 7，全是辅分，2+2+1+1+1 | [原来另找线索](screens/05-before-3421422313-read-375.png) → [第 6 题辅分，小选择破冷场](screens/05-webkit-3421422313-read-375.png) · [Chromium 展开全部依据](screens/06-after-fox-expanded.png) |
| 1222223141 | 猫头鹰 10，主分 3+3+2、辅分 2 | 只换第一份狼答卷的第 8 题，[核实会改变决定的信息](screens/07-after-1222223141.png) |
| 344134 | 连接与陪伴、安静与舒缓各 8，均为 3+3+1+1 | [两个入口](screens/08-after-344134.png)分别对应联系在意的人、给自己留安静时间 |
| 11111 | 明确议题、提出备选、核实信息、协调需求、落实交接各 1 | [五项并列](screens/09-after-11111.png) · [双倍字号定位至末项](screens/10-webkit-large-tie.png) |
| 111112 | 先讲重点、先说感受与意图、先听清彼此需求各 7 | 沟通方式三项并列，各自有行动 |
| 1114331 | 先留一点自己的时间 3，和熟悉的人待一会儿、轻松接触一点新鲜感各 2 | [社交恢复](screens/11-after-1114331.png)提示还有差 1 分的办法 |
| 1111113311 | 熊 8，6 次辅分 | 第 7 题，敲稳地钉，先交出能独立做完的一步 |
| 1113113424 | 熊 8，1 次主分、4 次辅分 | 第 10 题，为家人留座，今晚一起做一件日常小事 |
| 3231314444 | 狐狸 7，2 次主分、1 次辅分 | 第 2 题，找能照护动物的人，先问应该请教谁 |

两份狼、两份熊和两份狐狸分别是不同答卷里同一角色独得最高分。[改前](../before.json)三对各自重复同样的情境与行动，[改后](../after.json)三对均分开。对照数字、主辅分和可见依据，未发现这几例为迁就结果而改分。全题纸的独立枚举范围另见[组合记录](../all.json)。

## 图片与操作范围

1. [375 宽首页](screens/01-after-home-375.png)是整页长图，首屏高度 812。还检查了 768 和 1280 宽的目录。脚本通过各测试的直接入口进入介绍，未统计选卡行为。
2. [首题](screens/02-after-question.png)和逐题选择使用 390 × 844，数字键选择，回车前进。脚本检查每题选中的位置。375 宽的结果卡按元素直接截图，实际图宽 339。第一份狼答卷另查 768、1280 宽的卡片。
3. 报告逐项展开并核对加分之和。狐狸核对全部五次辅分和预设关联说明，1366 宽展开长图的高度适配内容。320 × 568、根字号 200% 检查指定报告元素的水平溢出。团队用回车定位末项，返回顶部再跳到分享按钮并核焦点。未用读屏软件，未测人们是否理解、愿意分享或继续探索。
4. 14 张图从原始输出按文件复制，SHA-256 在整理时计算。两张 WebKit 图的文件名包含 `webkit`，其余来自 Chromium。改前邀请卡和角色卡另取自 c0a22d7 五项 Chromium 下载回执，与仓库保留的[邀请卡](../../v413/screenshots/心测-邀请卡-灵魂动物.png)和[角色卡](../../v413/screenshots/心测-角色卡-灵魂动物.png)逐字节相同。只留核验值，未计入这 33 次运行。

## 独立复核

仓库根目录运行。Python 3.10 以上即可检查随附摘要、图片、脚本及上级目录的答卷依据。离线校验不会发起浏览器操作或重建缺失记录。

```sh
E="$PWD/docs/evidence/v416/browser"
python3 -B "$E/verify.py"
```

要复查制品与源日志，按顺序给出 `BEFORE`、`AFTER`、`FINAL` 三个五项制品目录的绝对路径，以及三份 JSONL。程序核对制品中的文件长度与摘要、日志中的响应、每次运行结果及正文。每张最高分卡去掉前后空白，将连续空白合并成一个空格，按显示顺序用一个换行连接，以 UTF-8 编码后取 SHA-256。响应映射按键排序，使用无多余空格的 JSON 编码。只核制品时可省略 `--logs`。

```sh
python3 -B "$E/verify.py" --artifacts "$BEFORE" "$AFTER" "$FINAL" \
  --logs "$OUT/before.jsonl" "$OUT/after.jsonl" "$OUT/webkit.jsonl"
```

### 从源码复现

以下是复现步骤，执行时另建临时目录。使用 Node.js 22，项目的 `QA_BROWSER_DIR` 指向备有 Playwright 1.56.1 的目录，准备相同版本的 Chromium 与 WebKit、中文字体及运行环境。临时中间稿仅用于复原当时的提示和制品摘要。工作区与正式源码保持原样。

```sh
set -eu
E="$PWD/docs/evidence/v416/browser"
unset MQ_CANDIDATE_PUBLIC_ORIGIN
OUT=$(mktemp -d)
BEFORE="$OUT/before-five"
AFTER="$OUT/after-five"
FINAL="$OUT/final-five"
mkdir "$OUT/old" "$OUT/new" "$OUT/interim"
git archive c0a22d75f6a6a91d9d861d9c751b4f4fc89f019a | tar -x -C "$OUT/old"
git archive 40796d084b28d5c4f8eadba64da98c94173e4ddd | tar -x -C "$OUT/new"
git archive 40796d084b28d5c4f8eadba64da98c94173e4ddd | tar -x -C "$OUT/interim"
python3 -B - "$OUT/interim/js/productView.js" <<'PY'
from pathlib import Path
import sys
p = Path(sys.argv[1])
s = p.read_bytes()
hint = '保存成功后，用同一浏览器和地址从介绍页继续。'
assert s.count(hint.encode()) == 1
p.write_bytes(s.replace(hint.encode(),hint.replace('成功','').encode()))
PY
build_five() (
  cd "$1"
  npm ci --prefix scripts/candidate-build --no-audit --no-fund
  node scripts/build-candidate.mjs "$2"
  node scripts/build-candidate.mjs --verify "$2"
)
build_five "$OUT/old" "$BEFORE"
build_five "$OUT/interim" "$AFTER"
build_five "$OUT/new" "$FINAL"
python3 -B "$E/verify.py" --artifacts "$BEFORE" "$AFTER" "$FINAL"
cd "$OUT/new"
MQ_INTERNAL_WEBKIT=0 node "$E/record.mjs" "$BEFORE" "$OUT/before-png" > "$OUT/before.jsonl"
MQ_INTERNAL_WEBKIT=0 node "$E/record.mjs" "$AFTER" "$OUT/after-png" > "$OUT/after.jsonl"
MQ_INTERNAL_WEBKIT=1 node "$E/record.mjs" "$AFTER" "$OUT/webkit-png" > "$OUT/webkit.jsonl"
python3 -B "$E/verify.py" --artifacts "$BEFORE" "$AFTER" "$FINAL" \
  --logs "$OUT/before.jsonl" "$OUT/after.jsonl" "$OUT/webkit.jsonl"
```

录制脚本本机操作超时为 90 秒。字体和内核差异会影响换行、长图高度和像素。若复现记录不同，保留本次原始输出，检查版本和差异后另记。不要用新截图覆盖旧证据或将模拟结果当作真实设备签收。
