/**
 * 游戏场景：挂载 Tetris 本体
 *  - Tetris 使用自身离屏画布（坐标系自洽，不受引擎 dpr 缩放干扰）
 *  - 在 draw 阶段（引擎清屏之后）把离屏画布贴到主画布，避免被 clear 抹掉
 *  - 移动端：主画布触摸坐标换算到逻辑坐标后转发给 Tetris
 *  - 结束/卸载时销毁本体
 */
import { Group } from "Engine";
import { Tetris } from "../tetris.js";
import {
  TETRIS_WIDTH, TETRIS_HEIGHT, TETRIS_SPEED,
} from "../config.js";

export default class Game extends Group {
  constructor(data = {}) {
    super();
    this.level = data.level || 1;
    this._tetris = null;
    this._engine = null;
    this._onTouchEnd = null;
  }

  onAppear(engine) {
    this._engine = engine;
    this._tetris = new Tetris({
      width: TETRIS_WIDTH,
      height: TETRIS_HEIGHT,
      speed: TETRIS_SPEED,
    });
    // 暴露实例便于调试/自动测试
    window.__tetris = this._tetris;
    this._tetris.gameStart();

    // 移动端触摸转发：逻辑坐标与离屏画布坐标系一致
    const canvas = engine.canvaser.canvas;
    this._onTouchEnd = (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      if (!t) return;
      const p = engine.canvaser.toLogical(t.clientX, t.clientY);
      this._tetris?.tapAt(p.x, p.y);
    };
    canvas.addEventListener("touchend", this._onTouchEnd, { passive: false });
  }

  /** 逻辑帧：驱动 Tetris 自绘到离屏画布（定时器之外补一次刷新） */
  step(controller, dt) {
    this._tetris?.draw();
  }

  /** 渲染帧：引擎清屏之后，把离屏画布贴到主画布 */
  draw(ctx) {
    const off = this._tetris?.canvas;
    if (ctx && off) ctx.drawImage(off, 0, 0);
  }

  onHide() {
    const canvas = this._engine?.canvaser?.canvas;
    if (canvas && this._onTouchEnd) {
      canvas.removeEventListener("touchend", this._onTouchEnd);
    }
    this._onTouchEnd = null;
    if (window.__tetris === this._tetris) window.__tetris = null;
    this._tetris?.destroy();
    this._tetris = null;
    this._engine = null;
  }
}
