<!-- 由 qa-output/run-audit.mjs 于 2026-05-13T13:46:31.426Z 自动生成 -->
<!-- 测试数=30, 每测试模拟=1000 次, Node=v24.11.1 -->
# 30 个测试分布模拟报告

> 生成方式：`simulateDistribution(testData, 1000)` 随机答题模拟 1000 次
> 告警阈值：基于"期望占比 = 100/结果数"，过高 = 期望×2.5（40%~60% 之间），过低 = 期望/3

## 总览

| # | ID | 名称 | 结果数 | 期望% | 高阈值 | 低阈值 | 状态 | 告警数 |
|---|---|---|---|---|---|---|---|---|
| 1 | `spirit-animal` | 你的灵魂动物是什么？ | 12 | 8.3 | 40 | 2.8 | ✅ 均衡 | 0 |
| 2 | `color-personality` | 你的性格是什么颜色？ | 5 | 20 | 50 | 6.7 | ✅ 均衡 | 0 |
| 3 | `love-animal` | 你是哪种恋爱动物人格？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 4 | `career-power` | 你的职场超能力是什么？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 5 | `mbti-simple` | MBTI精简人格测试 | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 6 | `emotion-energy` | 你的情绪能量类型 | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 7 | `dessert-personality` | 你是哪种甜品性格？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 8 | `social-role` | 你在朋友圈中的角色 | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 9 | `mental-age` | 你的心理年龄是多少？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 10 | `attachment-type` | 你的依恋类型是什么？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 11 | `past-life` | 你的前世是什么身份？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 12 | `enneagram-simple` | 九型人格简版测试 | 9 | 11.1 | 40 | 3.7 | ✅ 均衡 | 0 |
| 13 | `ghibli-character` | 你是哪种宫崎骏角色？ | 8 | 12.5 | 40 | 4.2 | ✅ 均衡 | 0 |
| 14 | `ei-person` | 你是 E 人还是 I 人？ | 2 | 50 | 60 | 16.7 | ✅ 均衡 | 0 |
| 15 | `love-ideal-type` | 你的恋爱理想型是什么类型？ | 5 | 20 | 50 | 6.7 | ✅ 均衡 | 0 |
| 16 | `thinking-patterns` | 你的思维模式是什么？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 17 | `decision-style` | 你的决策风格是什么？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 18 | `learning-style` | 你的学习风格是什么？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 19 | `stress-coping` | 你的压力应对模式是什么？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 20 | `inner-animal` | 你的内心住着哪种小动物？ | 6 | 16.7 | 41.7 | 5.6 | ✅ 均衡 | 0 |
| 21 | `work-animal` | 你的工作风格是什么动物？ | 5 | 20 | 50 | 6.7 | ✅ 均衡 | 0 |
| 22 | `company-fit` | 你最适合什么样的公司？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 23 | `meeting-role` | 你是会议中的什么角色？ | 5 | 20 | 50 | 6.7 | ✅ 均衡 | 0 |
| 24 | `love-weakness` | 你的感情致命伤是什么？ | 5 | 20 | 50 | 6.7 | ✅ 均衡 | 0 |
| 25 | `love-color` | 你的爱情观是什么颜色？ | 5 | 20 | 50 | 6.7 | ✅ 均衡 | 0 |
| 26 | `life-movie` | 你的人生像哪部电影？ | 5 | 20 | 50 | 6.7 | ✅ 均衡 | 0 |
| 27 | `breakup-recovery` | 你的分手恢复力有多强？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 28 | `communication-style` | 你的沟通风格是什么？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 29 | `happiness-source` | 你的幸福感来源于什么？ | 4 | 25 | 60 | 8.3 | ✅ 均衡 | 0 |
| 30 | `inner-child` | 你的内在小孩是什么类型？ | 5 | 20 | 50 | 6.7 | ✅ 均衡 | 0 |

## 逐项分布详情

### 1. 你的灵魂动物是什么？ `spirit-animal` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| wolf | 18 |  |
| eagle | 7.4 |  |
| bear | 7 |  |
| fox | 6.3 |  |
| owl | 11.2 |  |
| dolphin | 15.7 |  |
| deer | 8.5 |  |
| leopard | 4.7 |  |
| butterfly | 5.6 |  |
| turtle | 5.4 |  |
| lion | 6.5 |  |
| snake | 3.7 |  |

### 2. 你的性格是什么颜色？ `color-personality` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| red | 24.7 |  |
| blue | 31.5 |  |
| yellow | 26.4 |  |
| green | 9.2 |  |
| purple | 8.2 |  |

### 3. 你是哪种恋爱动物人格？ `love-animal` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| cat | 33.4 |  |
| dog | 25.8 |  |
| rabbit | 21.8 |  |
| bear_love | 19 |  |

### 4. 你的职场超能力是什么？ `career-power` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| strategist | 42.3 |  |
| communicator | 24 |  |
| creator | 17.1 |  |
| executor | 16.6 |  |

### 5. MBTI精简人格测试 `mbti-simple` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| explorer | 33 |  |
| guardian | 25.6 |  |
| dreamer | 19.8 |  |
| leader | 21.6 |  |

### 6. 你的情绪能量类型 `emotion-energy` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| sunshine | 28.7 |  |
| ocean | 36.2 |  |
| storm | 15.9 |  |
| forest | 19.2 |  |

