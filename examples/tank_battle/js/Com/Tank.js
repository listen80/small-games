import { BOX_SIZE, BULLET_SIZE } from "Data/size.js";
import { Spirit, Animation } from "Engine";

export class Tank extends Spirit {
  /**
   * @param {number} x 格子坐标
   * @param {number} y 格子坐标
   * @param {Image} img 车体贴图
   * @param {string} baseFace 贴图原始朝向（标准方向名 up/right/down/left）
   */
  constructor(x, y, img, baseFace = "up") {
    super({ x, y, w: 2, h: 2 }, img);
    this.baseFace = baseFace;
    this.face = this.key = null;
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

  /** 把朝向同步到精灵旋转角（节点参数，不涉及 ctx） */
  _syncFace() {
    this.setFace(this._stdDir(), this.baseFace);
  }
}

export class Bullet extends Spirit {
  constructor(props) {
    // 节点坐标统一为「格子」；车体占 2 格，子弹贴图尺寸按格子换算
    const TANK_CELL = 2;
    const bulletCell = BULLET_SIZE / BOX_SIZE;
    super({ x: props.x, y: props.y, w: bulletCell, h: bulletCell }, props.img.bullet);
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
}

export class Boom extends Animation {
  constructor(props) {
    const d = props.destoryProps;
    const cell = d.size / BOX_SIZE;
    super({
      x: props.x + (props.w - cell) / 2,
      y: props.y + (props.h - cell) / 2,
      w: cell,
      h: cell,
    }, d.img, {
      frameW: 66,
      frameH: 66,
      frames: d.frames,
      fps: 60,
      loop: false,
      onComplete: () => this.remove(),
    });
  }
}
