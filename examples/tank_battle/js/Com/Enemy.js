import { Tank, Bullet } from "./Tank.js";
import { Node } from "Engine";

export class Enemy extends Tank {
  constructor(x, y, imgs) {
    super(x, y, imgs.enemy);
    this.imgs = imgs;
    this.keys = {
      left: "left",
      right: "right",
      up: "up",
      down: "down",
    };
    this.face = this.key = this.keys.down;
    this.randomKeys = Object.keys(this.keys);
    this.tick = 0;
    this.interval = Math.floor(Math.random() * 30 + 30);
    this.isMy = false;
    this.fire = false;
    this.cold = 0;
  }

  changeDirection() {
    this.face = this.key = this.randomKeys[Math.floor(Math.random() * 4)];
  }

  step() {
    this.tick++;

    // 随机变向
    if (this.tick % this.interval === 0) {
      if (Math.random() > 0.5) this.changeDirection();
      this.fire = true;
      this.interval = Math.floor(Math.random() * 30 + 30);
    }

    // 开火
    if (this.fire) {
      this.fire = false;
      if (!this.cold) {
        this.cold = 30;
        const bullet = new Bullet({
          x: this.x,
          y: this.y,
          face: this.face,
          keys: this.keys,
          baseSpeed: 1,
          isMy: false,
          img: { bullet: this.imgs.bullet, blast: this.imgs.blast },
        });
        this.parent().parent().bulletArray.add(bullet);
      }
    }

    if (this.cold > 0) this.cold--;

    this._tryMove();
  }

  /** 计算朝向下一步，命中障碍则原地换向 */
  _tryMove() {
    const dist = this.move({
      x: this.face === this.keys.left ? -1 : this.face === this.keys.right ? 1 : 0,
      y: this.face === this.keys.up ? -1 : this.face === this.keys.down ? 1 : 0,
    });
    const mapBlock = this.parent().parent();
    const blocked = mapBlock.calcCollisions(this, dist);
    if (blocked.length) {
      this.changeDirection();
    } else {
      this.rect(dist);
    }
  }

  draw(ctx) {
    if (!this.visible || !this.img) return;
    const bs = Node.boxSize;
    ctx.drawImage(this.img, this.x * bs, this.y * bs, this.w * bs, this.h * bs);
  }
}
