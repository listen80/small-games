/**
 * 简单碰撞检测：分组/掩码 + 碰撞回调
 * - group：所属分组（位掩码，如 1 << 0）
 * - mask：可碰撞的分组掩码
 * - 场景每帧收集动态实体后调用 Collision.detect(entities)
 */
import { intersects } from "./Utils.js";

export default class Collision {
  /**
   * 遍历实体两两检测，触发 onEnter/onStay/onLeave
   * @param {Array} entities 含 bounds/group/mask 的实体
   */
  static detect(entities) {
    const pairs = new Set();
    for (let i = 0; i < entities.length; i++) {
      const a = entities[i];
      for (let j = i + 1; j < entities.length; j++) {
        const b = entities[j];
        if (!Collision._match(a, b)) continue;
        const hit = intersects(a.bounds(), b.bounds());
        const key = Collision._pairKey(a, b);
        pairs.add(key);

        if (hit) {
          if (!Collision._hasPair(a, b)) {
            a.onEnter?.(b);
            b.onEnter?.(a);
          }
          a.onStay?.(b);
          b.onStay?.(a);
          Collision._markPair(a, b);
        } else {
          if (Collision._hasPair(a, b)) {
            a.onLeave?.(b);
            b.onLeave?.(a);
            Collision._unmarkPair(a, b);
          }
        }
      }
    }
  }

  static _match(a, b) {
    const ga = a.group ?? 1, gb = b.group ?? 1;
    const ma = a.mask ?? -1, mb = b.mask ?? -1;
    return (ga & mb) !== 0 && (gb & ma) !== 0;
  }

  static _pairKey(a, b) { return a === b ? "" : `${a.name || a.constructor.name}@${b.name || b.constructor.name}`; }

  static _hasPair(a, b) {
    return (a._collidingWith && a._collidingWith.has(b)) || false;
  }

  static _markPair(a, b) {
    a._collidingWith = a._collidingWith || new Set();
    b._collidingWith = b._collidingWith || new Set();
    a._collidingWith.add(b);
    b._collidingWith.add(a);
  }

  static _unmarkPair(a, b) {
    a._collidingWith?.delete(b);
    b._collidingWith?.delete(a);
  }
}
