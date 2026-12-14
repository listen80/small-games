/**
 * 关卡过渡场景 Level
 *  - 展示「第 N 关」，延时后进入 Game
 *  - 透传 players 与 level；用原生 setTimeout，低帧率下也能按时跳转
 */
import { Group, Text } from "Engine";
import { GAME_WIDTH, GAME_HEIGHT, LEVELS } from "../config.js";

const DELAY_MS = 1200;

export default class Level extends Group {
  constructor(data = {}) {
    super();
    this.players = data.players || 2;
    this.level = data.level || 1;
    const conf = LEVELS[this.level - 1] || LEVELS[0];
    this.text = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 - 30 },
      `第 ${conf.level} 关`,
      { size: 40, color: "#fff", align: "center", baseline: "middle", bold: true }
    );
    this.tip = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 + 30 },
      `坚持存活 ${conf.targetSeconds} 秒即可过关`,
      { size: 22, color: "#9dd9ed", align: "center", baseline: "middle" }
    );
    this.add(this.text, this.tip);
    this._entered = false;
  }

  onAppear(engine) {
    this._timer = setTimeout(() => {
      if (this._entered) return;
      this._entered = true;
      engine.goto("Game", { players: this.players, level: this.level });
    }, DELAY_MS);
  }

  onHide() {
    clearTimeout(this._timer);
  }
}
