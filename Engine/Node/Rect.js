export class Rect {
  constructor(rect) {
    if (rect) this.set(rect);
  }
  set({ x, y, z = 0, w, h }) {
    this.z = z;
    if (typeof x === "number") this.x = x;
    if (typeof y === "number") this.y = y;
    if (typeof w === "number") this.w = w;
    if (typeof h === "number") this.h = h;
  }
  multi(n) { this.x *= n; this.y *= n; this.w *= n; this.h *= n; }
  add(rect) {
    const { x = 0, y = 0 } = rect;
    this.x += x; this.y += y;
  }
  equal(rect) { return this.x === rect.x && this.y === rect.y; }
}
