/**
 * Man Down —— 游戏配置（供 Engine 读取）
 * 画布按「格子数 × 格子像素」推导：940×800，BOX_SIZE=1 即像素坐标。
 */
export const GAME_WIDTH = 940;
export const GAME_HEIGHT = 800;
export const BOX_SIZE = 1;

// 资源相对根目录（index.html 所在目录）
export const imgBase = "./images/";
export const audioBase = "./audio/";

// 资源清单：键名 → 相对 audio/、images/ 目录的文件名
export const imgList = {
  player1: 'player1.png',
  player2: 'player2.png',
  block: 'block.png',
  flip: 'flip.png',
  move: 'move.png',
  thorn: 'thorn.png',
};

export const audioList = {
  block: 'block.mp3',
  flip: 'flip.mp3',
  miss: 'miss.mp3',
  thorn: 'thorn.mp3',
};

/**
 * 关卡曲线：每关一组难度参数
 * - targetFrames：目标存活帧数（过关条件；按 60 帧/秒换算秒数）
 * - platformSpeed：平台每帧上移像素（负 = 向上），数值越大爬升越急
 * - spawnInterval：新平台生成间隔帧数
 * - weights：各类型平台占比阈值（累计概率），普通/移动/碎裂/翻转/刺砖
 */
export const LEVELS = [
  {
    level: 1,
    targetSeconds: 25,
    platformSpeed: -2.0,
    spawnInterval: 100,
    weights: { block: 0.50, move: 0.15, miss: 0.15, flip: 0.12, thorn: 0.08 },
  },
  {
    level: 2,
    targetSeconds: 30,
    platformSpeed: -2.4,
    spawnInterval: 85,
    weights: { block: 0.38, move: 0.18, miss: 0.18, flip: 0.14, thorn: 0.12 },
  },
  {
    level: 3,
    targetSeconds: 35,
    platformSpeed: -2.8,
    spawnInterval: 72,
    weights: { block: 0.28, move: 0.22, miss: 0.20, flip: 0.15, thorn: 0.15 },
  },
];

/** 帧率约定：存活时长按此换算帧数 */
export const FPS = 60;

