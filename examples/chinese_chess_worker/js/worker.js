/**
 * worker.js —— 后台搜索 Worker 入口（ES Module）
 *
 * 主线程 postMessage：{ board, side, depth, timeMs? }
 * Worker 内部调用纯逻辑搜索引擎，回传：{ from, to, value } | null
 * 棋盘为可结构化克隆的普通二维数组，无需序列化第三方对象。
 */

import { searchBest } from "./domain/engine.js";

self.onmessage = (e) => {
  const { board, side, depth, timeMs } = e.data || {};
  const best = searchBest(board, side, depth, { timeMs });
  self.postMessage(best);
};
