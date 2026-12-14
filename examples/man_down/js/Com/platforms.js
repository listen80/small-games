/**
 * 平台基类（Engine Group 派生）
 *  - 持有像素坐标 x/y/w/h（本游戏 BOX_SIZE=1，rect 即像素）
 *  - 每帧向上移动，移出画布顶部后停止绘制
 *  - 子类通过重写 draw(ctx) 实现不同贴图 / 动画
 */
import { Group } from "Engine";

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
    this.img = null;
    this.audioKey = null;
  }

  /** 播放自身绑定的音效（走引擎 Sound） */
  playAudio() {
    if (!this.audioKey) return;
    this.getEngine().renderRoot.playAudio(this.audioKey);
  }

  /**
   * 每帧逻辑 + 绘制。
   * 注意：本类重写了 step，因此不会再走 Group 对子节点的默认派发。
   */
  step(controller, dt, flag) {
    this.y += this.vy;
    if (this.y + this.h > 0) {
      this.draw(this.getEngine().canvaser.ctx, flag);
    }
  }

  /** 默认贴图绘制：左上角裁 200×32 */
  draw(ctx) {
    if (this.img) {
      ctx.drawImage(this.img, 0, 0, 200, 32, this.x, this.y, 200, 32);
    }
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
    this.vx = Math.random() > .5 ? 3 : -3;
  }

  draw(ctx, flag) {
    let offset = 0;
    if (this.vx === 3) offset += 2;
    if (flag) offset += 1;
    ctx.drawImage(this.img, 0, offset * 32, 200, 32, this.x, this.y, 200, 32);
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

  draw(ctx) {
    if (this.remove) {
      this.time--;
      if (this.time) {
        ctx.globalAlpha = this.time / 100;
        ctx.drawImage(this.img, 0, 32, 200, 32, this.x, this.y, 200, 32);
        ctx.globalAlpha = 1;
      } else {
        // 碎裂完成：松开人物并通知场景移除自己
        const self = this;
        this.mans.forEach((man) => {
          if (man.line === self) man.toDown();
        });
        this.getEngine().renderRoot.removeLine(this);
      }
    } else {
      ctx.drawImage(this.img, 0, 32, 200, 32, this.x, this.y, 200, 32);
    }
  }
}

// ---------------------------------------------------------------------------
// 翻转砖：被踩后弹射人物，贴图 4 状态帧循环
export class Flip extends Line {
  constructor(x, y, speed) {
    super(x, y, undefined, undefined, speed);
    this.type = 'flip';
    this.status = 0;
    this.tick = 0;
    this.mans = [];
    this.live = 0;
  }

  /** 触发弹射，记录人物并播放音效 */
  active(man) {
    if (!this.live) this.playAudio();
    this.live = 1;
    this.mans.push(man);
  }

  draw(ctx) {
    if (this.live) {
      if (++this.tick % 2 === 0) this.status++;
      if (this.status === 4) {
        this.live = 0;
        this.status = 0;
      }
    }
    const status = this.status % 4;
    let startY, height;
    switch (status) {
      case 0: case 2: startY = 0;  height = 32; break;
      case 1:         startY = 32; height = 23; break;
      case 3:         startY = 56; height = 43; break;
    }
    ctx.drawImage(this.img, 0, startY, 200, height,
      this.x, this.y - height + 32, 200, height);
  }
}
