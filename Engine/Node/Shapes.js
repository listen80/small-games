import { Node } from "./Base.js";

/** 圆形图元（填充） */
export class Circle extends Node {
  constructor(pos, fill = "white", radius = 10) {
    super(pos);
    this.fill = fill;
    this.radius = radius;
  }
  draw(ctx) {
    if (!this.visible) return;
    const r = this.rect();
    const bs = Node.boxSize;
    ctx.fillStyle = this.fill;
    ctx.beginPath();
    ctx.arc(r.x * bs, r.y * bs, this.radius * bs, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** 描边圆（不填充，可用于选中标记 / 落点圈） */
export class OutlineCircle extends Node {
  constructor(pos, stroke = "lime", radius = 10, lineWidth = 2) {
    super(pos);
    this.stroke = stroke;
    this.radius = radius;
    this.lineWidth = lineWidth;
    this.fill = null;
  }
  draw(ctx) {
    if (!this.visible) return;
    const r = this.rect();
    const bs = Node.boxSize;
    ctx.strokeStyle = this.stroke;
    ctx.lineWidth = this.lineWidth;
    ctx.beginPath();
    ctx.arc(r.x * bs, r.y * bs, this.radius * bs, 0, Math.PI * 2);
    if (this.fill) { ctx.fillStyle = this.fill; ctx.fill(); }
    ctx.stroke();
  }
}

/** 线段图元 */
export class Line extends Node {
  constructor({ x1 = 0, y1 = 0, x2 = 0, y2 = 0 }, color = "white", width = 2) {
    super({ x: x1, y: y1 });
    this.from = { x: x1, y: y1 };
    this.to = { x: x2, y: y2 };
    this.color = color;
    this.width = width;
  }
  draw(ctx) {
    if (!this.visible) return;
    const bs = Node.boxSize;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = this.width;
    ctx.beginPath();
    ctx.moveTo(this.from.x * bs, this.from.y * bs);
    ctx.lineTo(this.to.x * bs, this.to.y * bs);
    ctx.stroke();
  }
}

/** 多边形图元（顶点数组 [{x,y}, ...]） */
export class Polygon extends Node {
  constructor(pos, points = [], fill = "white", stroke = null) {
    super(pos);
    this.points = points;
    this.fill = fill;
    this.stroke = stroke;
  }
  draw(ctx) {
    if (!this.visible || this.points.length < 3) return;
    const bs = Node.boxSize;
    ctx.beginPath();
    this.points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x * bs, p.y * bs);
      else ctx.lineTo(p.x * bs, p.y * bs);
    });
    ctx.closePath();
    if (this.fill) { ctx.fillStyle = this.fill; ctx.fill(); }
    if (this.stroke) { ctx.strokeStyle = this.stroke; ctx.stroke(); }
  }
}

/**
 * 矩形图元：填充 + 可选描边，坐标/尺寸为格子
 * opts: { fill, stroke, lineWidth, radius } radius > 0 为圆角
 */
export class Box extends Node {
  constructor(pos, opts = {}) {
    super(pos);
    this.fill = opts.fill ?? "white";
    this.stroke = opts.stroke ?? null;
    this.lineWidth = opts.lineWidth ?? 2;
    this.radius = opts.radius ?? 0;
  }
  _path(ctx, r, bs) {
    const x = r.x * bs, y = r.y * bs, w = r.w * bs, h = r.h * bs;
    const rad = this.radius * bs;
    ctx.beginPath();
    if (rad > 0) {
      const rr = Math.min(rad, w / 2, h / 2);
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    } else {
      ctx.rect(x, y, w, h);
    }
  }
  draw(ctx) {
    if (!this.visible) return;
    const r = this.rect();
    const bs = Node.boxSize;
    this._path(ctx, r, bs);
    if (this.fill) { ctx.fillStyle = this.fill; ctx.fill(); }
    if (this.stroke) {
      ctx.strokeStyle = this.stroke;
      ctx.lineWidth = this.lineWidth;
      ctx.stroke();
    }
  }
}

