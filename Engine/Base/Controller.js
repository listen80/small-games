/**
 * 输入控制器（Engine 内置）
 *  - 键盘：按住 / 按下边沿 / 松开边沿、逻辑键映射
 *  - 鼠标：位置、按下/抬起边沿、点击回调
 *  - 触屏：复用鼠标位置与按压状态
 *  - 兼容旧接口：has(key) 判断是否按住
 */
export default class Controller {
  constructor(config = {}) {
    this.keys = new Set();
    this._pressed = new Set();
    this._released = new Set();
    // 虚拟按键（触屏方向盘注入）：按住集合 + 本帧按下/松开边沿
    this._virtual = new Set();
    this._virtualPressed = new Set();
    this._virtualReleased = new Set();
    this._map = {};
    this._downHandlers = [];
    this._upHandlers = [];

    this.mouse = { x: 0, y: 0, down: false, pressed: false, released: false };
    this._clickHandlers = [];

    this.isTouch = this._detectTouch();
    // 调试覆盖：config.touch 强制开启/关闭虚拟方向盘
    if (config.touch === true) this.isTouch = true;
    else if (config.touch === false) this.isTouch = false;

    this._preventDefault = new Set(
      config.preventDefault ||
      ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "]
    );
    this.bind();
  }

  /** 探测是否为触屏设备（移动端）：规避桌面 Chromium 误报的 maxTouchPoints */
  _detectTouch() {
    const coarse = window.matchMedia?.("(pointer: coarse)").matches;
    const fine = window.matchMedia?.("(pointer: fine)").matches;
    const touchStart = "ontouchstart" in window;
    // 明确为粗糙指针（触屏）；或有触摸事件且无精确指针（鼠标）信号
    if (coarse) return true;
    if (touchStart && !fine) return true;
    return false;
  }

  bind() {
    this._onKeyDown = (e) => this.keydown(e);
    this._onKeyUp = (e) => this.keyup(e);
    this._onMouseMove = (e) => this._mouseMove(e);
    this._onMouseDown = (e) => this._mouseDown(e);
    this._onMouseUp = (e) => this._mouseUp(e);
    this._onTouchStart = (e) => this._touchStart(e);
    this._onTouchMove = (e) => this._touchMove(e);
    this._onTouchEnd = (e) => this._touchEnd(e);

    document.addEventListener("keydown", this._onKeyDown);
    document.addEventListener("keyup", this._onKeyUp);
    document.addEventListener("mousemove", this._onMouseMove);
    document.addEventListener("mousedown", this._onMouseDown);
    document.addEventListener("mouseup", this._onMouseUp);
    document.addEventListener("touchstart", this._onTouchStart, { passive: false });
    document.addEventListener("touchmove", this._onTouchMove, { passive: false });
    document.addEventListener("touchend", this._onTouchEnd);
  }

  /** 逻辑键映射：{ up:'w', left:['a','ArrowLeft'] } */
  registryKeys(cmdKeys = {}) {
    for (const [name, key] of Object.entries(cmdKeys)) {
      this._map[name] = Array.isArray(key) ? key : [key];
    }
  }

  /**
   * 注入虚拟按键（触屏方向盘调用）
   * @param {string} key 逻辑键名（与游戏按键一致，如 'a'/'d'/' '）
   * @param {boolean} pressed true=按下，false=抬起
   */
  setVirtual(key, pressed) {
    if (pressed) {
      if (!this._virtual.has(key)) this._virtualPressed.add(key);
      this._virtual.add(key);
    } else {
      if (this._virtual.has(key)) this._virtualReleased.add(key);
      this._virtual.delete(key);
    }
  }

  /** 批量释放全部虚拟键（场景切换/失去焦点时调用） */
  releaseVirtual() {
    this._virtual.forEach((k) => this._virtualReleased.add(k));
    this._virtual.clear();
  }

  _hasAny(set, key) {
    if (this._map[key]) return this._map[key].some((k) => set.has(k));
    return set.has(key);
  }

  keydown(e) {
    if (this._preventDefault.has(e.key)) e.preventDefault();
    if (!this.keys.has(e.key)) this._pressed.add(e.key);
    this.keys.add(e.key);
    this._downHandlers.forEach((fn) => fn(e.key, e));
  }

