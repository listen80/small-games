/**
 * evaluate.js —— 局面静态估值（纯逻辑，无 DOM、无 Worker）
 *
 * 估值以「side=1 红方」为正视角；双方特征分别统计后做差，对称开局估值为 0。
 * 特征构成：
 *  1. 子力 Material：PIECE_VALUE 基线（吃子排序沿用）。
 *  2. 位置分 PSQ：按兵种镜像取表。
 *  3. 机动性 Mobility：车/马/炮/兵的合法可走格数，奖励子力出动与开放位。
 *  4. 兵态：过河兵奖励、中路兵加成。
 *  5. 九宫防御：双仕齐全、双相齐全各给完整防御奖励。
 *  6. 中路控制：非兵棋子占据中路(x∈3..5)给小奖励。
 *  7. 被将军惩罚：叶子局面己方被将军扣分，避免静止搜索无视杀机。
 *
 * 所有权重集中在 WEIGHTS，便于按对局结果调参；机动只统计 c/m/p/z，控制叶子开销。
 */

import { PIECE_VALUE, psqValue } from "./piece.js";
import { legalMoves, isInCheck } from "./rules.js";
import { ROWS, COLS } from "./board.js";

/** 可调估值权重（相对兵=100 的分制）。 */
export const WEIGHTS = {
  mobility: 2,        // 每机动一格
  pawnCrossed: 14,    // 过河兵每枚
  pawnCenter: 6,      // 中路兵每枚
  defenseFull: 12,    // 双仕 / 双相 齐全每份
  centerPiece: 3,      // 非兵棋子占中路每枚
  checkPenalty: 18,   // 被将军叶子扣分
};

/** 参与机动性统计的兵种（仕/相/帅活动范围由规则限制，不计机动）。 */
const MOBILITY_TYPES = new Set(["c", "m", "p", "z"]);

const inCenter = (x) => x >= 3 && x <= 5;

/**
 * 统计单方累计估值（该方正视角，越大越优）。
 * @param {Array} board 棋盘二维数组
 * @param {1|-1} side 统计方
 */
function sideScore(board, side) {
  let material = 0;
  let psq = 0;
  let mobility = 0;
  let pawnCrossed = 0;
  let pawnCenter = 0;
  let centerPieces = 0;
  let advisors = 0;
  let elephants = 0;

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const p = board[y][x];
      if (!p || p.side !== side) continue;

      material += PIECE_VALUE[p.type];
      psq += psqValue(p.type, side, x, y);

      if (MOBILITY_TYPES.has(p.type)) {
        mobility += legalMoves(p.type, x, y, side, board).length;
      }

      if (p.type === "z") {
        const crossed = side === 1 ? y <= 4 : y >= 5;
        if (crossed) pawnCrossed++;
        if (inCenter(x)) pawnCenter++;
      } else if (inCenter(x)) {
        centerPieces++;
      }

      if (p.type === "s") advisors++;
      else if (p.type === "x") elephants++;
    }
  }

  const defense = (advisors === 2 ? WEIGHTS.defenseFull : 0)
    + (elephants === 2 ? WEIGHTS.defenseFull : 0);
  const check = isInCheck(side, board) ? WEIGHTS.checkPenalty : 0;

  return material
    + psq
    + mobility * WEIGHTS.mobility
    + pawnCrossed * WEIGHTS.pawnCrossed
    + pawnCenter * WEIGHTS.pawnCenter
    + centerPieces * WEIGHTS.centerPiece
    + defense
    - check;
}

/**
 * 静态估值：红方为正、黑方为负。
 * @param {Array} board 棋盘二维数组
 * @returns {number}
 */
export function evaluate(board) {
  return sideScore(board, 1) - sideScore(board, -1);
}

/**
 * 局面评分（指定行动方视角）。
 * @param {Array} board
 * @param {1|-1} side
 */
export function evaluateSide(board, side) {
  return side === 1 ? evaluate(board) : -evaluate(board);
}
