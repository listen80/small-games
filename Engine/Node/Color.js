import { Node } from "./Base.js";

export class Color extends Node {
  #color = "";
  #gradient = null;
  constructor(pos, fill) {
    super(pos);
    this.val(fill);
  }
  val(fill) {
    if (fill && typeof fill === "object") {
      this.#color = "";
      this.#gradient = fill;
    } else {
      this.#color = fill || "";
      this.#gradient = null;
    }
  }
  _resolveGradient(ctx) {
    const g = this.#gradient;
    if (!g) return null;
    const bs = Node.boxSize;
    const stops = g.stops || [];
    let grad;
    if (g.type === "radial") {
      const [x0, y0, r0] = g.from;
      const [x1, y1, r1] = g.to;
      grad = ctx.createRadialGradient(
        x0 * bs, y0 * bs, (r0 || 0) * bs,
        x1 * bs, y1 * bs, (r1 || 0) * bs);
    } else {
      const [x0, y0] = g.from;
      const [x1, y1] = g.to;
      grad = ctx.createLinearGradient(x0 * bs, y0 * bs, x1 * bs, y1 * bs);
    }
    stops.forEach(([offset, color]) => grad.addColorStop(offset, color));
    return grad;
  }
  draw(ctx) {
    if (!this.visible) return;
    const $rect = this.rect();
    const bs = Node.boxSize;
    const grad = this._resolveGradient(ctx);
    ctx.fillStyle = grad || this.#color;
    ctx.fillRect($rect.x * bs, $rect.y * bs, $rect.w * bs, $rect.h * bs);
  }
}
