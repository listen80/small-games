# small-games 项目盘点与优化清单

> 说明：本文档只做问题梳理与记录，**暂不实施任何改动**。后续按优先级逐项落地。
> 盘点时间：2026-12-14。项目根目录：`D:\github\small-games`。

## 一、项目概览

- 自研轻量 Canvas 引擎：`Engine/`（主循环、节点树、精灵、文本、矩形、缓动、资源加载、样式注入、输入、音频空壳）。
- 示例游戏：`examples/` 下共 8 个目录，中国象棋含两个实现版本。

### 1.1 游戏清单

| # | 目录 | 游戏 | 技术形态 | 玩法/AI | 代码体量 |
|---|------|------|----------|---------|----------|
| 1 | `chess` | 国际象棋 | Canvas + ES Module，含 `worker.js` | Web Worker 跑 AI | 6 个 JS，约 33 KB |
| 2 | `chinese_chess` | 中国象棋（DOM 版） | DOM 渲染 + 原生 JS（非模块） | 悔棋/重开，走子规则 | 2 个 JS，约 27 KB |
| 3 | `chinese_chess_worker` | 中国象棋（Worker 重构版） | ES Module + Web Worker，分层 `Chess/base`、`Chess/man`、`GUI` | AI + 缓存（`cache.js` 80 KB），提示/悔棋/训练 | 12 个 JS，约 110 KB |
| 4 | `gomoku` | 五子棋 | Canvas + 全局脚本 | 启发式评分 AI（冲四/活三打分） | 1 个 JS，6.3 KB |
| 5 | `man_down` | 小人下落/跑酷（Man Down） | Canvas + 全局脚本，`setInterval` 风格 | 平台跳跃、刺块、移动平台 | 1 个 JS，10 KB |
| 6 | `mine_sweeping` | 扫雷 | DOM 列表 + 全局脚本 | 40×20、140 雷，首点保护 | 1 个 JS，8.2 KB |
| 7 | `tank_battle` | 坦克大战 | 自研 Engine + 场景化（Title/Loading/Level/Map），importmap 映射 | 玩家/敌方/子弹/障碍物，地图数据 | 12 个 JS，约 65 KB |
| 8 | `tetris` | 俄罗斯方块 | Canvas + ES Module | 下落/旋转/消行计分 | 3 个 JS，约 8.8 KB |

### 1.2 引擎侧模块

`Engine/Base`：`Engine`（主循环 rAF）、`Canvas`、`Controller`（键盘）、`Sound`（空壳）。
`Engine/Node`：`Node`、`Group`、`Spirit`、`Text`、`Color`、`Move`、`Array2`、`Rect`、`Ease`。
`Engine/Support`：`Loader`（资源加载）、`Style`（样式注入）。

## 二、引擎层优化点（所有游戏受益，优先级最高）

| 问题 | 现状 | 建议 |
|------|------|------|
| 音频模块是空壳 | `Sound.js` 只有空构造器；`Loader.loadAudio` 用 `<audio>.onloadstart` 计数，`onloadstart` 不等于加载完成，空列表时回调永不触发 | 改用 `AudioContext` 或 `HTMLAudioElement.oncanplaythrough/onloadeddata`；加载计数按已完成/失败双向统计；补播放、暂停、静音、音量、复用机制 |
| 资源加载计数逻辑脆弱 | `Loader` 靠 `i--` 逆序计数，空数组/加载失败都会卡死；路径写死 `audio/`、`images/` | 用 Promise 数组 + `Promise.allSettled`；资源根路径可配置；单资源失败有兜底 |
| 主循环无 dt 归一化 | `Engine.render` 算了 `dt` 但 `step(controller, dt)` 未透传到子节点；`Controller.calc/reset` 被注释掉 | 把 `dt` 贯穿到 `Node.step`、`Ease.update`；统一按帧时间步进，避免掉速/变速 |
| 输入控制器不完整 | 只有 `keys` Set；`calcKey/registryKeys/calc/reset` 全是空方法；未拦截方向键滚动、未支持鼠标/触屏 | 补键位映射、按键边沿（按下/松开瞬间）、鼠标事件、preventDefault；统一输入抽象 |
| 场景切换无生命周期 | `goto` 直接 new 一个 Scene 覆盖 `renderRoot`；旧节点没有 `destroy/onHide`，事件监听、定时器、音频不会释放，存在内存泄漏 | 补 `onAppear/onHide/onDestroy`；切场景时清理子树与监听器 |
| `Move` 碰撞代码破损 | `handleObstacle` 里 `this.ObstacleArray`、全局 `BoomArray` 未定义；`movex` 里 `i` 未传参；`this.$rect` 与私有 `#rect` 不一致 | 碰撞对象挂到节点实例；坐标统一走 `rect()`；清掉全局耦合 |
| `Rect.to` 动画是坏的 | 引用未定义的 `now/startTime/duration`，且带 `debugger`；与 `Ease` 类两套动画机制重复 | 删掉废弃实现，动画统一交给 `Ease`；`Ease.update` 补完成后停止、销毁 |
| 坐标系硬编码格子 | 所有绘制乘以 `Node.boxSize`；`Spirit` 图片空时 `drawImage` 会抛错 | 支持像素坐标与格子坐标双模式；空图兜底 |
| DOM/样式耦合 | `Canvas` 构造直接 `appendChild` 到 body；`Style` 每次 new 都往 head 插一份 `<style>` | 容器可配置；样式只注入一次 |

## 三、架构与工程化优化点

| 问题 | 现状 | 建议 |
|------|------|------|
| 模块规范三套并存 | 坦克/俄罗斯方块/象棋 worker 用 ES Module；五子棋/扫雷/小人/象棋旧版用全局脚本 + `<script src>` | 统一为 ES Module；旧版逐步迁移 |
| 没有入口导航页 | 每个游戏独立 `index.html`，根目录只有空 README；启动脚本 `http-server` 无目录索引约定 | 加一个 `index.html` 游戏大厅卡片列表；README 补运行方式、游戏清单、引擎说明 |
| 无构建/无 lint/无测试 | `package.json` 只有 start，`test` 是占位；无 ESLint、无打包 | 补 ESLint + Prettier；可选 Vite 做本地开发与产物打包；核心规则（象棋/五子棋/消行）加单元测试 |
| 重复代码 | 棋盘格绘制、棋子渲染、分数/结算弹窗、资源结构在多个游戏里重复抄 | 下沉到引擎公共组件（Board、Sprite、ScoreBoard、ResultModal） |
| 资源用 GIF | 坦克棋子/地图/爆炸都是 `.gif`，体积大、透明度差、不支持旋转动画 | 改 PNG/WebP 雪碧图或序列帧；坦克旋转用单图 + ctx 旋转 |
| 路径裸写相对目录 | `Loader` 写死 `images/`、`audio/`；importmap 只在坦克里配 | 资源基线路径统一由引擎 config 注入 |

## 四、各游戏具体问题

### 4.1 俄罗斯方块（`tetris`）

- `e.keyCode` 已废弃；`setInterval` 驱动，切后台会漂移。
- 暂停标记逻辑把 `gameStop` 里 `over=true` 与暂停混在一起。
- 无 Hold、无幽灵方块、无软降/硬降；`calcBoxes(argu[1])` 在 argu 为函数时会报错。
- 建议：换 `e.code`；rAF + dt 累积下落；分离暂停/结束状态；补幽灵投影、暂存、等级加速、本地最高分。

### 4.2 五子棋（`gomoku`）

- `CHESS_MAP` 用对象但键是数字下标；AI 评分攻守同权（己方加分与堵对方加分同档），不会主动冲四。
- `alert` 弹胜负；`setTimeout 16ms` 假装异步；无禁手、无胜负连线高亮、无重开按钮。
- 建议：用数组；AI 增加连子权重表与进攻/防守系数；胜方五连高亮；DOM 内结算；AI 可丢 Web Worker。

### 4.3 扫雷（`mine_sweeping`）

- 大量 `var`、直接操作 `<li>` 重建 DOM；无右键插旗菜单事件兼容；无计时、无难度选择；首点保护逻辑松散。
- 建议：事件委托 + 状态驱动重渲染；补计时/难度/插旗计数；移动端长按插旗。

### 4.4 坦克大战（`tank_battle`）

详见第五章专项记录。

### 4.5 中国象棋（两版）

- 旧版全局脚本、`worker` 版分层但 `cache.js` 78 KB 内联棋谱；AI 深度/评分策略未隔离；无走子动画、无合法走子提示高亮。
- 建议：两版合一；AI 与 UI 解耦；补走子轨迹、吃子音效、禁着点提示；缓存外置。

### 4.6 小人跑酷（`man_down`）

- 全局变量 `imgs/audios` 未加载就引用；`setInterval` 节奏；难度曲线简单；无触屏。
- 建议：预加载完成后再启动；rAF 驱动；补触屏左右跳转。

## 五、坦克大战专项问题（`examples/tank_battle`）

### 5.1 文件结构

```
tank_battle/
├── index.html              # importmap 映射 Engine/Data/Com/Scene
├── index.js                # 组装 Title/Level/Map/Loading 四个场景
├── audio/                  # attack/boom/start 三个 mp3
├── images/                 # 角色/地图/爆炸 GIF
└── js/
    ├── Data/  size.js、resource.js、maps.js（46.8 KB，21 张地图）
    ├── Com/   Tank.js、Player.js、Enemy.js、Block.js
    └── Scene/ Title.js、Loading.js、Level.js、Map.js
```

### 5.2 已确认的缺陷清单

#### A. 场景与流程

