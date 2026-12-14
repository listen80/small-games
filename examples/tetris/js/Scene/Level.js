/**
 * 关卡过渡场景：展示「第 N 关」，延时后进入 Game
 */
import { Group, Text } from "Engine";
import { GAME_WIDTH, GAME_HEIGHT } from "../config.js";

const DELAY_MS = 1200;

export default class Level extends Group {
  constructor(data = {}) {
    super();
    this.level = data.level || 1;
    this.text = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 },
      `第 ${this.level} 关`,
      { size: 36, color: "#fff", align: "center", baseline: "middle", bold: true }
    );
    this.add(this.text);
    this._entered = false;
  }

  onAppear(engine) {
    // 用原生 setTimeout，不依赖引擎 rAF 帧数（低帧率环境下也能按时跳转）
    this._timer = setTimeout(() => {
      if (this._entered) return;
      this._entered = true;
      engine.goto("Game", { level: this.level });
    }, DELAY_MS);
  }

  onHide() {
    clearTimeout(this._timer);
  }
}
