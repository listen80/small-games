import { Rect } from "./Rect.js";
import { intersects, pointIn } from "../Support/Utils.js";

/**
 * 节点基类
 * - 持有矩形（坐标/尺寸/层级 z）
 * - 生命周期：onAppear / onStep / onHide / onDestroy
 * - visible 控制是否绘制，enabled 控制是否步进
 */
export class Node {
  static boxSize = 30;
  #parent = null;
  #engine = null;
  #rect = { x: 0, y: 0, w: 0, h: 0 };

  constructor({ x = 0, y = 0, w = 0, h = 0, z = 0 } = {}) {
    this.#rect = new Rect({ x, y, w, h, z });
    this.visible = true;
    this.enabled = true;
    this.name = "";
  }

  move(rect) {
    const { x = 0, y = 0 } = rect;
    return { x: this.x + x, y: this.y + y, w: this.w, h: this.h };
  }

  rect(rect) {
    if (rect) this.#rect.set(rect);
    return this.#rect;
  }

  setParent(p) {
    this.#parent = p;
    this.#engine = p ? p.#engine : null;
  }

  parent() { return this.#parent; }

  remove() {
    if (this.#parent) this.#parent.removeChild(this);
  }

  getEngine() { return this.#engine; }

  setEngine(engine) {
    this.#engine = engine;
    this.onAppear?.(engine);
  }

  /** 矩形碰撞盒（像素，按 boxSize 换算前的格子坐标） */
  bounds() {
    const r = this.#rect;
    return { x: r.x, y: r.y, w: r.w, h: r.h };
  }

  /** 便捷访问 x/y/w/h（与 rect 同步） */
  get x() { return this.#rect.x; }
  set x(v) { this.#rect.x = v; }
  get y() { return this.#rect.y; }
  set y(v) { this.#rect.y = v; }
  get w() { return this.#rect.w; }
  set w(v) { this.#rect.w = v; }
  get h() { return this.#rect.h; }
  set h(v) { this.#rect.h = v; }

  intersects(other) { return intersects(this.bounds(), other.bounds()); }
  contains(x, y) { return pointIn(this.bounds(), x, y); }

  /** 生命周期钩子（子类覆盖） */
  onAppear(engine) {}
  onStep(controller, dt) {}
  onHide() {}
  onDestroy() {}

  step(controller, dt) {
    if (this.enabled) this.onStep?.(controller, dt);
  }

  draw(ctx) {}
}

export class Group extends Node {
  #children = [];

  constructor(...rest) {
    super();
    rest.forEach((child) => this.add(child));
  }

  size() { return this.#children.length; }

  children() { return [...this.#children]; }

  removeChild(child) {
    const index = this.#children.indexOf(child);
    if (index >= 0) {
      const [removed] = this.#children.splice(index, 1);
      removed.onHide?.();
      removed.onDestroy?.();
      removed.setParent(null);
    }
  }

  add(...children) {
    for (const child of children) {
      if (child && typeof child === "object") {
        child.setParent(this);
        this.#children.push(child);
      }
    }
  }

  /** 直接子级查找 */
  find(func) { return this.#children.find(func); }

  /** 按名字深度递归查找 */
  findByName(name) { return this.findDeep((c) => c.name === name); }

  /** 按类型深度递归查找 */
  findByType(Type) { return this.findDeep((c) => c instanceof Type); }

  findDeep(func) {
    for (const child of this.#children) {
      if (func(child)) return child;
      if (child instanceof Group) {
        const hit = child.findDeep(func);
        if (hit) return hit;
      }
    }
    return null;
  }

  /** 遍历全部后代（含自身可选） */
  forEachDeep(fn, includeSelf = false) {
    if (includeSelf) fn(this);
    this.#children.forEach((child) => {
      fn(child);
      if (child instanceof Group) child.forEachDeep(fn);
    });
  }

  reset() {
    [...this.#children].forEach((c) => this.removeChild(c));
  }

  step(controller, dt) {
    super.step(controller, dt);
    // 复制一份，避免步进过程中增删子级导致迭代异常
    [...this.#children].forEach((child) => child.step?.(controller, dt));
  }

  draw(ctx) {
    if (!this.visible) return;
    const rect = this.rect();
    const bs = Node.boxSize;
    ctx.save();
    ctx.translate(rect.x * bs, rect.y * bs);
    // 按 z 升序绘制
    [...this.#children]
      .sort((a, b) => (a.rect().z || 0) - (b.rect().z || 0))
      .forEach((child) => child.draw?.(ctx));
    ctx.restore();
  }

  setEngine(engine) {
    super.setEngine(engine);
    this.#children.forEach((child) => child.setEngine(engine));
  }
}
