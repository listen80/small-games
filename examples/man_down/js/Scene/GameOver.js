/**
 * 失败场景 GameOver
 *  - 展示落败原因，空格 / 点按返回 Title 重新选模式
 */
import { Group, Text } from "Engine";
import { GAME_WIDTH, GAME_HEIGHT } from "../config.js";

export default class GameOver extends Group {
  constructor(data = {}) {
    super();
    this.level = data.level || 1;

    this.title = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 - 60 },
      "游戏结束",
      { size: 44, color: "#f21", align: "center", baseline: "middle", bold: true }
    );
    this.tip = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 + 10 },
      `没能撑过第 ${this.level} 关`,
      { size: 22, color: "#9dd9ed", align: "center", baseline: "middle" }
    );
    this.start = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 + 70 },
      "空格 返回标题",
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
      this.getEngine().goto("Title");
    }
    if (controller.mouse.pressed) {
      const p = this.getEngine().pointer();
      if (this.start.contains(p.x, p.y) || this.title.contains(p.x, p.y)) {
        this.getEngine().goto("Title");
      }
    }
  }
}
