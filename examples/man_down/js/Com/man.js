/**
 * 玩家 Man（Engine Group 派生，内部持 Spirit 贴图子节点）
 *  - 横移、重力 / 跟随平台、平台碰撞、扣血、走路帧与受伤透明度
 *  - 切片 / 透明度由节点参数承载；输入由 Engine Controller 统一分发
 *  - 血条由场景层持有（固定顶部，不随人物位移）
 */
import { Group, Spirit } from "Engine";

const MAN_SIZE = 64;       // 人物精灵帧宽/高
export { MAN_SIZE };
const JUMP_SPEED = -10;    // 弹射向上初速度
const LIFE_MAX = 180;       // 生命值上限
export { LIFE_MAX };
const WIDTH = 940;
const HEIGHT = 800;

export class Man extends Group {
  /**
   * @param {object} opts
   * @param {number} opts.x 初始横坐标
   * @param {string} opts.left 左移按键
   * @param {string} opts.right 右移按键
   * @param {Image}  opts.img 人物贴图
   */
  constructor({ x, left, right, img }) {
    super();
    this.x = x;
    this.y = 200;
    this.w = MAN_SIZE;
    this.h = MAN_SIZE;
    this.vx = 6.5;
    this.miny = -MAN_SIZE;
    this.toDown();
    this.life = LIFE_MAX;
    this.left = left || 'ArrowLeft';
    this.right = right || 'ArrowRight';
    this.key = '';
    this.lifeBar = null;

    this.sprite = new Spirit({ x: 0, y: 0, w: MAN_SIZE, h: MAN_SIZE }, img);
    this.add(this.sprite);
  }

  // ---- 状态切换 ----
  toDown() { this.line = null; this.vy = 0; this.ay = .35; }
  toUp(line) { this.line = line; this.vy = line.vy; this.ay = 0; }
  jump() { this.line = null; this.vy = JUMP_SPEED; this.ay = .3; }

  /** 是否离开平台横向范围 */
  outLine(line) {
    return this.x + this.w < line.x || this.x > line.x + line.w;
  }

  /** 读取当前方向键（由 Controller 提供） */
  pollInput(controller) {
    if (controller.has(this.left)) this.key = this.left;
    else if (controller.has(this.right)) this.key = this.right;
    else this.key = '';
  }

  step(controller, dt) {
    this.pollInput(controller);
    let hurt;
    this.moving = false; // 本帧是否处于横移（驱动走路动画）

    if (this.life) {
      // 横向移动 + 边界
      if (this.key === this.left) { this.x -= this.vx; this.moving = true; }
      else if (this.key === this.right) { this.x += this.vx; this.moving = true; }
      if (this.x < 0) this.x = 0;
      else if (this.x > WIDTH - this.w) this.x = WIDTH - this.w;

      if (this.line) {
        // 已站在平台上
        if (this.outLine(this.line)) {
          this.toDown();
        } else if (this.line.type === 'move') {
          this.x += this.line.vx;
        } else if (this.line.type === 'thorn') {
          if (--this.life === 0) this.toDown();
          else hurt = this.life % 6 < 3;
        } else if (this.line.type === 'miss') {
          this.line.fade(this);
        } else {
          this.vy = this.line.vy;
        }
        this.vy += this.ay;
        this.y += this.vy;
      } else {
        // 自由下落：缓慢回血
        if (this.life < LIFE_MAX && this.getEngine().renderRoot.tick % 7 === 0) {
          this.life++;
        }
        this.vy += this.ay;
        this.y += this.vy;

        // 检测落到平台上：玩家竖直区间与平台厚度发生重叠即接住（横向已由 outLine 排除）
        const lines = this.getEngine().renderRoot.lines;
        for (let i = lines.length - 1; i >= 0; i--) {
          const line = lines[i];
          if (this.outLine(line)) continue;
          const top = line.y;
          const lineBottom = line.y + line.h;
          const overlap = this.y < lineBottom && this.y + this.h > top;
          if (overlap) {
            this.y = top - this.h;
            this.getEngine().renderRoot.playAudio(line.audioKey);
            if (line.type === 'flip') {
              this.jump();
              line.active(this);
            } else {
              this.toUp(line);
            }
          }
        }
      }
    } else {
      this.vy += this.ay;
      this.y += this.vy;
    }

    // 出局判定
    if (this.y < this.miny) {
      this.life = 0;
      this.toDown();
    } else if (this.y > HEIGHT) {
      // 出局：移出场景，本帧不再绘制（血条随玩家一并移除）
      this.getEngine().renderRoot.removeMan(this);
    } else {
      const ani = this.getEngine().renderRoot.tick % 10 < 5;
      this._applySprite(ani, hurt);
    }
  }

  /** 按走路 / 站立 / 空中帧选择切片，受伤时降低透明度（节点参数） */
  _applySprite(ani, hurt) {
    let offset;
    if (this.line) {
      // 站在平台上：按朝向取站立帧；移动时在两帧间交替形成走路动画
      if (this.key === this.right) {
        offset = this.moving ? (ani ? 5 : 6) : 4;
      } else if (this.key === this.left) {
        offset = this.moving ? (ani ? 3 : 4) : 2;
      } else {
        offset = 0; // 静止正面
      }
    } else {
      // 空中：两帧交替
      offset = ani ? 1 : 2;
    }
    this.sprite.sx = MAN_SIZE * offset;
    this.sprite.sy = 0;
    this.sprite.sw = MAN_SIZE;
    this.sprite.sh = MAN_SIZE;
    this.sprite.opacity = hurt ? 0.1 : 1;
  }
}
