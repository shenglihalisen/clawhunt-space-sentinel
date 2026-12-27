# 原始需求：深空哨兵 · 纵向卷轴太空射击（Visual Coding 网页游戏 · 太空射击 · 专家）

## 委托背景
某独立游戏团队要为一款街机风格的太空射击网页游戏制作可玩原型：原生 Canvas 2D、纵向卷轴、5 波敌机加 1 个首领，4 种敌机行为、3 种道具、护盾/生命、粒子爆炸与 Web Audio 合成音效，支持键盘与鼠标操作，并把最高分保存在本地。要求零外部资源、可在干净环境直接运行，并提供 `?verify=1` 自动通关验收，便于回归。

## 功能需求（R1–R12）
| 编号 | 需求 | 判定方式 |
|---|---|---|
| R1 | 640×800 纵向卷轴画布，星空视差背景 | `index.html` canvas 尺寸；`render()` 星空层 |
| R2 | 5 波敌机编队，每波清空后进入下一波 | `?verify=1` 输出 `wave_count=5`、`waves_cleared=5` |
| R3 | 4 种敌机行为：scout 蛇形 / diver 追踪俯冲 / gunner 悬停瞄准射击 / orbiter 圆周环绕 | `game.js` 敌机更新分支；`inputs/waves.json` |
| R4 | 首领：HP 300，左右移动并发射 5 向扇形弹，击败得分 2000 | `boss_hp=0`、`boss_defeated=true` |
| R5 | 玩家：生命 100、射击间隔 9 帧、受击短暂无敌；护盾先吸收伤害 | `damagePlayer()`；`player_deaths=0` |
| R6 | 3 种道具：rapid 三连发 600 帧 / shield +40 / heal +20，击毁敌人 18% 概率掉落 | `dropPowerup()`、`update()` 道具碰撞分支 |
| R7 | 粒子爆炸反馈（击毁、首领、受击） | `burst()`；`render()` 粒子绘制 |
| R8 | Web Audio 合成音效（射击/命中/爆炸），无外部音频 | `sfx()` OscillatorNode；失败时静默降级 |
| R9 | 键盘 WASD/方向键 + Space 射击；鼠标移动跟随 + 按住左键射击；P 暂停、R 重开 | `boot()` 事件绑定 |
| R10 | 最高分写入 `localStorage['deep-space-sentinel-highscore']`，刷新后保持 | `saveBest()` / `bestScore()` |
| R11 | `?verify=1` 固定种子自动通关并输出 JSON | `verify()`；`victory=true` |
| R12 | 1440 / 768 / 390 三档宽度无横向溢出 | `style.css` 响应式断点 |

## 三轮演进
1. **v0.1**：单波敌机、玩家移动与射击、碰撞检测。
2. **v0.2**：5 波编队、4 种敌机行为、道具、护盾/生命、粒子与音效。
3. **v0.3**：首领战、本地最高分、鼠标操作、`?verify=1` 自动通关与文档。

## 合规边界
全部代码、数值与图形为本次原创；无真实数据、个人信息、凭证或第三方素材；授权覆盖 AI 模型训练与评测并允许改写加工。
