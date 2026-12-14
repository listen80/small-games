/**
 * aiService.js —— AI 调度（controller 与搜索引擎之间的薄封装）
 *
 * 优先把搜索卸载到独立 Worker 后台线程，避免长搜索阻塞主线程交互；
 * 未注入 Worker 时回退主线程同步搜索（包一层 Promise，先让出一帧刷新 UI）。
 * 接口不变：calculate(board, side) → Promise<best>。
 *
 * 取消：内部代次令牌递增使旧回调失效；重开/悔棋/终局调用 cancel() 后，
 * 在途结果无论来自 Worker 还是主线程都会被丢弃。
 */

import { searchBest, TranspositionTable } from "../domain/engine.js";

export class AIService {
  /**
   * @param {{depth?:number, worker?:Worker|null, timeMs?:number}} [opts]
   */
  constructor({ depth = 3, worker = null, timeMs = 0 } = {}) {
    this.depth = depth;
    this.worker = worker;
    this.timeMs = timeMs;
    this.cache = new TranspositionTable();
    this._token = 0; // 代次令牌：递增使旧回调失效
  }

  setWorker(worker) {
    this.worker = worker;
  }

  /** 使所有在途搜索令牌失效（重开/悔棋/终局时调用），并清空主线程与 Worker 缓存避免串局。 */
  cancel() {
    this._token += 1;
    this.cache.clear();
    if (this.worker) this.worker.postMessage({ type: "reset" });
  }

  /** 释放 Worker（页面销毁时调用）。 */
  dispose() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }

  /**
   * 计算最佳着法。
   * @param {Array} board 棋盘二维数组
   * @param {1|-1} side 行动方
   * @returns {Promise<{from:[x,y],to:[x,y],value:number}|null>} 已取消时 resolve(null)
   */
  calculate(board, side) {
    const token = ++this._token;
    if (this.worker) return this._viaWorker(board, side, token);
    // 主线程同步搜索包一层 Promise，便于 controller 统一异步处理
    return new Promise((resolve) => {
      // 让浏览器先刷新一帧，避免长搜索阻塞点击反馈
      setTimeout(() => {
        if (token !== this._token) { resolve(null); return; }
        const best = searchBest(board, side, this.depth, { cache: this.cache, timeMs: this.timeMs });
        resolve(token === this._token ? best : null);
      }, 30);
    });
  }

  _viaWorker(board, side, token) {
    return new Promise((resolve) => {
      const worker = this.worker;
      const onMsg = (e) => {
        worker.removeEventListener("message", onMsg);
        resolve(token === this._token ? e.data : null);
      };
      const onErr = () => {
        worker.removeEventListener("message", onMsg);
        resolve(null);
      };
      worker.addEventListener("message", onMsg);
      worker.addEventListener("error", onErr, { once: true });
      worker.postMessage({ type: "search", board, side, depth: this.depth, timeMs: this.timeMs });
    });
  }
}
