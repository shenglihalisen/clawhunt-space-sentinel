# 逐条可判定验收清单（是 / 否）

| # | 验收标准 | 达标条件 | 复核方法 | 结果 |
|---|---|---|---|---|
| 1 | 标准1 四部分齐全，一个目录/仓库 | brief.md、inputs/（waves.json、game-design.md）、solution/（index.html、style.css、engine.js、game.js、README.md）、rubric.md 齐全 | `git ls-files` 与 MANIFEST.md 比对 | 是 |
| 2 | 标准1 结构/格式说明 | solution/README.md 列文件作用与 R1–R12 对照；文本 UTF-8 | 阅读 README | 是 |
| 3 | 标准2 干净环境启动运行 | `cd solution && python -m http.server 8080` 打开 `/` 与 `/?verify=1` 无报错 | 浏览器 + Node 校验脚本 | 是 |
| 4 | 标准2 与原始需求逐条对应 | R1–R12 每条在 README 有实现位置；verify 输出 waves_cleared=5、boss_hp=0、victory=true、player_deaths=0 | `?verify=1` JSON | 是 |
| 5 | 标准3 视觉 rubric | V1–V3 可判定是/否 + 复核方法 | 阅读 rubric.md | 是 |
| 6 | 标准3 功能 rubric | F1–F5 可判定是/否 + 复核方法 | 阅读 rubric.md | 是 |
| 7 | 标准3 定量 rubric | Q1–Q5 可判定是/否 + 复核方法；实测 frames_simulated、score、kills、player_hp 有值 | 运行 verify | 是 |
| 8 | 标准4 来源与授权 | PROVENANCE.md 列明 MIT/CC0-1.0，授权覆盖 AI 训练评测并允许改写 | 阅读 PROVENANCE.md、LICENSE | 是 |
| 9 | 标准5 场景题型不重复 | 选题「太空射击·网页游戏·专家」、深空哨兵与 5 波/首领数值为本单原创 | 唯一性声明 + 版本 hash | 是 |
| 10 | 反向检查 | 空提交/无射击/首领不可击败 均不通过 | 见 rubric.md 第四节 | 是 |
