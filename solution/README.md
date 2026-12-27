# 深空哨兵 · 参考成品构建与启动说明

纯原生 HTML5 + Canvas 2D + Web Audio + Vanilla JS，零 npm、零构建、零外部素材。

## 启动
```sh
cd solution
python -m http.server 8080
# 交互游玩： http://127.0.0.1:8080/
# 自动验收： http://127.0.0.1:8080/?verify=1   → 右侧 #verify-result 输出 JSON
```

## 文件
| 文件 | 作用 |
|---|---|
| `index.html` | 画布 640×800、HUD（得分/最高分/生命/进度）、操作说明、暂停/重开按钮、验收输出 |
| `style.css` | 深色街机风格，980px / 480px 响应式断点 |
| `engine.js` | 工具：`mulberry32` 确定性随机、`clamp`、圆-圆 `hit`、`len` |
| `game.js` | 数据 `CFG`（与 `inputs/waves.json` 一致）、`createGame(seed)`、`update(st, input)`、`autopilot(st)`、`verify()`、`render(st)`、键鼠绑定与音效 |

## 需求对照（R1–R12）
| 需求 | 实现位置 |
|---|---|
| R1 画布与视差星空 | `index.html` `<canvas id="stage" width="640" height="800">`；`render()` 90 颗视差星点 |
| R2 5 波编队 | `CFG.waves`；`startWave()` / `spawnQueue`；`wavesCleared` 计数 |
| R3 4 种敌机行为 | `spawnEnemy()` 与 `update()` 中 `scout/diver/gunner/orbiter` 分支 |
| R4 首领 | `st.boss`：HP 300、`dir` 往返、每 50 帧 5 向扇形弹；`boss_defeated` |
| R5 生命与护盾 | `damagePlayer()`：护盾先吸收、`invuln=24`、`hp<=0` 记 `deaths` |
| R6 道具 | `dropPowerup()` 18% 概率；`rapid/shield/heal` 效果在 `update()` 玩家碰撞分支 |
| R7 粒子 | `burst()` + `render()` 粒子绘制 |
| R8 音效 | `sfx(freq, dur, type)` 使用 `AudioContext/OscillatorNode`，无音频文件 |
| R9 键鼠 | `boot()`：keydown/keyup、mousemove/mousedown/mouseup |
| R10 最高分 | `bestScore()` / `saveBest()` → `localStorage['deep-space-sentinel-highscore']` |
| R11 自动验收 | `verify()`：固定种子 20261227，`autopilot()` 逐帧驱动，输出 JSON |
| R12 响应式 | `style.css` `@media (max-width:980px)`、`@media (max-width:480px)` |

## 自动验收输出字段
`seed, frames_simulated, wave_count, waves_cleared, boss_spawned, boss_hp, boss_defeated, victory, game_over, player_deaths, player_hp, score, kills, powerups_collected, external_requests, console_errors, error_sample`
