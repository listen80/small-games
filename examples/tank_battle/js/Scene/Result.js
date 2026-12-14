import { Group, Text } from "Engine";

/**
 * 结算场景：胜利 / 失败共用
 *  - 由 Map 在玩家全灭（失败）或敌方全灭（胜利）时跳转
 *  - 按 A / 点按返回标题
 */
export default class Result extends Group {
  constructor(data = {}) {
    super();
    this.win = !!data.win;

    this.title = new Text({ x: 16, y: 12 }, this.win ? "胜利！" : "游戏结束", {
      align: "center",
      baseline: "middle",
      size: 40,
      color: this.win ? "#3f3" : "#f33",
    });
    this.text = new Text({ x: 16, y: 18 }, "按 A 返回标题", {
      align: "center",
      baseline: "middle",
      size: 24,
    });
    this.add(this.title);
    this.add(this.text);
  }

  step(a, dt) {
    const $engine = this.getEngine();
    const back = $engine.controller.pressed('a') || $engine.controller.mouse.pressed;
    if (back) {
      $engine.goto("Title");
    }
  }
}
