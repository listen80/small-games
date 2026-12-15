import { BOX_SIZE, BULLET_SIZE } from "Data/size.js";
import { Spirit, Move, Node } from "Engine";

// 标准朝向：从正上方起顺时针的角度（度）
const STD_DIR = { up: 0, right: 90, down: 180, left: 270 };

export class Tank extends Move {
  /**
   * @param {number} x 格子坐标
   * @param {number} y 格子坐标
   * @param {Image} img 车体贴图
   * @param {string} baseFace 贴图原始朝向（标准方向名 up/right/down/left），用于换算旋转角
   */
  constructor(x, y, img, baseFace = "up") {
    super({ x, y, w: 2, h: 2 });
    this.img = img || null;
    this.baseFace = baseFace;
  }

  openFire() {
    return true;
  }

  /** 将当前 face（keys 值）反查为标准方向名 */
  _stdDir() {
    const k = this.keys;
    if (!k) return "up";
    if (this.face === k.up) return "up";
    if (this.face === k.right) return "right";
    if (this.face === k.down) return "down";
    if (this.face === k.left) return "left";
    return "up";
  }

  /** 按朝向围绕车体中心旋转贴图，使车头与实际朝向对齐 */
  drawTank(ctx) {
    if (!this.visible || !this.img) return;
    const bs = Node.boxSize;
    const size = this.w * bs;
    const cx = this.x * bs + size / 2;
    const cy = this.y * bs + size / 2;
    const target = STD_DIR[this._stdDir()];
    const base = STD_DIR[this.baseFace] ?? 0;
    const deg = (((target - base) % 360) + 360) % 360;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.drawImage(this.img, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
}

export class Bullet extends Move {
  constructor(props) {
    // 节点坐标统一为「格子」；车体占 2 格，子弹贴图尺寸按格子换算
    const TANK_CELL = 2;
    const bulletCell = BULLET_SIZE / BOX_SIZE;
    super({ x: props.x, y: props.y, w: bulletCell, h: bulletCell });
    this.img = props.img.bullet;
    // 速度：每帧移动的格子数（沿用原版 baseSpeed*4 的相对倍率）
    this.baseSpeed = (props.baseSpeed * 4) / BOX_SIZE;
    this.canBeDestoried = true;
    this.hasDestoryAbility = true;
    this.destoryProps = {
      img: props.img.blast,
      frames: [1, 2, 1, 0],
      interval: 1,
      size: 32,
    };
    this.isMy = props.isMy;
    this.keys = props.keys || { left: 'a', right: 'd', up: 'w', down: 's' };
    this.face = this.key = props.face || this.keys.up;
    this.ObstacleArray = [];

    // 炮口偏移（格子）：车体 2 格，子弹略居中/前置
    const half = (TANK_CELL - bulletCell) / 2;
    switch (this.face) {
      case this.keys.left:
        this.x -= 1;
        this.y += half;
        break;
      case this.keys.right:
        this.x += TANK_CELL;
        this.y += half;
        break;
      case this.keys.up:
        this.y -= 1;
        this.x += half;
        break;
      case this.keys.down:
        this.y += TANK_CELL;
        this.x += half;
        break;
    }
  }

  /** 沿朝向推进（格子/帧） */
  move() {
    switch (this.face) {
      case this.keys.left: this.x -= this.baseSpeed; break;
      case this.keys.right: this.x += this.baseSpeed; break;
      case this.keys.up: this.y -= this.baseSpeed; break;
      case this.keys.down: this.y += this.baseSpeed; break;
    }
  }

  step() {
    this.move();
  }

  draw(ctx) {
    if (!this.visible || !this.img) return;
    const bs = Node.boxSize;
    ctx.drawImage(this.img, this.x * bs, this.y * bs, this.w * bs, this.h * bs);
  }
}

export class Boom extends Spirit {
  constructor(props) {
    const destoryProps = props.destoryProps;
    const cell = destoryProps.size / BOX_SIZE;
    super({
      x: props.x + (props.w - cell) / 2,
      y: props.y + (props.h - cell) / 2,
      w: cell,
      h: cell,
    }, destoryProps.img);
    this.tick = 0;
    this.frame = 0;
    this.frames = destoryProps.frames;
    this.interval = destoryProps.interval;
  }

  step() {
    this.tick++;
    if (this.tick % this.interval === 0) {
      this.frame++;
      if (this.frame >= this.frames.length) {
        this.remove();
      }
    }
  }

  draw(ctx) {
    if (!this.visible || !this.img) return;
    const frameIndex = Math.min(this.frame, this.frames.length - 1);
    const bs = Node.boxSize;
    const fw = this.w * bs;
    ctx.drawImage(
      this.img,
      this.frames[frameIndex] * fw,
      0,
      fw,
      this.h * bs,
      this.x * bs,
      this.y * bs,
      fw,
      this.h * bs
    );
  }
}