/** 圆角矩形（Box 的圆角别名，便于语义命名） */
export class RoundRect extends Box {
  constructor(pos, opts = {}) {
    super(pos, { ...opts, radius: opts.radius ?? 0.4 });
  }
}

/**
 * 进度条：外框 + 按比例(0~1)填充的内条
 * opts: { bg, bar, border, lineWidth, radius, ratio }
 * ratio 0~1；可运行时改 this.ratio
 */
export class ProgressBar extends Node {
  constructor(pos, opts = {}) {
    super(pos);
    this.bg = opts.bg ?? "rgba(0,0,0,0.6)";
    this.bar = opts.bar ?? "lime";
    this.border = opts.border ?? null;
    this.lineWidth = opts.lineWidth ?? 2;
    this.radius = opts.radius ?? 0;
    this.ratio = Math.min(1, Math.max(0, opts.ratio ?? 1));
  }
  /** 设置比例 0~1 */
  setRatio(v) { this.ratio = Math.min(1, Math.max(0, v)); }
  draw(ctx) {
    if (!this.visible) return;
    const r = this.rect();
    const bs = Node.boxSize;
    const x = r.x * bs, y = r.y * bs, w = r.w * bs, h = r.h * bs;
    const rad = this.radius * bs;

    // 背景槽
    ctx.beginPath();
    ctx.fillStyle = this.bg;
    if (rad > 0) {
      const rr = Math.min(rad, w / 2, h / 2);
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    } else ctx.rect(x, y, w, h);
    ctx.fill();

    // 填充条（按比例宽度）
    const fillW = w * this.ratio;
    if (fillW > 0) {
      ctx.beginPath();
      ctx.fillStyle = this.bar;
      ctx.fillRect(x, y, fillW, h);
    }
    // 外框
    if (this.border) {
      ctx.strokeStyle = this.border;
      ctx.lineWidth = this.lineWidth;
      if (rad > 0) {
        const rr = Math.min(rad, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
      } else ctx.rect(x, y, w, h);
      ctx.stroke();
    }
  }
}

/**
 * 网格盘：rows×cols 网格线，常用于棋盘 / 棋盘格背景
 * opts: { color, width, cell, background, altFill }
 * cell: 每格格子数；rows/cols: 行列数；altFill 棋盘交替底色
 */
export class Grid extends Node {
  constructor(pos, opts = {}) {
    super(pos);
    this.cols = opts.cols ?? 8;
    this.rows = opts.rows ?? 8;
    this.cell = opts.cell ?? 1;
    this.color = opts.color ?? "#888";
    this.width = opts.width ?? 1;
    this.background = opts.background ?? null;
    this.altFill = opts.altFill ?? null;
  }
  draw(ctx) {
    if (!this.visible) return;
    const r = this.rect();
    const bs = Node.boxSize;
    const x0 = r.x * bs, y0 = r.y * bs;
    const cw = this.cell * bs, ch = this.cell * bs;

    if (this.background) {
      ctx.fillStyle = this.background;
      ctx.fillRect(x0, y0, this.cols * cw, this.rows * ch);
    }
    if (this.altFill) {
      ctx.fillStyle = this.altFill;
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          if ((x ^ y) & 1) ctx.fillRect(x0 + x * cw, y0 + y * ch, cw, ch);
        }
      }
    }
    ctx.strokeStyle = this.color;
    ctx.lineWidth = this.width;
    ctx.beginPath();
    for (let x = 0; x <= this.cols; x++) {
      ctx.moveTo(x0 + x * cw, y0);
      ctx.lineTo(x0 + x * cw, y0 + this.rows * ch);
    }
    for (let y = 0; y <= this.rows; y++) {
      ctx.moveTo(x0, y0 + y * ch);
      ctx.lineTo(x0 + this.cols * cw, y0 + y * ch);
    }
    ctx.stroke();
  }
}
