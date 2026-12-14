import { Group, Text, Ease } from "Engine";

export default class Title extends Group {
  constructor() {
    super();
    // 逻辑画布 32×28 格；标题居中偏上，开始提示居中偏下，间距均衡
    this.title = new Text({ x: 16, y: 9 }, "坦克大战", {
      align: "center",
      baseline: "middle",
      size: 40,
    });
    this.text = new Text({ x: 16, y: 17 }, "A 开始游戏", {
      align: "center",
      baseline: "middle",
      size: 26,
    });
    this.add(this.title);
    this.add(this.text);
  }

  onAppear($engine) {
    this.ease = new Ease().to(this.text.rect(), { x: 16, y: 17 }, {
      duration: 500,
      timing: Ease.quadOut,
      onUpdate: (rect) => { this.text.rect(rect); },
      onComplete: () => {},
    });
  }

  step(a, dt) {
    this.ease.update(dt || 16);

    const $engine = this.getEngine();
    if ($engine.controller.pressed('a')) {
      $engine.goto("Level", { level: 1 });
    }

    // 触屏 / 鼠标点按开始
    if ($engine.controller.mouse.pressed) {
      const p = $engine.pointer();
      if (this.text.contains(p.x, p.y) || this.title.contains(p.x, p.y)) {
        $engine.goto("Level", { level: 1 });
      }
    }
  }
}
