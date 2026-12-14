/**
 * aiService.js —— AI 调度（controller 与搜索引擎之间的薄封装）
 *
 * 默认在主线程调用 domain/engine 搜索；搜索较快时避免 Worker 通信复杂度。
 * 预留 setWorker(worker) 接口：若后续接入独立 Worker，可把搜索卸载到后台线程，
 * 接口不变（calculate(board, side, depth) → Promise<best>）。
 */

import { searchBest } from "../domain/engine.js";

export class AIService {
  constructor({ depth = 3 } = {}) {
    this.depth = depth;
    this.worker = null;
    this.cache = new Map();
    this._pending = null;
  }

  setWorker(worker) {
    this.worker = worker;
  }

  /**
   * 计算最佳着法。
   * @param {Array} board 棋盘二维数组
   * @param {1|-1} side 行动方
   * @returns {Promise<{from:[x,y],to:[x,y],value:number}|null>}
   */
  calculate(board, side) {
    if (this.worker) return this._viaWorker(board, side);
    // 主线程同步搜索包一层 Promise，便于 controller 统一异步处理
    return new Promise((resolve) => {
      // 让浏览器先刷新一帧，避免长搜索阻塞点击反馈
      setTimeout(() => {
        const best = searchBest(board, side, this.depth, { cache: this.cache });
        resolve(best);
      }, 30);
    });
  }

  _viaWorker(board, side) {
    return new Promise((resolve) => {
      const worker = this.worker;
      const onMsg = (e) => {
        worker.removeEventListener("message", onMsg);
        resolve(e.data);
      };
      worker.addEventListener("message", onMsg);
      worker.postMessage({ board, side, depth: this.depth });
    });
  }
}