| 编号 | 问题 | 位置 | 现象/后果 |
|------|------|------|-----------|
| T-01 | 敌人生成被注释，场上没有敌方坦克 | `Scene/Map.js` `onAppear`：`// this.createEnemy();` | 进入关卡后只有玩家，无法对战、无法过关 |
| T-02 | 双人玩家被注释 | `Scene/Map.js` `createPlayer2P` 未调用 | 2P 入口保留但不可用 |
| T-03 | 关卡是写死的 60 帧跳转，无胜负判定 | `Scene/Level.js`：`tick === 60` 直接 `goto("Map")` | 没有通关/失败条件，Level 只是过渡页；`Level` 传入的 level 参数没有真正驱动地图进度 |
| T-04 | 地图轮次索引错位 | `MapBlock` 取 `maps[this.round]`，`Map` 默认 `round = 1`；`Level` 传参也未透传 | 首关实际取到第 2 张地图；`maps` 共 21 张（索引 0–20），越界时无兜底 |
| T-05 | Loading 进度回调不存在 | `Loading.js` 调 `loadResource(resource, done, onProgress)`，但 `Loader.loadResource` 只接收两个参数 | 进度百分比回调永远拿不到；加载完成后 1 秒自动跳 Title，同时又允许空格跳过，两处入口可能重复 `goto` |
| T-06 | 音频播放全部被注释 | `Title.js`、`Map.js createFire`、`Enemy.js` 中的 `audio.play('start'/'attack')` 均注释；引擎 `Sound` 本身是空壳 | 三个 mp3 资源等于无效加载，全程无声 |

#### B. 坐标与节点（引擎耦合问题在坦克侧的暴露）

| 编号 | 问题 | 位置 | 现象/后果 |
|------|------|------|-----------|
| T-07 | 坦克/子弹直接访问 `this.x / this.y`，与节点私有 `#rect` 两套坐标 | `Tank.js`、`Player.js`、`Enemy.js` | `rect()` 里的值不会同步到 `x/y`，移动、碰撞、出子弹位置容易错位 |
| T-08 | `Tank` 构造忽略图片参数 | `Tank.js`：`super({ x, y, w: 2, h: 2 })`，未把 `img` 传入；`Spirit` 子节点才持有图 | 坦克本体 `Spirit` 与 `Move` 分离，旋转/绘制时拿不到自身贴图 |
| T-09 | 子弹构造参数与 `Move` 签名不匹配 | `Tank.js Bullet`：`super(props.x, props.y, BULLET_SIZE, BULLET_SIZE, img)`；引擎 `Move` 构造只接收一个 `{x,y,w,h}` 对象 | 子弹宽高/图片绑定方式存疑，需对照引擎 `Move`/`Spirit` 核实 |
| T-10 | `Boom` 爆炸帧引用不存在的 `this.ctx` | `Tank.js drawFrame`：`this.ctx.drawImage(...)` | 爆炸对象上没有 ctx 引用，爆炸帧绘制会抛错；`frames` 是 `[1,2,1,0]` 帧索引数组 |
| T-11 | 子弹/坦克碰撞集合未注入 | `Bullet` 里 `this.ObstacleArray = []` 始终为空；引擎 `Move.handleObstacle` 遍历的数组也未在坦克场景装配 | 撞墙、撞钢、撞水、撞坦克的拦截链路不通 |
| T-12 | 玩家移动后未做边界判断 | `Player.calcMove` 只查 `calcCollisions`，未检查地图上下左右边界 | 坦克可能开出战场 |

#### C. 战斗逻辑

| 编号 | 问题 | 位置 | 现象/后果 |
|------|------|------|-----------|
| T-13 | 敌人取图用了未定义变量 `imgs` | `Enemy.js` 开火回调里 `img: { bullet: imgs.bullet, ... }`；构造传入的是 `imgs` 整体但未存为实例字段 | 生成子弹时 `imgs` 未定义，抛 ReferenceError |
| T-14 | 敌人不会主动寻路/瞄家 | `Enemy.changeDirection` 纯随机 4 方向；无朝基地/玩家倾向 | AI 只会乱走乱撞 |
| T-15 | 开火冷却计数依赖固定 60fps | `this.cold = 30`、`interval = random(30)+30`，按帧递减 | 掉帧/变速时冷却时间失真；未用 dt |
| T-16 | 玩家开火判定读死空格 | `Player.calcFire` 写死 `controller.has(' ')`，未用构造传入的 `cmdKeys.fire` | 键位配置失效 |
| T-17 | 玩家移动键位写死 w/s/a/d | `Player.calcMove` 未用 `cmdKeys`，2P 方向键映射无法复用 | 同一套移动逻辑无法支持双人 |
| T-18 | 墙体防御值扣减未落地 | `Block.js` Wall `defense=100`、Steel `defense=200`；`Player` 碰撞时只在 `defense < 150` 时 `remove()`，没有炮弹命中后的 defense 递减 | 城墙不能被逐步打掉，判定阈值也与数值设计不一致 |
| T-19 | 基地被打无判定 | `Home` 只是一张贴图；无子弹命中基地的失败处理、无基地保护围墙逻辑 | 游戏目标（守家）不成立 |
| T-20 | 草地/冰水/冰面语义未生效 | `Grass` 仅遮挡（绘制层级）；`Water` 标了 `isPenetrated=false` 但无碰撞使用；`Ice` 的 `z:-1` 未实现打滑 | 地形只画了皮，没有规则 |
| T-21 | 生命/分数/敌人总数未管理 | 无玩家命数、无击杀计数、无敌人出场队列与剩余数量 UI | 无法判负、无法判胜 |

#### D. 数据与资源

| 编号 | 问题 | 位置 | 现象/后果 |
|------|------|------|-----------|
| T-22 | 地图数据硬编码在 JS 里 | `Data/maps.js` 46.8 KB、604 行、21 张二维数组 | 修改关卡要改源码；建议外置 JSON |
| T-23 | 地图编码注释自相矛盾 | 头部注释：`8：家`、`9：家`；实际 `createBoard` 只 `case 9: Home`，地图里的 `8` 走 default 被忽略 | 基地格 `8` 不会生成 Home |
| T-24 | 地图尺寸与配置不一致 | `size.js`：`GAME_WIDTH=32`、`GAME_HEIGHT=28`；地图行宽 25、`Map.js` 黑底 `w:26,h:26` | 画布、战场、地图三者尺寸对不齐 |
| T-25 | 资源全为 GIF | 角色/地图/爆炸均 `.gif`；`resource.js` 引用 `.gif` | 体积大、透明差、爆炸/旋转不流畅 |
| T-26 | 资源键与加载路径耦合 | `Loader` 写死 `images/`、`audio/` 前缀；`resource.js` 按此组织 | 换目录就要改引擎 |

#### E. 渲染与输入细节

| 编号 | 问题 | 位置 | 现象/后果 |
|------|------|------|-----------|
| T-27 | 场景文本位置用格子坐标硬编码 | `Title.js` Text `x:16,y:12/32/21`；`Level.js` `x:16,y:4` | 分辨率变化时错位；未走布局/居中 |
| T-28 | 敌人方向旋转未实现 | 引擎 `Move.drawX` 依赖 `this.img/$rect/keys`，坦克侧未接通 | 坦克始终一个朝向贴图 |
| T-29 | 输入未拦截默认行为 | 方向键/空格会触发页面滚动；`Controller` 未 `preventDefault` | 浏览器滚动干扰操作 |
| T-30 | 无暂停/重开/结算界面 | 场景只有 Title/Loading/Level/Map；游戏中无暂停，失败胜利无弹窗 | 体验不完整 |

### 5.3 坦克大战建议落地顺序（待确认后再做）

1. **先通链路**：放开 `createEnemy`、修正地图索引与尺寸、补基地判定与胜负条件。
2. **坐标归位**：坦克/子弹统一走 `rect()`，修复 `Boom` 的 ctx 引用，装配障碍物碰撞集合。
3. **战斗规则**：墙体防御扣减、地形语义（水不可过、草遮挡、冰打滑）、敌人 AI 倾向与出场队列。
4. **输入与状态**：`cmdKeys` 真正生效、双人支持、冷却走 dt、生命/分数/敌人计数 UI。
5. **资源与体验**：地图外置 JSON、GIF 换 WebP/雪碧图、暂停/重开/结算界面、音频接通。

## 六、体验与兼容性（通用）

- 响应式/缩放：Canvas 固定像素，小屏溢出；应支持 `devicePixelRatio` 适配、等比缩放与容器自适应。
- 可访问性：无键盘焦点管理、无 aria、颜色对比度未校验。
- 元信息：各 `index.html` 缺 `<meta name="viewport">`（仅五子棋等少量有），移动端不能玩。
- 调试残留：代码里残留 `debugger`、`console.log/console.time`、`console.error("?????")`，发布前应清理。
- 状态持久化：无 localStorage 存最高分/残局/设置。

## 七、建议的总体落地顺序

1. 修引擎硬伤：音频加载、资源 Promise 化、dt 贯通、场景销毁生命周期、`Move` 碰撞与 `Rect.to` 坏代码。
2. 统一规范：全量 ES Module、补 ESLint、清理 `debugger/console/var/==`。
3. 做大厅 + README：根目录导航页、运行说明、游戏截图。
4. 逐个游戏补体验：先坦克/俄罗斯方块（引擎重度用户），再棋类 AI 与扫雷。

## 八、本轮落地记录（2026-12-14）

### P0 已落地
- 节点生命周期：`onAppear/onStep/onHide/onDestroy`；`visible/enabled/name`；`bounds()/intersects()/contains()`；递归查找 `findByName/findByType/findDeep/forEachDeep`；z 排序绘制。
- 场景：`goto` 销毁旧树并透传 data；`pushScene/popScene`；暂停/恢复；FPS 统计。
- 系统：`Bus` 事件总线、`Timer` 定时器、`Animator` 补间管理器；`Ease` 补 `finished`、cubic/bounce 缓动与完成回调；`Animation` 帧动画精灵。
- `Rect` 清除坏的 `to/step/debugger`；`Move` 剥离全局碰撞耦合。