  keyup(e) {
    this.keys.delete(e.key);
    this._released.add(e.key);
    this._upHandlers.forEach((fn) => fn(e.key, e));
  }

  _resolvePoint(e) {
    // 坐标由 Canvas.toLogical 换算；此处先存客户端坐标，点击回调里再换算
    return { x: e.clientX, y: e.clientY };
  }

  _mouseMove(e) {
    const p = this._resolvePoint(e);
    this.mouse.x = p.x; this.mouse.y = p.y;
  }

  _mouseDown(e) {
    this.mouse.down = true;
    this.mouse.pressed = true;
    this._clickHandlers.forEach((fn) => fn(this.mouse, e));
  }

  _mouseUp() {
    this.mouse.down = false;
    this.mouse.released = true;
  }

  _touchStart(e) {
    if (e.touches[0]) {
      this.mouse.x = e.touches[0].clientX;
      this.mouse.y = e.touches[0].clientY;
    }
    this.mouse.down = true;
    this.mouse.pressed = true;
    if (e.cancelable) e.preventDefault();
    this._clickHandlers.forEach((fn) => fn(this.mouse, e));
  }

  _touchMove(e) {
    if (e.touches[0]) {
      this.mouse.x = e.touches[0].clientX;
      this.mouse.y = e.touches[0].clientY;
    }
    if (e.cancelable) e.preventDefault();
  }

  _touchEnd() {
    this.mouse.down = false;
    this.mouse.released = true;
  }

  has(key) {
    if (this._map[key]) {
      return this._map[key].some((k) => this.keys.has(k) || this._virtual.has(k));
    }
    return this.keys.has(key) || this._virtual.has(key);
  }

  pressed(key) {
    if (this._map[key]) {
      return this._map[key].some((k) => this._pressed.has(k) || this._virtualPressed.has(k));
    }
    return this._pressed.has(key) || this._virtualPressed.has(key);
  }

  released(key) {
    if (this._map[key]) {
      return this._map[key].some((k) => this._released.has(k) || this._virtualReleased.has(k));
    }
    return this._released.has(key) || this._virtualReleased.has(key);
  }

  /** 鼠标/触屏是否本帧按下 */
  mousePressed() { return this.mouse.pressed; }
  mouseReleased() { return this.mouse.released; }

  /** 订阅点击/触摸回调 */
  onClick(fn) {
    this._clickHandlers.push(fn);
    return () => { this._clickHandlers = this._clickHandlers.filter((f) => f !== fn); };
  }

  onKeyDown(fn) {
    this._downHandlers.push(fn);
    return () => { this._downHandlers = this._downHandlers.filter((f) => f !== fn); };
  }

  onKeyUp(fn) {
    this._upHandlers.push(fn);
    return () => { this._upHandlers = this._upHandlers.filter((f) => f !== fn); };
  }

  /** 每帧末清边沿 */
  calc() {
    this._pressed.clear();
    this._released.clear();
    this._virtualPressed.clear();
    this._virtualReleased.clear();
    this.mouse.pressed = false;
    this.mouse.released = false;
  }

  reset() {
    this.keys.clear();
    this._pressed.clear();
    this._released.clear();
    this._virtual.clear();
    this._virtualPressed.clear();
    this._virtualReleased.clear();
    this.mouse.down = false;
    this.mouse.pressed = false;
    this.mouse.released = false;
  }

  destroy() {
    document.removeEventListener("keydown", this._onKeyDown);
    document.removeEventListener("keyup", this._onKeyUp);
    document.removeEventListener("mousemove", this._onMouseMove);
    document.removeEventListener("mousedown", this._onMouseDown);
    document.removeEventListener("mouseup", this._onMouseUp);
    document.removeEventListener("touchstart", this._onTouchStart);
    document.removeEventListener("touchmove", this._onTouchMove);
    document.removeEventListener("touchend", this._onTouchEnd);
    this.reset();
    this._downHandlers = [];
    this._upHandlers = [];
    this._clickHandlers = [];
  }
}
