/**
 * 引擎通用工具：数值、随机、几何与 AABB 碰撞
 */

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export const lerp = (a, b, t) => a + (b - a) * t;

export const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

/** [0, max) 随机整数 */
export const randInt = (max) => Math.random() * max | 0;

/** [min, max) 随机整数 */
export const randRange = (min, max) => min + randInt(max - min);

/** 从数组随机取一项 */
export const pick = (arr) => arr[randInt(arr.length)];

/**
 * 矩形对象：{ x, y, w, h }
 */
export function intersects(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/** 点是否在矩形内 */
export function pointIn(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** 两矩形重叠区域（无重叠返回 null） */
export function overlap(a, b) {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const w = Math.min(a.x + a.w, b.x + b.w) - x;
  const h = Math.min(a.y + a.h, b.y + b.h) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}
