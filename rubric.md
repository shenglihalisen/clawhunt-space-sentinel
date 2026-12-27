# 验收 rubric（可判定 是 / 否）

## 一、视觉（Visual）
| 编号 | 达标条件（是/否） | 复核方法 |
|---|---|---|
| V1 | 星空视差背景持续滚动；玩家飞船（青色机身 + 橙色尾焰）、敌机（按类型 4 种颜色与轮廓）、子弹（黄色）、敌方弹（红色圆点）、粒子清晰可辨 | 打开 `/` 截图 |
| V2 | HUD 显示得分、最高分、生命、波次/首领战/通关状态；首领与炮艇/环绕机显示血条 | 游玩中观察 HUD 与血条 |
| V3 | 受击闪烁无敌帧、护盾环、道具（R/S/H 字母圆标）、胜利/失败遮罩均可见；1440 / 768 / 390 三档无横向溢出 | 三档响应式截图 |

## 二、功能（Functional）
| 编号 | 达标条件（是/否） | 复核方法 |
|---|---|---|
| F1 | WASD/方向键移动、Space 射击；鼠标移动跟随、按住左键射击 | 分别用键盘与鼠标游玩 |
| F2 | 4 种敌机行为可观察：scout 正弦蛇形、diver 朝玩家俯冲、gunner 悬停瞄准射击、orbiter 圆周运动 | 逐波观察 |
| F3 | 击毁敌人有概率掉落道具，拾取后 rapid 变三连发、shield 护盾值增加、heal 回血 | 游玩观察 HUD 的 SHIELD/RAPID 标记与 HP |
| F4 | 清完 5 波进入首领战；击败首领显示 VICTORY；生命归零显示 GAME OVER | 游玩或 `?verify=1` |
| F5 | P 或「暂停」按钮暂停/继续；R 或「重开」重置；最高分在刷新后保持 | 操作后刷新页面核对 `#hud-best` |

## 三、定量（Quantitative）
| 编号 | 达标条件（是/否） | 复核方法 |
|---|---|---|
| Q1 | `wave_count=5`，`waves_cleared=5`，`boss_spawned=true` | `?verify=1` 输出 JSON |
| Q2 | `boss_hp=0`，`boss_defeated=true`，`victory=true`，`game_over=false` | 同上 |
| Q3 | `player_deaths=0`，`player_hp=100`，`score=7350`，`kills=32`，`powerups_collected=5`（三种道具路径均被实际触发） | 同上 |
| Q4 | `external_requests=0`，`console_errors=0`，`error_sample=[]` | 同上 + DevTools |
| Q5 | 确定性：同一种子两次运行 `frames_simulated`、`score`、`player_hp` 完全一致 | 连续运行 `?verify=1` 两次比对 |

## 四、反向检查（空提交 / 不完整实现不通过）
- 删除 `game.js`：`?verify=1` 无 JSON 输出 → 不通过。
- 把首领 HP 改为 99999：自动驾驶员 18000 帧内无法击败，`boss_hp>0`、`victory=false` → 不通过。
- 去掉玩家射击：`kills=0`、`waves_cleared=0` → 不通过。
- 把敌机血量设为 0 直接跳过：`kills` 与 `score` 不匹配，且手动游玩 F2 不通过。
