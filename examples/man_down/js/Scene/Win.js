/**
 * 全胜场景 Win
 *  - 打完最后一关后展示通关，空格 / 点按返回 Title
 */
import { Group, Text } from "Engine";
import { GAME_WIDTH, GAME_HEIGHT, LEVELS } from "../config.js";

export default class Win extends Group {
  constructor(data = {}) {
    super();
    this.players = data.players || 2;

    this.title = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 - 60 },
      "恭喜通关！",
      { size: 46, color: "#FFD700", align: "center", baseline: "middle", bold: true }
    );
    this.tip = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 + 10 },
      `你闯过了全部 ${LEVELS.length} 关`,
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