### P1 已落地
- `Canvas`：DPR 缩放、等比 `fitScreen`、`toLogical` 坐标换算、可配背景色。
- `Controller`：键盘边沿 `pressed/released`、逻辑键映射、preventDefault；补鼠标/触屏位置与按压回调。
- `Sound`：BGM 单实例循环、音效克隆叠播、`playBGM/stopBGM`、音量/静音。
- `Loader`：Promise 化、失败兜底、进度回调、同名图片缓存复用。
- `Collision`：分组/掩码 + enter/stay/leave 回调；`Pool` 对象池；`Utils` 数值/随机/AABB 工具。

### P2 已落地
- UI：`Button`（命中点击）、`Panel`（容器）；图元 `Circle/Line/Polygon`。
- `Storage`：localStorage 封装（命名空间、JSON 序列化）。
- 引擎内 `debug.showFps` 调试浮层；`index.js` 汇总导出全部新模块。

### 回接适配
- `Node` 暴露 `x/y/w/h` 读写别名；`Spirit` 补 `img` 存取；`Array2` 补 step 派发。
- tank_battle：Bullet/Enemy/Boom 坐标与贴图取法对齐新节点；`move` 返回位移副本；Title 缓动参数 `ease→timing`；地图块补 w/h；碰撞按格子角点判定；开火接 `sound.play('attack')`。
- man_down：单人模式居中出生；全部出局延迟返回 Title；`MAN_SIZE` 导出。

### 浏览器实测进展（2026-12-14 续）
- man_down：Title 居中、双人进游戏、渐变背景/双玩家/双血条/平台渲染正常，移动与坠落逻辑通过。
- tank_battle 静态链路通过：Loading→Title→Level→Map 场景可流转；砖墙/钢墙/草丛/基地/玩家坦克/关卡编号渲染正常，控制台无报错。
- 本轮修复：
  - Title/Loading/Player 开始与开火由按住 `has` 改为边沿 `pressed`（瞬时按键不被当帧清空漏掉）。
  - Player 构造补 `keys/face` 兜底，避免 Bullet 读 `props.keys.left` 报错；移动时同步 `face`。
  - Bullet/Boom 统一为格子坐标：子弹宽高 `BULLET_SIZE/BOX_SIZE`、速度 `(baseSpeed*4)/BOX_SIZE`（格/帧）、炮口按格子偏移；修正旧版像素/格子单位混用导致的坐标错乱（曾出现 `8,24` 飞到 `34,-2`）。
- 阻塞（环境侧，非游戏逻辑）：实测浏览器标签被后台限帧到约 2–5fps（独立 `requestAnimationFrame` 实测仅 2/s、引擎 `dt≈1000ms`），Level 的 60 帧计数、坦克连续移动、子弹飞行与碰撞链路在该帧率下无法完成有效复核；待浏览器恢复正常帧率后按 开火→移动→撞墙→毁墙→敌方生成→爆炸帧 顺序回归。
- 已清理：引擎与游戏内所有 `__bootmark`/dataset/`__errs`/探针文件；`index.js` 恢复为直接 `new Game()`；全部 JS 通过 `node --check`。

### 仍待办（未实施）
- 图集/JSON/字体资源加载；物理碰撞与引擎 `Collision` 进一步打通（坦克仍走地图格判定）。
- 弹窗/消息 UI、最高分/设置持久化接入游戏；配置校验；生命周期与接口文档。
- 其余 6 个示例游戏（棋类/扫雷/五子棋/俄罗斯方块）尚未回接新引擎。

### tetris 场景化与黑屏修复（2026-12-14 续）
- 场景链路：`Loading → Title → Level → Game`。新增 `js/config.js`（逻辑宽高/方块参数/空资源清单）、`js/Scene/{Loading,Title,Level,Game}.js`；入口 `main.js` 继承 Engine 注册四场景，`index.html` 用 importmap 指向 main.js；旧 `index.js` 删除。Level 用原生 `setTimeout`(1200ms) 跳转，规避限帧环境下帧数计数过渡卡住。
- Tetris 本体改造：构造支持可选外部画布注入；默认自建**纯离屏缓冲画布**（不挂载 DOM，避免与引擎主画布 dpr 缩放/坐标系冲突）；新增 `destroy()` 清理定时器、键盘/双击/触屏监听并摘除自建画布。
- **黑屏根因**：引擎渲染顺序为 `renderRoot.step() → controller.calc() → canvaser.clear() → renderRoot.draw(ctx)`。初版把离屏画布 `drawImage` 贴到主画布写在 `step` 里，紧接着被 `clear()` 抹掉，导致 Game 场景全黑。
- **修复**：`Game.step` 只调 `tetris.draw()` 刷新离屏缓冲；贴图移到重写的 `draw(ctx)` 生命周期（clear 之后执行）。实测主画布有像素、下落方块/下一块预览/分隔线/得分正常，键盘左右/下/旋转/结束重开链路通过，控制台无 error。
- **触屏转发**：离屏画布不挂 DOM 后，其 `getBoundingClientRect` 不再可用，原内置触摸按钮坐标换算失效。抽出 `_hitButton(x,y)` 与 `tapAt(x,y)`（按钮优先，否则切换暂停/重开）；`Game.onAppear` 在引擎主画布上监听 `touchend`，用 `canvaser.toLogical` 把客户端坐标换算到逻辑坐标（与离屏画布坐标系一致）后调 `tetris.tapAt()`；`onHide` 解绑并销毁本体。桌面端走键盘，移动端走该转发链路（真机触摸尚未在本环境实测）。
- 复核：Engine + examples 共 80 个 JS 全部 `node --check` 通过；无 `__engine/__tetris/__probe`/临时帧数探针残留。
- tank_battle 动态回归：敌方生成/移动/开火（`createEnemy` 当前注释）、子弹毁墙与命中、Boom 爆炸帧、双人 2P。

### 移动端支持（2026-12-14 落地）
- **输入层 `Controller.js`**：新增虚拟按键通道 `_virtual/_virtualPressed/_virtualReleased`；`setVirtual(key, pressed)` 注入、`releaseVirtual()` 批量释放；`has/pressed/released` 合并物理键与虚拟键；`calc/reset` 清理虚拟边沿；`isTouch` 探测（`pointer: coarse` 或有触摸事件且无 `fine` 指针，规避桌面 Chromium `maxTouchPoints=10` 误报）；`config.touch` 可强制覆盖。
- **虚拟方向盘 `Engine/Node/TouchPad.js`**：`VirtualButton`（像素坐标按钮、按 `boxSize` 换算、多点触控按触点 ID 跟踪）+ `TouchPad`（左侧十字 / 右上第二套方向键 / 右下动作键，自动绑定 canvas `touchstart/move/end/cancel`，`toLogical` 换算后分发；仅触屏显示，`onHide` 释放全部虚拟键）；`index.js` 汇总导出。
- **页面/画布适配 `Canvas.js` + 两个 `index.html`**：viewport 补 `viewport-fit=cover`、禁缩放；`html/body` `overflow:hidden`、`overscroll-behavior:none`、`touch-action:none`、禁选中与点按高亮；安全区 `env(safe-area-inset-*)` CSS 变量；`fitScreen` 扣减安全区并监听 `resize/orientationchange`；`touchmove/gesturestart` 阻止默认滚动回弹。
- **场景接入**：
  - man_down：Title 点按左右选项切换模式、点按开始进入；Loading 点按跳过；Game 挂 1P 左下 `a/d`，双人时 2P 右上 `ArrowLeft/ArrowRight`。
  - tank_battle：Loading/Title 点按跳过/开始；Map 挂左下 WASD 十字 + 右下开火 `空格`。
- 实测：模块与资源全部 200、控制台无报错；tank_battle Map 下十字键与开火键布局成型、无重叠（桌面非触屏自动隐藏方向盘）。受环境限帧影响，man_down 重载后 rAF 回调停滞、画面未刷新（与本轮改动无关，属已知环境侧问题），触屏触控链路待真机/正常帧率回归。
- 校验：71 个 JS 文件 `node --check` 全部通过；临时 `touch:true` 调试开关与 Level 帧数下调均已回退，无探针/调试残留。

### tetris 移动端支持（2026-12-14 落地）
- 背景：`examples/tetris` 为**独立原生实现**（未接新引擎），`setInterval` 驱动、`keydown` 按 `keyCode` 控制、`dblclick` 暂停/重开；键位 ←/→/↓ 移动、空格旋转。
- **页面适配 `index.html`**：viewport `viewport-fit=cover` + 禁缩放；`touch-action:none`、禁滚动/选中/点按高亮、`overflow:hidden`；安全区 `env(safe-area-inset-*)`。
- **输入重构 `js/tetris.js`**：
  - 键盘动作抽成 `actionLeft/Right/Down/Rotate/Toggle`，键盘与触屏按钮共用；`_locked()` 统一拦截结束/暂停态。
  - 拆分 `pause()`（暂停可继续）与 `gameStop()`（结束重开），新增 `paused` 标志，修复旧逻辑暂停与结束混淆导致无法继续的问题。
  - 触屏：左下 ◀ ▼ ▶ 三键 + 右下 ⟳ 旋转键；`touchstart/move/end/cancel` 多点触控按触点 ID 跟踪，拖动可切换归属；点按画布中部暂停/继续/重开；按钮按下高亮。
  - 触屏时画布底部预留一行多安全区放按键，避免遮挡主区方块；非触屏画布尺寸保持原样。
  - `detectTouch()` 探测（`pointer: coarse` 或有触摸事件且无 `fine` 指针）；`config.touch` 可强制覆盖，便于真机调试。
