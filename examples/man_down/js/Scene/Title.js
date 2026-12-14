/**
 * Title 启动场景
 *  - 展示游戏标题、模式选择（单人 / 双人）、操作说明
 *  - ← / → 或 A / D 切换模式，空格 / 回车进入游戏
 */
import { Group, Text } from "Engine";
import { GAME_WIDTH, GAME_HEIGHT } from "../config.js";

// 可选模式：1 = 单人，2 = 双人
const MODES = [
  { key: 1, label: "单人 1P", tip: "A / D 移动" },
  { key: 2, label: "双人 2P", tip: "1P：A / D    2P：← / →" },
];

export default class Title extends Group {
  constructor() {
    super();
    this.modeIndex = 1; // 默认双人

    // 主标题
    this.title = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 - 140 },
      "MAN DOWN",
      { size: 56, color: "#fff", align: "center", baseline: "middle", bold: true }
    );

    // 模式选项（两个并列条目，点按切换）
    this.option1 = new Text(
      { x: GAME_WIDTH / 2 - 160, y: GAME_HEIGHT / 2 - 40 },
      MODES[0].label,
      { size: 28, color: "#9dd9ed", align: "center", baseline: "middle" }
    );
    this.option2 = new Text(
      { x: GAME_WIDTH / 2 + 160, y: GAME_HEIGHT / 2 - 40 },
      MODES[1].label,
      { size: 28, color: "#fff", align: "center", baseline: "middle", bold: true }
    );

    // 当前模式操作说明
    this.tip = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 + 10 },
      MODES[this.modeIndex].tip,
      { size: 22, color: "#eaf6ff", align: "center", baseline: "middle" }
    );

    // 开始提示（闪烁，点按进入）
    this.start = new Text(
      { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 + 90 },
      "← / → 选择    空格 开始",
      { size: 24, color: "#fff", align: "center", baseline: "middle", bold: true }
    );

    this.add(this.title, this.option1, this.option2, this.tip, this.start);
    this.tick = 0;
    // 初始选中项的高亮/说明与 modeIndex 对齐
    this.refresh();
  }

  refresh() {
    const active = "#fff";
    const idle = "#9dd9ed";
    this.option1.setStyle({ color: this.modeIndex === 0 ? active : idle, bold: this.modeIndex === 0 });
    this.option2.setStyle({ color: this.modeIndex === 1 ? active : idle, bold: this.modeIndex === 1 });
    this.tip.val(MODES[this.modeIndex].tip);
  }

  _switch(dir) {
    this.modeIndex = (this.modeIndex + dir + MODES.length) % MODES.length;
    this.refresh();
  }

  _start() {
    this.getEngine().goto("Level", { players: MODES[this.modeIndex].key, level: 1 });
  }

  step(controller) {
    this.tick++;

    // 闪烁开始提示
    const on = this.tick % 30 < 18;
    this.start.setStyle({ color: on ? "#fff" : "#9dd9ed" });

    // 键盘：左右切换模式（边沿触发）
    if (controller.pressed('ArrowLeft') || controller.pressed('a')) this._switch(-1);
    else if (controller.pressed('ArrowRight') || controller.pressed('d')) this._switch(1);

    // 键盘：空格 / 回车进入游戏
    if (controller.pressed(' ') || controller.pressed('Enter')) this._start();

    // 触屏 / 鼠标点按：点选项切换，点开始按钮进入
    if (controller.mouse.pressed) {
      const p = this.getEngine().pointer();
      if (this.start.contains(p.x, p.y)) {
        this._start();
      } else if (this.option1.contains(p.x, p.y)) {
        this.modeIndex = 0; this.refresh();
      } else if (this.option2.contains(p.x, p.y)) {
        this.modeIndex = 1; this.refresh();
      }
    }
  }
}
