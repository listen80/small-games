import { Node } from "./Base.js";

/**
 * 围绕中心点绘制旋转贴图（通用渲染辅助）
 * @param {CanvasRenderingContext2D} ctx
 * @param {Image} img 贴图
 * @param {number} cx 中心点 x（像素）
 * @param {number} cy 中心点 y（像素）
 * @param {number} w 贴图宽（像素）
 * @param {number} h 贴图高（像素）
 * @param {number} angle 弧度
 */
export function drawRotatedImage(ctx, img, cx, cy, w, h, angle) {
  if (!img) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

export class Spirit extends Node {
  #img = null;
  constructor({ x, y, w, h, z }, img) {
    super({ x, y, w, h, z });
    this.angle = 0; // 弧度；非 0 时围绕节点中心旋转绘制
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
    const w = ($rect.w || 1) * bs;
    const h = ($rect.h || 1) * bs;
    const x = $rect.x * bs;
    const y = $rect.y * bs;
    if (!this.angle) {
      ctx.drawImage(this.#img, x, y, w, h);
      return;
    }
    drawRotatedImage(ctx, this.#img, x + w / 2, y + h / 2, w, h, this.angle);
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
