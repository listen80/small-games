/**
 * 加载场景：预载资源（本游戏无图片/音频，清单为空，立即完成）
 * 完成后进入 Title；键盘空格 / 触屏点按可跳过
 */
import { Group, Text } from "Engine";
import { GAME_WIDTH, GAME_HEIGHT } from "../config.js";

export default class Loading extends Group {
  constructor() {
    super();
    this.loaded = false;
    this.text = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 },
      "加载中...",
      { size: 30, color: "#fff", align: "center", baseline: "middle" }
    );
    this.add(this.text);
  }

  onAppear(engine) {
    const { resource } = engine.all;
    engine.loader.loadResource(resource, () => {
      this.loaded = true;
      this.text.val("加载完成，按空格开始");
      setTimeout(() => this.getEngine().goto("Title"), 600);
    });
  }

  step(controller) {
    if (this.loaded && (controller.pressed(' ') || controller.mouse.pressed)) {
      this.getEngine().goto("Title");
    }
  }
}
