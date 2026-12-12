# MindQuiz 心测

在故事里做几个选择，看看哪些细节把你带到了这个结局。也可以从一段具体对话、一次休息或一场协作开始。

**[在 Windows 电脑体验](docs/RC15.md)**　[查看工作台](#用工作台改一题)　[开发环境和恢复](docs/HANDOFF.md)　[核对版本与已知问题](docs/evidence/v34/verified/README.md)

<img src="docs/evidence/v34/verified/tour/home.png" width="225" alt="五项体验首页"> <img src="docs/evidence/v34/verified/tour/choice.png" width="225" alt="小店故事第七题"> <img src="docs/evidence/v34/verified/tour/umbrella.png" width="225" alt="补星修伞铺结局"> <img src="docs/evidence/v34/verified/tour/card.png" width="225" alt="主动勾选后的狐狸角色卡">

## 先选一个入口

| 想做什么 | 脚本选项 | 可以这样试 |
| --- | --- | --- |
| 玩一篇完整故事 | `night-shop` | 老街夜市即将打烊。你会为还在末班车上的朋友，留一家什么样的小店？共七题，约三分钟。 |
| 看五项首发候选 | `five` | 进入灵魂动物，读读哪些选择给角色加了分。预览邀请时可以主动添加角色，再下载图片。 |
| 体验更多内容 | `six` 或 `v32` | 在六项里找到退潮邮亭，或在十二项里试试故事、观察和记忆练习。 |
| 回到一件被打断的事 | `resume-task` | 六个选择后，给下一次接手的自己留一个提示。 |
| 编辑加权测试 | `workbench` | 从检查页打开草稿工作台，改题、校验、预览并导出。 |

这里是 `codex/mindquiz-development` 研发分支。以上入口只在自己的电脑上运行。两个单项故事与工作台单独启动，不进入首发目录。内容用于自我探索和内部评审。正式发行、实际设备与用户体验仍待签收。

## 用工作台改一题

在工作台选择「沟通风格」，点击「修订原测试」。将第一题 A 给「先听清彼此需求」的辅分从 1 改为 2，校验并存版。预览时前五题都选 A，最后一题选 B，原先的三项并列会变为倾听方向独占最高。把原快照恢复为新版本，可对照复算。

想看小店的结构，可以在工作台导入[小店原稿](scripts/content-workbench/examples/night-shop.json)，再打开「题目与权重」。退出前分别导出并核对需要保留的版本。[新稿和独立候选的操作步骤](docs/HANDOFF.md)

<img src="docs/evidence/v34/verified/tour/editor.png" width="930" alt="工作台导入小店后，第一题的题干和选项编辑区">
