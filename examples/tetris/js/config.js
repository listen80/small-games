/**
 * Tetris —— 游戏配置（供 Engine 读取）
 * 画布按「格子数 × 格子像素」推导：逻辑分辨率 628×589（BOX_SIZE=1 像素坐标）。
 */
export const GAME_WIDTH = 628;
export const GAME_HEIGHT = 589;
export const BOX_SIZE = 1;

// 俄罗斯方块本体参数
export const TETRIS_WIDTH = 10;
export const TETRIS_HEIGHT = 15;
export const TETRIS_SPEED = 400;   // 下落间隔（毫秒）

// 棋盘格几何（像素，BOX_SIZE=1 即像素）
export const BLOCK_SPACE = 4;      // 格间距 / 边距
export const BLOCK_SIDE = 35;     // 单格边长
export const BLOCK_TOTAL = BLOCK_SIDE + BLOCK_SPACE;

// 资源相对根目录（本游戏无图片/音频资源，清单留空）
export const imgBase = "./images/";
export const audioBase = "./audio/";

export const imgList = {};
export const audioList = {};
