import { Group } from "./Base.js";

/**
 * 兼容旧版：移动实体节点（碰撞辅助）
 * 注意：旧的全局碰撞耦合已剥离，碰撞请用 bounds()/intersects()
 */
export class Move extends Group {
  constructor({ x, y, w, h }, img) {
    super();
    this.rect({ x, y, w, h });
    this.img = img || null;
  }
}
