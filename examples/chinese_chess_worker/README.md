# 中国象棋（chinese_chess_worker）

独立于自研 Canvas 引擎，纯 DOM 交互，ES Module 分层实现。玩家执红，AI 执黑。

## 目录分层

```
js/
  main.js                  入口：取 DOM、装配控制器
  domain/                  纯逻辑层：无 DOM、无 Worker，可脱离浏览器单测
    piece.js               棋子元数据：阵营/类型/中文名/静态价值/位置分表(PSQ)
    rules.js               七种兵种走法生成：车/马/相/仕/帅/炮/兵，含蹩马腿、塞象眼、九宫、飞将
    board.js               棋盘状态：落子/吃子/悔棋/合法走法(过滤送将)/将军/终局判定
    notation.js            中文记谱（进/退/平，汉字与阿拉伯数字分列）
    engine.js              Alpha-Beta + Negamax 搜索引擎
  view/                    视图层：只渲染与收集输入，不含规则判断
    geometry.js            网格几何：格子坐标 ↔ 像素坐标（含内边距、容差）
    boardView.js           棋盘线/九宫/炮位兵位角标/楚河汉界（SVG，随容器缩放）
    pieceView.js            棋子 DOM、选中/可落点高亮、吃子移除与还原
    touch.js               Pointer Events 归一化（鼠标/触摸/触控笔统一）
  controller/
    aiService.js           AI 调度：主线程搜索，预留 Worker 后台卸载接口
    gameController.js      回合/选中/走子/AI 应招/悔棋/重开/提示/训练/胜负提示
```

## 交互与移动端

- 输入统一走 Pointer Events，`touch-action: manipulation` 阻止触摸滚动与双击缩放。
- 棋盘尺寸由 CSS 变量 `--board-size` 驱动，窄屏（≤640px）侧栏自动换到棋盘下方。
- 坐标换算在 `geometry.js` 集中处理，视图与输入共用同一套步距/内边距。

## 算法要点（相对旧版的优化）

| 项 | 旧版 | 现版 |
| --- | --- | --- |
| 搜索框架 | Alpha-Beta，无排序 | Negamax + Alpha-Beta 剪枝 |
| 走法顺序 | 直接展开 | 主变量 → 杀手着法 → MVV-LVA 吃子 → 历史启发，尽早触发 Beta 剪枝 |
| 局面估值 | 每节点新建 Man 全盘求和 | 子力 + PSQ 位置分；静止搜索只展开吃子，避免浅层截断抖动 |
| 重复局面 | 无 | Zobrist 置换表缓存已搜局面；条目区分精确值/上界/下界并携带主变量；固定容量超容淘汰；三次重复判和 |
| 合法性 | 未过滤送将 | 搜索与走法生成都试走判定，过滤送将/照面 |
| 终局 | 仅吃老将 | 将死 / 困毙 / 三次重复均判；胜方按刚走完一方判定；深度相关拖延分 |
| 异步回调 | 旧响应仍改棋盘 | AI 调度带代次令牌，重开/悔棋/终局作废在途结果并清空置换表 |
| 运行位置 | 每次覆盖 Worker `onmessage` | 默认主线程同步搜索，预留 Worker 接口 |

### 可调参数

- 搜索深度：`main.js` 中 `new GameController(els, { depth: 3 })`；深度每 +1，节点数约翻一到两倍，按设备性能调整。
- 静态子力价值：`domain/piece.js` 的 `PIECE_VALUE`；位置加成：`PSQ` 表。
- 置换表容量：`domain/engine.js` 的 `TT_CAPACITY`；历史启发基数：`HISTORY_BASE`。

### 后续可继续优化（未实施）

- 开局库（固定常见应着）替代浅层搜索，加快前几步。
- 接入独立 Worker，把搜索卸载到后台线程，避免长搜索阻塞 UI（`aiService.setWorker` 已预留）。
- 迭代加深 + 时限控制；增量估值；更丰富的残局/位置估值；难度选边；上一步标记/音效；认输/谱导出。
