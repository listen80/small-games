/**
 * 游戏场景：节点化俄罗斯方块
 *  - 背景 / 棋盘底 / 分隔线 / 预览块 / 得分提示均为引擎图元节点
 *  - 碰撞 / 落定 / 消行 / 计分由 TetrisModel 闭环；场景只做输入映射与节点同步
 *  - 下落计时走引擎帧 dt，不再自建 canvas / setInterval / 自绑事件
 */
import { Group, Color, Box, Line, Text, TouchPad } from "Engine";
import { TetrisModel } from "../tetris.js";
import {
  GAME_WIDTH, GAME_HEIGHT, TETRIS_WIDTH, TETRIS_HEIGHT, TETRIS_SPEED,
  BLOCK_SPACE, BLOCK_SIDE, BLOCK_TOTAL,
} from "../config.js";

export default class Game extends Group {
  constructor(data = {}) {
    super();
    this.level = data.level || 1;
    this.model = null;
    this._fallElapsed = 0;

    // 棋盘几何（像素）
    const bx = BLOCK_SPACE;
    const by = BLOCK_SPACE;
    const boardW = BLOCK_SPACE + BLOCK_TOTAL * TETRIS_WIDTH;
    const boardH = BLOCK_SPACE + BLOCK_TOTAL * TETRIS_HEIGHT;
    this.board = { bx, by, w: boardW, h: boardH };
    this.dividerX = boardW + 10;
    this.rx = this.dividerX + 16;

    // 背景与棋盘底
    this.bg = new Color({ x: 0, y: 0, w: GAME_WIDTH, h: GAME_HEIGHT }, "#111");
    this.boardBg = new Box({ x: bx, y: by, w: boardW, h: boardH }, { fill: "#1b1b1b" });
    // 棋盘与侧栏分隔线
    this.divider = new Line(
      { x1: this.dividerX, y1: 0, x2: this.dividerX, y2: GAME_HEIGHT }, "#0cc", 2
    );

    // 右侧栏：预览标题 / 得分 / 提示
    this.showTitle = new Text(
      { x: this.rx, y: 50 }, "下一个",
      { size: 20, color: "#9dd9ed", align: "left", baseline: "middle" }
    );
    this.scoreText = new Text(
      { x: this.rx, y: 210 }, "得分: 0",
      { size: 22, color: "#f22", align: "left", baseline: "middle", bold: true }
    );
    this.tipText = new Text(
      { x: this.rx, y: 270 }, "",
      { size: 18, color: "#fff", align: "left", baseline: "middle" }
    );

    // 三组方块图层：落定 / 当前 / 预览
    this.staticLayer = new Group();
    this.downLayer = new Group();
    this.showLayer = new Group();
    this.add(
      this.bg, this.boardBg, this.divider,
      this.showTitle, this.scoreText, this.tipText,
      this.staticLayer, this.downLayer, this.showLayer
    );

    this._downBoxes = [];
    this._showBoxes = [];
  }

  onAppear(engine) {
    this.model = new TetrisModel({
      width: TETRIS_WIDTH,
      height: TETRIS_HEIGHT,
      speed: TETRIS_SPEED,
    });
    // 暴露实例便于调试 / 自动测试
    window.__tetris = this.model;

    // 触屏方向盘：左 / 下 / 右 + 旋转动作键
    const pad = new TouchPad({
      logicalW: GAME_WIDTH,
      logicalH: GAME_HEIGHT,
      btn: 52,
      dpad: [
        { key: "ArrowLeft", label: "◀", dir: "left" },
        { key: "ArrowDown", label: "▼", dir: "down" },
        { key: "ArrowRight", label: "▶", dir: "right" },
      ],
      actions: [
        { key: " ", label: "⟳", size: 52 },
      ],
    });
    this.add(pad);
  }

  step(controller, dt) {
    const m = this.model;
    if (!m) return;

    // 边沿输入：锁定后不响应移动 / 旋转，仅响应切换
    if (!m.locked) {
      if (controller.pressed("ArrowLeft")) m.actionLeft();
      if (controller.pressed("ArrowRight")) m.actionRight();
      if (controller.pressed("ArrowDown")) m.actionDown();
      if (controller.pressed(" ")) m.actionRotate();
    }
    if (controller.pressed("Enter")) m.toggle();

    // 点按棋盘中部：暂停 / 继续 / 重开（避开底部方向盘区）
    if (controller.mouse.pressed) {
      const p = this.getEngine().pointer();
      if (p.x < this.board.w && p.y < this.board.by + this.board.h * 0.6) m.toggle();
    }

    // 下落计时（帧 dt 累加，替代旧 setInterval）
    if (!m.locked) {
      this._fallElapsed += dt;
      if (this._fallElapsed >= m.speed) {
        this._fallElapsed = 0;
        m.actionDown();
      }
      if (m.down.length === 0) m.spawnNext();
    }

    this._renderStatic();
    this._renderDown();
    this._renderShow();
    this._renderHud();
  }

  /** 格阵列坐标 → 像素位置 */
  _cellPos(c, ax, ay) {
    return { x: ax + c.x * BLOCK_TOTAL, y: ay + c.y * BLOCK_TOTAL };
  }

  /** 落定块：按数据重建图层 */
  _renderStatic() {
    this.staticLayer.reset();
    for (const c of this.model.static) {
      const p = this._cellPos(c, this.board.bx, this.board.by);
      this.staticLayer.add(
        new Box({ x: p.x, y: p.y, w: BLOCK_SIDE, h: BLOCK_SIDE }, { fill: c.color })
      );
    }
  }

  /** 复用固定数量方块节点，避免每帧增删 */
  _ensureBoxes(layer, pool, n) {
    while (pool.length < n) {
      const b = new Box({ x: 0, y: 0, w: BLOCK_SIDE, h: BLOCK_SIDE }, { fill: "#fff" });
      layer.add(b);
      pool.push(b);
    }
    while (pool.length > n) {
      const b = pool.pop();
      layer.removeChild(b);
    }
  }

  _renderDown() {
    const cells = this.model.down;
    this._ensureBoxes(this.downLayer, this._downBoxes, cells.length);
    cells.forEach((c, i) => {
      const p = this._cellPos(c, this.board.bx, this.board.by);
      const b = this._downBoxes[i];
      b.x = p.x; b.y = p.y; b.fill = c.color;
    });
  }

  _renderShow() {
    const cells = this.model.show;
    const ax = this.rx + BLOCK_TOTAL;
    const ay = 100;
    this._ensureBoxes(this.showLayer, this._showBoxes, cells.length);
    cells.forEach((c, i) => {
      const p = this._cellPos(c, ax, ay);
      const b = this._showBoxes[i];
      b.x = p.x; b.y = p.y; b.fill = c.color;
    });
  }

  _renderHud() {
    this.scoreText.val(`得分: ${this.model.score}`);
    const msg = this.model.over ? "点按重开" : this.model.paused ? "点按继续" : "";
    this.tipText.val(msg);
  }

  onHide() {
    if (window.__tetris === this.model) window.__tetris = null;
    this.model = null;
  }
}
