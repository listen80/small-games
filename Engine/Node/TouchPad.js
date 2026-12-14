import { Node } from "./Base.js";

/**
 * 虚拟按键按钮（触屏）
 * - 位置/尺寸为「像素」，绘制时按 boxSize 换算到引擎格子坐标系
 * - 按下/抬起向 Controller 注入对应逻辑键，支持多点同时按住
 */
export class VirtualButton extends Node {
  /**
   * @param {object} opts
   * @param {number} opts.x 像素
   * @param {number} opts.y 像素
   * @param {number} opts.size 边长（像素）
   * @param {string} opts.key 注入到 Controller 的逻辑键名
   * @param {object} [opts.ext] { label, bg, activeBg, color, radius }
   */
  constructor({ x, y, size, key, ext = {} }) {
    const bs = Node.boxSize;
    super({ x: x / bs, y: y / bs, w: size / bs, h: size / bs });
    this.key = key;
    this.px = x;
    this.py = y;
    this.size = size;
    this.label = ext.label || "";
    this.bg = ext.bg ?? "rgba(255,255,255,0.18)";
    this.activeBg = ext.activeBg ?? "rgba(255,255,255,0.45)";
    this.color = ext.color || "#fff";
    this.labelSize = ext.labelSize || 22;
    this.radius = ext.radius ?? 12;
    this._active = false;
    this._touchIds = new Set();
  }

  /** 命中检测（逻辑/像素坐标，传入的是像素） */
  hitTest(px, py) {
    return px >= this.px && px <= this.px + this.size &&
           py >= this.py && py <= this.py + this.size;
  }

  /** 手指按下：记录触点并注入按键 */
  press(controller, touchId) {
    this._touchIds.add(touchId);
    this._active = true;
    controller.setVirtual(this.key, true);
  }

  /** 手指抬起/移出：移除触点，全部离开后释放按键 */
  release(controller, touchId) {
    this._touchIds.delete(touchId);
    if (this._touchIds.size === 0) {
      this._active = false;
      controller.setVirtual(this.key, false);
    }
  }

  draw(ctx) {
    if (!this.visible) return;
    ctx.fillStyle = this._active ? this.activeBg : this.bg;
    this._roundRect(ctx, this.px, this.py, this.size, this.size, this.radius);
    ctx.fill();
    if (this.label) {
      ctx.fillStyle = this.color;
      ctx.font = `bold ${this.labelSize}px Arial`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.label, this.px + this.size / 2, this.py + this.size / 2);
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
}

/**
 * 方向盘布局容器
 * - 左侧方向十字键 / 右侧动作键；内部按像素布局，适配像素坐标与格子坐标游戏
 * - 自动绑定 canvas 触屏事件，触点换算成像素坐标后分发给按钮
 * - 仅在触屏设备（controller.isTouch）下显示与响应
 */
export class TouchPad extends Node {
  /**
   * @param {object} opts
   * @param {number} opts.logicalW 游戏逻辑宽度（格子，需 ×boxSize 得像素）
   * @param {number} opts.logicalH 游戏逻辑高度（格子）
   * @param {Array<{key,label,dir?}>} opts.dpad 方向键：dir ∈ up/down/left/right
   * @param {Array<{key,label}>} [opts.actions] 动作键（右侧）
   * @param {number} [opts.btn] 按钮边长（像素）
   * @param {Array<{key,label,dir}>} [opts.dpad2] 第二套方向键（双人模式，右上布局）
   */
  constructor(opts = {}) {
    const bs = Node.boxSize;
    const logicalW = opts.logicalW || 940;
    const logicalH = opts.logicalH || 800;
    super({ x: 0, y: 0, w: logicalW, h: logicalH });

    this.pxW = logicalW * bs;
    this.pxH = logicalH * bs;
    this.buttons = [];
    this._bound = false;
    this._controller = null;

    const btn = opts.btn ?? 64;
    const gap = 8;
    const margin = 20;
    const step = btn + gap;

    // 左侧十字：以十字中心为基准，行列偏移排布，避免重叠
    const leftCX = margin + btn + gap;
    const leftCY = this.pxH - btn - margin - btn - gap - btn;
    const crossAt = (cx, cy) => ({
      up:    { x: cx,             y: cy - step },
      down:  { x: cx,             y: cy + step },
      left:  { x: cx - step,       y: cy },
      right: { x: cx + step,       y: cy },
    });
    const cross = crossAt(leftCX, leftCY);
    (opts.dpad || []).forEach((d) => {
      const p = cross[d.dir];
      if (!p) return;
      this._add(d.key, d.label, p.x, p.y, btn);
    });

    // 第二套方向键：右上布局（双人 2P）
    if (opts.dpad2) {
      const rightCX = this.pxW - margin - btn - gap;
      const rightCY = margin + btn + gap;
      const cross2 = crossAt(rightCX, rightCY);
      opts.dpad2.forEach((d) => {
        const p = cross2[d.dir];
        if (!p) return;
        this._add(d.key, d.label, p.x, p.y, btn);
      });
    }

    // 右侧动作键：右下纵向排列
    actionsLayout(opts.actions || [], this.pxW, this.pxH, btn, gap, margin)
      .forEach((a) => this._add(a.key, a.label, a.x, a.y, a.size));
  }

  _add(key, label, x, y, size) {
    const b = new VirtualButton({ x, y, size, key, ext: { label } });
    this.buttons.push(b);
    return b;
  }

  onAppear(engine) {
    this._controller = engine.controller;
    this.visible = !!engine.controller.isTouch;
    if (this._bound || !this.visible) return;
    this._bound = true;

    const canvas = engine.canvaser.canvas;
    const toPx = (clientX, clientY) => {
      const p = engine.canvaser.toLogical(clientX, clientY);
      const bs = Node.boxSize;
      return { x: p.x * bs, y: p.y * bs };
    };

    this._handle = (phase, e) => {
      if (!this.visible) return;
      if (e.cancelable) e.preventDefault();
      const src = phase === "end" || phase === "cancel" ? e.changedTouches : e.touches;
      const touches = [...src].map((t) => {
        const p = toPx(t.clientX, t.clientY);
        return { identifier: t.identifier, x: p.x, y: p.y };
      });
      for (const t of touches) {
        if (phase === "end" || phase === "cancel") {
          this.buttons.forEach((b) => b.release(this._controller, t.identifier));
        } else {
          const btn = this.buttons.find((b) => b.visible && b.hitTest(t.x, t.y));
          if (btn) btn.press(this._controller, t.identifier);
        }
      }
    };

    this._onStart = (e) => this._handle("start", e);
    this._onMove = (e) => this._handle("move", e);
    this._onEnd = (e) => this._handle("end", e);
    this._onCancel = (e) => this._handle("cancel", e);

    canvas.addEventListener("touchstart", this._onStart, { passive: false });
    canvas.addEventListener("touchmove", this._onMove, { passive: false });
    canvas.addEventListener("touchend", this._onEnd);
    canvas.addEventListener("touchcancel", this._onCancel);
  }

  onHide() {
    this._controller?.releaseVirtual();
  }

  step() {}

  draw(ctx) {
    if (!this.visible) return;
    this.buttons.forEach((b) => b.draw(ctx));
  }
}

/** 右侧动作键布局：从右下向上纵向排；动作键可独立尺寸 */
function actionsLayout(actions, pxW, pxH, btn, gap, margin) {
  let y = pxH - btn - margin - btn;
  return actions.map((a) => {
    const size = a.size || btn;
    const item = {
      key: a.key,
      label: a.label,
      size,
      x: pxW - size - margin,
      y,
    };
    y -= size + gap;
    return item;
  });
}
