/**
 * 过关场景 Clear
 *  - 展示「第 N 关 通过」，空格 / 点按进入下一关 Level
 */
import { Group, Text } from "Engine";
import { GAME_WIDTH, GAME_HEIGHT } from "../config.js";

export default class Clear extends Group {
  constructor(data = {}) {
    super();
    this.players = data.players || 2;
    this.level = data.level || 1;
    this.nextLevel = data.nextLevel || this.level + 1;

    this.title = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 - 60 },
      `第 ${this.level} 关 通过！`,
      { size: 40, color: "#7CFC00", align: "center", baseline: "middle", bold: true }
    );
    this.tip = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 + 10 },
      "存活成功，准备下一关",
      { size: 22, color: "#9dd9ed", align: "center", baseline: "middle" }
    );
    this.start = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 + 70 },
      "空格 继续",
      { size: 24, color: "#fff", align: "center", baseline: "middle", bold: true }
    );
    this.add(this.title, this.tip, this.start);
    this.tick = 0;
  }

  step(controller) {
    this.tick++;
    const on = this.tick % 30 < 18;
    this.start.setStyle({ color: on ? "#fff" : "#9dd9ed" });

    if (controller.pressed(' ') || controller.pressed('Enter')) {
      this.getEngine().goto("Level", { players: this.players, level: this.nextLevel });
    }
    if (controller.mouse.pressed) {
      const p = this.getEngine().pointer();
      if (this.start.contains(p.x, p.y) || this.title.contains(p.x, p.y)) {
        this.getEngine().goto("Level", { players: this.players, level: this.nextLevel });
      }
    }
  }
}
