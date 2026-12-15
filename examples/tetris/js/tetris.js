import { BLOCK_TYPE } from "./block.js";
import { randInt, randFloat } from "Engine";

/**
 * 俄罗斯方块纯逻辑模型（不含渲染 / 事件 / 画布）
 *  - 棋盘阵列坐标：x ∈ [0,width)，y ∈ [0,height)
 *  - 落定格以二维网格 grid[y][x] 为唯一真相源；static 由网格派生供场景渲染
 *  - 当前块 down、预览块 show 为普通格对象 { x, y, color }
 *  - 动作由场景 step 读取输入后调用；碰撞 / 落定 / 消行 / 计分在此闭环
 */
export class TetrisModel {
  constructor({ width = 10, height = 14, speed = 300 } = {}) {
    this.width = width;
    this.height = height;
    this.center = ((width - 1) / 2) | 0;
    this.speed = speed;          // 下落间隔（毫秒）
    this.over = false;
    this.paused = false;
    this.score = 0;
    this.down = [];             // 当前下落块
    this.show = [];             // 预览块（相对基准坐标）
    this.downType = 0;          // 当前下落块类型（田字不旋转）
    this.showType = 0;
    this.grid = [];
    this.initData();
  }

  initData() {
    this.grid = Array.from({ length: this.height }, () => Array(this.width).fill(null));
    this.down = [];
    this.score = 0;
    this.over = false;
    this.paused = false;
    this.createBlock();
  }

  get locked() { return this.over || this.paused; }

  /** 生成预览块：随机类型 + 随机 HSL 配色 */
  createBlock() {
    const type = randInt(BLOCK_TYPE.length);
    const color = `hsl(${randFloat(360) | 0},${(randFloat(5) + 85) | 0}%,${(randFloat(10) + 50) | 0}%)`;
    this.showType = type;
    this.show = BLOCK_TYPE[type].map(([x, y]) => ({ x, y, color }));
  }

  // ---- 动作（场景输入映射后调用）----
  actionLeft()   { if (!this.locked) this._move([-1, 0]); }
  actionRight()  { if (!this.locked) this._move([1, 0]); }
  actionDown()   { if (!this.locked && !this._move([0, 1])) this._settle(); }

  actionRotate() {
    if (this.locked) return;
    if (this.downType === 4) return; // 田字不旋转
    if (!this.down.length) return;
    this._move((box) => this._rotate(box, this.down[0]));
  }

  /** 暂停 / 继续 / 重开 切换 */
  toggle() {
    if (this.over) {
      this.initData();
    } else if (this.paused) {
      this.paused = false;
    } else {
      this.paused = true;
    }
  }

  /** 绕原点旋转单格 */
  _rotate(box, origin) {
    return {
      x: -box.y + origin.y + origin.x,
      y: box.x - origin.x + origin.y,
    };
  }

  /** 坐标是否越界或被占用（y<0 视为顶部空中，不判碰撞） */
  _hit(x, y) {
    if (x < 0 || x >= this.width || y >= this.height) return true;
    return y >= 0 && !!this.grid[y][x];
  }

  /**
   * 尝试移动 / 旋转当前块；全部格合法则提交并返回 true，否则放弃返回 false
   * @param {number[]|function} argu 位移 [dx,dy] 或旋转函数
   */
  _move(argu) {
    if (!this.down.length) return false;

    const fn = typeof argu === "function"
      ? argu
      : (b) => ({ x: b.x + argu[0], y: b.y + argu[1] });

    const next = [];
    for (const box of this.down) {
      const n = fn(box);
      if (this._hit(n.x, n.y)) return false;
      next.push({ x: n.x, y: n.y, color: box.color });
    }

    this.down = next;
    return true;
  }

  /** 向下阻塞后把当前块写入网格并消行，判定结束 */
  _settle() {
    let topOut = false;
    for (const box of this.down) {
      if (box.y <= 0) topOut = true;
      if (box.y >= 0 && box.y < this.height) this.grid[box.y][box.x] = box.color;
    }
    this.down = [];
    this._clearLines();
    if (topOut || this._spawnBlocked()) this.over = true;
  }

  /** 预览块升入基准位置是否已被占（出生即死） */
  _spawnBlocked() {
    return this.show.some((c) => {
      const x = c.x + this.center;
      const y = c.y + 1;
      return y >= 0 && this.grid[y][x];
    });
  }

  /** 消行：满行删除，上方格下移，按旧规则计分（首行 width*100，逐行翻倍） */
  _clearLines() {
    let line = 0;
    for (let row = this.height - 1; row >= 0; row--) {
      if (this.grid[row].every(Boolean)) {
        this.score += this.width * 100 * 2 ** line++;
        this.grid.splice(row, 1);
        this.grid.unshift(Array(this.width).fill(null));
        row++; // 被上方落下的行占据，重检该行
      }
    }
  }

  /** 生成新当前块（预览块升入棋盘），由场景在 down 为空时调用 */
  spawnNext() {
    this.downType = this.showType;
    this.down = this.show.map((c) => ({ ...c, x: c.x + this.center, y: c.y + 1 }));
    this.createBlock();
  }

  /** 落定格（网格单源派生），供场景渲染 */
  get static() {
    const out = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.grid[y][x]) out.push({ x, y, color: this.grid[y][x] });
      }
    }
    return out;
  }
}
