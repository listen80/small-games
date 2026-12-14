import { Tank } from "./Tank.js";
import { Node } from "Engine";

export class Player extends Tank {
  constructor(name, x, y, img, cmdKeys) {
    super(x, y, img);
    this.name = name;
    this.speed = 1;
    this.cmdKeys = cmdKeys;
    this.keys = cmdKeys;
    this.face = this.key = cmdKeys.up;
    this.isMy = true;
    this.canMove = true;
    this.canFire = true;
    this.tick = 0;
  }

  calcFire() {
    if (!this.canFire) return;
    const $engine = this.getEngine();
    if ($engine.controller.pressed(' ')) {
      const mapInstance = this.parent().parent();
      mapInstance.createFire(this);
    }
  }

  calcMove() {
    if (!this.canMove) return;

    let dist = null;
    const $engine = this.getEngine();

    if ($engine.controller.has('w')) {
      dist = this.move({ y: -this.speed });
      this.face = this.key = this.keys.up;
    } else if ($engine.controller.has('s')) {
      dist = this.move({ y: this.speed });
      this.face = this.key = this.keys.down;
    } else if ($engine.controller.has('a')) {
      dist = this.move({ x: -this.speed });
      this.face = this.key = this.keys.left;
    } else if ($engine.controller.has('d')) {
      dist = this.move({ x: this.speed });
      this.face = this.key = this.keys.right;
    }

    if (!dist) return;

    const mapInstance = this.parent().parent();
    const blocked = mapInstance.calcCollisions(this, dist);
    if (!blocked.length) {
      this.rect(dist);
      this.tick = 3;
    }
  }

  step() {
    if (!this.tick) this.calcMove();
    else this.tick--;
    this.calcFire();
  }

  draw(ctx) {
    if (!this.visible || !this.img) return;
    const bs = Node.boxSize;
    ctx.drawImage(this.img, this.x * bs, this.y * bs, this.w * bs, this.h * bs);
  }
}
