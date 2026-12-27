# 自审与质量审查报告（深空哨兵 · 太空射击网页游戏）

- 审查对象：`solution/game.js`、`engine.js`、`index.html`、`style.css`、`inputs/waves.json`、`inputs/game-design.md` 与文档。
- 审查方法：① 固定种子两次独立运行 `?verify=1` 比对确定性；② 逐段代码走读（波次状态机、碰撞、道具、首领、音效、存档）；③ 对照 R1–R12 与 rubric 逐条核对；④ 合规走读。
- 审查结论：修复 2 项问题并更新数值文档后，自动验收通关且两次运行完全一致。

## 一、发现与处理

| 编号 | 级别 | 发现 | 处理 | 状态 |
|---|---|---|---|---|
| S-01 | 中 | 自动驾驶员只追敌机不拾取道具，初版验收 `powerups_collected=0`，3 种道具效果未被实测覆盖 | 驾驶员在非首领阶段优先横向移动接取掉落道具；重跑 `powerups_collected=5`（rapid/shield/heal 均触发）、`player_hp=100`、`victory=true` | 已修复 |
| S-02 | 低 | 追道具后部分敌机在射程外飞出屏幕，`kills` 由 35 变为 32、`score` 由 7650 变为 7350、`frames_simulated` 由 2963 变为 3351 | 更新 `rubric.md` Q3 与 `README.md` 实测数值为精确断言（kills=32、score=7350、powerups_collected=5） | 已更新 |
| S-03 | 低 | 无头验收若创建 AudioContext 会在无用户手势环境产生噪声/异常 | 增加 `st.quiet` 标志，`verify()` 期间不播放音效；正常游玩仍由 `sfx()` 合成音效并用 try/catch 降级 | 已修复 |

## 二、关键逻辑走读
- 波次：`CFG.waves` 5 波编队与 `inputs/waves.json` 一致；`spawnQueue` 按帧生成；清空后 `wavesCleared++` 并进入下一波；第 5 波清空后生成首领（HP 300）。
- 敌机行为：scout 正弦蛇形、diver 向玩家横向追踪俯冲、gunner 降至目标高度后每 70 帧瞄准射击、orbiter 圆周运动并缓慢下移。
- 碰撞：统一圆-圆检测（`ENGINE.hit`）；玩家受击先扣护盾再扣生命，`invuln=24` 帧无敌；生命归零记 `deaths++` 并 gameOver。
- 道具：击毁敌人 18% 概率掉落；rapid 三连发 600 帧、shield +40（上限 100）、heal +20（上限 100）。
- 存档：最高分写 `localStorage['deep-space-sentinel-highscore']`，读取异常时返回 0。
- 确定性：`mulberry32(20261227)` 驱动掉落与粒子；两次运行 `frames_simulated/score/player_hp/kills` 完全一致。

## 三、合规与授权
代码原创 MIT；数值与文档 CC0-1.0；图形 Canvas 程序化绘制、音效 Web Audio 合成；无第三方引擎、素材、字体或音频文件；无真实数据与个人信息。

## 四、残余风险
- 自动驾驶员是为验收设计的脚本化玩家，不代表真人难度曲线；数值平衡为合成设定。
- 音效质量与浏览器渲染效果不在自动断言范围。