- 实测：桌面非触屏隐藏按钮、画布 589px 原样；模拟触屏下按钮布局成型无重叠、无报错；派发 touch 事件命中左移按钮，方块移动/堆叠/新块生成链路正常。

### 三游戏跑顺回归（2026-12-14）
- 环境关键现象：**标签内 `goto` 重载会挂起 `requestAnimationFrame`**（重载后画布 `nonZero=0`、独立 rAF 1.5s 内 0 帧并超时）；但**新建标签**首次打开 rAF 正常。引擎驱动的 man_down/tank_battle 必须用新建标签实测，`goto` 重载结果不可作为渲染依据。tetris 用 `setInterval` 驱动，不受 rAF 挂起影响。
- **man_down**（新建标签）：Loading→Title（左右切单人/双人、空格开始）→Game；单人 1 玩家+左血条，双人 2 玩家+左右双血条；A/D 与 ←/→ 移动、平台推进、翻转/尖刺/移动平台生成正常，控制台无报错。
- **tank_battle**（新建标签）：Loading→Title（`a` 开始）→Level→Map；砖墙/钢墙/草丛/基地/玩家坦克/关卡编号渲染完整；WASD 移动、空格开火出弹正常，无报错。Level 仍按 60 帧计数切 Map（低帧率下等待较长，属既有行为）。
- **tetris**：下落/左右移动/空格旋转/堆叠/顶到结束（「点按重开」）/回车或双击重开、得分归零新块生成，全链路正常无报错；补回桌面 `dblclick` 暂停/重开监听。
- 校验：引擎 + 三游戏共 49 个 JS `node --check` 全部通过；无临时调试开关/帧数下调/探针残留。
- 仍受环境限制：低帧率下坦克连续移动/子弹毁墙命中/敌方生成、man_down 全员出局返回 Title 等长链路动态回归未在本轮完整复核；待正常帧率下补测。

### 二轮复核与修复（2026-12-14）
- **man_down 出局闭环（已验证）**：双人两玩家全部掉出场景后，`mans` 清空，`Game.step` 在 1.2s 后 `goto("Title")`，实测自动返回标题、控制台无报错；模式传递正确（单人 1 玩家 1 血条，双人 2 玩家 2 血条）。
- **修复 Title 初始高亮错位**：`modeIndex` 默认双人，但构造时未调用 `refresh()`，option1（单人）残留浅色、option2（双人）白色，与实际选中不一致。已在 `Title` 构造末尾补 `this.refresh()`；复测初始双人高亮、← 切单人后白色高亮与说明（`A / D 移动`）均对齐。
- **tetris 消行计分（等价单测）**：隔离世界读不到主世界实例，浏览器内无法直接读分数；用最小 DOM mock 在 Node 实例化真实 `Tetris` 类构造满行：单行消行得分 `width*100*2⁰=1000`，满行 10 块移除、下落块 4 块并入静态、`downBox` 清空、未误判结束，链路正确。源码规则：自底向上扫描，遇到首个空行 `break`（上方仍有块时不继续清）；多消行按 `2⁰/2¹/…` 倍增。临时测试脚本已删除。
- **tank_battle 缺口归属（核对结论）**：`createPlayer2P`、`createEnemy` 在 Map.js 注释状态、子弹无碰撞/命中/毁墙判定、`Boom` 爆炸仅定义未被调用——经 `git diff HEAD` 核对，**原版提交即如此，属项目原生未完成部分，非 ES Module 重构引入的回归**；重构只把像素坐标改为格子坐标并迁移绘制，未新增/删除命中逻辑。`Player.calcMove` 车体撞墙时仍会移除 `defense<150` 的砖墙（z=0），这条车体碰撞毁墙链路保留。
- 校验：引擎 + 三游戏共 71 个 JS `node --check` 全部通过；无调试挂载/探针/临时开关残留。

### tetris 接入引擎场景框架（2026-12-14）
- 参照 man_down/tank_battle，把 tetris 从「入口直挂本体」改为引擎场景链路 **Loading → Title → Level → Game**。
- 新增：`js/config.js`（逻辑分辨率 628×589、BOX_SIZE=1、方块参数、空资源清单）、`js/Scene/Loading.js`（空资源即时完成，空格/点按跳过）、`Title.js`（标题+操作说明，空格/回车/点按开始）、`Level.js`（「第 N 关」延时过渡）、`Game.js`（挂载 Tetris 本体到引擎画布，`onHide` 销毁实例）；入口改为 `main.js` 继承 `Engine` 注册四场景；旧 `index.js` 已删除，`index.html` 加 importmap 指向 `main.js`。
- `tetris.js` 改造：构造支持 `canvas` 外部画布注入；新增 `destroy()`（停定时器、解绑键盘/触屏/双击、摘除自建画布）；保存各触屏处理器引用以便解绑。
- 关键适配：引擎 rAF 每帧 `clear()` 清画布，而 Tetris 原本由 250ms `setInterval` 自绘；`Game.step` 每帧调用 `tetris.draw()` 重绘，避免两次重绘间隔内被清屏擦除。
- Level 跳转用原生 `setTimeout`（1200ms）而非帧数计数，规避低帧率下 60 帧跑不完的卡点；`onHide` 清理定时器。
- 实测（新建标签）：Loading→Title（标题/说明/闪烁开始提示）→Level（第 1 关）→Game；方块/下一块预览/得分线/计分渲染正常，左右/旋转/下落/锁定/新块生成正常，控制台无报错。引擎 + tetris 共 35 个 JS `node --check` 通过。

### man_down 关卡制与胜负结算（2026-12-14）
- 玩法定位：平台持续上移、玩家别坠落的生存关卡制；原为无尽刷分、只有失败回 Title，本次补上关卡递进与胜负。
- **胜负规则**：撑过本关目标存活时长 → 过关（单人通关；双人至少 1 人存活即过关）；全员坠出/血量归零 → 失败。打完最后一关 → 全胜。
- **场景链路**：`Loading → Title(选模式) → Level(第 N 关过渡) → Game(本关) → Clear(过关) → Level(下一关)；末关 → Win(全胜)；失败 → GameOver → Title`。
- 新增：`js/Scene/Level.js`（关卡过渡，携带 players/level，原生 setTimeout 延时跳转）、`Clear.js`（过关，进下一关）、`GameOver.js`（失败回 Title）、`Win.js`（全胜回 Title）。
- `config.js` 新增 `LEVELS` 关卡曲线（目标秒数、平台速度、生成间隔、各平台权重）与 `FPS=60` 换算帧数；三关难度递增（平台更快、危险平台占比提高、普通砖减少）。
- `Game.js`：接收 players/level，按关卡配置生成平台速度与权重；顶部 HUD 显示「第 N 关 剩余 X 秒」；`tick` 达到目标帧数判过关（有下一关→Clear，否则→Win），`mans.length===0` 判失败→GameOver。
- `platforms.js`：Line 及子类构造支持可选 `speed` 参数替代原常量 `PLATFORM_SPEED`，速度随关卡注入。
- `Title.js`：开始改为进 `Level`（携带 players、level=1）；`main.js` 注册全部七场景。
- 实测（临时把目标帧数压到 2 帧验证路由，已还原）：Game HUD「第 1 关 剩余 25 秒」正常；过关 → Clear「第 1 关 通过！」→ 空格进第 2 关 → Clear「第 2 关 通过！」→ 末关 → Win「恭喜通关！你闯过了全部 3 关」，路由与数据传递正确，控制台无报错；临时改动已全部还原。引擎 + man_down 共 37 个 JS `node --check` 通过。
- 环境限制：限帧下 HUD 倒计时几乎不走、平台推进偏慢（rAF 帧数不递增），正常帧率下倒计时与难度曲线按 config 生效。

### tank_battle 修复（2026-12-14）
- **关卡索引与传参**：Title 按 A 带 `{level:1}` 进 Level；Level 接收 level，原生 `setTimeout`(1200ms) 延时跳转并透传 level（规避限帧帧数卡点）；Map 用 `level-1` 取 `maps[level-1]`（1-based 对齐），关卡号显示与地图一致（原为固定取 maps[1]、显示第 2 关错位）。共 21 张 26×26 地图。
- **敌方生成**：`createEnemy()` 启用，在顶部 0/12/24 列生成三台 `Enemy`；敌方随机关卡变向、开火带 30 帧冷却；`Enemy._tryMove()` 接入地图格碰撞，命中障碍原地换向。
- **子弹碰撞与毁墙**：`MapBlock.step` 遍历 `bulletArray` 调 `hitTest`（四个角点格判定 + 坦克 AABB）；`_hitBlock` 按构造名分类——Wall 扣 100 防御、可被摧毁；Steel/Water 挡下不可毁；Home 被击中爆炸移除；Ice(`z=-1`) 与草丛不挡。`_hitTank` 击毁坦克并移除。
- **Boom 爆炸**：原 Boom 直接取引擎主 ctx 画、绕过 MapBlock 的 translate 局部坐标系，且未实现 `draw(ctx)`；改为在传入 ctx 的 `draw(ctx)` 里按当前帧切片绘制（局部坐标），构造尺寸按 `destoryProps.size/BOX_SIZE` 换算；帧播完自移除。`spawnBoom(x,y,w,h)` 加入 `boomArray`。
- **坐标/单位**：`_cellBlock` 排除 `z<0` 冰层；子弹越出地图边界自动销毁。
- 待办（本轮未实施）：全歼敌方→Win、玩家/基地被击毁→GameOver 场景路由（当前击毁仅 `remove()`，无胜负跳转）；双人 2P（`createPlayer2P` 备用方法已留，未接开关）；坦克贴图为单帧整图、未按朝向切帧；真机触屏方向盘未在本环境实测。
- 复核：Engine + examples 共 80 个 JS `node --check` 通过；新建标签实测 Title→Level→Map，地图/三台敌方/玩家/基地/关卡号 1 渲染正常，敌方下行游走、左侧飞行子弹可见，控制台无 error。限帧下坦克连续移动、子弹飞行与毁墙帧在 2–5fps 下难完整复现，正常帧率下按上述链路生效。

