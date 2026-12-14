import { Tank } from "./Tank.js";
import { Node } from "Engine";

export class Player extends Tank {
  constructor(name, x, y, img, cmdKeys) {
    super(x, y, img);
    this.name = name;
    // 移动速度：格/秒（按 dt 平滑推进，避免跳格顿挫）
    this.speed = 5;
    this.cmdKeys = cmdKeys;
    this.keys = cmdKeys;
    this.face = this.key = cmdKeys.up;
    this.isMy = true;
    this.canMove = true;
    this.canFire = true;
  }

  calcFire() {
    if (!this.canFire) return;
    const $engine = this.getEngine();
    // 开火键取自身配置（1P 空格，2P shift）
    if ($engine.controller.pressed(this.keys.fire)) {
      const mapInstance = this.parent().parent();
      mapInstance.createFire(this);
    }
  }

  calcMove(dt) {
    if (!this.canMove) return;

    const $engine = this.getEngine();
    let dx = 0, dy = 0;

    // 方向按自身 keys 映射，避免硬编码 WASD 导致 2P 方向键失效
    if ($engine.controller.has(this.keys.up)) {
      dy = -1;
      this.face = this.key = this.keys.up;
    } else if ($engine.controller.has(this.keys.down)) {
      dy = 1;
      this.face = this.key = this.keys.down;
    } else if ($engine.controller.has(this.keys.left)) {
      dx = -1;
      this.face = this.key = this.keys.left;
    } else if ($engine.controller.has(this.keys.right)) {
      dx = 1;
      this.face = this.key = this.keys.right;
    }

    if (!dx && !dy) return;

    // 本帧位移（格），dt 为毫秒
    const stepLen = (this.speed * dt) / 1000;
    const dist = this.move({ x: dx * stepLen, y: dy * stepLen });

    const mapInstance = this.parent().parent();
    const blocked = mapInstance.calcCollisions(this, dist);
    if (!blocked.length) this.rect(dist);
  }

  step(controller, dt) {
    this.calcMove(dt);
    this.calcFire();
  }

  draw(ctx) {
    if (!this.visible || !this.img) return;
    const bs = Node.boxSize;
    ctx.drawImage(this.img, this.x * bs, this.y * bs, this.w * bs, this.h * bs);
  }
}
