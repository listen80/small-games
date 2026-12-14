import { Node } from "./Base.js";
import { Text } from "./Text.js";

/**
 * 按钮节点：文本 + 可选背景，命中鼠标/触屏点击触发回调
 * 坐标/尺寸为逻辑格子坐标；点击坐标由 Canvas.toLogical 换算后判断
 */
export class Button extends Node {
  /**
   * @param {object} pos { x,y,w,h,z }
   * @param {string} label 文本
   * @param {object} opts { bg, color, size, onTap, enabled }
   */
  constructor(pos, label, opts = {}) {
    super(pos);
    this.onTap = opts.onTap || null;
    this._hover = false;
    this._bg = opts.bg ?? "rgba(255,255,255,0.15)";
    this.text = new Text(pos, label, {
      color: opts.color || "white",
      size: opts.size || 24,
      align: "center",
      baseline: "middle",
    });
  }

  /** 命中检测（逻辑坐标） */
  hitTest(x, y) { return this.contains(x, y); }

  /** 由场景/引擎在点击时调用 */
  tap(x, y) {
    if (!this.enabled || !this.visible) return;
    if (this.hitTest(x, y)) this.onTap?.(this);
  }

  draw(ctx) {
    if (!this.visible) return;
    const r = this.rect();
    const bs = Node.boxSize;
    ctx.fillStyle = this._bg;
    ctx.fillRect(r.x * bs, r.y * bs, r.w * bs, r.h * bs);
    this.text.draw(ctx);
  }
}

/** 面板：矩形容器，可容纳子节点 */
export class Panel extends Node {
  constructor(pos, opts = {}) {
    super(pos);
    this.bg = opts.bg ?? "rgba(0,0,0,0.6)";
    this.border = opts.border ?? null;
    this.children = [];
  }
  add(...nodes) { this.children.push(...nodes); }
  draw(ctx) {
    if (!this.visible) return;
    const r = this.rect();
    const bs = Node.boxSize;
    ctx.fillStyle = this.bg;
    ctx.fillRect(r.x * bs, r.y * bs, r.w * bs, r.h * bs);
    if (this.border) {
      ctx.strokeStyle = this.border;
      ctx.strokeRect(r.x * bs, r.y * bs, r.w * bs, r.h * bs);
    }
    this.children.forEach((c) => c.draw?.(ctx));
  }
}