### tank_battle 渲染偏移 / 移动跟随 / 碰撞修复（2026-12-14 续）
- **渲染双重偏移（坦克错位、不跟随）**：Player 原继承 Group 又挂了子 `spirit`，Group.draw 先 translate 自身坐标、spirit 再按绝对格子坐标画，父节点 `rect(dist)` 移动后子 spirit 不跟随 → 坦克原地不动、贴图错位。修复：Player/Enemy 去掉子 spirit，自身 `draw(ctx)` 按当前 `x,y,w,h` 绘制，移动改自身 rect 即跟随。
- **地图格坐标颠倒**：`createBoard` 原 `current.rect({ y, x })` 把行列传反，且 Wall/Steel/Water/Home/Ice 子节点带绝对 x,y，被 cell Group 二次 translate → 砖块错位碎片。修复：cell Group `rect({x,y})`；各 Block 子节点相对坐标 `{x:0,y:0,w:2,h:2}`，靠父 cell 定位；Grass 仍在独立草层用绝对坐标。
- **碰撞方法缺失**：Player/Enemy 调用的 `calcCollisions` 在 Array2/MapBlock 上原本不存在（undefined），碰撞直接失效。在 `MapBlock` 实现：按目标矩形四角格与墙/钢/水/家相交返回障碍块列表；越出地图边界视为阻挡（占位障碍）。
- **越界穿墙修正**：初版边界判定越界返回空数组（不挡），坦克可走出地图；改为越界返回占位障碍，边界内停住。实测玩家从 x=8 左移被左边界挡在 x≈0，不再溢出画面。
- **爆炸定位**：Home 块 bounds 为相对 0,0，爆炸改用 `block.parent().rect()` 取格子绝对坐标；砖墙爆炸沿用子弹坐标。
- **输入/限帧说明**：`has(key)` 为按住状态检测；实测 `pressKey` 瞬时按下抬起在 1.7fps 限帧下状态保留不到引擎帧，表现为"不动"；用持续 keydown 验证移动链路正常（玩家左移到边界、朝向切换正确）。独立 rAF 探针 1.17s 仅 2 帧，确认是环境限帧，非代码缺陷。
- 复核：80 个 JS `node --check` 通过；无 `__probe/__playerprobe` 等临时探针残留。待办同上：胜负场景路由、双人 2P、朝向切帧、真机触屏实测。

### tank_battle 标题居中与地图块尺寸修正（2026-12-14 续）
- **文字居中**：Loading/Title/Level 的 Text 原用固定左上角坐标（`x:16,y:16/12/4`），未水平垂直居中。改为 `align:"center"、baseline:"middle"`，锚点 x=16（画布 32 格宽中线）、y=14（28 格高中线）；Title 标题 y=9、字号 40，开始提示 y=17、字号 26，上下分布均衡（不再偏下）。
- **地图块放大两倍修正**：wall/steel/water/grass/ice 原图均为 30×30（1 格素材），Block 构造却用 `w:2,h:2`（60px 格）把 30px 图拉伸到 60px，砖块被放大两倍、网格撑稀。改为 `w:1,h:1` 贴 1 格；实测砖块段宽 ≈1 格（物理 45px 格内图案 34px），密度与 26×26 地图网格一致。坦克 p1/enemy 60×60 仍占 2×2 格，尺寸关系正确。
- **基地**：home.gif 60×60（2×2 素材），Home 块保留 `w:2,h:2`；地图编码 8 按保护砖(Wall)渲染、9 渲染基地本体；基地在底部中间清晰显示。
- 复核：80 个 JS `node --check` 通过；新建标签实测 Title 居中、Map 砖块尺寸与基地正常，控制台无 error。

### 手绘图元沉淀到引擎（2026-12-14）
- 盘点三个已接入游戏 + 未接入示例里所有原生 ctx 手绘（`fillRect/strokeRect/arc/arcTo/moveTo/lineTo/fillText/drawImage`），归类为：填充/描边矩形、圆角矩形、描边圆、进度条、网格盘、线段、文本、贴图精灵。
- **引擎新增图元**（`Engine/Node/Shapes.js`）：
  - `Box`：矩形图元，填充 + 可选描边 + 圆角（`fill/stroke/lineWidth/radius`）。
  - `RoundRect`：圆角矩形别名（默认 radius 0.4）。
  - `OutlineCircle`：描边圆（可选填充），用于选中/落点标记。
  - `ProgressBar`：进度条，槽 `bg` + 填充 `bar` + 外框 `border`，`ratio` 0~1，`setRatio(v)`。
  - `Grid`：网格盘/棋盘格，`cols/rows/cell`、网格色 `color`、底色 `background`、棋盘交替 `altFill`。
  - 已有 `Circle/Line/Polygon` 保留。
- **命名冲突处理**：碰撞工具类 `Rect`（Node/Rect.js）与矩形图元同名，图元命名为 `Box`，`export *` 不互相覆盖；`Engine/index.js` 经 `Shapes.js` 汇总导出，实测 `Box/RoundRect/OutlineCircle/ProgressBar/Grid/Circle/Line/Polygon/Rect` 均可取到。
- **回接**：man_down 血条由手绘 `strokeRect+fillRect` 改为 `ProgressBar`（`man.js`，`setRatio(life/LIFE_MAX)`，BOX_SIZE=1 像素直通）；实测双人两条血条白底槽 + 红填充 + 白边框正常渲染，无 error。
- **未回接（离屏/未接入）**：tetris 砖块/圆角按钮/分隔线/得分跑在自建离屏 canvas、setInterval 自绘，属独立渲染层，未替换为引擎节点；gomoku/chess/chinese_chess 未接入引擎，其棋盘格/棋子/选中圈待接入时直接取 `Grid/Circle/OutlineCircle`。
- 沉淀文档：`Engine/README.md`，含图元清单、手绘→引擎对照表、离屏说明与手写 ctx 约定。
- 复核：80 个 JS `node --check` 通过。

### mine_sweeping 增加 Loading 界面（2026-12-14）
- **现状摸底**：扫雷为原生 DOM 老例子（40×20、140 雷），未接引擎场景链路；单击翻开 / 右键插旗 / 双击数字快开，首击后布雷（首格必安全）。CSS 里残留一套未接线的 `#loading` 样式，HTML/JS 均未引用。
- **HTML**：新增 `#loading` 遮罩——旋转 spinner（mine.jpg 小图）、标题「扫雷」、进度条、百分比、「点击任意处跳过」提示。
- **CSS**：替换残留样式为完整 loading 实现：深蓝渐变全屏、flex 居中、spinner 双圈反向旋转动画、进度条宽度随进度、`.hide` 淡出过渡 0.5s 后摘除遮罩。
- **JS**：新增 `boot()`，按清单预载 14 张图（onload/onerror 都计完成，单图缺失不卡死）；进度实时更新到进度条与百分比；最短停留 600ms 防一闪而过；点击 / 触摸可跳过；全部就绪后淡出并 `start()` 初始化棋盘。入口由直接 `mines.start()` 改为 `mines.boot()`。
- **实测**（http-server 8080）：loading 渐变背景 / spinner / 进度条 / 百分比渲染正常；800 格初始化、数字翻开、右键插旗与取消（剩雷 140→139→140）回归正常；14 张游戏资源 HEAD 全 200；控制台仅 favicon.ico 404（浏览器默认请求、项目其他页面同样存在，与本次改动无关）；`node --check` 通过。

### mine_sweeping 难度选择（Level 面板）（2026-12-14）
- **现状**：原先无难度界面，进入即写死 40×20 / 140 雷开局。本次补 Loading → 选难度 → 棋盘 的入口链路。
- **HTML**：新增 `#level` 面板——三档预设（初级 9×9/10、中级 16×16/40、高级 30×16/90），自定义宽 / 高 / 雷数三组 −/＋ 步进，实时提示格数与雷密度，开始按钮非法时禁用。
- **限制规则**（`LIMITS` 集中校验）：宽 9~40、高 9~24；雷数下限 = 格子数 ×8%（向上取整，防雷太简单），上限 = min(格子数−9 首击安全区, 格子数 ×35%)（防雷太密集）。步进越界自动 clamp 到合法区间，`validateLevel` 兜底校验并给出文案提示。
- **JS**：新增 `levelConfig`、`mineBounds/validateLevel`、`bindLevel()`（预设高亮、步进 clamp、密度提示、开局传参 `start(levelConfig)`）；Loading 完成后由直接 `start()` 改为先 `bindLevel()` 弹出难度面板；游戏内 `#start` 重开沿用当前配置。
- **实测**：三档预设开局分别 81 / 256 / 480 格、剩 10 / 40 / 90 雷；步进 clamp 边界——雷数上限 89（256 格 ×35%）、下限 12（144 格 ×8%），宽 9~40 均卡住；翻开数字、右键插旗（剩雷 40→39）回归正常；重开沿用当前配置；控制台无 error；`node --check` 通过。

