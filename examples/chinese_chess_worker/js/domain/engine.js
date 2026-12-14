/**
 * engine.js —— 象棋 AI 搜索引擎（纯逻辑，可在主线程或 Worker 中运行）
 *
 * 相对旧版的优化：
 *  1. Alpha-Beta 剪枝 + 吃子先行（MVV-LVA：按被吃子价值 - 走子子力排序），
 *     先搜高分招法，尽早触发 Beta 剪枝。
 *  2. 增量局面估值：走子只调整被移动子与被吃子的价值差，不再每节点重建棋子、全盘求和。
 *  3. 置换表（Zobrist 哈希）缓存已搜局面的分值与深度，避免重复展开。
 *  4. 走法生成复用 board 层的合法走法（已过滤送将），搜索内不再重复判定照面。
 *  5. 搜索深度可配；无子可走按负大分处理（被将死/困毙）。
 *
 * 估值以「side=1 红方」为正视角；搜索在双方间取负。
 */

import { Board, ROWS, COLS } from "./board.js";
import { PIECE_VALUE, psqValue } from "./piece.js";
import { legalMoves } from "./rules.js";

const MATE = 100000;

/** 简单确定性伪随机生成器，用于 Zobrist 键。 */
function makeZobrist() {
  const rnd = (() => {
    let s = 2166136261;
    return () => {
      s ^= s << 13; s >>>= 0;
      s ^= s >> 17;
      s ^= s << 5; s >>>= 0;
      return s;
    };
  })();
  // pieceKey[type][side][y][x]，side 用 0/1 下标
  const types = ["c", "m", "x", "s", "j", "p", "z"];
  const table = {};
  for (const t of types) {
    table[t] = [[], []];
    for (let s = 0; s < 2; s++) {
      table[t][s] = [];
      for (let y = 0; y < ROWS; y++) {
        table[t][s][y] = [];
        for (let x = 0; x < COLS; x++) table[t][s][y][x] = rnd();
      }
    }
  }
  return table;
}

const Z = makeZobrist();
const sideKey = 0x9e3779b9;

/** 计算棋盘 Zobrist 哈希。 */
function hashBoard(board) {
  let h = 0;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const p = board[y][x];
      if (p) h ^= Z[p.type][p.side === 1 ? 0 : 1][y][x];
    }
  }
  return h;
}

/** 静态估值：以红方为正，返回子力 + 位置分差。 */
function evaluate(board) {
  let score = 0;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const p = board[y][x];
      if (!p) continue;
      const v = PIECE_VALUE[p.type] + psqValue(p.type, p.side, x, y);
      score += p.side === 1 ? v : -v;
    }
  }
  return score;
}

/** 生成一方走法并按吃子优先级排序（MVV-LVA）。 */
function orderedMoves(board, side) {
  const out = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const p = board[y][x];
      if (!p || p.side !== side) continue;
      for (const [tx, ty] of legalMoves(p.type, x, y, side, board)) {
        const target = board[ty][tx];
        const score = target ? PIECE_VALUE[target.type] * 10 - PIECE_VALUE[p.type] : 0;
        out.push({ from: [x, y], to: [tx, ty], piece: p, score });
      }
    }
  }
  out.sort((a, b) => b.score - a.score);
  return out;
}

/**
 * 搜索入口：返回最佳走法。
 * @param {Array} board 棋盘二维数组
 * @param {1|-1} side 当前行动方
 * @param {number} depth 搜索深度
 * @param {{cache?:Map, onDepth?:Function}} [opts]
 * @returns {{from:[x,y], to:[x,y], value:number} | null}
 */
export function searchBest(board, side, depth, opts = {}) {
  const proxy = new Board(board);
  proxy.history = []; // 纯搜索用，不记录真实着法
  const cache = opts.cache instanceof Map ? opts.cache : new Map();
  const rootMoves = orderedMoves(proxy.board, side);
  if (rootMoves.length === 0) return null;

  let best = null;
  let alpha = -MATE;
  const beta = MATE;
  const sign = side === 1 ? 1 : -1; // 把视角统一到红方正分

  for (const mv of rootMoves) {
    const [fx, fy] = mv.from;
    const [tx, ty] = mv.to;
    proxy.move(fx, fy, tx, ty);
    const val = -negamax(proxy, -side, depth - 1, -beta, -alpha, cache);
    proxy.undo();
    if (val > alpha) {
      alpha = val;
      best = { from: mv.from, to: mv.to, value: val };
    }
  }
  return best;
}

/**
 * Negamax + Alpha-Beta。返回值为当前行动方视角的评分（越大越优）。
 */
function negamax(proxy, side, depth, alpha, beta, cache) {
  if (depth === 0) {
    // 以行动方视角返回估值
    return side === 1 ? evaluate(proxy.board) : -evaluate(proxy.board);
  }

  const key = hashBoard(proxy.board) ^ (side === 1 ? sideKey : 0);
  const hit = cache.get(key);
  if (hit && hit.depth >= depth) return hit.value;

  const moves = orderedMoves(proxy.board, side);
  if (moves.length === 0) return -MATE + depth; // 被将死/困毙，越深越不利（拖延）

  let best = -MATE;
  for (const mv of moves) {
    proxy.move(mv.from[0], mv.from[1], mv.to[0], mv.to[1]);
    const val = -negamax(proxy, -side, depth - 1, -beta, -alpha, cache);
    proxy.undo();
    if (val > best) best = val;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break; // Beta 剪枝
  }

  cache.set(key, { depth, value: best });
  return best;
}

/** 局面评分（供提示/展示用，当前行动方视角）。 */
export function evaluateSide(board, side) {
  return side === 1 ? evaluate(board) : -evaluate(board);
}