### 7. 你是哪种甜品性格？ `dessert-personality` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| chocolate | 40.7 |  |
| macaron | 17.2 |  |
| icecream | 20.9 |  |
| cheesecake | 21.2 |  |

### 8. 你在朋友圈中的角色 `social-role` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| host | 30.4 |  |
| listener | 34.5 |  |
| joker | 18 |  |
| advisor | 17.1 |  |

### 9. 你的心理年龄是多少？ `mental-age` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| child | 27.1 |  |
| youth | 26.4 |  |
| mature | 34.1 |  |
| sage | 12.4 |  |

### 10. 你的依恋类型是什么？ `attachment-type` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| secure | 29 |  |
| anxious | 25.2 |  |
| avoidant | 17.7 |  |
| fearful | 28.1 |  |

### 11. 你的前世是什么身份？ `past-life` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| warrior | 27 |  |
| artist | 27.9 |  |
| healer | 26.5 |  |
| scholar | 18.6 |  |

### 12. 九型人格简版测试 `enneagram-simple` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| type1 | 20 |  |
| type2 | 17 |  |
| type3 | 9.1 |  |
| type4 | 8.3 |  |
| type5 | 8.9 |  |
| type6 | 15.1 |  |
| type7 | 7.3 |  |
| type8 | 5.1 |  |
| type9 | 9.2 |  |

### 13. 你是哪种宫崎骏角色？ `ghibli-character` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| chihiro | 15.5 |  |
| sophie | 13.2 |  |
| kiki | 15.5 |  |
| totoro | 14.4 |  |
| san | 13.5 |  |
| ponyo | 5.9 |  |
| howl | 8.2 |  |
| nausicaa | 13.8 |  |

### 14. 你是 E 人还是 I 人？ `ei-person` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| extrovert | 49 |  |
| introvert | 51 |  |

### 15. 你的恋爱理想型是什么类型？ `love-ideal-type` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| romantic | 37.4 |  |
| stable | 9.1 |  |
| adventurous | 21.7 |  |
| intellectual | 19.9 |  |
| nurturing | 11.9 |  |

### 16. 你的思维模式是什么？ `thinking-patterns` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| logical | 31.8 |  |
| intuitive | 26.6 |  |
| emotional | 23.1 |  |
| practical | 18.5 |  |

### 17. 你的决策风格是什么？ `decision-style` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| rational | 29.3 |  |
| intuitive | 26 |  |
| emotional | 22.1 |  |
| practical | 22.6 |  |

### 18. 你的学习风格是什么？ `learning-style` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| visual | 30.3 |  |
| auditory | 27.7 |  |
| kinesthetic | 23.6 |  |
| reading | 18.4 |  |

### 19. 你的压力应对模式是什么？ `stress-coping` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| problemSolving | 30.1 |  |
| emotionRegulation | 25.8 |  |
| avoidance | 25.1 |  |
| supportSeeking | 19 |  |

### 20. 你的内心住着哪种小动物？ `inner-animal` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| lion | 20.5 |  |
| fox | 27.4 |  |
| dolphin | 24.1 |  |
| owl | 12.4 |  |
| butterfly | 8.3 |  |
| bear | 7.3 |  |

### 21. 你的工作风格是什么动物？ `work-animal` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| lion | 32.7 |  |
| dolphin | 28.1 |  |
| owl | 10.5 |  |
| fox | 16.9 |  |
| ant | 11.8 |  |

### 22. 你最适合什么样的公司？ `company-fit` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| innovative | 30.3 |  |
| stable | 28.5 |  |
| collaborative | 22.7 |  |
| autonomous | 18.5 |  |

### 23. 你是会议中的什么角色？ `meeting-role` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| facilitator | 33.6 |  |
| innovator | 23.5 |  |
| analyst | 23 |  |
| coordinator | 8 |  |
| executor | 11.9 |  |

### 24. 你的感情致命伤是什么？ `love-weakness` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| dependent | 27.3 |  |
| detached | 20.2 |  |
| controlling | 32 |  |
| selfSacrificing | 13.2 |  |
| avoidant | 7.3 |  |

### 25. 你的爱情观是什么颜色？ `love-color` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| red | 23.1 |  |
| blue | 31.8 |  |
| green | 14.6 |  |
| purple | 23.8 |  |
| gold | 6.7 |  |

### 26. 你的人生像哪部电影？ `life-movie` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| adventure | 28.9 |  |
| romance | 28.3 |  |
| family | 11.5 |  |
| mystery | 21 |  |
| fantasy | 10.3 |  |

### 27. 你的分手恢复力有多强？ `breakup-recovery` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| fast | 29 |  |
| medium | 25.2 |  |
| slow | 25.9 |  |
| long | 19.9 |  |

### 28. 你的沟通风格是什么？ `communication-style` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| direct | 32.5 |  |
| analytical | 21.3 |  |
| expressive | 24 |  |
| amiable | 22.2 |  |

### 29. 你的幸福感来源于什么？ `happiness-source` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| relational | 34.1 |  |
| achievement | 28.2 |  |
| freedom | 22.9 |  |
| serenity | 14.8 |  |

### 30. 你的内在小孩是什么类型？ `inner-child` — ✅ 均衡

| 结果 Key | 占比 (%) | 备注 |
|---|---|---|
| explorer | 22.7 |  |
| creative | 19.9 |  |
| caregiver | 16.3 |  |
| wounded | 21.4 |  |
| joyful | 19.7 |  |