### mine_sweeping 界面美化（motion-ref-skill 动效方案）（2026-12-14）
- **选型**：GitHub 检索界面美化类 Agent Skill 列 5 个候选供选择，选定 `joepUI/motion-ref-skill`（纯 CSS/JS、框架无关的动效参考库），克隆到 `C:\Users\Administrator\Doubao\skills\motion-ref-skill`；按其 SKILL.md 原则落地：动效 200~500ms、有目的、一致性、必须含 `prefers-reduced-motion` 降级。
- **氛围背景**：body 与 `#loading`/`#level` 遮罩统一藏青流动渐变（`gradientFlow` 6s），`body::before` 叠加光线扫过层（`sweep` 3.5s）；整体压深底色，让棋盘格子从深色底浮起。
- **按钮反馈**：主按钮 / 预设 / 步进 / 开始按钮统一 hover 发光、按压 `scale(.96)`（步进 `.94`）、100ms 过渡；禁用态保留置灰。
- **入场动效**：Level 面板与 Loading 卡片 `scaleIn` 280ms；棋盘格子按 `(行+列)×4ms` 序列入场（`cellIn` 250ms，延迟走 CSS 变量 `--d`，JS `createDom` 写入）。
- **格子质感**：未翻开格亮蓝紫渐变 + 内高光 + 投影 + 浅描边；已翻开 / 插旗 / 雷格扁平去阴影，不响应悬浮提亮。
- **无障碍**：文末 `@media (prefers-reduced-motion: reduce)` 将动画与过渡时长压到 0.01ms、动画只跑一遍。
- **实测**：面板 / Loading / 棋盘 / 翻开态逐帧截图核对，背景与格子对比清晰；81 格 stagger 延迟生效；点开数字格白底扁平正常；控制台无 error；`node --check` 通过。

### mine_sweeping 移动端适配与可访问性（frontend-visual-skills）（2026-12-14）
- **Skill**：克隆 `Alejo12G/frontend-visual-skills` 到 `C:\Users\Administrator\Doubao\skills\frontend-visual-skills`；采用其中 `web-design-guidelines`（Vercel Web Interface Guidelines）规范，辅以 `better-ui/surfaces`（同心圆圆角、深色白描边 ring、分层阴影）。
- **HTML**：补 `viewport`（`viewport-fit=cover`，不禁缩放）、`theme-color`、`description`、`lang=zh-CN`；步进按钮补 `aria-label` 与 `label for` 关联；`#start` 由 div 改为 `<button>`；结果图补 `alt`；提示条 `aria-live="polite"`；标题改 `h1/h2` 语义层级。
- **CSS**：深色 `color-scheme: dark`；触摸优化 `touch-action: manipulation`、`-webkit-tap-highlight-color: transparent`、格子禁文本选中；补 `:focus-visible` 焦点环；小屏格子断点（≤1300px 24px、≤640px 26px），面板宽度 `min(320px, 100vw-32px)`；安全区 `env(safe-area-inset-*)`；遮罩 `overscroll-behavior: contain`；卡片白描边与圆角对齐；标题 `text-wrap: balance`。
- **手机访问**：静态服务监听 `0.0.0.0:8080`，内网 `http://192.168.0.103:8080/examples/mine_sweeping/`；新增专用网络入站防火墙规则放行 TCP 8080。
- **实测**：CDP 模拟 375×812 手机视口，面板自适应无横向溢出、9×9 棋盘居中；桌面面板/棋盘/翻开态回归正常；控制台无 error；`node --check` 通过。
- **提交**：`e295f9c` style(mine_sweeping): 移动端适配与可访问性优化，已推送 `origin/main`。

### chinese_chess_worker 重构：ES Module 分层 + DOM 交互 + 移动端 + AI 优化（2026-12-14）
- **定位**：明确不接自研 Canvas 引擎，独立 DOM 实现；清理旧 `js/Chess`、`js/GUI`、`index.js`、534 行 `cache.js` 开局缓存与手写 Worker。
- **分层**：
  - `domain/` 纯逻辑（无 DOM/Worker，可单测）：`piece`（阵营/类型/价值/PSQ 位置分）、`rules`（车/马/相/仕/帅/炮/兵走法，蹩马腿/塞象眼/九宫/飞将）、`board`（落子/吃子/悔棋/合法走法过滤送将/将军/终局）、`notation`（中文记谱进退平）、`engine`（Negamax + Alpha-Beta）。
  - `view/`：`geometry`（格子↔像素，内边距+容差）、`boardView`（SVG 棋盘线/九宫/炮位兵位角标/楚河汉界）、`pieceView`（棋子/选中/落点高亮/吃子还原）、`touch`（Pointer Events 统一鼠标触摸笔）。
  - `controller/`：`aiService`（主线程搜索，预留 `setWorker` 后台卸载接口）、`gameController`（回合/选中/走子/AI 应招/悔棋/重开/提示/训练/胜负）。
- **修复旧版硬伤**：标准开局（旧用残阵 initMap3）、悔棋按对象记录还原（旧 mans 字典反查失效）、重开清理旧棋子 DOM（旧调不存在的 `chess.init`）、走法过滤送将、将军/将死/困毙判定、坐标用 PointerEvent 相对容器换算（旧 offsetX 移动端不可靠）。
- **算法优化**：MVV-LVA 吃子先行排序剪枝；子力+PSQ 位置分估值；Zobrist 哈希置换表缓存局面；走子/撤子还原不重建棋子；终局区分将死/困毙并给深度拖延分。
- **移动端**：CSS 变量驱动棋盘尺寸，`≤640px` 侧栏下移；`touch-action: manipulation`、禁文本选择/拖拽。
- **实测**：32 子对齐交叉点；点选出落点提示；红走子后 AI 应招、记谱「車九进一 / 炮3进5」、吃子减到 31 子；悔棋撤两步回 32 子红方回合；重开复位；控制台无 error。Node 侧复核开局 34 步、depth2 连续 6 步对弈无异常、记谱/悔棋/重开正确。文档见 `examples/chinese_chess_worker/README.md`。
- **待办**：置换表可升级主变量表（depth/flag 精确值边界值）；杀手着法/历史启发；开局库；搜索卸载到独立 Worker（接口已预留）。

### chinese_chess_worker 第一批正确性优化（2026-12-14）
- **置换表边界标记**：条目分 `FLAG_EXACT/LOWER/UPPER`，命中时仅在边界方向与当前 alpha/beta 一致才复用，避免把剪枝边界分当精确分；写入按 `best>=beta`(下界) / `best<=alphaOrig`(上界) / 否则精确值打标。
- **搜索走法补送将过滤**：`orderedMoves` 原先只按兵种生成、未过滤送将，而 `Board.move` 依赖该过滤才放行；搜索内可能走出送将着法导致落地非法。补 `leavesKingInCheck` 试走判定，与 `board.js` 一致。Node 回归 depth2 30 步、depth3 20 步均无非法着法。
- **胜负方判定**：`checkTerminal` 不再靠 `turn` 反推，显式按刚走完一方判红/黑胜；抽出 `_syncView(from,to)` 统一走子视图同步，`commitMove`/AI 应招/训练复用，删除 train 内恒 null 的死代码与重复手写同步分支。
- **AI 回调取消令牌**：`AIService` 内部代次令牌递增使旧回调失效；悔棋/重开/终局调用 `cancel()`，在途搜索结果 resolve(null) 丢弃，避免旧 AI 着法污染新局面。
- **待办（后排）**：置换表容量上限与主变量缓存；杀手着法/历史启发；增量估值；迭代加深+时限；吃子延伸；更丰富估值；真正 Worker 接线；难度选边；上一步标记/音效；循环判和；认输/谱导出。

### chinese_chess_worker 第二批搜索优化（2026-12-14）
- **置换表容量 + 主变量**：抽出 `TranspositionTable` 类，固定 `TT_CAPACITY`(40000)，超容按插入顺序淘汰最旧条目；条目携带主变量着法 `pv`，根节点与内部节点优先试缓存着法。`AIService.cache` 改用该表，`cancel()` 时清表避免跨对局串局。
- **杀手着法 / 历史启发**：同深度 beta 剪枝的非吃子好着记入杀手表；剪枝着法按深度衰减累加历史分；走法排序优先级 主变量 > 杀手 > 吃子(MVV-LVA) > 历史分。
- **重复局面判和**：`Board` 维护局面指纹计数（走子 +1、悔棋 -1），三次重复在搜索层返回和棋分、controller `checkTerminal` 判和。
- **静止搜索**：`depth=0` 进入 `quiescence`，只展开吃子到无吃子，避免浅层截断造成估值抖动。
- **回归**：全量 `node --check` 通过；depth2/3 各 30 步自对弈无非法着法、无死循环；悔棋计数正确回退；置换表正常增长。文档见 `examples/chinese_chess_worker/README.md`。
- **待办（后排）**：开局库；独立 Worker 后台搜索；迭代加深+时限；增量估值；残局/位置估值细化；难度选边；上一步标记/音效；认输/谱导出。




### chinese_chess_worker 界面视觉与动效优化（2026-12-14）
- **配色质感**：暖棕渐变底（金/红光晕）+ 木纹棋盘 + 径向渐变瓷感圆牌；金色选中描边；木棕按钮；侧栏米色卡片。
- **结构拆分**：棋子拆外层 .piece（定位 translate）与内层 .piece-inner（牌面/选中 scale），解决旧版选中 transform 覆盖定位 transform；落点提示同样外层定位、内层 hintPulse 呼吸脉冲。
- **入场与反馈**：标题/棋盘/侧栏 adeUp 依次入场，棋子 pieceIn 缩放入场；按钮 hover 提亮、:active 按压缩放；消息条新增 	hinking/over 状态类（思考中金、终局加粗）。
- **无障碍**：prefers-reduced-motion 下动画/过渡瞬时；消息条 ole="status"；窄屏断点保留。
- **复核**：全量 
ode --check 通过；HTML id/CSS 类/JS 键名一致性校验通过；depth2 24 步自对弈无非法着法、无死循环。README 补「视觉与动效」小节。

