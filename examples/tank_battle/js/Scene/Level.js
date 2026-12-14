import { Group, Text } from "Engine";

export default class Level extends Group {
  constructor(data = {}) {
    super();
    this.level = data.level || 1;
    this.text = new Text({ x: 16, y: 14 }, `这是第${this.level}关`, {
      align: "center",
      baseline: "middle",
      size: 30,
    });
    this.add(this.text);
    this._timer = null;
  }

  onAppear($engine) {
    // 用原生定时器跳转，避免限帧环境下帧数计数过渡卡住
    this._timer = setTimeout(() => {
      $engine.goto("Map", { level: this.level });
    }, 1200);
  }

  onHide() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  }
}
