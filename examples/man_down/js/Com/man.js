/**
 * 玩家 Man（Engine Group 派生）
 *  - 横移、重力 / 跟随平台、平台碰撞、扣血、走路帧与血条绘制
 *  - 输入由 Engine Controller 统一分发（controller.has(key)）
 */
import { Group, ProgressBar } from "Engine";

const MAN_SIZE = 64;       // 人物精灵帧宽/高
export { MAN_SIZE };
const JUMP_SPEED = -10;    // 弹射向上初速度
const LIFE_MAX = 180;      // 生命值上限
const WIDTH = 940;
const HEIGHT = 800;

export class Man extends Group {
  /**
   * @param {object} opts
   * @param {number} opts.x 初始横坐标
   * @param {string} opts.left 左移按键
   * @param {string} opts.right 右移按键
   * @param {Image}  opts.img 人物贴图
   * @param {number} opts.lifeX 血条起点横坐标
   */
  constructor({ x, left, right, img, lifeX }) {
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
    this.img = img;
    this.lifeX = lifeX || 40;
    this.key = '';

    // 血条：引擎 ProgressBar（BOX_SIZE=1，像素坐标直通）
    this.lifeBar = new ProgressBar(
      { x: this.lifeX, y: 20, w: 180, h: 20 },
      { bg: "rgba(0,0,0,0.6)", bar: "#f21", border: "#fff", radius: 0 }
    );
    this.add(this.lifeBar);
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
      this.draw(this.getEngine().canvaser.ctx, ani, hurt);
    }
  }

  // 人物精灵（走路 / 站立 / 朝向帧）
  draw(ctx, ani, hurt) {
    this.lifeBar.setRatio(this.life / LIFE_MAX);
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
    if (hurt) ctx.globalAlpha = .1;
    ctx.drawImage(this.img, MAN_SIZE * offset, 0, MAN_SIZE, MAN_SIZE,
      this.x, this.y, MAN_SIZE, MAN_SIZE);
    if (hurt) ctx.globalAlpha = 1;
    this.lifeBar.draw(ctx);
  }
}