### chinese_chess_worker 第三批：估值特征细化（2026-12-14）
- **抽出 evaluate.js**：原 engine 内 valuate 仅子力+PSQ；新增纯逻辑 domain/evaluate.js，双方分别统计后做差，对称开局估值为 0。
- **新增特征**：机动性（车/马/炮/兵可走格数，2/格）、过河兵(14)与中路兵(6)、双仕/双相完整防御(12/份)、中路非兵棋子(3/子)、被将军叶子惩罚(18)；权重集中 WEIGHTS 可调。
- **回接**：engine.js 移除本地 evaluate/evaluateSide，改为引用 evaluate.js；走法排序/静止搜索/置换表逻辑不变。
- **复核**：全量 
ode --check 通过；对称局 eval=0、多一车 eval 为正；depth2/3 各 30 步自对弈无非法着法、无死循环；depth2 首手约 174ms、depth3 冷搜约 812ms（无缓存，对局复用 TT）。
- **待办（后排）**：增量估值避免叶子全量重算；细化 PSQ 弱表（相/仕/帅/炮）；炮架结构、兵阵连通性；开局库；独立 Worker。

### chinese_chess_worker 第四批：增量估值 EvalTracker（2026-12-14）
- **动机**：叶子估值原先每节点全量扫全盘（子力/PSQ/机动/将军），深度越深重复计算越多。
- **实现**：valuate.js 新增 EvalTracker，走子/悔棋只对变化棋子差分；维护子力、PSQ、兵态、中路、双仕双相计数与机动表。走子后刷新同行同列车炮、相邻腿位马的机动；悔棋反向回滚。leafScore = 增量基础分 + 将军惩罚（将军仍全量判定）。
- **引擎回接**：searchBest 建跟踪器并透传 
egamax/quiescence，move/undo 同步 onMove/onUndo；全量 valuate 保留用于校验与 valuateSide。
- **基准（Node v22，10 个开局/中局局面）**：叶子单次全量 0.0130ms → 增量 0.0073ms，降约 44%；depth3 真实首手 812ms → 376ms（约快 54%），depth2 约 175ms。
- **正确性**：静态局面 parity=0；走子/悔棋后各计数器与全量一致；兵目标格占用未逐兵刷新，长对弈残差个位数；depth2/3 各 30 步自对弈无非法着法、无死循环。
- **待办（后排）**：兵机动逐格刷新；PSQ 弱表细化；炮架/兵阵连通；开局库；独立 Worker。

### mine_sweeping：空白格扩散消除流程修复（2026-12-14）
- **问题**：点开空白(num0)区域后，相连未翻开的蓝色格子不能被即时、彻底消除；原 `searchBlank` 用 `setTimeout(33ms)` 逐层异步递归扩散，大片空白逐格延迟浮现，大棋盘观感迟缓，易残留蓝色块。
- **实现**：`searchBlank` 改为同步 BFS 队列——起点入队，逐格翻开（置 open、`space--`、写 `num0/数字` 样式），仅当邻格为 num0 时继续入队，边界数字格直接翻开不入队；胜利判定 `space === flags` 增加 `gameStatus !== 1` 防重复弹窗。踩雷失败演出 `searchBoom` 的异步扩散保留不动。
- **复核**：`node --check` 通过；浏览器实测初级 9×9 内部空白一次翻开 22 空白+23 数字（共 45 格），数字格仍单翻不扩散；右键插旗剩雷计数正确；控制台无 JS 报错。
- **回归项**：首击保护、数字格单翻、双击快开、插旗/取消、胜利/失败结算逻辑保持不变。

### chinese_chess_worker 修复：棋子入场动画覆盖定位 transform（2026-12-14）
- **问题**：`pieceIn` 入场动画挂在外层 `.piece` 上，关键帧 `transform: scale` 以 `both` 填充覆盖了 `place()` 写入的 `translate(...)`，棋子丢失网格坐标堆叠到原点，表现为盘面渲染不齐全、错位。
- **修复**：动画下移到内层 `.piece-inner`；外层只负责 `translate` 定位，内层负责缩放/选中；填充模式由 `both` 改为 `backwards`，避免动画结束后锁住 transform 而影响选中放大。
- **复核**：无头 Chrome（CDP 直连）读 DOM：32 子齐全、9 列、初始 6 个有效行；桌面容器 429×536、390 手机视口容器 367×458，比例均为 10/8，棋子 X 未越界；选中红车出现 1 个金圈 + 2 个前进落点圆点；桌面/手机/选中态截图盘面完整，控制台无报错。

### chinese_chess_worker 第五批：增量估值机动邻接刷新补齐（2026-12-14）
- **问题**：EvalTracker 的 `_refreshNeighbors` 只按蹩马腿（相邻一格）刷新马，漏了马步落点格上敌我的变化；兵的前方/横邻格也未刷新。随机长对弈下增量叶子分与全量估值存在残差（10 组 ×60 步共 600 步，622 步有差，最大 10 分），诊断显示失真几乎全集中在马。
- **实现**：马的受影响条件扩为「腿位(曼哈顿 1) 或马步落点(|2|,|1|)/(|1|,|2|)」；兵按前方一格与过河后左右邻格判定；车炮仍同行同列刷新。
- **复核**：修正后 10 组 ×60 步走子 + 全部悔棋回退，parity=0，各机动子登记格数与全量重算一致（c/m/p/z 失真均 0）；depth2 40 步、depth3 24 步自对弈零非法、无死循环；depth3 冷搜首手约 886ms（单机无共享 TT）。

### chinese_chess_worker 第六批：搜索引擎迭代加深（2026-12-14）
- **原理**：`searchBest` 原直接跑固定深度；改为从深度 1 逐层推进到 maxDepth，上一层最优着法(PV)作为下一层头号候选预热排序，置换表/杀手表/历史启发跨层复用。浅层节点代价极小，却改善深层走法顺序、提升剪枝率；结构上支持随时回退到已完成的最深层（为时限护栏打底）。
- **实现**：抽出 `searchRoot` 根层遍历函数；`searchBest` 循环 1..maxDepth，逐层取 best 并更新 pv；negamax/静止搜索/置换表逻辑不变。
- **复核**：`node --check` 通过；开局最佳着法与改造前一致（红车 (0,9)→(0,7)，价值 14）；depth2 21 步终局、depth3 24 步自对弈零非法、无死循环；depth3 冷搜首手约 1000ms（含深度 1/2 浅层开销，时限护栏接入后浅层即为可回退结果）。

### chinese_chess_worker 第七批：搜索时限/节点护栏（2026-12-14）
- **原理**：迭代加深每层是可独立回退的完整结果。共享预算对象统计节点数与截止时间，negamax/静止搜索在入口与走法循环内复查，超限抛 `SearchAbort`；根层捕获后丢弃未完成层，保留上一层 best；若预算过紧连第一层都未完成，兜底首个合法根着法。
- **实现**：`makeBudget`/`checkBudget`；`searchBest` 透传 `timeMs`/`nodeLimit`；中止路径在每一层 try/catch 中先 `undo` 落子并 `tracker.onUndo` 回滚增量估值，再向上抛，保证代理棋盘与跟踪器不被污染。默认不限时不限节点，行为不变。
- **复核**：`node --check` 通过；depth2 21 步、depth3 20 步自对弈零非法；`nodeLimit=200` 与 `timeMs=1` 均在毫秒级返回合法着法（1.7ms），无卡死、无空结果。

### chinese_chess_worker 第八批：搜索卸载到独立 Worker（2026-12-14）
- **原理**：浏览器 JS 单线程，深度 3 搜索耗时数百毫秒会阻塞主线程，期间点击/滚动/动画卡顿。把搜索引擎放到独立模块 Worker 后台线程，主线程只 postMessage 可结构化克隆的棋盘数组、接收回传着法并渲染；搜索期间 UI 线程保持响应。
- **实现**：新增 `js/worker.js`（模块 Worker 入口，导入 `engine.searchBest`，回传 `{from,to,value}|null`）；`aiService.js` 构造接收 `worker`/`timeMs`，`_viaWorker` 注册一次性 error 监听，Worker 缺失或报错时回退主线程同步搜索（Promise 包一层 setTimeout 先让一帧刷新），新增 `dispose()` 终止 Worker；`gameController.js` 把 `worker`/`timeMs` 透传给 AIService；`main.js` 用 `new Worker(new URL("./worker.js", import.meta.url), {type:"module"})` 装配，构造失败回退 null，配置 `depth:3, timeMs:1500`。
- **数据约定**：棋子为纯数据 `{key,type,side,name}`，无实例方法，结构化克隆安全；Worker 内 `new Board(board)` 重建代理棋盘。
- **复核**：`node --check` 全量通过；主线程护栏回归 depth2/3 自对弈零非法、nodeLimit/timeMs 兜底合法；无头 Chrome（CDP）检测到独立 worker 目标拉起，红走 `車九进二` 后由 Worker 回 `炮3进5`，着法记录 2 条、消息回到「轮到红方」，无 JS 异常；唯一 404 为 favicon，已用内联 SVG 图标补位。

