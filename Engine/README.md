# Engine 图元（Node / 可视化）能力清单

引擎所有可视节点统一使用**格子坐标**，绘制时按 `Node.boxSize` 换算到物理像素；`BOX_SIZE=1` 的游戏则格子坐标即像素坐标。节点挂到场景树后由引擎 `step / draw` 递归派发，无需手动取 ctx。

## 一、已有图元

| 节点 | 来源文件 | 用途 | 关键参数 |
| --- | --- | --- | --- |
| `Spirit` | Node/Sprite.js | 静态贴图节点；参数化旋转/透明度/图集切片，游戏只设属性不碰 ctx | `img`、`angle`(弧度)、`opacity`、`sx/sy/sw/sh`、`setFace(dir,base)` |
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

## 二、游戏手绘 → 引擎图元对照

| 游戏内原生 ctx 调用 | 形态 | 沉淀到引擎 | 回接状态 |
| --- | --- | --- | --- |
| man_down 血条 `strokeRect` 外框 + `fillRect` 按比例填充 | 进度条 | `ProgressBar` | ✅ 已回接（`man.js`，`setRatio(life/MAX)`） |
| tetris 砖块 `fillRect` | 填充矩形 | `Box` | ⏳ 离屏画布自绘，未走节点树（见下） |
| tetris 触屏按钮 `arcTo` 圆角矩形 + `fillText` | 圆角按钮 | `RoundRect` + `Text` / `Button` | ⏳ 离屏画布自绘 |
| tetris 分隔线 `moveTo/lineTo/stroke` | 线段 | `Line` | ⏳ 离屏画布自绘 |
| tetris 得分/提示 `fillText` | 文本 | `Text` | ⏳ 离屏画布自绘 |
| gomoku 棋盘线 `moveTo/lineTo` | 网格 | `Grid` | ⏳ 未接入引擎 |
| gomoku 棋子 `arc/fill`、选中 `arc/stroke` | 填充圆 / 描边圆 | `Circle` / `OutlineCircle` | ⏳ 未接入引擎 |
| chess 棋盘格 `fillRect` 交替底色 | 棋盘格 | `Grid`(altFill) | ⏳ 未接入引擎 |
| chess 选中圈 `arc/stroke` | 描边圆 | `OutlineCircle` | ⏳ 未接入引擎 |
| tank_battle 坦克/子弹/爆炸 `drawImage` | 精灵贴图 / 帧动画 | `Spirit` / `Animation` | ✅ 已节点化，游戏只设 `img/angle/frames` 等参数 |
| tank_battle 坦克按朝向旋转贴图 | 旋转精灵 | `Spirit.setFace(dir, baseFace)` → `angle` | ✅ 游戏只调 `setFace`，旋转与 ctx 操作全在引擎内 |
| man_down 人物/平台 `drawImage` 切片 + `globalAlpha` | 切片贴图 / 透明度 | `Spirit.sx/sy/sw/sh`、`opacity` | ⏳ 节点参数已备，待按坐标系迁移（见下） |

## 三、离屏画布说明（tetris）

tetris 本体挂在**自建离屏 canvas** 上，用 `setInterval` 自绘、自有像素坐标系，不经过引擎节点树。因此其 `fillRect / arcTo / fillText` 属于独立渲染层，未替换为引擎图元；引擎图元适用于场景树内的节点。若后续把 tetris 棋盘/按钮/计分重构成引擎节点，可直接取用 `Box / RoundRect / Line / Text`。

## 四、手写 ctx 的通用约定（仍需直绘时）

- 坐标：节点内用格子坐标；`draw(ctx)` 回调里引擎已完成 `boxSize` 缩放与父级 `translate`，不要再乘 `boxSize`。
- 状态：`fillStyle/strokeStyle/lineWidth/font/textAlign/textBaseline` 在 `draw` 内按需设置；绘制后不依赖全局残留状态。
- 贴图切片：参考 `Animation.draw`，用 `drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)`。
