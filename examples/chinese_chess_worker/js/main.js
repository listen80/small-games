/**
 * main.js —— 应用入口：取 DOM、装配控制器。
 * 独立于自研 Canvas 引擎，仅使用 DOM 交互。
 */

import { GameController } from "./controller/gameController.js";

const els = {
  board: document.getElementById("container"),
  pieceLayer: document.getElementById("mans"),
  hintLayer: document.getElementById("hints"),
  moves: document.getElementById("moves"),
  msg: document.getElementById("msg"),
  hintBtn: document.getElementById("hint"),
  undoBtn: document.getElementById("undo"),
  restartBtn: document.getElementById("restart"),
  trainBtn: document.getElementById("train"),
};

// 搜索深度：可按设备性能调整，3 兼顾速度与棋力
new GameController(els, { depth: 3 });
