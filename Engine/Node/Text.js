import { Node } from "./Base.js";

export class Text extends Node {
  #text = "";
  #style = {};
  constructor(pos, text, style = {}) {
    super(pos);
    this.#style = {
      size: style.size || 30,
      color: style.color || "white",
      align: style.align || "left",
      baseline: style.baseline || "top",
      font: style.font || "Arial",
      bold: style.bold !== false,
    };
    this.val(text);
  }
  val(text) { this.#text = text; }
  setStyle(partial = {}) { Object.assign(this.#style, partial); }
  draw(ctx) {
    if (!this.visible) return;
    const $rect = this.rect();
    const bs = Node.boxSize;
    const s = this.#style;
    ctx.fillStyle = s.color;
    ctx.font = `${s.bold ? "bold " : ""}${s.size}px ${s.font}`;
    ctx.textAlign = s.align;
    ctx.textBaseline = s.baseline;
    ctx.fillText(this.#text, $rect.x * bs, $rect.y * bs);
  }
}
