import { Node } from "./Base.js";
import { faceAngleDeg } from "../Support/Utils.js";

/**
 * 贴图精灵（节点参数化封装，游戏侧只设属性，不直接操作 ctx）
 *
 * 可配置属性：
 * - `img`    贴图
 * - `angle`  旋转弧度；非 0 时围绕节点中心旋转绘制
 * - `opacity` 透明度 0~1，默认 1
 * - `sx/sy/sw/sh`  图集切片（源像素）；`sw/sh` 为 0 时整图绘制
 * - `fitSlice`  目标宽高跟随切片 `sw/sh`（源像素 1:1）；默认 false，目标尺寸取节点矩形 w/h
 * - `anchorY`  纵向锚定：`"top"`（默认，目标顶边对齐节点 y）/ `"bottom"`（目标底边对齐节点底边，高度变化时顶部自动偏移）
 * - `baseFace` 贴图基准朝向（up/right/down/left），配合 `setFace` 换算 angle
 */
export class Spirit extends Node {
  #img = null;
  constructor({ x, y, w, h, z, fitSlice = false, anchorY = "top" }, img) {
    super({ x, y, w, h, z });
    this.angle = 0;          // 弧度
    this.opacity = 1;        // 0~1
    this.sx = 0; this.sy = 0; this.sw = 0; this.sh = 0; // 图集切片（源像素）
    this.fitSlice = fitSlice;  // 目标尺寸跟随切片
    this.anchorY = anchorY;    // 纵向锚定方式
    this.face = "up";        // 当前朝向（方向名）
    this.baseFace = "up";    // 贴图原始朝向
    this.src(img);
  }
  src(img) { this.#img = img; }
  /** 当前贴图（旧代码读取 this.img） */
  get img() { return this.#img; }
  set img(v) { this.#img = v; }

  /**
   * 设置当前朝向，由基准朝向换算旋转角（不涉及 ctx）
   * @param {string} dir 方向名 up/right/down/left
   * @param {string} [base] 贴图基准朝向，缺省沿用 this.baseFace
   */
  setFace(dir, base) {
    if (base) this.baseFace = base;
    this.face = dir;
    this.angle = (faceAngleDeg(dir, this.baseFace) * Math.PI) / 180;
  }

  /** 切片绘制（内部实现，子类可覆写源切片取值） */
  _draw(ctx, img, dx, dy, dw, dh) {
    if (this.sw && this.sh) {
      ctx.drawImage(img, this.sx, this.sy, this.sw, this.sh, dx, dy, dw, dh);
    } else {
      ctx.drawImage(img, dx, dy, dw, dh);
    }
  }

  draw(ctx) {
    if (!this.visible || !this.#img) return;
    const $rect = this.rect();
    const bs = Node.boxSize;

    // 目标尺寸：fitSlice 时跟随切片源像素，否则取节点矩形
    let dw, dh;
    if (this.fitSlice && this.sw && this.sh) {
      dw = this.sw;
      dh = this.sh;
    } else {
      dw = ($rect.w || 1) * bs;
      dh = ($rect.h || 1) * bs;
    }
    const dx = $rect.x * bs;
    // 纵向锚定：bottom 时目标底边对齐节点矩形底边，顶部随高度自动偏移
    const dy = this.anchorY === "bottom"
      ? $rect.y * bs + ($rect.h || 1) * bs - dh
      : $rect.y * bs;

    ctx.save();
    if (this.opacity !== 1) ctx.globalAlpha = this.opacity;
    if (this.angle) {
      ctx.translate(dx + dw / 2, dy + dh / 2);
      ctx.rotate(this.angle);
      this._draw(ctx, this.#img, -dw / 2, -dh / 2, dw, dh);
    } else {
      this._draw(ctx, this.#img, dx, dy, dw, dh);
    }
    ctx.restore();
  }
}

/**
 * 帧动画精灵
 * - 图集横向排列：frameW × frameH 一帧，frames 为帧序号数组
 * - fps 控制播放速度，loop 循环；loop=false 播完触发 onComplete 一次
 */
export class Animation extends Spirit {
  /**
   * @param {object} pos { x,y,w,h,z }
   * @param {Image} img 图集
   * @param {object} opts { frameW, frameH, frames, fps, loop, onComplete }
   */
  constructor(pos, img, opts = {}) {
    super(pos, img);
    this.frameW = opts.frameW || (pos.w || 1);
    this.frameH = opts.frameH || (pos.h || 1);
    this.frames = opts.frames || [0];
    this.fps = opts.fps || 8;
    this.loop = opts.loop !== false;
    this.onComplete = opts.onComplete || null;
    this.frameIndex = 0;
    this._acc = 0;
    this.playing = true;
    this._completed = false;
  }

  play() { this.playing = true; }
  pause() { this.playing = false; }
  setFrames(frames) { this.frames = frames; this.frameIndex = 0; this._completed = false; }

  step(controller, dt) {
    super.step(controller, dt);
    if (!this.playing || this.frames.length <= 1) return;
    this._acc += dt;
    const interval = 1000 / this.fps;
    while (this._acc >= interval) {
      this._acc -= interval;
      this.frameIndex++;
      if (this.frameIndex >= this.frames.length) {
        if (this.loop) {
          this.frameIndex = 0;
        } else {
          this.frameIndex = this.frames.length - 1;
          this.pause();
          if (!this._completed) {
            this._completed = true;
            this.onComplete?.();
          }
        }
      }
    }
  }

  draw(ctx) {
    if (!this.visible || !this.img) return;
    const frame = this.frames[this.frameIndex] ?? 0;
    this.sx = frame * this.frameW;
    this.sy = 0;
    this.sw = this.frameW;
    this.sh = this.frameH;
    super.draw(ctx);
  }
}
