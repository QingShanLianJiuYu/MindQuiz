# MEMORY.md - 趣味测试项目长期记忆

## 项目概况
- 纯静态H5趣味心理测试站点
- 技术栈：原生 HTML/CSS/JS (ES Module) + Tailwind CSS CDN + Font Awesome 6.5
- 无后端，数据存储使用 localStorage
- 工作目录：`i:\个人\趣味测试\`

## 文件架构
| 路径 | 职责 |
|------|------|
| index.html | 主页面（含模态框容器） |
| favicon.svg | 网站图标（紫粉渐变+白色星芒） |
| css/style.css | 全站样式（~2300行） |
| js/main.js | 主入口，页面交互逻辑 |
| js/components.js | UI组件渲染（卡片、介绍页、题目、结果页） |
| js/data.js | 测试数据（11个测试，5个分类） |
| js/tests.js | TestEngine 答题引擎 |
| js/paywall.js | 付费墙模块（免费额度、解锁状态、付费墙UI） |
| js/history.js | 历史记录管理 |
| js/share.js | 分享卡片生成 |
| js/confetti.js | 彩纸庆祝动画 |
| js/whimsy.js | 愉悦体验系统（音效、星尘、连击） |
| assets/pay.jpg | 微信收款码图片 |
| deploy/ | 部署相关（Nginx配置、部署指南） |

## 付费墙策略（2026-04-08 实现，04-13 更新）
- 前2个测试完全免费（含完整结果）
- 第3个起：做题免费，结果详情被毛玻璃遮罩
- 单次解锁定价 ¥0.5
- localStorage keys: `quiz_free_count`(已用免费次数), `quiz_unlocked_tests`(已解锁ID数组)
- 支付方式：微信个人收款码扫码（pay.jpg），用户手动点"已完成支付"确认
- 首页卡片不显示"免费"/"付费"标签（用户反馈会让人有抗拒感，04-08移除）

## 部署信息
- 域名：`fun.yaoxing.store`（子域名）
- 服务器：阿里云 `120.76.136.60`（与摇星主站同服务器）
- 部署目录：`/var/www/fun-quiz/`
- DNS：阿里云 DNS，A记录 fun → 120.76.136.60
- Nginx 配置：`deploy/fun.yaoxing.store.conf`

## 设计风格
- 紫粉渐变主色调 (#7c3aed → #ec4899)
- Glassmorphism 风格
- 大量微动画（入场弹跳、光泽扫过、呼吸脉冲、星尘爆发）
- 移动端优先响应式

## 测试ID列表
spirit-animal, color-personality, love-animal, career-power, mbti-simple, emotion-energy, dessert-personality, social-role, mental-age, attachment-type, past-life
