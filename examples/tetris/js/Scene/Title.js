/**
 * 标题场景：展示标题与操作说明，空格 / 点按进入 Level
 */
import { Group, Text } from "Engine";
import { GAME_WIDTH, GAME_HEIGHT } from "../config.js";

export default class Title extends Group {
  constructor() {
    super();
    this.title = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 - 80 },
      "俄罗斯方块",
      { size: 48, color: "#fff", align: "center", baseline: "middle", bold: true }
    );
    this.tip = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 + 10 },
      "← → 移动    ▼ 加速    空格 旋转",
      { size: 20, color: "#9dd9ed", align: "center", baseline: "middle" }
    );
    this.start = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 + 80 },
      "空格 开始游戏",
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
      this.getEngine().goto("Level");
    }
    if (controller.mouse.pressed) {
      const p = this.getEngine().pointer();
      if (this.start.contains(p.x, p.y) || this.title.contains(p.x, p.y)) {
        this.getEngine().goto("Level");
      }
    }
  }
}
