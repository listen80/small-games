# Engine 图元（Node / 可视化）能力清单

引擎所有可视节点统一使用**格子坐标**，绘制时按 `Node.boxSize` 换算到物理像素；`BOX_SIZE=1` 的游戏则格子坐标即像素坐标。节点挂到场景树后由引擎 `step / draw` 递归派发，无需手动取 ctx。

## 一、已有图元

| 节点 | 来源文件 | 用途 | 关键参数 |
| --- | --- | --- | --- |
| `Spirit` | Node/Sprite.js | 静态贴图节点；参数化旋转/透明度/图集切片，游戏只设属性不碰 ctx | `img`、`angle`(弧度)、`opacity`、`sx/sy/sw/sh`、`fitSlice`(目标尺寸跟随切片)、`anchorY`(`top`/`bottom` 纵向锚定)、`setFace(dir,base)` |
| `Animation` | Node/Sprite.js | 帧动画图集节点；`loop=false` 播完触发 `onComplete` | `frameW/frameH/frames/fps/loop/onComplete` |
| `faceAngleDeg` / `DIR_ANGLE` | Support/Utils.js | 朝向名 → 旋转角（度，0~360），按基准朝向换算（引擎内部使用） | `faceAngleDeg(dir, base='up')` |
| `Text` | Node/Text.js | 文本 | `size/color/align/baseline/font/bold` |
| `Color` | Node/Color.js | 纯色或渐变填充矩形 | 颜色字符串，或 `{type,from,to,stops}` 渐变 |
| `Circle` | Node/Shapes.js | 填充圆 | `fill`、`radius`（格） |
| `OutlineCircle` | Node/Shapes.js | 描边圆（可选填充），选中/落点标记 | `stroke`、`radius`、`lineWidth`、`fill` |
| `Line` | Node/Shapes.js | 线段 | `{x1,y1,x2,y2}`、`color`、`width` |
| `Polygon` | Node/Shapes.js | 多边形 | `points:[{x,y}]`、`fill`、`stroke` |
| `Box` | Node/Shapes.js | 矩形：填充 + 可选描边 | `fill`、`stroke`、`lineWidth`、`radius`（圆角） |
| `RoundRect` | Node/Shapes.js | 圆角矩形（Box 别名，默认 radius 0.4） | 同 Box |
| `ProgressBar` | Node/Shapes.js | 进度条：槽 + 按比例填充 + 外框 | `bg/bar/border/lineWidth/radius`、`ratio`、`setRatio(v)` |
| `Grid` | Node/Shapes.js | 网格盘 / 棋盘格 | `cols/rows/cell`、`color/width`、`background`、`altFill` |
| `Button` | Node/UI.js | 文本按钮 + 背景，命中点击 | `label`、`bg/color/size/onTap` |
| `Panel` | Node/UI.js | 面板容器（背景 + 边框 + 子节点） | `bg/border` |

> 注意：`Node/Rect.js` 的 `Rect` 是**碰撞矩形工具类**（`{x,y,z,w,h}`），与图元 `Box` 不同名，不要混淆。

## 二、通用工具（Support/Utils）

| 工具 | 用途 |
| --- | --- |
| `randFloat(max=1)` | `[0, max)` 随机浮点数 |
| `randInt(max)` | `[0, max)` 随机整数 |
| `randRange(min, max)` | `[min, max)` 随机整数 |
| `pick(arr)` | 从数组随机取一项 |
| `intersects(a, b)` | 两矩形 AABB 是否重叠 |
| `pointIn(rect, x, y)` | 点是否落在矩形内 |
| `overlap(a, b)` | 返回重叠区域 `{x,y,w,h}`，不重叠返回 `null` |
| `dist / clamp / lerp` | 两点距离 / 数值钳制 / 线性插值 |

## 三、游戏手绘 → 引擎图元对照

| 游戏内原生 ctx 调用 | 形态 | 沉淀到引擎 | 回接状态 |
| --- | --- | --- | --- |
| tank_battle 坦克/子弹/爆炸 `drawImage` | 精灵贴图 / 帧动画 | `Spirit` / `Animation` | ✅ 已节点化，游戏只设 `img/angle/frames` 等参数 |
| tank_battle 坦克按朝向旋转贴图 | 旋转精灵 | `Spirit.setFace(dir, baseFace)` → `angle` | ✅ 游戏只调 `setFace`，旋转与 ctx 操作全在引擎内 |
| man_down 人物/普通/移动/碎裂砖 `drawImage` 切片 + `globalAlpha` | 切片贴图 / 透明度 | `Spirit.sx/sy/sw/sh`、`opacity` | ✅ 已节点化，游戏只设切片与透明度 |
| man_down 血条 `strokeRect` 外框 + `fillRect` 按比例填充 | 进度条 | `ProgressBar` | ✅ 场景层持有固定顶部血条，`setRatio(life/MAX)` |
| man_down 翻转砖 4 状态帧（帧高 23/32/43 动态变化） | 可变高帧贴图 | `Spirit.fitSlice`（目标尺寸跟随切片高度）+ `anchorY="bottom"`（底边锚定，顶部随高度自动偏移） | ✅ 已节点化，游戏只设切片帧表与锚定开关，无业务 `draw(ctx)` |
| tetris 落定块 / 当前块 / 预览块手写 `fillRect` | 矩形方块 | `Box`（static / down / show 三层图层 + 节点池复用） | ✅ 已节点化，场景只把模型格坐标同步到 `Box.fill` |
| tetris 手写 `fillText`（标题 / 预览标题 / 得分 / 提示） | 文本 | `Text` | ✅ 场景持有固定 `Text` 节点，`val()` 刷新文案 |
| tetris 棋盘底 / 背景 / 分隔线手写 `fillRect` + `lineTo` | 底色矩形 / 线段 | `Color` / `Box` / `Line` | ✅ 已节点化，几何由 config 常量推导 |
| tetris 手写 `Math.random` 生成形状类型与 HSL 配色 | 随机 | `Utils.randInt` / `randFloat` | ✅ 模型从引擎工具取随机，游戏侧不再自写随机 |
| tetris 自绑 `keydown`/`touch` + `setInterval` 下落 + 离屏画布 `drawImage` 回贴 | 输入 / 计时 / 贴图 | `controller` 边沿输入 + 引擎 `step(dt)` 累加 + 节点渲染 | ✅ 场景读 `controller.pressed` 映射动作，下落走帧 dt，无自绑事件与离屏 canvas |

## 四、手写 ctx 的通用约定（仍需直绘时）

- 坐标：节点内用格子坐标；`draw(ctx)` 回调里引擎已完成 `boxSize` 缩放与父级 `translate`，不要再乘 `boxSize`。
- 状态：`fillStyle/strokeStyle/lineWidth/font/textAlign/textBaseline` 在 `draw` 内按需设置；绘制后不依赖全局残留状态。
- 贴图切片：参考 `Animation.draw`，用 `drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)`。
