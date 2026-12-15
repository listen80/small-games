/**
 * 平台基类（Engine Group 派生，内部持 Spirit 贴图子节点）
 *  - 持有像素坐标 x/y/w/h（本游戏 BOX_SIZE=1，rect 即像素）
 *  - 每帧向上移动，移出画布顶部后隐藏
 *  - 切片 / 透明度由节点参数承载；子类只覆写 _updateSprite 设置切片
 */
import { Group, Spirit, pick } from "Engine";

// 全局可调参数
export const BLOCK_W = 200;      // 平台贴图宽
export const BLOCK_H = 32;       // 平台贴图高（单帧）
export const PLATFORM_SPEED = -2; // 平台每帧上移像素（负 = 向上）

export class Line extends Group {
  /**
   * @param {number} x 横坐标
   * @param {number} y 纵坐标，缺省落到底部
   * @param {number} w 宽，缺省 BLOCK_W
   * @param {number} h 高，缺省 BLOCK_H
   */
  constructor(x, y, w, h, speed) {
    super();
    this.x = x;
    this.y = y || 800;
    this.w = w || BLOCK_W;
    this.h = h || BLOCK_H;
    this.vy = speed || PLATFORM_SPEED;
    this.type = 'line';
    this.audioKey = null;
    this.sprite = new Spirit({ x: 0, y: 0, w: this.w, h: this.h }, null);
    this.add(this.sprite);
  }

  get img() { return this.sprite.img; }
  set img(v) { this.sprite.src(v); }

  /** 播放自身绑定的音效（走引擎 Sound） */
  playAudio() {
    if (!this.audioKey) return;
    this.getEngine().renderRoot.playAudio(this.audioKey);
  }

  step(controller, dt, flag) {
    this.y += this.vy;
    this.visible = this.y + this.h > 0;
    this._updateSprite(flag);
  }

  /** 设置贴图切片（源像素）；子类覆写以选择帧 */
  _updateSprite() {
    this.sprite.sx = 0;
    this.sprite.sy = 0;
    this.sprite.sw = this.w;
    this.sprite.sh = this.h;
    this.sprite.opacity = 1;
  }
}

// ---------------------------------------------------------------------------
// 普通砖：静止平台（贴图 200×64，上半帧为完整砖）
export class BLock extends Line {
  constructor(x, y, speed) {
    super(x, y, undefined, undefined, speed);
    this.type = 'block';
  }
}

// ---------------------------------------------------------------------------
// 移动砖：左右漂移，贴图 200×128 共 4 帧（每帧高 32）
export class Move extends Line {
  constructor(x, y, speed) {
    super(x, y, undefined, undefined, speed);
    this.type = 'move';
    this.vx = pick([3, -3]);
  }

  _updateSprite(flag) {
    let offset = this.vx === 3 ? 2 : 0;
    if (flag) offset += 1;
    this.sprite.sx = 0;
    this.sprite.sy = offset * 32;
    this.sprite.sw = BLOCK_W;
    this.sprite.sh = BLOCK_H;
    this.sprite.opacity = 1;
  }
}

// ---------------------------------------------------------------------------
// 刺砖：危险平台，站上持续扣血
export class Thorn extends Line {
  constructor(x, y, speed) {
    super(x, y, undefined, undefined, speed);
    this.type = 'thorn';
  }
}

// ---------------------------------------------------------------------------
// 碎裂砖：踩上后短暂停留碎裂，人物随之坠落（贴图下半帧 y=32）
export class Miss extends Line {
  constructor(x, y, speed) {
    super(x, y, undefined, undefined, speed);
    this.type = 'miss';
    this.time = 80;       // 碎裂剩余帧数
    this.mans = [];       // 站在本砖上的人物
    this.remove = false;
  }

  /** 标记即将碎裂，并记录踩到它的人物 */
  fade(man) {
    if (!this.remove) this.playAudio();
    this.remove = true;
    this.mans.push(man);
  }

  _updateSprite() {
    this.sprite.sx = 0;
    this.sprite.sy = 32;
    this.sprite.sw = BLOCK_W;
    this.sprite.sh = BLOCK_H;
  }

  step(controller, dt, flag) {
    super.step(controller, dt, flag);
    if (this.remove) {
      this.time--;
      if (this.time) {
        this.sprite.opacity = this.time / 100;
      } else {
        // 碎裂完成：松开人物并通知场景移除自己
        this.mans.forEach((man) => {
          if (man.line === this) man.toDown();
        });
        this.getEngine().renderRoot.removeLine(this);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 翻转砖：被踩后弹射人物，贴图 4 状态帧循环（帧高动态 32/23/32/43，底边锚定）
// 帧表：源切片 sy / sh；目标高跟随切片（fitSlice），底边对齐平台底边（anchorY=bottom）
const FLIP_FRAMES = [
  { sy: 0,  sh: 32 },
  { sy: 32, sh: 23 },
  { sy: 0,  sh: 32 },
  { sy: 56, sh: 43 },
];
export class Flip extends Line {
  constructor(x, y, speed) {
    super(x, y, undefined, undefined, speed);
    this.type = 'flip';
    this.status = 0;
    this.tick = 0;
    this.mans = [];
    this.live = 0;
    this._updateSprite();
  }

  /** 触发弹射，记录人物并播放音效 */
  active(man) {
    if (!this.live) this.playAudio();
    this.live = 1;
    this.mans.push(man);
  }

  _updateSprite() {
    const f = FLIP_FRAMES[this.status % FLIP_FRAMES.length];
    this.sprite.sx = 0;
    this.sprite.sy = f.sy;
    this.sprite.sw = BLOCK_W;
    this.sprite.sh = f.sh;
    this.sprite.fitSlice = true;
    this.sprite.anchorY = "bottom";
    this.sprite.opacity = 1;
  }

  step(controller, dt, flag) {
    super.step(controller, dt, flag);
    if (this.live) {
      if (++this.tick % 2 === 0) this.status++;
      if (this.status === 4) {
        this.live = 0;
        this.status = 0;
      }
      this._updateSprite();
    }
  }
}
