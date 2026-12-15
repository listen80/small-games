/**
 * 方块形状常量（纯业务数据，不含渲染与随机）
 * 每块为 4 格，坐标 [{x, y}, ...]，以 [0,0] 为基准
 */
export const reverseArr = (arr) => arr.map(([x, y]) => [-x, y]);

// L
export const a1 = [[0, 0], [-1, 0], [1, 0], [1, 1]];

// Z
export const a2 = [[0, 0], [-1, 0], [0, 1], [1, 1]];

// T 土
export const a3 = [[0, 0], [-1, 0], [1, 0], [0, 1]];

// —— 长条
export const a4 = [[0, 0], [-1, 0], [1, 0], [2, 0]];

// 田
export const a5 = [[0, 0], [1, 0], [0, 1], [1, 1]];

// 方块类型表（含镜像 L / 镜像 Z）
export const BLOCK_TYPE = [a1, a2, a3, a4, a5, reverseArr(a1), reverseArr(a2)];
