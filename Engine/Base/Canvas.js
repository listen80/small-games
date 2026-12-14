export default class Canvas {
  constructor(config = {}, loader = null) {
    const {
      GAME_WIDTH = 940, GAME_HEIGHT = 800, BOX_SIZE = 1,
      background = "black", dpr = true,
    } = config;
    this.logicalWidth = BOX_SIZE * GAME_WIDTH;
    this.logicalHeight = BOX_SIZE * GAME_HEIGHT;
    this.background = background;

    const canvas = document.createElement("canvas");
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    this.ctx = ctx;
    this.canvas = canvas;

    // 高清屏适配
    const ratio = dpr ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    this.ratio = ratio;
    canvas.width = this.logicalWidth * ratio;
    canvas.height = this.logicalHeight * ratio;
    ctx.scale(ratio, ratio);

    ctx.font = "bold 30px Arial";
    ctx.textAlign = "center";

    this.fitScreen();
    window.addEventListener("resize", () => this.fitScreen());
    window.addEventListener("orientationchange", () => this.fitScreen());

    // 阻止页面滚动 / 回弹 / 双击缩放（移动端）
    this._prevent = (e) => { if (e.cancelable) e.preventDefault(); };
    document.addEventListener("touchmove", this._prevent, { passive: false });
    document.addEventListener("gesturestart", this._prevent);
  }

  /** 读取安全区（刘海屏） */
  _safe() {
    const d = document.documentElement.style;
    const top = parseFloat(d.getPropertyValue("--sat")) || 0;
    const bottom = parseFloat(d.getPropertyValue("--sab")) || 0;
    return { top, bottom };
  }

  /** 等比缩放适配窗口（保持逻辑分辨率，letterbox 居中，预留安全区） */
  fitScreen() {
    const safe = this._safe();
    const availW = window.innerWidth;
    const availH = Math.max(0, window.innerHeight - safe.top - safe.bottom);
    const scale = Math.min(
      availW / this.logicalWidth,
      availH / this.logicalHeight
    );
    this.canvas.style.width = `${this.logicalWidth * scale}px`;
    this.canvas.style.height = `${this.logicalHeight * scale}px`;
  }

  /** 把客户端坐标换算到逻辑游戏坐标 */
  toLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * this.logicalWidth,
      y: ((clientY - rect.top) / rect.height) * this.logicalHeight,
    };
  }

  clear() {
    const { ctx } = this;
    ctx.fillStyle = this.background;
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
  }
}
