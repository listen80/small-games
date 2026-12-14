export class Ease {
  /**
   * @param {Object} data { duration, timing }
   */
  constructor(data = {}) {
    this.duration = data.duration ?? 300;
    this.timing = data.timing ?? Ease.linear;
    this.finished = false;
  }

  static linear(t) { return t; }
  static quadIn(t) { return t * t; }
  static quadOut(t) { return t * (2 - t); }
  static quadInOut(t) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; }
  static cubicIn(t) { return t * t * t; }
  static cubicOut(t) { return 1 - Math.pow(1 - t, 3); }
  static bounceOut(t) {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  }

  /**
   * 创建补间
   * @param {Object} target 目标对象
   * @param {Object} to 目标属性键值
   * @param {Object} opts { duration, timing, onUpdate, onComplete }
   */
  to(target, to, opts = {}) {
    this.opts = opts;
    this.duration = opts.duration ?? this.duration;
    this.timing = opts.timing ?? this.timing;
    this.from = {};
    this.elapsed = 0;
    this.to = to;
    this.target = target;
    this.finished = false;
    for (const key in to) this.from[key] = target[key];
    return this;
  }

  update(dt) {
    if (this.finished) return;
    this.elapsed += dt;
    let t = this.elapsed / this.duration;
    if (t >= 1) t = 1;
    const eased = this.timing(t);

    for (const key in this.to) {
      const start = this.from[key];
      const end = this.to[key];
      this.target[key] = start + (end - start) * eased;
    }
    this.opts.onUpdate?.(this.target);

    if (t >= 1) {
      this.finished = true;
      this.opts.onComplete?.(this.target);
    }
  }
}
