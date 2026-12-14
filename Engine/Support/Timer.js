/**
 * 定时器：帧驱动的延时 / 间隔任务
 * - update(dt) 由引擎主循环每帧调用
 */
export default class Timer {
  constructor() {
    this._tasks = [];
  }

  /**
   * 延时执行一次
   * @param {Function} fn
   * @param {number} ms 延时毫秒
   * @returns {object} 任务句柄，可 cancel
   */
  setTimeout(fn, ms) {
    const task = { fn, delay: ms, elapsed: 0, repeat: false, done: false };
    this._tasks.push(task);
    return task;
  }

  /**
   * 间隔重复执行
   * @param {Function} fn
   * @param {number} ms 间隔毫秒
   * @returns {object} 任务句柄
   */
  setInterval(fn, ms) {
    const task = { fn, delay: ms, elapsed: 0, repeat: true, done: false };
    this._tasks.push(task);
    return task;
  }

  cancel(task) {
    const i = this._tasks.indexOf(task);
    if (i >= 0) this._tasks.splice(i, 1);
  }

  update(dt) {
    for (let i = this._tasks.length - 1; i >= 0; i--) {
      const t = this._tasks[i];
      t.elapsed += dt;
      if (t.elapsed >= t.delay) {
        t.fn();
        if (t.repeat) {
          t.elapsed = 0;
        } else {
          t.done = true;
          this._tasks.splice(i, 1);
        }
      }
    }
  }

  clear() { this._tasks = []; }
}
