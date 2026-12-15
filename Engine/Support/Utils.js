/**
 * 引擎通用工具：数值、随机、几何与 AABB 碰撞
 */

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export const lerp = (a, b, t) => a + (b - a) * t;

export const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

/** [0, max) 随机浮点数 */
export const randFloat = (max = 1) => Math.random() * max;

/** [0, max) 随机整数 */
export const randInt = (max) => randFloat(max) | 0;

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

/** 标准朝向角度（度，从正上方起顺时针） */
export const DIR_ANGLE = { up: 0, right: 90, down: 180, left: 270 };

/**
 * 由目标朝向与贴图基准朝向，换算归一化旋转角（度，0~360）
 * @param {string} dir 目标朝向名 up/right/down/left
 * @param {string} [base] 贴图原始朝向名，默认 up
 * @returns {number} 旋转角（度，0~360）
 */
export function faceAngleDeg(dir, base = "up") {
  const target = DIR_ANGLE[dir] ?? 0;
  const baseAngle = DIR_ANGLE[base] ?? 0;
  return (((target - baseAngle) % 360) + 360) % 360;
}

/** 两矩形重叠区域（无重叠返回 null） */
export function overlap(a, b) {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const w = Math.min(a.x + a.w, b.x + b.w) - x;
  const h = Math.min(a.y + a.h, b.y + b.h) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}
