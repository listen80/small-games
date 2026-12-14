import { Group, Text } from "Engine";

export default class Loading extends Group {
  constructor() {
    super();
    // 逻辑画布 32×28 格，水平居中 x=16，垂直居中 y=14
    this.text = new Text({ x: 16, y: 14 }, "加载中...", {
      align: "center",
      baseline: "middle",
      size: 28,
    });
    this.add(this.text);
    this.loaded = false;
  }

  onAppear() {
    const $engine = this.getEngine();
    const { resource } = $engine.all;

    $engine.loader.loadResource(resource, () => {
      this.loaded = true;
      this.text.val("加载完成，按空格开始游戏");
      setTimeout(() => {
        $engine.goto("Title");
      }, 1000);
    }, (progress) => {
      this.text.val(`加载中... ${Math.round(progress * 100)}%`);
    });
  }

  step(a, dt) {
    const $engine = this.getEngine();
    if (this.loaded && ($engine.controller.pressed(' ') || $engine.controller.mouse.pressed)) {
      $engine.goto("Title");
    }
  }
}
