/**
 * pieceView.js —— 棋子 DOM 视图与高亮状态管理
 *
 * 每个棋子一个 div，定位用 CSS transform，圆心对齐交叉点。
 * 视图只渲染，不判断规则；坐标由 controller 下发。
 */

import { cellToPixel } from "./geometry.js";

export class PieceView {
  /**
   * @param {HTMLElement} layer 棋子层容器
   * @param {object} piece 棋子 {key,type,side,name}
   * @param {{width:number,height:number}} size 容器尺寸
   */
  constructor(layer, piece, size) {
    this.layer = layer;
    this.piece = piece;
    this.size = size || { width: 320, height: 320 * 10 / 8 };
    // 外层负责位移动画，内层负责缩放/选中，避免 transform 互相覆盖
    this.div = document.createElement("div");
    this.div.className = "piece";
    this.inner = document.createElement("div");
    this.inner.className = `piece-inner ${piece.side === 1 ? "red" : "black"}`;
    this.inner.textContent = piece.name;
    this.div.appendChild(this.inner);
    layer.appendChild(this.div);
  }

  /** 同步容器尺寸（响应式缩放时调用）。 */
  setSize(size) {
    this.size = size;
  }

  /** 移动到格子坐标。 */
  place(x, y) {
    const { px, py } = cellToPixel(x, y, this.size.width, this.size.height);
    this.div.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%)`;
  }

  setSelected(on) {
    this.inner.classList.toggle("selected", on);
  }

  remove() {
    this.div.remove();
  }

  show() {
    if (!this.div.parentNode) this.layer.appendChild(this.div);
  }
}

/** 可落点提示圆点层。 */
export class MoveHintLayer {
  constructor(layer) {
    this.layer = layer;
    this.hints = [];
  }

  clear() {
    this.hints.forEach((h) => h.remove());
    this.hints = [];
  }

  show(cells, size) {
    this.clear();
    for (const [x, y] of cells) {
      const { px, py } = cellToPixel(x, y, size.width, size.height);
      const wrap = document.createElement("div");
      wrap.className = "move-hint";
      wrap.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%)`;
      const dot = document.createElement("div");
      dot.className = "hint-dot";
      wrap.appendChild(dot);
      this.layer.appendChild(wrap);
      this.hints.push(wrap);
    }
  }
}