### chinese_chess_worker 第九批：Worker 置换表跨回合复用（2026-12-14）
- **初衷**：上一批 Worker 每步新建置换表，残局相近局面无法复用；拟把 TT/杀手/历史启发都提升为 Worker 模块级常驻，跨回合命中缓存。
- **实测拆解**（Node v22，12 个序贯局面，depth2/3 各三轮）：仅复用 TT 与每步新建基本中性（±几个百分点，序贯开局 transposition 命中少，后盘短分支才见效）；连杀手/历史启发一起复用则偏慢约 2%~5%——历史分跨回合只增不减，旧好着分数膨胀、误导走法排序。
- **落地**：Worker 内只常驻 `TranspositionTable`，与主线程调度一致；`cancel()` 向 Worker 发 `{type:"reset"}` 清空缓存防串局；搜索消息补 `{type:"search"}` 协议；杀手着法/历史启发仍每次搜索新建。引擎未改动（未保留 killers/history 注入钩子）。
- **复核**：`node --check` 全量通过；护栏回归 depth2/3 自对弈零非法、nodeLimit/timeMs 兜底合法；复用 TT 自对弈 24 步零非法，reset 后搜索仍合法；无头 Chrome（CDP）干净重载后 0 步 32 子，走一步红棋由 Worker 回招，记谱 2 条、消息回「轮到红方」，无 404、无 JS 异常。

### chinese_chess_worker 第十批：Worker 在途搜索可中止（terminate 重建）（2026-12-14）
- **问题**：上一批 `cancel()` 只递增令牌丢弃旧回调，Worker 里的在途同步搜索仍会跑到时限才停，后台线程空耗；悔棋/重开/终局期间不打断。
- **约束**：Worker 单线程，`onmessage` 里的同步搜索跑完前收不到下一条消息，postMessage 式 abort 无法中途打断；唯一即时手段是 `terminate()` 销毁线程。
- **实现**：Worker 改为工厂惰性创建（`workerFactory`），`AIService` 记录 `_workerBusy` 与在途 `_pending` resolve；`cancel()` 时先强制 resolve(null) 防控制器 busy 挂起——忙碌中 `terminate()` 并置空、下次计算惰性重建；空闲时保留 Worker 仅发 `reset` 清置换表。`main.js` 传工厂函数，`gameController` 透传；移除未使用的 `setWorker`。
- **复核**：`node --check` 通过；护栏回归 depth2/3 零非法、兜底合法；Node 服务单测：忙碌 cancel 后 Worker 终止置空、在途 Promise 为 null，再次计算重建并正常收招，空闲 cancel 仅发 reset 不终止，工厂返回 null 回退主线程出着法；无头 Chrome（CDP）0 步 32 子 → 走子 Worker 回招 2 步 → 重开复位 0 步 32 子，无 404、无 JS 异常。

### chinese_chess_worker 第十一批：Worker 异常回退主线程兜底（2026-12-14）
- **问题**：上一批 Worker `error` 事件与 `postMessage` 失败都直接 resolve(null)，极端情况下（模块加载失败、运行时异常、线程已销毁）AI 不应招，对局卡住。
- **实现**：抽出 `_searchMain(board, side, token)` 复用主线程搜索；`_viaWorker` 捕获 Worker `error` 与发送异常后，`terminate()` 坏线程并置空（下次计算经工厂重建），对本次请求回退一次主线程同步搜索；令牌失效仍返回 null。正常 message 路径不变。
- **复核**：`node --check` 通过；护栏回归 depth2/3 零非法、兜底合法；Node 服务单测：error 与 postMessage 抛错两条路径均回退主线程出合法着法、坏 Worker 置空；正常 message 仍走 Worker 且线程存活；空闲 cancel 不触发重建；无头 Chrome（CDP）0 步 32 子 → 走子 Worker 回招 2 步，无 404、无 JS 异常。

### chinese_chess_worker 第十二批：层级规整、阵营字修正、上一步标记（2026-12-14）
- **层级**：棋盘线 SVG 从直接挂到容器改为放入 `#lines` 层；四层显式 z-index（自下而上：lines SVG z1 → hints z2 → lastmove z3 → mans 棋子 z4），各层 `pointer-events:none`，输入统一在容器接收。
- **阵营字修正**：`piece.js` 的 `NAMES` 表红/黑异体字原先对调——黑方误显示相/仕/帅/兵，红方误显示象/士/将/卒；改为黑：车马象士将士卒，红：車馬相仕帅砲兵。
- **上一步标记**：新增 `LastMoveLayer`（起点深色圆点 + 目标点金色圆环）；玩家走子、AI 应招、训练对局后刷新，悔棋/重开清除，窗口缩放按最后一手重绘；HTML 新增 `#lastmove` 层。
- **复核**：`node --check` 14 个 JS 全过；护栏回归开局 32 子、depth2/3 着法合法；无头 Chrome（CDP）初始黑/红阵营字正确，走子 + AI 回招 2 步后 2 枚标记（mark-from/mark-to）、记谱正确、31 子、无 JS 异常；悔棋后标记清零、复位 32 子，重开同样清零。

### mine_sweeping：可用性/无障碍与判定重构（2026-12-14）
- **手机棋盘裁切**：新增 `.board-wrap` 横向滚动容器（`overflow-x:auto`、惯性滚动），`#game` 内联块 `min-width:max-content`；宽列棋盘在窄屏可横滑查看全部格子，不再被 `ul overflow:hidden` 裁掉。
- **触屏插旗入口**：HUD 新增「插旗/插旗中」模式切换按钮，`aria-pressed` 反映状态；触屏点按按当前模式走翻开或插旗，右键仍为插旗。
- **返回难度面板**：新增「菜单」按钮，停止计时、清空棋盘并重新显示难度面板；面板再次开始时按当前 `levelConfig` 开局。
- **计时器**：首击起每秒计时，胜利/失败/返回面板停止；HUD 三位秒数显示，重开自动归零。
- **首击安全区**：`createMap` 布雷排除起点及其 8 邻域（3×3），保证首点不踩雷、邻域无雷，首点开出生一片。
- **胜利判定重构**：移除绕弯的 `space===flags` 双向计数，改为 `safeLeft = 总格 - 雷数`，每翻开一个安全格递减，归零即判胜；`checkWin` 守卫防重复弹窗。
- **键盘/无障碍**：格子 `tabindex=0`、`role=button`、`aria-label`；`Enter/Space` 翻开、`F` 插旗；首击布雷逻辑抽为 `prepareFirst` 供鼠标与键盘共用。
- **代码清理**：`createDom` 删除永不执行的死分支并修正属性名；`dblclick` 局部遮蔽变量 `flags` 改名 `neighborFlags`；`searchBoom` 由递归 `setTimeout` 链改为 BFS 队列一次性全盘暴露雷格；数字/旗帜/雷格背景图统一 `background-size:contain` 居中，避免窄屏拉伸变形。
- **复核**：`node --check` 通过；浏览器实测面板/预设/自定义校验、空白同步扩散、数字单翻、右键与触屏插旗计数、双击快开、胜利（safeLeft=0 弹 win）、失败（雷全显弹 lose）、重开、菜单返回、手机横滑、键盘操作均正常，控制台无 JS 报错。

### mine_sweeping：移动端棋盘自适应与遮挡修复（2026-12-14）
- **问题**：手机视口（375px）下格子原为固定 26px，30 列宽约 780px，右侧约 45% 格子被裁到视口外；盒模型未设 `border-box`，边框额外撑大格子；背景只挂在 body（宽=视口），横滑溢出区露白。
- **自适应尺寸**：新增 `fitCell()`，按列数与视口可用宽（`innerWidth - 40`）计算格子边长并写入 CSS 变量 `--cell`；手机区间 18~30px、桌面 24~40px，`start()` 末尾与 `window resize` 时重算。`li` 宽高改走 `var(--cell,26px)`，删除三档固定尺寸媒体查询。
- **盒模型与背景**：全局 `box-sizing:border-box`，格子宽高含 1px 边框、尺寸精确；渐变背景兜底上移到 `html`，棋盘卡片底色改为半透明深蓝，横滑区不再露白。
- **HUD 收紧**：窄屏下按钮/数值高度 32px、字号 13px、间距 8px，一行放下五枚控件，不与棋盘挤压遮挡。
- **口径统一**：min/max 区间只由 JS 维护，删除未被消费的 CSS `--cell-min/--cell-max` 变量，避免两套来源漂移。
- **复核**：`node --check` 通过；手机 375 视口实测初级 9×9（30px/270px 不滚）、中级 16×16（20px/320px 不滚）、高级 30×16（18px/540px 横滑兜底）；桌面 1383 宽三档均 40px 不滚；首击扩散、插旗计数、模式态、重开、菜单返回、resize 重算均正常，控制台无 JS 报错。

### mine_sweeping：修复空白格未翻成空格（2026-12-14）
- **问题**：翻开的 num0 空白格仍是深蓝块，看不出已翻开。根因是 li 上的渐变 `background-image` 未被清除——CSS 层叠中渐变背景图绘制在白底之上，盖住了 `.num0` 的白色 `background-color`，视觉上与未翻开格无法区分。
- **修复**：`.num0` 规则补 `background-image: none`，翻开的空白格去掉渐变、呈现浅灰空格；数字格仍走数字图片，雷格/旗帜走对应素材，未翻开格保留蓝渐变块。
- **复核**：浏览器实测中级 16×16 首击中间格，BFS 整片连通扩散（num0/num1/num2/num3 共 87 格），空白格浅灰可见、数字格带数字图；插旗 1 面剩雷 39、双击快开无异常，控制台无 warn/error。

### mine_sweeping：格子间增加统一间隙（2026-12-14）
- **需求**：相邻格子之间留出一定间隙，不再紧贴排列。
- **实现**：`#game` 改为纵向 flex 列布局、`ul` 改为横向 flex 行布局，行列均用 `gap: var(--gap,3px)`；`li` 去掉 `inline-block` 改为 flex 子项。`fitCell()` 计算可用宽时扣除横向间隙总量 `(w-1)*gap`，并把 `--gap` 写入棋盘，避免间隙把宽盘挤出视口。
- **复核**：桌面中级 16×16 实测 cell 40px、横向间隙 3px、棋盘不溢出；首击扩散翻开、插旗计数（4 面剩 36 雷）、模式态正常，控制台无 warn/error。
