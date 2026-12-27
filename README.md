# 深空哨兵 · Visual Coding 网页游戏题包（太空射击 · 专家）

一道完整的 Visual Coding 创意编程评测题：给定波次数值、敌机行为与道具设计，用原生代码实现可运行、可交互、可渲染的纵向卷轴太空射击网页游戏。四部分齐全：原始需求、输入素材、参考成品、验收 rubric。

## 目录结构与格式
```
space-shooter/                 题包根目录（一个仓库）
├── brief.md                   原始需求 R1–R12、三轮演进、合规边界
├── inputs/
│   ├── waves.json             5 波编队、4 种敌机、首领与道具数值（种子 20261227）
│   └── game-design.md         数值设计表与自动验收口径
├── solution/                  可运行参考成品
│   ├── index.html             640×800 画布、HUD、操作说明、验收输出
│   ├── style.css              深色街机样式与响应式断点
│   ├── engine.js              mulberry32、clamp、圆-圆碰撞
│   ├── game.js                游戏逻辑、自动驾驶员、verify()、渲染、键鼠与音效
│   └── README.md              构建与启动说明、R1–R12 需求对照
├── rubric.md                  视觉 / 功能 / 定量 可判定（是/否）验收表 + 反向检查
├── CHECKLIST.md / MANIFEST.md / PROVENANCE.md / LICENSE / CHECKSUMS.sha256
├── verification-evidence.json 自动验收实测输出
└── .git/                      版本历史（tag v0.1 / v0.2 / v0.3）
```
全部文本文件 UTF-8、LF；无二进制依赖；无第三方引擎、CDN 或外链资源。

## 启动与验收
```sh
cd solution && python -m http.server 8080
# 交互游玩： http://127.0.0.1:8080/
# 自动验收： http://127.0.0.1:8080/?verify=1
```
`?verify=1` 固定种子自动通关并输出 JSON：`waves_cleared=5, boss_hp=0, boss_defeated=true, victory=true, player_deaths=0, player_hp=100, score=7350, kills=32, powerups_collected=5, frames_simulated=3351, external_requests=0, console_errors=0`。
