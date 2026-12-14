/**
 * 加载场景：通过 Engine Loader 预载图片 / 音频，完成后进入游戏主场景
 * 文本由引擎 Text 节点渲染，场景不自绘
 */
import { Group, Text } from "Engine";
import { GAME_WIDTH, GAME_HEIGHT } from "../config.js";

export default class Loading extends Group {
  constructor() {
    super();
    this.loaded = false;
    // 坐标为像素（BOX_SIZE=1），align/baseline 居中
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
      this.text.val("加载完成");
      engine.goto("Title");
    });
  }

  step(controller) {
    if (this.loaded && (controller.has(' ') || controller.mouse.pressed)) {
      this.getEngine().goto("Title");
    }
  }
}
