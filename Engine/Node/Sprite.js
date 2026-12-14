import { Node } from "./Base.js";

export class Spirit extends Node {
  #img = null;
  constructor({ x, y, w, h, z }, img) {
    super({ x, y, w, h, z });
    this.src(img);
  }
  src(img) { this.#img = img; }
  /** 当前贴图（旧代码读取 this.img） */
  get img() { return this.#img; }
  set img(v) { this.#img = v; }
  draw(ctx) {
    if (!this.visible || !this.#img) return;
    const $rect = this.rect();
    const bs = Node.boxSize;
    ctx.drawImage(this.#img, $rect.x * bs, $rect.y * bs,
      ($rect.w || 1) * bs, ($rect.h || 1) * bs);
  }
}

/**
 * 帧动画精灵
 * - 图集横向排列：frameW × frameH 一帧，frames 为帧序号数组
 * - fps 控制播放速度，loop 循环，默认播放
 */
export class Animation extends Spirit {
  /**
   * @param {object} pos { x,y,w,h,z }
   * @param {Image} img 图集
   * @param {object} opts { frameW, frameH, frames, fps, loop }
   */
  constructor(pos, img, opts = {}) {
    super(pos, img);
    this.frameW = opts.frameW || (pos.w || 1);
    this.frameH = opts.frameH || (pos.h || 1);
    this.frames = opts.frames || [0];
    this.fps = opts.fps || 8;
    this.loop = opts.loop !== false;
    this.frameIndex = 0;
    this._acc = 0;
    this.playing = true;
  }

  play() { this.playing = true; }
  pause() { this.playing = false; }
  setFrames(frames) { this.frames = frames; this.frameIndex = 0; }

  step(controller, dt) {
    super.step(controller, dt);
    if (!this.playing || this.frames.length <= 1) return;
    this._acc += dt;
    const interval = 1000 / this.fps;
    while (this._acc >= interval) {
      this._acc -= interval;
      this.frameIndex++;
      if (this.frameIndex >= this.frames.length) {
        if (this.loop) this.frameIndex = 0;
        else { this.frameIndex = this.frames.length - 1; this.pause(); }
      }
    }
  }

  draw(ctx) {
    if (!this.visible || !this.img) return;
    const $rect = this.rect();
    const bs = Node.boxSize;
    const frame = this.frames[this.frameIndex] ?? 0;
    ctx.drawImage(this.img,
      frame * this.frameW, 0, this.frameW, this.frameH,
      $rect.x * bs, $rect.y * bs, ($rect.w || 1) * bs, ($rect.h || 1) * bs);
  }
}
